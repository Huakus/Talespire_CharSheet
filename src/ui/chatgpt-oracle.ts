import { oracleUuid, OracleNoCanalizerError, type CampaignOracle, type OracleRequest, type OracleHistoryEntry, type OracleHistoryCursor, type OracleChannel, type ChannelAction } from "../infrastructure/remote/supabase-campaign-oracle";
import type { CampaignAnswer, CampaignPrior } from "./chatgpt-campaign";
import { nextIcon } from "./next/next-icons";

export async function fulfillOracleRequest(
  service: Pick<CampaignOracle, "claim" | "finish" | "release">,
  item: Pick<OracleRequest, "id" | "question">,
  token: string,
  consult: (question:string,previous?:CampaignPrior) => Promise<CampaignAnswer>,
): Promise<boolean> {
  const claim=await service.claim(item.id,token);
  if (!claim) return false;
  try {
    const prior=typeof claim==="object"?claim.prior:null;
    const value=typeof claim==="object"?claim.question??item.question:item.question;
    const response=await (prior?consult(value,prior):consult(value));
    if (!await service.finish(item.id,token,response)) throw new Error("La solicitud ya no está asignada a esta consulta.");
    return true;
  } catch(error) {
    try {await service.release(item.id,token);} catch { /* The request can be accepted again after expiry. */ }
    throw error;
  }
}

const empty:OracleChannel={active:false,mine:false,name:null,waiting:false,incoming:null,incomingToken:null};
export function mountCampaignOracle(
  root:HTMLElement,
  consult:(question:string,signal:AbortSignal,onRound:(round:number)=>void,previous?:CampaignPrior)=>Promise<CampaignAnswer>,
  lock:(busy:boolean)=>void,
  openConnection:(resume:boolean)=>void=()=>{},
) {
  const panel=document.createElement("div");
  panel.className="chatgpt-oracle";
  panel.hidden=true;
  panel.innerHTML=`
  <nav class="or-navigation" aria-label="Secciones del Oráculo">
    <button type="button" data-oracle-view="consult" aria-controls="oracle-consult-view" aria-pressed="true">${nextIcon("message-circle")}Consultar</button>
    <button type="button" data-oracle-view="channel" aria-controls="oracle-channel-view" aria-pressed="false">${nextIcon("sparkles")}Canalizar</button>
  </nav>
  <p role="status" data-oracle-notice></p><button type="button" class="ns-operation" data-refresh hidden>${nextIcon("refresh-cw")}Reintentar</button>
  <div class="or-view" id="oracle-channel-view" hidden>
  <section class="or-turn" data-oracle-channel>
    <div class="or-turn-state"><span class="or-status-dot" aria-hidden="true"></span><span data-oracle-holder role="status"></span></div>
    <div class="or-toolbar">
      <button type="button" class="ns-operation or-primary" data-channel-action="start">${nextIcon("sparkles")}<span>Canalizar</span></button>
      <button type="button" class="ns-operation or-icon" data-connect hidden title="Configurar ChatGPT" aria-label="Configurar ChatGPT">${nextIcon("settings")}</button>
      <button type="button" class="ns-operation or-icon" data-channel-action="stop" hidden title="Dejar de canalizar" aria-label="Dejar de canalizar">${nextIcon("x")}</button>
    </div>
  </section>
  <label class="or-name" data-channel-name-label>${nextIcon("user-round")}<span>Nombre en la mesa</span><input data-channel-name maxlength="80"></label>
  <div data-connection-slot></div>
  <aside class="or-box or-handoff" data-handoff hidden><p data-candidate></p><div class="or-toolbar">
    <button type="button" class="ns-operation or-primary" data-channel-action="transfer">${nextIcon("check")}Aceptar relevo</button>
    <button type="button" class="ns-operation or-icon" data-channel-action="decline" title="Rechazar relevo" aria-label="Rechazar relevo">${nextIcon("x")}</button>
  </div></aside>
  <section class="or-box or-inbox" data-inbox hidden>
    <div class="or-heading"><h3>${nextIcon("sparkles")}Bandeja</h3><small data-pending-count></small></div>
    <div data-pending class="or-list"></div>
    <details data-oracle-answered hidden><summary>Respondidas y rechazadas</summary><div data-oracle-archive class="or-list"></div></details>
  </section>
  <p class="or-muted" data-finishing hidden>Terminando la consulta que aceptaste antes del relevo.</p>
  </div>
  <div class="or-view" id="oracle-consult-view">
  <section class="or-box" data-oracle-consult>
    <div class="or-heading"><h3>${nextIcon("message-circle")}Consultar</h3></div>
    <p class="or-status" id="oracle-consult-availability" data-consult-availability role="status">Comprobando si hay un canalizador…</p>
    <form autocomplete="off" aria-describedby="oracle-consult-availability"><fieldset data-consult-fields disabled>
      <div class="or-reply-context" data-reply-context hidden><p data-reply-label></p><button type="button" class="ns-operation or-icon" data-clear-reply title="Quitar contexto" aria-label="Quitar contexto">${nextIcon("x")}</button></div>
      <label class="or-name">${nextIcon("user-round")}<span>Nombre en la mesa</span><input maxlength="80" required></label>
      <label><span class="ns-sr-only">Consulta</span><textarea placeholder="¿Qué querés saber de la campaña?" rows="2" maxlength="600" required></textarea></label>
      <div class="or-form-foot"><small>Tu consulta y tu nombre se verán en el historial compartido desde el envío.</small><button class="ns-operation or-primary" type="submit">${nextIcon("message-circle")}Enviar consulta</button></div>
    </fieldset></form>
  </section>
  <section class="or-box or-history" aria-label="Historial de consultas">
    <div class="or-heading"><h3>${nextIcon("scroll-text")}Historial de consultas</h3></div>
    <div data-shared-list class="or-list"></div>
    <details data-history-archived hidden><summary>Archivadas</summary><div class="or-list"></div></details>
    <button type="button" class="ns-operation" data-history-more hidden>${nextIcon("chevron-down")}Ver anteriores</button>
    <p class="or-status" role="status" data-history-notice></p>
  </section>
  </div>`;
  root.append(panel);
  const get=<T extends HTMLElement=HTMLElement>(selector:string)=>panel.querySelector<T>(selector)!;
  const form=get<HTMLFormElement>("form"), name=form.querySelector("input")!, question=form.querySelector("textarea")!;
  const channelName=get<HTMLInputElement>("[data-channel-name]");
  const consultFields=get<HTMLFieldSetElement>("[data-consult-fields]");
  const availability=get("[data-consult-availability]");
  let view:"consult"|"channel"="consult";
  function selectView(next:typeof view) {
    if(next==="channel"&&!channelName.value)channelName.value=name.value;
    if(next==="consult"&&!name.value)name.value=channelName.value;
    view=next;
    get("#oracle-consult-view").hidden=view!=="consult";
    get("#oracle-channel-view").hidden=view!=="channel";
    panel.querySelectorAll<HTMLButtonElement>("[data-oracle-view]").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.oracleView===view)));
  }
  const submit=get<HTMLButtonElement>('[type="submit"]'), refresh=get<HTMLButtonElement>("[data-refresh]");
  const holder=get("[data-oracle-holder]"), handoff=get("[data-handoff]"), candidate=get("[data-candidate]");
  const start=get<HTMLButtonElement>('[data-channel-action="start"]'),stop=get<HTMLButtonElement>('[data-channel-action="stop"]');
  const inbox=get("[data-inbox]"),pending=get("[data-pending]"), answered=get("[data-oracle-answered]"), archive=get("[data-oracle-archive]");
  const notice=get("[data-oracle-notice]"), historyList=get("[data-shared-list]"), historyNotice=get("[data-history-notice]");
  const more=get<HTMLButtonElement>("[data-history-more]");
  const archivedHistory=get<HTMLDetailsElement>("[data-history-archived]");
  let editingId:string|null=null;
  let api:CampaignOracle|null=null,state=empty,ready=false,followupsReady=false,blocked=false,visible=false,submitting=false,loading=false,changing=false;
  let active:AbortController|undefined,runningId:string|undefined,timer:number|undefined,lastBeat=0;
  let rows:OracleRequest[]=[], generation=0, resumeStart=false;
  let replyTo:Pick<OracleHistoryEntry,"id"|"question">|null=null;
  let channelKnown=false;
  const canSubmit=()=>channelKnown&&state.active;
  let recent:OracleHistoryEntry[]=[],older:OracleHistoryEntry[]=[],nextPage:OracleHistoryCursor|null=null;
  let historyLoaded=false,historyBusy=false,olderPages=0;
  const expanded=new Set<string>();
  const show=(value:string,retry=false)=>{notice.textContent=value;refresh.hidden=!retry;};
  const errorText=(error:unknown)=>error instanceof Error?error.message:"No se pudo completar la operación del Oráculo.";
  function selectReply(item:Pick<OracleHistoryEntry,"id"|"question">|null) {
    if(item&&!canSubmit())return;
    replyTo=item;
    get("[data-reply-context]").hidden=!item;
    get("[data-reply-label]").textContent=item?"Sobre: "+item.question:"";
    question.placeholder=item?"¿Qué querés consultar sobre esta respuesta?":"¿Qué querés saber de la campaña?";
    if(item){selectView("consult");question.scrollIntoView?.({block:"nearest"});question.focus({preventScroll:true});}
  }
  function historyCard(item:OracleHistoryEntry) {
    const article=document.createElement("article");article.className="na-card or-history-card";
    const detail=document.createElement("details");detail.open=expanded.has(item.id);
    detail.addEventListener("toggle",()=>{if(detail.open)expanded.add(item.id);else expanded.delete(item.id);});
    const summary=document.createElement("summary");summary.className="na-summary or-history-summary";
    const heading=document.createElement("span"),title=document.createElement("strong"),author=document.createElement("small");
    const status=item.status??(item.answer?"answered":"pending");
    const statusLabel={pending:"Pendiente",working:"En curso",answered:"Respondida",rejected:"Rechazada"}[status];
    title.textContent=item.question;author.textContent=item.requester_label+" · "+statusLabel;heading.append(title,author);
    const icon=document.createElement("span");icon.innerHTML=nextIcon("chevron-down");
    summary.append(heading,icon);
    const body=document.createElement("div");body.className="or-answer";
    if(item.prior_question){const context=document.createElement("small");context.textContent="En respuesta a: "+item.prior_question;body.append(context);}
    const answer=document.createElement("p");answer.textContent=item.answer??statusLabel;body.append(answer);
    if(item.sources.length){
      const label=document.createElement("strong");label.textContent="Fuentes";
      const refs=document.createElement("ul");
      for(const source of item.sources){const li=document.createElement("li");li.textContent=source.chapterNumber===null?source.title:"Capítulo "+source.chapterNumber+" · "+source.title;refs.append(li);}
      body.append(label,refs);
    }
    const reply=document.createElement("button");reply.type="button";reply.className="ns-operation";reply.innerHTML=nextIcon("message-circle")+"Consultar sobre esta respuesta";reply.setAttribute("data-history-reply","");setReplyAvailable(reply);
    reply.onclick=()=>selectReply(item);if(status==="answered"&&!item.archived_at)body.append(reply);
    if(state.mine&&status!=="working")appendModeration(body,item,status);
    detail.append(summary,body);article.append(detail);article.dataset.historyId=item.id;return article;
  }
  function renderHistory() {
    const entries=[...new Map([...recent,...older].map(item=>[item.id,item])).values()];
    const focused=(historyList.ownerDocument.activeElement as HTMLElement|null)?.closest<HTMLElement>("[data-history-id]")?.dataset.historyId;
    for(const article of historyList.querySelectorAll<HTMLElement>("[data-history-id]")){
      if(article.querySelector("details")?.open)expanded.add(article.dataset.historyId!);
      else expanded.delete(article.dataset.historyId!);
    }
    if(editingId)return;
    historyList.replaceChildren(...entries.filter(item=>!item.archived_at).map(historyCard));
    const archived=entries.filter(item=>item.archived_at);
    archivedHistory.hidden=!archived.length;archivedHistory.querySelector("div")!.replaceChildren(...archived.map(historyCard));
    if(focused)[...historyList.querySelectorAll<HTMLElement>("[data-history-id]")].find(node=>node.dataset.historyId===focused)?.querySelector("summary")?.focus({preventScroll:true});
    if(!entries.some(item=>!item.archived_at))historyList.textContent=historyLoaded?"No hay consultas activas en el historial.":"Cargando historial.";
    more.hidden=!nextPage;more.disabled=historyBusy;
  }
  async function loadHistory(before?:OracleHistoryCursor) {
    const service=api;
    if(!service||historyBusy||!visible)return;
    historyBusy=true;more.disabled=true;
    try{
      const page=await service.history(before);
      if(service!==api)return;
      const firstLoad=!historyLoaded;historyLoaded=true;
      if(before){older=[...older,...page.entries];nextPage=page.next;olderPages++;}
      else {
        const refreshed:OracleHistoryEntry[]=[];
        let cursor=page.next;
        for(let i=0;i<olderPages&&cursor;i++){
          const next=await service.history(cursor);
          if(service!==api)return;
          refreshed.push(...next.entries);cursor=next.next;
        }
        nextPage=cursor;
        if(!firstLoad&&JSON.stringify([recent,older])===JSON.stringify([page.entries,refreshed])){historyNotice.textContent="";return;}
        older=refreshed;
        recent=page.entries;
      }
      historyNotice.textContent="";renderHistory();render();
    }catch(error){if(api===service){historyNotice.textContent=errorText(error);if(!historyLoaded)historyList.textContent="";}}
    finally{historyBusy=false;more.disabled=false;}
  }
  function card(item:OracleRequest) {
    const node=document.createElement("article"), title=document.createElement("strong"), body=document.createElement("p");
    title.textContent=item.requester_label;body.textContent=item.question;body.className="or-question";node.append(title,body);
    if(item.reply_to){const label=document.createElement("small");label.textContent="Consulta de seguimiento";node.append(label);}
    const message=document.createElement("p");message.className="or-status";
    if(item.status==="answered") {
      const output=document.createElement("output");output.textContent=item.answer??"";node.append(output);
      if(item.sources.length) {
        const refs=document.createElement("ul");
        for(const s of item.sources) {const li=document.createElement("li");li.textContent=s.chapterNumber===null?s.title:"Capítulo "+s.chapterNumber+" · "+s.title;refs.append(li);}
        node.append(refs);
      }
    } else if(item.status==="rejected") {
      message.textContent="Consulta rechazada.";node.append(message);
    } else {
      const expired=item.status==="working"&&!!item.claimed_at&&Date.now()-Date.parse(item.claimed_at)>360000;
      if(item.inbox&&state.mine&&(item.status==="pending"||expired)) {
        const toolbar=document.createElement("div");toolbar.className="or-toolbar";
        const acceptButton=document.createElement("button");acceptButton.type="button";acceptButton.className="ns-operation or-primary";acceptButton.innerHTML=nextIcon("check")+"Aceptar y responder";
        const needsNewAuxiliary=!!item.reply_to&&ready&&!followupsReady;
        acceptButton.disabled=!ready||blocked||!!active||needsNewAuxiliary;
        if(needsNewAuxiliary){
          message.setAttribute("role","status");
          message.textContent="Reiniciá el auxiliar de ChatGPT y pegá la URL nueva para responder esta repregunta.";
          node.append(message);
        }
        acceptButton.onclick=()=>void accept(item);toolbar.append(acceptButton);node.append(toolbar);
        if(item.status==="pending"){
          const reject=document.createElement("button");reject.type="button";reject.className="ns-operation or-icon";reject.title="Rechazar consulta";reject.setAttribute("aria-label",reject.title);reject.innerHTML=nextIcon("x");
          reject.onclick=()=>void rejectQuestion(item);toolbar.append(reject);
        }
      } else {
        message.textContent=item.id===runningId?"Consultando…":item.status==="working"?"En consulta.":"Pendiente de aceptación.";
        node.append(message);
      }
    }
    return node;
  }
  function setReplyAvailable(button:HTMLButtonElement){
    button.disabled=!canSubmit();button.title=canSubmit()?"":"Necesitás un canalizador activo para enviar una consulta.";
  }
  function renderConsultAvailability(){
    const enabled=canSubmit();
    consultFields.disabled=!enabled;submit.disabled=!enabled||submitting;
    availability.textContent=enabled?"":channelKnown?"No hay ningún canalizador activo. Podés leer el historial de consultas.":"Comprobando si hay un canalizador…";
    historyList.querySelectorAll<HTMLButtonElement>("[data-history-reply]").forEach(setReplyAvailable);
  }
  function render() {
    renderConsultAvailability();
    get("[data-oracle-channel]").dataset.state=state.active?"active":"off";
    holder.textContent=state.mine?(ready?"Canalizás vos":"Reconectá ChatGPT"):state.active?(state.name??"Otra persona")+" canaliza":"Sin canalizador";
    if(state.waiting)holder.textContent+=" · Relevo pendiente";
    start.querySelector("span")!.textContent=state.active?"Pedir el relevo":"Canalizar";
    get("[data-connect]").hidden=!state.mine;
    start.title=state.active?"Solicitar el turno al canalizador actual":"Canalizar con tu cuenta de ChatGPT";
    start.hidden=state.mine||state.waiting;start.disabled=changing;
    get("[data-channel-name-label]").hidden=state.mine||state.waiting;
    stop.hidden=!state.mine;stop.disabled=changing;
    handoff.hidden=!state.mine||!state.incoming;
    candidate.textContent=state.incoming?state.incoming+" pidió el relevo.":"";
    handoff.querySelectorAll("button").forEach(button=>{button.disabled=changing;});
    inbox.hidden=!state.mine;
    get("[data-finishing]").hidden=state.mine||!active;
    if(!visible)return;
    const incoming=state.mine?rows.filter(item=>item.inbox&&(item.status==="pending"||item.status==="working")):[];
    const closed=state.mine?rows.filter(item=>item.inbox&&(item.status==="answered"||item.status==="rejected")):[];
    get("[data-pending-count]").textContent=incoming.length?incoming.length+" pendientes":"";
    pending.replaceChildren(...incoming.map(card));archive.replaceChildren(...closed.map(card));
    answered.hidden=!closed.length;
    if(!incoming.length)pending.textContent="No hay consultas pendientes.";
  }
  async function sync() {
    const service=api;
    if(!service||loading||changing||(!visible&&!state.mine&&!state.waiting))return;
    loading=true;
    const sequence=generation;
    try {
      const beat=ready&&(state.mine||state.waiting)&&Date.now()-lastBeat>=25000;
      const next=await service.channel(beat?"heartbeat":"status");
      if(api!==service||sequence!==generation)return;
      if(beat)lastBeat=Date.now();
      const stateChanged=!channelKnown||JSON.stringify(state)!==JSON.stringify(next);
      state=next;channelKnown=true;
      if(stateChanged){if(!state.mine)editingId=null;render();renderHistory();}
      if(visible){
        void loadHistory();
        const updated=state.mine?(await service.list()).filter(item=>item.inbox):[];
        if(api!==service||sequence!==generation)return;
        if(stateChanged||JSON.stringify(updated)!==JSON.stringify(rows)){rows=updated;render();}
      }
    }catch(error){if(api===service&&sequence===generation){channelKnown=false;render();if(visible&&!active)show(errorText(error),true);}}
    finally{loading=false;reschedule();if(sequence!==generation)void sync();}
  }
  function reschedule() {
    const run=!!api&&(visible||state.mine||state.waiting);
    if(run&&timer===undefined)timer=window.setInterval(()=>void sync(),6000);
    if(!run&&timer!==undefined){window.clearInterval(timer);timer=undefined;}
  }
  async function channelAction(action:ChannelAction) {
    const service=api, token=state.incomingToken??undefined;
    if(!service||changing)return;
    const label=(channelName.value.trim()||name.value.trim());
    if(action==="start"&&!label){channelName.focus();show("Escribí tu nombre en la mesa.");return;}
    if(action==="start"&&!ready){resumeStart=true;openConnection(true);return;}
    changing=true;++generation;render();
    try {
      const next=await service.channel(action,action==="start"?label:undefined,token);
      if(api!==service)return;
      state=next;channelKnown=true;
      if(action==="start")show(state.mine?"Ahora estás canalizando.":state.waiting?"Pedido de relevo enviado.":"Ya hay otro pedido de relevo. Probá más tarde.");
      if(action==="transfer")show(!state.mine?"Relevo realizado.":"Ese pedido de relevo dejó de estar disponible.");
      if(action==="decline")show("Pedido de relevo rechazado.");
      if(action==="stop")show("Dejaste de canalizar.");
    }catch(error){if(api===service)show(errorText(error));}
    finally{changing=false;render();reschedule();void sync();}
  }
  function appendModeration(body:HTMLElement,item:OracleHistoryEntry,status:OracleRequest["status"]){
    const toolbar=document.createElement("div");toolbar.className="or-toolbar";body.append(toolbar);
    const action=(label:string,run:()=>void)=>{
      const button=document.createElement("button");button.type="button";button.className="ns-operation";button.textContent=label;button.onclick=run;toolbar.append(button);return button;
    };
    if(!item.archived_at&&status==="pending"){
      const acceptButton=action("Aceptar y responder",()=>void accept({id:item.id,question:item.question,inbox:true,reply_to:item.reply_to}));
      acceptButton.disabled=!ready||blocked||!!active||!!item.reply_to&&!followupsReady;
      if(item.reply_to&&ready&&!followupsReady)acceptButton.title="Reiniciá el auxiliar para responder una repregunta.";
      action("Editar",()=>{
        if(editingId)return;
        editingId=item.id;
        const field=document.createElement("textarea");field.maxLength=600;field.value=item.question;field.setAttribute("aria-label","Editar consulta");
        body.insertBefore(field,toolbar);toolbar.replaceChildren();
        action("Guardar",()=>{if(field.value.trim())void moderate(item,"edit",field.value.trim());});
        action("Cancelar",()=>{editingId=null;renderHistory();});field.focus();
      });
    }
    if(!item.archived_at)action("Archivar",()=>void moderate(item,"archive"));
    action("Eliminar",()=>{if(window.confirm("¿Eliminar esta consulta del historial compartido?"))void moderate(item,"delete");});
  }
  async function moderate(item:OracleHistoryEntry,action:"edit"|"archive"|"delete",value?:string){
    const service=api;if(!service?.moderate||!state.mine)return;
    try{
      const ok=await service.moderate(item.id,action,value);
      if(api!==service)return;
      if(!ok){show("No se pudo cambiar la consulta. Revisá su estado o si tiene repreguntas pendientes.");return;}
      editingId=null;
      recent=recent.flatMap(row=>row.id!==item.id?[row]:action==="delete"?[]:[{...row,...(action==="archive"?{archived_at:new Date().toISOString()}:{question:value!})}]);
      older=[];olderPages=0;
      renderHistory();show(action==="edit"?"Consulta editada.":action==="archive"?"Consulta archivada.":"Consulta eliminada del historial.");
    }catch(error){if(api===service)show(errorText(error),true);}
    finally{if(api===service)void sync();}
  }
  async function rejectQuestion(item:OracleRequest) {
    const service=api;
    if(!service||!state.mine||!item.inbox)return;
    try {if(api===service)show(await service.reject(item.id)?"Consulta rechazada.":"La consulta ya no está pendiente.");}
    catch(error){if(api===service)show(errorText(error));}
    finally{void sync();}
  }
  async function accept(item:Pick<OracleRequest,"id"|"question"|"inbox"|"reply_to">) {
    const service=api;
    if(!service||!state.mine||!item.inbox||!ready||active||blocked||item.reply_to&&!followupsReady)return;
    const ctl=new AbortController();
    active=ctl;runningId=item.id;lock(true);render();renderHistory();
    try {
      const completed=await fulfillOracleRequest(service,item,oracleUuid(),async (value,prior)=>{
        ctl.signal.throwIfAborted();
        return consult(value,ctl.signal,round=>show("Consultando · vuelta "+round+" de 5"),prior);
      });
      if(api===service)show(completed?"Respuesta guardada.":"Ya no podés aceptar esa solicitud.");
    } catch(error) {
      if(api===service)show(errorText(error));
    }finally{
      if(active===ctl){active=undefined;runningId=undefined;lock(false);render();renderHistory();void sync();}
    }
  }
  form.addEventListener("submit",async event=>{
    event.preventDefault();
    const service=api,label=name.value.trim(),value=question.value.trim();
    if(!service||!canSubmit()||submitting||!label||!value)return;
    submitting=true;renderConsultAvailability();
    const selectedParent=replyTo;
    try {
      if(selectedParent)await service.ask(label,value,selectedParent.id);else await service.ask(label,value);
      if(api===service){if(question.value.trim()===value)question.value="";if(replyTo===selectedParent)selectReply(null);show("Consulta enviada. Queda pendiente de aceptación.");await sync();}
    }catch(error){if(api===service){
      if(error instanceof OracleNoCanalizerError){state=empty;channelKnown=true;render();void sync();}
      show(errorText(error));
    }}finally{submitting=false;renderConsultAvailability();}
  });
  name.addEventListener("input",()=>{channelName.value=name.value;});
  channelName.addEventListener("input",()=>{name.value=channelName.value;});
  panel.querySelectorAll<HTMLButtonElement>("[data-oracle-view]").forEach(button=>{button.onclick=()=>selectView(button.dataset.oracleView==="channel"?"channel":"consult");});
  get("[data-connect]").addEventListener("click",()=>openConnection(false));
  panel.querySelectorAll<HTMLButtonElement>("[data-channel-action]").forEach(button=>{button.onclick=()=>void channelAction(button.dataset.channelAction as ChannelAction);});
  refresh.addEventListener("click",()=>void sync());
  more.addEventListener("click",()=>{if(nextPage)void loadHistory(nextPage);});
  get("[data-clear-reply]").addEventListener("click",()=>{selectReply(null);question.focus();});
  return {
    connectionSlot:get("[data-connection-slot]"),
    cancelStart(){resumeStart=false;},
    setVisible(value:boolean){if(visible===value)return;visible=value;render();reschedule();if(visible){renderHistory();void sync();}},
    setService(value:CampaignOracle|null){if(api===value)return;active?.abort();++generation;resumeStart=false;selectView("consult");selectReply(null);api=value;rows=[];recent=[];older=[];nextPage=null;historyLoaded=false;olderPages=0;editingId=null;expanded.clear();historyList.replaceChildren();historyNotice.textContent="";state=empty;channelKnown=false;panel.hidden=!api;show("");render();reschedule();void sync();},
    setReady(value:boolean,supportsFollowups=false){
      const nextFollowups=value&&supportsFollowups;
      if(ready===value&&followupsReady===nextFollowups)return;
      ready=value;followupsReady=nextFollowups;if(!ready)active?.abort();render();renderHistory();
      if(ready&&resumeStart){resumeStart=false;if(visible)void channelAction("start");}
    },
    setBlocked(value:boolean){blocked=value;render();renderHistory();},
  };
}
