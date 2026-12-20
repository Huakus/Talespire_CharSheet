import type { CampaignOracle } from "../infrastructure/remote/supabase-campaign-oracle";
import { mountCampaignOracle } from "./chatgpt-oracle";
import { nextIcon } from "./next/next-icons";
import { mountCampaignQuestion } from "./chatgpt-campaign-panel";
import { answerFromCampaign, type CampaignTurn } from "./chatgpt-campaign";
import type { CampaignLoreReader } from "../application/ports/campaign-lore-reader";
import { loadLoreProbe, type LoreProbe } from "./chatgpt-lore-probe";

const origin = "http://127.0.0.1:18371";
const localUrl = /^http:\/\/127\.0\.0\.1:18371\/probe\/[A-Za-z0-9_-]{32}\/$/;
const protocol = "talespire-chatgpt-probe-v1";

export function mountChatGPTConnection(container: HTMLElement): { setLoreReader(reader: CampaignLoreReader | null): void; setOracleService(service:CampaignOracle | null):void; mountOracle(host:HTMLElement|null):void; useOraclePage(value:boolean):void } {
  const section = document.createElement("details");
  section.className = "chatgpt-connection";
  section.innerHTML = `<summary>Conexión con ChatGPT (experimental)</summary>
    <p data-legacy-intro>Ejecutá <code>node tools/siwc-spike/server.mjs</code> y pegá la URL local que imprime. La prueba de conexión no envía datos de campaña. La consulta de crónica permite revisar el fragmento antes de compartirlo.</p>
    <form autocomplete="off">
      <label>URL local del auxiliar<input type="password" required spellcheck="false" autocomplete="off"></label>
      <button type="submit">Cargar conexión local</button>
      <p data-oracle-setup-help hidden>Pegá la URL privada del auxiliar para conectar.</p>
    </form>
    <div class="chatgpt-actions" hidden>
      <button type="button" data-action="connect" disabled>Continuar con ChatGPT</button>
      <button type="button" data-action="test" disabled>Enviar pregunta de prueba</button>
      <button type="button" data-action="disconnect" disabled>Desconectar</button>
    </div>
    <div data-lore-panel hidden>
      <button type="button" data-lore-preview disabled>Preparar consulta de crónica</button>
      <p data-lore-status role="status"></p>
      <div data-lore-review hidden>
        <p>¿Quién interceptó al grupo detrás de la Casa Gremial y quiénes se quedaron a enfrentarlo?</p>
        <p data-lore-source></p><blockquote data-lore-excerpt></blockquote>
        <p>Al enviar, ChatGPT recibe la pregunta y solo el fragmento de arriba, con su número y título de capítulo.</p>
        <button type="button" data-lore-send disabled>Enviar este fragmento a ChatGPT</button>
      </div>
    </div>
    <p role="status" data-chatgpt-status></p>
    <p data-answer-source hidden></p>
    <output hidden></output>`;
  container.append(section);
  const form = section.querySelector("form")!;
  const input = section.querySelector("input")!;
  const status = section.querySelector<HTMLElement>("[data-chatgpt-status]")!;
  const output = section.querySelector("output")!;
  const actions = section.querySelector<HTMLElement>(".chatgpt-actions")!;
  const connect = section.querySelector<HTMLButtonElement>('[data-action="connect"]')!;
  const test = section.querySelector<HTMLButtonElement>('[data-action="test"]')!;
  const disconnect = section.querySelector<HTMLButtonElement>('[data-action="disconnect"]')!;
  const lorePanel = section.querySelector<HTMLElement>("[data-lore-panel]")!;
  const lorePreview = section.querySelector<HTMLButtonElement>("[data-lore-preview]")!;
  const loreReview = section.querySelector<HTMLElement>("[data-lore-review]")!;
  const loreStatus = section.querySelector<HTMLElement>("[data-lore-status]")!;
  const loreSource = section.querySelector<HTMLElement>("[data-lore-source]")!;
  const loreExcerpt = section.querySelector<HTMLElement>("[data-lore-excerpt]")!;
  const loreSend = section.querySelector<HTMLButtonElement>("[data-lore-send]")!;
  const answerSource = section.querySelector<HTMLElement>("[data-answer-source]")!;
  let reader: CampaignLoreReader | null = null;
  let staged: LoreProbe | null = null;
  let sent: (LoreProbe & { requestId: string }) | null = null;
  let canAsk = false, preparing = false;
  let frame: HTMLIFrameElement | undefined;
  let timer: number | undefined;
  let sequence = 0;
  let pendingTurn: { id: number; resolve(value: unknown): void; reject(error: Error): void } | null = null;
  let campaignReader: CampaignLoreReader | null = null;
  let running: "direct" | "oracle" | null = null;
  let inOracle=false, hasOracle=false, bridgeHealthy=false, lastStateAt=0;
  let healthPoll:number|undefined;
  let setupRequested=false, autoAuthorize=false, followupsSupported=false;
  const assistant = mountCampaignQuestion(section, sendTurn, busy => setBusy("direct",busy));
  const oraclePage = document.createElement("div");
  oraclePage.className = "oracle-page";
  oraclePage.innerHTML = `<header class="na-heading"><h2>${nextIcon("sparkles")}Oráculo</h2></header>`;
  const oracle = mountCampaignOracle(oraclePage, (question,signal,onRound,previous) => {
    if(!campaignReader) return Promise.reject(new Error("No hay una campaña conectada."));
    if(previous&&!followupsSupported)return Promise.reject(new Error("Reiniciá el auxiliar de ChatGPT para responder una repregunta."));
    return answerFromCampaign(campaignReader, question, turn => sendTurn(turn,signal), {signal,onRound,...(previous?{previous}:{})});
  }, busy => setBusy("oracle",busy), resume => {openSetup(resume);});
  function openSetup(resume:boolean) {
    setupRequested=true;section.hidden=false;section.open=true;
    if(resume&&frame&&!actions.hidden&&!connect.disabled){connect.click();}
    section.scrollIntoView?.({block:"nearest"});input.focus();
  }
  function layoutConnection(){
    const embedded=inOracle&&hasOracle;
    (embedded?oracle.connectionSlot:container).append(section);
    if(embedded)assistant.element.remove();else section.append(assistant.element);
    section.hidden=embedded&&!setupRequested;
    section.classList.toggle("oracle-connect-compact",embedded);
    section.querySelector<HTMLElement>("[data-oracle-setup-help]")!.hidden=!embedded;
    section.querySelector("summary")!.textContent=embedded?"Conectar ChatGPT":"Conexión con ChatGPT (experimental)";
    const submit=form.querySelector("button")!;
    submit.textContent=embedded?"Conectar":"Cargar conexión local";
    submit.hidden=embedded&&!input.value;
  }
  function monitorBridge() {
    window.clearInterval(healthPoll);
    if(!frame)return;
    healthPoll=window.setInterval(()=>{
      if(!frame||running)return;
      if(bridgeHealthy&&Date.now()-lastStateAt>60000){bridgeHealthy=false;oracle.setReady(false);}
      frame.contentWindow?.postMessage({protocol,type:"status"},origin);
    },20000);
  }
  function setBusy(kind:"direct"|"oracle", busy:boolean) {
    if(busy) { if(running && running!==kind) return; running=kind; }
    else if(running===kind) running=null;
    actions.inert=running!==null;
    assistant.setBlocked(running==="oracle"); oracle.setBlocked(running==="direct");
  }
  function sendTurn(turn: CampaignTurn, signal: AbortSignal): Promise<unknown> {
    const target = frame?.contentWindow;
    if (!target || pendingTurn || signal.aborted) return Promise.reject(new Error("La conexión local no está disponible."));
    return new Promise((resolve, reject) => {
      const id = ++sequence;
      const onAbort = () => finish(() => reject(new Error("Consulta cancelada.")));
      const finish = (callback: () => void) => {
        if (pendingTurn?.id !== id) return;
        pendingTurn = null; window.clearTimeout(timeout); signal.removeEventListener("abort", onAbort); callback();
      };
      const timeout = window.setTimeout(() => finish(() => reject(new Error("El auxiliar no respondió a esta vuelta."))), 40000);
      pendingTurn = { id, resolve: value => finish(() => resolve(value)), reject: error => finish(() => reject(error)) };
      signal.addEventListener("abort", onAbort, { once: true });
      try { target.postMessage({ protocol, type: "campaign-turn", id, turn }, origin); }
      catch { finish(() => reject(new Error("No se pudo enviar el pedido al auxiliar local."))); }
    });
  }

  function syncLore(): void {
    lorePanel.hidden = !reader || actions.hidden;
    lorePreview.disabled = !reader || !canAsk || preparing;
    loreSend.disabled = !staged || !canAsk || preparing;
  }
  function clearLore(): void {
    staged = sent = null;
    loreReview.hidden = answerSource.hidden = true;
    loreSource.textContent = loreExcerpt.textContent = answerSource.textContent = loreStatus.textContent = "";
    syncLore();
  }
  const disable = () => { connect.disabled = test.disabled = disconnect.disabled = true; canAsk = false; syncLore(); };
  function wait(message: string, timeout: number): void {
    window.clearTimeout(timer);
    disable();
    status.textContent = message;
    timer = window.setTimeout(() => {
      status.textContent = "El auxiliar no respondió. Comprobá que siga abierto y volvé a cargar su URL.";
    }, timeout);
  }
  section.addEventListener("toggle", () => {
    if (section.open) window.addEventListener("message", receive);
    else if(inOracle&&hasOracle){
      if(setupRequested){setupRequested=false;autoAuthorize=false;oracle.cancelStart();section.hidden=true;}
    } else {
      window.removeEventListener("message", receive);
      window.clearInterval(healthPoll);bridgeHealthy=false;
      oracle.setReady(false);
      assistant.setConnection({connected: false, ready: false, supported: false});
      window.clearTimeout(timer);
      frame?.remove();
      frame = undefined;
      actions.hidden = true;
      output.hidden = true;
      output.textContent = status.textContent = input.value = "";
      clearLore();
      disable();
    }
  });
  function receive(event: MessageEvent): void {
    const data = event.data;
    if (!frame || event.source !== frame.contentWindow || event.origin !== origin || data?.protocol !== protocol) return;
    if (data.type === "campaign-turn-result") {
      if (pendingTurn && data.id === pendingTurn.id) {
        if (data.ok === true) pendingTurn.resolve(data.value);
        else pendingTurn.reject(new Error("El auxiliar no pudo completar esta vuelta. Revisá la conexión y volvé a intentar."));
      }
      return;
    }
    window.clearTimeout(timer);
    if (data.type !== "state" || typeof data.sharing !== "boolean" || typeof data.busy !== "boolean") {
      disable();bridgeHealthy=false;oracle.setReady(false);
      status.textContent = "No se pudo consultar el auxiliar local. Volvé a cargar su URL.";
      return;
    }
    actions.hidden = false;bridgeHealthy=true;lastStateAt=Date.now();
    assistant.setConnection({ connected: true, ready: data.sharing && !data.busy, supported: data.campaignQuery === true });
    followupsSupported=data.campaignFollowups===true;
    const ready=!!campaignReader&&data.sharing&&data.campaignQuery===true;
    oracle.setReady(ready,followupsSupported);
    if(inOracle&&hasOracle&&setupRequested&&autoAuthorize&&!data.busy&&!data.sharing){
      autoAuthorize=false;
      wait("Autorizá la conexión en ChatGPT…",8000);
      frame.contentWindow?.postMessage({protocol,type:"connect"},origin);
      return;
    }
    if(inOracle&&hasOracle&&setupRequested&&ready&&!data.busy){autoAuthorize=false;setupRequested=false;section.hidden=true;section.open=false;}
    connect.disabled = data.busy || data.sharing;
    test.disabled = data.busy || !data.sharing;
    canAsk = !test.disabled && data.loreProbe === true;
    if (reader && !data.busy && data.loreProbe !== true) loreStatus.textContent = "Para consultar la crónica, reiniciá el auxiliar con la versión nueva.";
    syncLore();
    disconnect.disabled = data.busy;
    const notice = typeof data.notice === "string" ? data.notice.slice(0, 300) : "";
    status.textContent = (data.mock === true ? "Simulación. " : "") +
      (data.busy ? "Operación en curso." : notice || (data.sharing ? "Uso del plan habilitado." : "Sin conexión autorizada."));
    output.textContent = typeof data.result === "string" ? data.result.slice(0, 1000) : "";
    output.hidden = !output.textContent || (data.resultKind === "lore" && (!sent || data.requestId !== sent.requestId));
    if (output.hidden && data.resultKind === "lore") output.textContent = "";
    answerSource.hidden = output.hidden || data.resultKind !== "lore" || !sent;
    answerSource.textContent = answerSource.hidden ? "" : sourceLabel(sent!);
    if (data.busy) timer = window.setTimeout(() => {
      status.textContent = "El auxiliar dejó de responder. Podés volver a cargar su URL.";
    }, 8000);
  }
  input.addEventListener("input",()=>{
    if(inOracle&&hasOracle)form.querySelector("button")!.hidden=!input.value;
  });
  input.addEventListener("paste",event=>{
    if(!inOracle||!hasOracle||!setupRequested)return;
    const pasted=event.clipboardData?.getData("text/plain").trim()??"";
    if(!localUrl.test(pasted))return;
    event.preventDefault();input.value=pasted;form.requestSubmit();
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    const url = input.value.trim();
    if (!localUrl.test(url)) {
      input.value = "";
      status.textContent = "Usá solo la URL local que imprime el auxiliar. No pegues contraseñas ni códigos.";
      return;
    }
    autoAuthorize=inOracle&&hasOracle&&setupRequested;
    if(autoAuthorize)form.querySelector("button")!.hidden=true;
    frame?.remove();
    oracle.setReady(false);
    assistant.setConnection({connected: false, ready: false, supported: false});
    actions.hidden = output.hidden = true;
    clearLore();
    output.textContent = input.value = "";
    frame = document.createElement("iframe");
    frame.hidden = true;
    frame.setAttribute("sandbox", "allow-scripts allow-same-origin");
    frame.referrerPolicy = "no-referrer";
    frame.title = "Conexión local de ChatGPT";
    const current = frame;
    current.addEventListener("load", () => {
      if (frame === current) current.contentWindow?.postMessage({ protocol, type: "hello" }, origin);
    });
    current.src = url + "bridge";
    window.addEventListener("message",receive);
    container.append(current);
    monitorBridge();
    wait("Comprobando el auxiliar local…", 8000);
  });
  for (const button of [connect, test, disconnect]) {
    button.addEventListener("click", () => {
      if (!frame || button.disabled) return;
      clearLore();
      output.hidden = true; output.textContent = "";
      wait("Consultando el auxiliar local…", 8000);
      frame.contentWindow?.postMessage({ protocol, type: button.dataset.action }, origin);
    });
  }
  function sourceLabel(source: LoreProbe): string { return "Fuente: capítulo " + source.chapter + " · " + source.title; }
  lorePreview.addEventListener("click", async () => {
    const activeReader = reader, activeFrame = frame;
    if (!activeReader || !activeFrame || lorePreview.disabled) return;
    clearLore(); preparing = true; syncLore(); loreStatus.textContent = "Buscando el fragmento en la crónica…";
    try {
      const source = await loadLoreProbe(activeReader);
      if (reader !== activeReader || frame !== activeFrame || !section.open) return;
      if (!source) { loreStatus.textContent = "El pasaje del capítulo 32 no está disponible en esta campaña."; return; }
      staged = source;
      loreSource.textContent = sourceLabel(source); loreExcerpt.textContent = source.excerpt;
      loreReview.hidden = false; loreStatus.textContent = "";
    } catch {
      if (reader === activeReader && frame === activeFrame) loreStatus.textContent = "No se pudo leer la crónica de la campaña.";
    } finally { preparing = false; syncLore(); }
  });
  loreSend.addEventListener("click", () => {
    if (!frame || !staged || loreSend.disabled) return;
    const requestId = Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, "0")).join("");
    sent = { ...staged, requestId }; staged = null; loreReview.hidden = true;
    loreExcerpt.textContent = loreSource.textContent = ""; answerSource.hidden = output.hidden = true;
    output.textContent = "";
    wait("Enviando la consulta de crónica al auxiliar local.", 8000);
    frame.contentWindow?.postMessage({ protocol, type: "lore", source: sent }, origin);
  });
  return {
    setLoreReader(value) { campaignReader=value; assistant.setReader(value); },
    setOracleService(service) { hasOracle=!!service;oracle.setService(service);layoutConnection(); },
    mountOracle(host) { if(host)host.append(oraclePage);else oraclePage.remove();oracle.setVisible(!!host); },
    useOraclePage(value) { inOracle=value;layoutConnection(); },
  };
}
