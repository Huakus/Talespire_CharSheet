// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from "vitest";
import { fulfillOracleRequest, mountCampaignOracle } from "../../src/ui/chatgpt-oracle";
afterEach(()=>document.body.replaceChildren());
const answer={text:"Respuesta ficticia",sources:[],rounds:2};
it("only consults a claimed question and sends the answer back to the same row",async()=>{
  const api={claim:vi.fn().mockResolvedValue(true),finish:vi.fn().mockResolvedValue(true),release:vi.fn()};
  const consult=vi.fn().mockResolvedValue(answer);
  expect(await fulfillOracleRequest(api,{id:"solicitud-a",question:"¿Qué pasó?"},"token",consult)).toBe(true);
  expect(consult).toHaveBeenCalledExactlyOnceWith("¿Qué pasó?");
  expect(api.finish).toHaveBeenCalledExactlyOnceWith("solicitud-a","token",answer);
  expect(api.release).not.toHaveBeenCalled();
});
it("does not consume a model call when another session already accepted the question",async()=>{
  const api={claim:vi.fn().mockResolvedValue(false),finish:vi.fn(),release:vi.fn()};
  const consult=vi.fn();
  expect(await fulfillOracleRequest(api,{id:"a",question:"q"},"token",consult)).toBe(false);
  expect(consult).not.toHaveBeenCalled(); expect(api.finish).not.toHaveBeenCalled();
});
it("releases the request if the model fails rather than recalling on its own",async()=>{
  const api={claim:vi.fn().mockResolvedValue(true),finish:vi.fn(),release:vi.fn().mockResolvedValue(true)};
  await expect(fulfillOracleRequest(api,{id:"a",question:"q"},"token",vi.fn().mockRejectedValue(new Error("fallo")))).rejects.toThrow("fallo");
  expect(api.release).toHaveBeenCalledExactlyOnceWith("a","token");
  expect(api.finish).not.toHaveBeenCalled();
});
it("never consults or claims just because a pending question enters the inbox", async()=>{
  const svc={history:vi.fn().mockResolvedValue({entries:[],next:null}),channel:vi.fn().mockResolvedValue({active:true,mine:true,name:"Yo",waiting:false,incoming:null,incomingToken:null}),reject:vi.fn(),list:vi.fn().mockResolvedValue([{id:"a",requester_label:"Un jugador",question:"q",status:"pending",answer:null,sources:[],created_at:"",claimed_at:null,inbox:true}]),ask:vi.fn(),claim:vi.fn(),finish:vi.fn(),release:vi.fn()};
  const consult=vi.fn();
  const panel=mountCampaignOracle(document.body,consult,vi.fn());
  panel.setService(svc);panel.setReady(true);
  expect(svc.list).not.toHaveBeenCalled();
  panel.setVisible(true);
  await vi.waitFor(()=>expect(document.querySelector("[data-pending] article")).not.toBeNull());
  expect(svc.list).toHaveBeenCalled();
  expect(svc.claim).not.toHaveBeenCalled(); expect(consult).not.toHaveBeenCalled();
  panel.setVisible(false);
});

it("resumes an explicit channel request after authorization without calling the model",async()=>{
  const initial={active:false,mine:false,name:null,waiting:false,incoming:null,incomingToken:null};
  const channel=vi.fn().mockImplementation(async(action:string)=>action==="start"?{...initial,active:true,mine:true,name:"Joaquín"}:initial);
  const svc={history:vi.fn().mockResolvedValue({entries:[],next:null}),channel,list:vi.fn().mockResolvedValue([]),ask:vi.fn(),claim:vi.fn(),finish:vi.fn(),release:vi.fn(),reject:vi.fn()};
  const consult=vi.fn(), setup=vi.fn();
  const panel=mountCampaignOracle(document.body,consult,vi.fn(),setup);
  try{
    panel.setService(svc);panel.setVisible(true);
    await vi.waitFor(()=>expect(svc.history).toHaveBeenCalled());
    expect(svc.list).not.toHaveBeenCalled();
    document.querySelector<HTMLButtonElement>("[data-oracle-view=channel]")!.click();
    document.querySelector<HTMLInputElement>("[data-channel-name]")!.value="Joaquín";
    document.querySelector<HTMLButtonElement>("[data-channel-action=start]")!.click();
    expect(setup).toHaveBeenCalledExactlyOnceWith(true);
    expect(channel).not.toHaveBeenCalledWith("start",expect.anything(),undefined);
    panel.setReady(true);
    await vi.waitFor(()=>expect(channel).toHaveBeenCalledWith("start","Joaquín",undefined));
    expect(consult).not.toHaveBeenCalled();
    expect(svc.claim).not.toHaveBeenCalled();
  }finally{panel.setService(null);panel.setVisible(false);}
});

it("shows a different player's answered question in an expandable shared history",async()=>{
  const channel=vi.fn().mockResolvedValue({active:false,mine:false,name:null,waiting:false,incoming:null,incomingToken:null});
  const entry={id:"draft",requester_label:"Otro jugador",question:"¿Dónde empezó la campaña?",answer:"En la posada.",sources:[{chapterNumber:1,title:"Inicio"}],answered_at:"2026-12-20T00:00:00Z"};
  const cursor={id:entry.id,answered_at:entry.answered_at};
  const old={...entry,id:"older",question:"¿Quién apareció después?"};
  const service={channel,history:vi.fn().mockResolvedValueOnce({entries:[entry],next:cursor}).mockResolvedValueOnce({entries:[old],next:null}),list:vi.fn().mockResolvedValue([]),ask:vi.fn(),claim:vi.fn(),finish:vi.fn(),release:vi.fn(),reject:vi.fn()};
  const panel=mountCampaignOracle(document.body,vi.fn(),vi.fn());
  try{
    panel.setService(service);panel.setVisible(true);
    await vi.waitFor(()=>expect(document.querySelector("[data-shared-list] details summary")?.textContent).toContain("Otro jugador"));
    expect(document.querySelector<HTMLDetailsElement>("[data-shared-list] details")!.open).toBe(false);
    document.querySelector<HTMLDetailsElement>("[data-shared-list] details")!.open=true;
    document.querySelector<HTMLButtonElement>("[data-history-more]")!.click();
    await vi.waitFor(()=>expect(document.querySelectorAll("[data-shared-list] details")).toHaveLength(2));
    expect(document.querySelector<HTMLDetailsElement>("[data-shared-list] details")!.open).toBe(true);
    expect(document.querySelector("[data-shared-list] details")?.textContent).toContain("Capítulo 1 · Inicio");
  } finally {panel.setService(null);panel.setVisible(false);}
});

it("sends only the new question and passes literal prior text separately when claimed",async()=>{
  const previous={question:"¿Dónde empezó?",answer:"En la posada.\nFue en invierno."};
  const consult=vi.fn().mockResolvedValue(answer);
  const api={claim:vi.fn().mockResolvedValue({claimed:true,prior:previous}),finish:vi.fn().mockResolvedValue(true),release:vi.fn()};
  expect(await fulfillOracleRequest(api,{id:"repregunta",question:"¿En qué pueblo?"},"token",consult)).toBe(true);
  expect(consult).toHaveBeenCalledExactlyOnceWith("¿En qué pueblo?",previous);
  expect(api.finish).toHaveBeenCalledExactlyOnceWith("repregunta","token",answer);
});

it("links a history follow-up but submits only the user's new text",async()=>{
  const entry={id:"parent",requester_label:"Otra persona",question:"Pregunta previa",answer:"Respuesta previa",sources:[],answered_at:"2026-12-20T00:00:00Z"};
  const svc={channel:vi.fn().mockResolvedValue({active:true,mine:false,name:"Canalizador",waiting:false,incoming:null,incomingToken:null}),list:vi.fn().mockResolvedValue([]),history:vi.fn().mockResolvedValue({entries:[entry],next:null}),ask:vi.fn().mockResolvedValue(undefined),claim:vi.fn(),finish:vi.fn(),release:vi.fn(),reject:vi.fn()};
  const consult=vi.fn(),panel=mountCampaignOracle(document.body,consult,vi.fn());
  try{
    panel.setService(svc);panel.setVisible(true);
    await vi.waitFor(()=>expect(document.querySelector("[data-shared-list] button")).not.toBeNull());
    document.querySelector<HTMLButtonElement>("[data-shared-list] button")!.click();
    expect(document.querySelector("[data-reply-label]")?.textContent).toBe("Sobre: Pregunta previa");
    const question=document.querySelector("textarea")!;
    expect(question.value).toBe("");
    document.querySelector<HTMLInputElement>("form input")!.value="Joaquín";question.value="Pregunta nueva";
    document.querySelector("form")!.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true}));
    await vi.waitFor(()=>expect(svc.ask).toHaveBeenCalledExactlyOnceWith("Joaquín","Pregunta nueva","parent"));
    expect(consult).not.toHaveBeenCalled();
  }finally{panel.setService(null);panel.setVisible(false);}
});

it("does not claim a follow-up until the auxiliary reports support",async()=>{
  const svc={history:vi.fn().mockResolvedValue({entries:[],next:null}),channel:vi.fn().mockResolvedValue({active:true,mine:true,name:"Yo",waiting:false,incoming:null,incomingToken:null}),reject:vi.fn(),
    list:vi.fn().mockResolvedValue([{id:"follow",reply_to:"parent",requester_label:"Otra persona",question:"¿Y después?",status:"pending",answer:null,sources:[],created_at:"",claimed_at:null,inbox:true}]),
    ask:vi.fn(),claim:vi.fn(),finish:vi.fn(),release:vi.fn()};
  const consult=vi.fn(),panel=mountCampaignOracle(document.body,consult,vi.fn());
  try {
    panel.setService(svc);panel.setReady(true,false);panel.setVisible(true);
    await vi.waitFor(()=>expect(document.querySelector("[data-pending] article")?.textContent).toContain("Reiniciá el auxiliar"));
    document.querySelector<HTMLButtonElement>("[data-pending] button")!.click();
    expect(svc.claim).not.toHaveBeenCalled();expect(consult).not.toHaveBeenCalled();
    panel.setReady(true,true);
    expect(document.querySelector<HTMLButtonElement>("[data-pending] button")!.disabled).toBe(false);
  }finally{panel.setService(null);panel.setVisible(false);}
});

it("opens Consultar on the left and keeps the form and history separate from Canalizar",()=>{
  const oracle=mountCampaignOracle(document.body,vi.fn(),vi.fn());
  const tabs=[...document.querySelectorAll<HTMLButtonElement>("[data-oracle-view]")];
  const consult=document.querySelector<HTMLElement>("#oracle-consult-view")!;
  const channel=document.querySelector<HTMLElement>("#oracle-channel-view")!;
  expect(tabs.map(button=>button.textContent?.trim())).toEqual(["Consultar","Canalizar"]);
  expect(consult.hidden).toBe(false);expect(channel.hidden).toBe(true);
  expect(consult.querySelector("[data-own-history]")).toBeNull();
  const draft=consult.querySelector("textarea")!;draft.value="Texto que no se pierde";
  consult.querySelector("input")!.value="Joaquín";
  tabs[1]!.click();
  expect(consult.hidden).toBe(true);expect(channel.hidden).toBe(false);
  expect(channel.querySelector<HTMLInputElement>("[data-channel-name]")?.value).toBe("Joaquín");
  expect(channel.querySelector("[data-inbox]")).toBeTruthy();
  expect(channel.querySelector("[data-shared-list], [data-oracle-consult]")).toBeNull();
  tabs[0]!.click();
  expect(consult.querySelector("[data-shared-list]")).toBeTruthy();
  expect(draft.value).toBe("Texto que no se pierde");expect(channel.hidden).toBe(true);
  oracle.setVisible(false);
});

it("keeps the history readable but disables consultation and follow-ups until someone canalizes",async()=>{
  const idle={active:false,mine:false,name:null,waiting:false,incoming:null,incomingToken:null};
  const channel=vi.fn().mockResolvedValue(idle);
  const entry={id:"parent",requester_label:"Otra persona",question:"Consulta anterior",answer:"Respuesta visible",sources:[],answered_at:"2026-12-20T00:00:00Z"};
  const svc={channel,list:vi.fn().mockResolvedValue([]),history:vi.fn().mockResolvedValue({entries:[entry],next:null}),ask:vi.fn().mockResolvedValue(undefined),claim:vi.fn(),finish:vi.fn(),release:vi.fn(),reject:vi.fn()};
  const panel=mountCampaignOracle(document.body,vi.fn(),vi.fn());
  try {
    panel.setService(svc);panel.setVisible(true);
    await vi.waitFor(()=>expect(document.querySelector("[data-consult-availability]")?.textContent).toContain("No hay ningún canalizador"));
    const form=document.querySelector("form")!;
    form.querySelector("input")!.value="Joaquín";form.querySelector("textarea")!.value="Consulta nueva";
    expect(form.querySelector("fieldset")!.disabled).toBe(true);
    form.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true}));expect(svc.ask).not.toHaveBeenCalled();
    const details=document.querySelector<HTMLDetailsElement>("[data-shared-list] details")!;
    details.open=true;expect(details.textContent).toContain("Respuesta visible");
    expect(details.querySelector<HTMLButtonElement>("[data-history-reply]")!.disabled).toBe(true);
    channel.mockResolvedValue({...idle,active:true,name:"Canalizador"});
    document.querySelector<HTMLButtonElement>("[data-refresh]")!.click();
    await vi.waitFor(()=>expect(form.querySelector("fieldset")!.disabled).toBe(false));
    expect(details.open).toBe(true);
    expect(details.querySelector<HTMLButtonElement>("[data-history-reply]")!.disabled).toBe(false);
    form.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true}));
    await vi.waitFor(()=>expect(svc.ask).toHaveBeenCalledExactlyOnceWith("Joaquín","Consulta nueva"));
  }finally{panel.setService(null);panel.setVisible(false);}
});

it("responde el texto vigente al aceptar una consulta editada",async()=>{
  const prior={question:"Original",answer:"Respuesta anterior"};
  const api={claim:vi.fn().mockResolvedValue({claimed:true,question:"Editada",prior}),finish:vi.fn().mockResolvedValue(true),release:vi.fn()};
  const consult=vi.fn().mockResolvedValue({text:"Respuesta",sources:[]});
  expect(await fulfillOracleRequest(api,{id:"consulta",question:"Texto anterior al cambio"},"token",consult)).toBe(true);
  expect(consult).toHaveBeenCalledWith("Editada",prior);
});
