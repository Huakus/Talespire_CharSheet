// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { resolve } from "node:path";
import type { BrowserAppRuntime } from "../../src/ui/browser-app";

function installEarlyCallbacks(): void {
  const html = readFileSync(resolve("v2.html"), "utf8");
  const script = html.match(/<script id="talespire-callbacks">([\s\S]*?)<\/script>/)?.[1];
  if (!script) throw new Error("Missing synchronous TaleSpire callbacks");
  runInNewContext(script, { window });
}

const mocks = vi.hoisted(() => ({
  playerStart: vi.fn(async () => {}), gmStart: vi.fn(async () => {}),
  createPlayer: vi.fn(), createGm: vi.fn(), loadViews: vi.fn(),
  seed: vi.fn(async () => 0), configure: vi.fn(),
  role: vi.fn(async () => "gm"),
}));
vi.mock("../../src/ui/interface-views", () => ({ loadInterfaceViews: mocks.loadViews }));
vi.mock("../../src/ui/backend-status", () => ({ mountBackendStatus: vi.fn(async () => {}) }));
vi.mock("../../src/ui/remote-persistence-setup", () => ({ configureRemotePersistence: mocks.configure }));
vi.mock("../../src/infrastructure/talespire/talespire-client-role", () => ({ resolveTaleSpireClientRole: mocks.role }));

beforeEach(() => {
  vi.resetModules(); vi.clearAllMocks();
  localStorage.clear(); document.body.innerHTML = '<main id="app"></main>';
  window.history.replaceState(null, "", "/v2.html");
  delete window.TS;
  delete window.__taleSpireCallbacks;
  vi.spyOn(document, "readyState", "get").mockReturnValue("complete");
  mocks.playerStart.mockResolvedValue(); mocks.gmStart.mockResolvedValue();mocks.role.mockResolvedValue("gm");
  mocks.createPlayer.mockReturnValue({ start: mocks.playerStart, stop: vi.fn(), savePendingChanges: async () => true });
  mocks.createGm.mockReturnValue({ start: mocks.gmStart, stop: vi.fn() });
  mocks.loadViews.mockResolvedValue({ createPlayer: mocks.createPlayer, createGm: mocks.createGm });
  mocks.configure.mockImplementation(async repository => repository);
});
afterEach(() => { vi.restoreAllMocks(); delete window.TS; delete window.__taleSpireCallbacks; document.body.replaceChildren(); localStorage.clear(); });

describe("interface routing in the shared startup", () => {
  it.each([['gm','classic'],['player','next']] as const)('defaults native %s to %s after resolving the role',async(role,version)=>{
    mocks.role.mockResolvedValue(role);window.TS={localStorage:{campaign:{getBlob:async()=>null,setBlob:vi.fn()}},clients:{whoAmI:async()=>({}),getMoreInfo:async()=>[]}};
    await import('../../src/main');window.onStateChangeEvent!({kind:'hasInitialized'});
    await vi.waitFor(()=>expect(role==='gm'?mocks.gmStart:mocks.playerStart).toHaveBeenCalledOnce());
    expect(mocks.loadViews).toHaveBeenCalledExactlyOnceWith(version);expect(document.body.dataset.interfaceVersion).toBe(version);
  });
  it('waits for the native role and respects its separate explicit choice',async()=>{
    let release!:(role:string)=>void;mocks.role.mockImplementationOnce(()=>new Promise<string>(resolve=>release=resolve));
    localStorage.setItem('talespire-charsheet:v2:preference:interface-version:gm','next');localStorage.setItem('talespire-charsheet:v2:preference:interface-version:player','classic');
    window.TS={localStorage:{campaign:{getBlob:async()=>null,setBlob:vi.fn()}},clients:{whoAmI:async()=>({}),getMoreInfo:async()=>[]}};
    await import('../../src/main');window.onStateChangeEvent!({kind:'hasInitialized'});expect(mocks.loadViews).not.toHaveBeenCalled();
    release('gm');await vi.waitFor(()=>expect(mocks.gmStart).toHaveBeenCalledOnce());expect(mocks.loadViews).toHaveBeenCalledExactlyOnceWith('next');
  });
  it('waits for the player view to save before applying a choice, and leaves preference unchanged on failure',async()=>{
    const save=vi.fn(async()=>false);mocks.createPlayer.mockReturnValue({start:mocks.playerStart,stop:vi.fn(),savePendingChanges:save});
    await import('../../src/main');await vi.waitFor(()=>expect(mocks.playerStart).toHaveBeenCalledOnce());
    const select=document.querySelector<HTMLSelectElement>('.interface-shell select')!;select.value='classic';select.dispatchEvent(new Event('change'));document.querySelector<HTMLButtonElement>('[data-interface-apply]')!.click();
    await vi.waitFor(()=>expect(document.querySelector('[data-interface-status]')!.textContent).toContain('borradores'));expect(save).toHaveBeenCalledOnce();expect(localStorage.getItem('talespire-charsheet:v2:preference:interface-version:player')).toBeNull();
  });
  it("loads client-local filters before rendering and writes them only through native global storage", async () => {
    const key='next:lists:player:campaign:spells';
    let blob=JSON.stringify({'talespire-charsheet:list-preferences:v1':{[key]:'saved filter'}});
    let release!:()=>void;
    const loaded=new Promise<void>(resolve=>{release=resolve;});
    const setCampaign=vi.fn(async()=>{}),setGlobal=vi.fn(async(value:string)=>{blob=value;});
    const getGlobal=vi.fn(async()=>{await loaded;return blob;});
    window.TS={localStorage:{campaign:{getBlob:async()=>null,setBlob:setCampaign},global:{getBlob:getGlobal,setBlob:setGlobal}}};
    await import('../../src/main');
    window.onStateChangeEvent!({kind:'hasInitialized'});
    await vi.waitFor(()=>expect(getGlobal).toHaveBeenCalledOnce());
    expect(mocks.createPlayer).not.toHaveBeenCalled();
    release();await vi.waitFor(()=>expect(mocks.playerStart).toHaveBeenCalledOnce());
    const runtime=mocks.createPlayer.mock.calls[0]![2] as BrowserAppRuntime;
    expect(runtime.listPreferences!.get(key)).toBe('saved filter');
    runtime.listPreferences!.set(key,'updated filter');await runtime.listPreferences!.flush();
    expect(setGlobal).toHaveBeenCalledOnce();
    expect(blob).toContain('updated filter');
    expect(setCampaign).not.toHaveBeenCalled();
  });

  it.each(["classic", "next"])("uses native dice in %s when injection follows module evaluation", async ui => {
    vi.spyOn(document, "readyState", "get").mockReturnValue("loading");
    localStorage.setItem("talespire-charsheet:v2:preference:interface-version", ui);
    installEarlyCallbacks();
    await import("../../src/main");
    expect(mocks.loadViews).not.toHaveBeenCalled();
    const tray = vi.fn(async () => "native-roll");
    window.TS = { localStorage: { campaign: { getBlob: async () => null, setBlob: vi.fn() } }, dice: { putDiceInTray: tray } };
    window.dispatchEvent(new Event("load"));
    expect(mocks.loadViews).not.toHaveBeenCalled();
    expect(window.onStateChangeEvent!({ kind: "hasInitialized" })).toBeUndefined();
    await vi.waitFor(() => expect(mocks.playerStart).toHaveBeenCalledOnce());
    const runtime = mocks.createPlayer.mock.calls[0]![2] as BrowserAppRuntime;
    const resolved = vi.fn();
    runtime.subscribeDiceResults!(resolved);
    await runtime.diceRoller.roll({ name: "Fuerza", expressions: ["1d20+3"], mode: "normal" });
    expect(tray).toHaveBeenCalledExactlyOnceWith([{ name: "Fuerza", roll: "1d20+3" }], true);
    window.handleRollResult!({ kind: "rollResults", payload: { rollId: "native-roll", resultsGroups: [{ result: { value: 17 } }] } });
    await vi.waitFor(() => expect(resolved).toHaveBeenCalledWith(expect.objectContaining({ name: "Fuerza", total: 17 })));
    const cancelled=vi.fn();runtime.subscribeDiceCancellations!(cancelled);
    await runtime.diceRoller.roll({name:'Conjuro pendiente',expressions:['1d6'],mode:'normal',correlationId:'spell-correlation'});
    window.handleRollResult!({kind:'rollRemoved',payload:{rollId:'native-roll'}});
    await vi.waitFor(()=>expect(cancelled).toHaveBeenCalledWith('spell-correlation'));
    expect(mocks.loadViews).toHaveBeenCalledExactlyOnceWith(ui);
    expect(mocks.playerStart).toHaveBeenCalledOnce();
  });

  it("replays initialization received before the application module loads", async () => {
    installEarlyCallbacks();
    window.TS = { localStorage: { campaign: { getBlob: async () => null, setBlob: vi.fn() } } };
    expect(window.onStateChangeEvent!({ kind: "hasInitialized" })).toBeUndefined();
    await import("../../src/main");
    await vi.waitFor(() => expect(mocks.playerStart).toHaveBeenCalledOnce());
    window.onStateChangeEvent!({ kind: "hasInitialized" });
    expect(mocks.playerStart).toHaveBeenCalledOnce();
  });

  it('wires both native dice notifications into a character sheet opened by the GM',async()=>{
    window.TS={localStorage:{campaign:{getBlob:async()=>null,setBlob:vi.fn()}},dice:{putDiceInTray:async()=>'managed-roll'},
      clients:{whoAmI:async()=>({}),getClientsInThisBoard:async()=>[],getMoreInfo:async()=>[]}};
    await import('../../src/main');window.onStateChangeEvent!({kind:'hasInitialized'});
    await vi.waitFor(()=>expect(mocks.gmStart).toHaveBeenCalledOnce());
    const gmRuntime=mocks.createGm.mock.calls[0]![2] as import('../../src/ui/gm-app').GmAppRuntime;
    await gmRuntime.openCharacter!('chr_11111111111111111111111111111111');
    const runtime=mocks.createPlayer.mock.calls[0]![2] as BrowserAppRuntime;
    const resolved=vi.fn(),cancelled=vi.fn();runtime.subscribeDiceResults!(resolved);runtime.subscribeDiceCancellations!(cancelled);
    await runtime.diceRoller.roll({name:'Daño administrado',expressions:['1d6'],mode:'normal',correlationId:'managed-cast'});
    window.handleRollResult!({kind:'rollResults',payload:{rollId:'managed-roll',resultsGroups:[{result:{value:4}}]}});
    await vi.waitFor(()=>expect(resolved).toHaveBeenCalledWith(expect.objectContaining({correlationId:'managed-cast',total:4})));
    await runtime.diceRoller.roll({name:'Daño administrado',expressions:['1d6'],mode:'normal',correlationId:'managed-retry'});
    window.handleRollResult!({kind:'rollRemoved',payload:{rollId:'managed-roll'}});
    await vi.waitFor(()=>expect(cancelled).toHaveBeenCalledWith('managed-retry'));
  });

  it("defaults browser players to Nueva", async () => {
    await import("../../src/main");
    await vi.waitFor(() => expect(mocks.playerStart).toHaveBeenCalledOnce());
    expect(mocks.loadViews).toHaveBeenCalledExactlyOnceWith("next");
    expect(mocks.gmStart).not.toHaveBeenCalled();
    expect(document.querySelector("#app")!.getAttribute("data-interface-version")).toBe("next");
  });

  it("uses a local choice for Nueva and honors forced recovery", async () => {
    localStorage.setItem("talespire-charsheet:v2:preference:interface-version", "next");
    window.history.replaceState(null, "", "/v2.html?ui=classic");
    await import("../../src/main");
    await vi.waitFor(() => expect(mocks.playerStart).toHaveBeenCalledOnce());
    expect(mocks.loadViews).toHaveBeenCalledExactlyOnceWith("classic");
  });

  it("does not start twice or seed content when GM selects the read-only pilot", async () => {
    localStorage.setItem("talespire-charsheet:v2:preference:interface-version", "next");
    const setBlob = vi.fn(async () => {});
    window.TS = { localStorage: { campaign: { getBlob: async () => null, setBlob } },
      clients: { whoAmI: async () => ({}), getClientsInThisBoard: async () => [], getMoreInfo: async () => [] } };
    mocks.configure.mockImplementation(async (repository, _root, receive) => {
      receive({ content: { seedOfficialContent: mocks.seed } });
      return repository;
    });
    await import("../../src/main");
    expect(mocks.loadViews).not.toHaveBeenCalled();
    window.onStateChangeEvent!({ kind: "hasInitialized" });
    window.onStateChangeEvent!({ kind: "hasInitialized" });
    await vi.waitFor(() => expect(mocks.gmStart).toHaveBeenCalledOnce());
    expect(mocks.loadViews).toHaveBeenCalledExactlyOnceWith("next");
    expect(mocks.seed).not.toHaveBeenCalled();
    expect(mocks.playerStart).not.toHaveBeenCalled();
    expect(setBlob).not.toHaveBeenCalled();
  });

  it("keeps a recovery control available if the chosen module cannot load", async () => {
    localStorage.setItem("talespire-charsheet:v2:preference:interface-version", "next");
    mocks.loadViews.mockRejectedValueOnce(new Error("module unavailable"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    await import("../../src/main");
    await vi.waitFor(() => expect(document.querySelector(".startup-failure")).not.toBeNull());
    expect(document.querySelector<HTMLButtonElement>("[data-interface-recovery]")!.hidden).toBe(false);
    expect(mocks.configure).not.toHaveBeenCalled();
    expect(mocks.playerStart).not.toHaveBeenCalled();
    expect(mocks.gmStart).not.toHaveBeenCalled();
  });
});
