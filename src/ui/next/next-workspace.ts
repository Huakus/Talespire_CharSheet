import {NextRestPanel} from './next-rest-panel';
import {NextTraitEditor} from './next-trait-editor';
import traitEditorStyles from './next-trait-editor.css?inline';
import {NextEquipmentEditor} from './next-equipment-editor';
import equipmentEditorStyles from './next-equipment-editor.css?inline';
import {NextEquipmentRuntime,type EquipmentUpdate} from './next-equipment-runtime';
import characterPanelStyles from "./next-character-panel.css?inline";
import type { BrowserApp, BrowserAppRuntime } from "../browser-app";
import type { GmApp, GmAppRuntime } from "../gm-app";
import { NextSpellEditor } from './next-spell-editor';
import spellEditorStyles from './next-spell-editor.css?inline';
import { NextActionEditor } from './next-action-editor';
import actionEditorStyles from './next-action-editor.css?inline';
import type { CampaignApplication } from "../../application/campaign/campaign-application";
import type { EncounterApplication } from "../../application/encounter/encounter-application";
import type { NextWorkspace, NextWorkspaceResult, NextSpellUpdate } from "./next-workspace-contract";

interface HostedView { host:HTMLElement; player?:BrowserApp; gm?:GmApp; editor?:NextSpellEditor|NextActionEditor|NextEquipmentEditor|NextRestPanel|NextTraitEditor; }
let workspaceSequence=0;

/** Nueva panels share commands and form bindings, without mounting the classic character UI.
 * Campaign-wide GM controls remain a separate lazy view. */
export function createNextWorkspace(application:CampaignApplication,runtime:BrowserAppRuntime,gm?:{application:EncounterApplication;runtime:GmAppRuntime}):NextWorkspace {
  const dialog=document.createElement('dialog');dialog.className='next-workspace-dialog';
  const header=document.createElement('header'),title=document.createElement('h2'),close=document.createElement('button');
  const minimize=document.createElement('button'),status=document.createElement('small');
  minimize.type='button';minimize.textContent='Minimizar';minimize.dataset.nextMinimizeWorkspace='true';minimize.setAttribute('aria-expanded','true');
  status.setAttribute('role','status');status.dataset.nextWorkspaceStatus='true';
  title.id='next-workspace-title-'+(++workspaceSequence);dialog.setAttribute('aria-labelledby',title.id);
  close.type='button';close.textContent='Cerrar';close.dataset.nextCloseWorkspace='true';
  const body=document.createElement('div');body.className='next-workspace-body';
  header.append(title,status,minimize,close);dialog.append(header,body);
  minimize.addEventListener('click',()=>{body.hidden=!body.hidden;minimize.textContent=body.hidden?'Expandir':'Minimizar';minimize.setAttribute('aria-expanded',String(!body.hidden));});
  const views=new Map<string,HostedView>();
  const sections=new Map<string,Promise<HostedView>>();
  const sectionListeners=new Set<Parameters<NonNullable<NextWorkspace['subscribeSectionUpdates']>>[0]>();
  let sectionView:HostedView|null=null,sectionFocus:HTMLElement|null=null,sectionSequence=0;
  let gmLoading:Promise<HostedView>|null=null,combatView:HostedView|null=null,combatFocus:HTMLElement|null=null;
  const getGmView=()=>gmLoading??=viewFor(true).catch(error=>{gmLoading=null;throw error;});
  const equipmentListeners=new Set<(update:EquipmentUpdate)=>void>();
  let equipmentRuntime:NextEquipmentRuntime|undefined;
  const equipment=()=>equipmentRuntime??=new NextEquipmentRuntime(trackedApplication,operationalRuntime,update=>equipmentListeners.forEach(listener=>listener(update)));
  const spellListeners=new Set<(update:NextSpellUpdate)=>void>();
  let stopped=false,opening=false,closing=false,active:HostedView|null=null,resolve:((result:NextWorkspaceResult|null)=>void)|null=null;
  const pending=new Set<Promise<HostedView>>();
  const operations=new Set<Promise<unknown>>();
  let latestSnapshot: import('../../application/ports/campaign-repository').CampaignSnapshot | null = null;
  const withSnapshot=<T extends NextWorkspaceResult>(result:T):T=>latestSnapshot?.campaign.id===result.campaignId?{...result,snapshot:latestSnapshot}:result;
  const track=<T>(result:T,publish=false):T=>{
    if(result&&typeof (result as unknown as Promise<unknown>).then==='function'){
      const task=Promise.resolve(result);operations.add(task);
      status.textContent='Procesando… Podés minimizar y seguir consultando la ficha.';
      const settled=()=>{operations.delete(task);if(!operations.size)status.textContent='';};
      void task.then(value=>{
        const candidate=value&&typeof value==='object'&&'snapshot' in value?value.snapshot:value;
        if(candidate&&typeof candidate==='object'&&'campaign' in candidate&&'checksum' in candidate){
          const snapshot=candidate as NonNullable<typeof latestSnapshot>;
          const changed=latestSnapshot?.campaign.id===snapshot.campaign.id&&snapshot.campaign.revision>latestSnapshot.campaign.revision;
          if(!latestSnapshot||snapshot.campaign.id!==latestSnapshot.campaign.id||snapshot.campaign.revision>=latestSnapshot.campaign.revision)latestSnapshot=snapshot;
          if(publish&&changed)sectionListeners.forEach(listener=>listener(snapshot));
        }
        settled();
      },settled);
    }
    return result;
  };
  const tracked=<T extends object>(target:T,include:(key:PropertyKey)=>boolean=()=>true,publish=false):T=>new Proxy(target,{get(owner,key){
    const value=Reflect.get(owner,key,owner) as unknown;
    return typeof value==='function'?((...args:unknown[])=>{const result=Reflect.apply(value,owner,args) as unknown;return include(key)?track(result,publish):result;}):value;
  }});
  const trackedApplication=tracked(application),trackedEncounter=gm?tracked(gm.application):null;
  const mutation=(key:PropertyKey)=>/^(save|delete|execute|sendInitiative|manageCharacter|organizeCharacters)/.test(String(key));
  const operationalRuntime=tracked(runtime,mutation);
  const drain=async()=>{while(operations.size)await Promise.allSettled([...operations]);};
  const state=():NextWorkspaceResult|null=>{const value=active?.editor?.workspaceState()??active?.player?.workspaceState();return value?withSnapshot(value):null;};
  const finish=()=>{const done=resolve,result=state();resolve=null;if(dialog.open)dialog.close();if(dialog.dataset.nextInlineWorkspace!==undefined){delete dialog.dataset.nextInlineWorkspace;document.body.append(dialog);}if(active?.editor){active.editor.stop();active.host.remove();for(const [key,view] of views)if(view===active)views.delete(key);active=null;}done?.(result);};
  const save=async(forInterfaceChange=false)=>{
    if(forInterfaceChange&&[...views].some(([key,view])=>key.startsWith('["section"')&&view.player?.canChangeInterface()===false))return false;
    await drain();if(equipmentRuntime?.pending())return false;
    // Direct rolls also live in cached views, without opening a panel.
    for(const entry of views.values()){
      const view=entry.editor??entry.player??entry.gm;
      if(view&&!await view.savePendingChanges())return false;
      if(forInterfaceChange&&(entry.player?.canChangeInterface()===false||entry.gm?.canChangeInterface()===false))return false;
    }
    await drain();return true;
  };
  const saveAndClose=async()=>{
    if(!resolve||opening||closing)return;
    closing=true;close.disabled=true;
    try{if(await save())finish();}finally{closing=false;close.disabled=false;}
  };
  close.addEventListener('click',()=>{void saveAndClose();});
  dialog.addEventListener('keydown',event=>{if(event.key==='Escape'&&dialog.dataset.nextInlineWorkspace!==undefined){event.preventDefault();void saveAndClose();}});
  dialog.addEventListener('cancel',event=>{event.preventDefault();void saveAndClose();});
  dialog.addEventListener('close',()=>{if(resolve)finish();});
  async function viewFor(gmMode:boolean,editorKind?:'spell'|'action'|'equipment'|'rest'|'trait',sectionKey?:string):Promise<HostedView> {
    const traitEditor=editorKind==='trait',restEditor=editorKind==='rest',spellEditor=editorKind==='spell',actionEditor=editorKind==='action',equipmentEditor=editorKind==='equipment',editing=!!editorKind;
    const key=sectionKey??(editing?editorKind+'-editor':gmMode?'gm':'player'),cached=views.get(key);if(cached)return cached;
    const gmModules=gmMode&&gm?await Promise.all([import('../gm-app'),import('../../styles.css?inline'),import('./next-gm-combat'),import('./next-gm-combat.css?inline'),import('./next-gm-monsters'),import('./next-gm-monsters.css?inline'),import('./next-gm-content'),import('./next-gm-content.css?inline')]):null;
    const playerModules=!gmModules&&!editing?await Promise.all([import('../browser-app'),import('./next-character-panel')]):null;
    const host=document.createElement('div');body.append(host);
    const shadow=host.attachShadow({mode:'open'}),style=document.createElement('style'),root=document.createElement('main');
    style.textContent=traitEditor?traitEditorStyles:equipmentEditor?equipmentEditorStyles:actionEditor?actionEditorStyles:spellEditor?spellEditorStyles:gmModules?gmModules[1].default.replaceAll(':root[data-v2-theme="light"]',':host-context(html[data-v2-theme="light"])').replaceAll(':root',':host')+':host{display:block;min-width:0;color:var(--ui-text);font:14px/1.45 system-ui,sans-serif;}#app{min-height:0;padding:0;}'+(gmModules[3].default+gmModules[5].default+gmModules[7].default).replaceAll('html[data-v2-theme=light] ',':host-context(html[data-v2-theme=light]) '):characterPanelStyles;root.id='app';shadow.append(style,root);
    // The compact sheet owns character-summary responses; do not install a second responder.
    const {subscribeCharacterSummaryRequests:_query,...playerRuntime}=operationalRuntime;
    const sectionRuntime:BrowserAppRuntime={...playerRuntime,...(sectionKey&&playerRuntime.subscribeCampaignChanges?{subscribeCampaignChanges:(_listener)=>playerRuntime.subscribeCampaignChanges!(snapshot=>view.player?.refreshWorkspaceSnapshot(snapshot))}:{})};
    const sectionApplication=sectionKey?tracked(application,()=>true,true):trackedApplication;
    const diceRoller={roll:(request:Parameters<BrowserAppRuntime['diceRoller']['roll']>[0])=>track(runtime.diceRoller.roll(request))};
    const view:HostedView=traitEditor?{host,editor:new NextTraitEditor(root,trackedApplication,playerRuntime)}:restEditor?{host,editor:new NextRestPanel(root,trackedApplication,playerRuntime)}:equipmentEditor?{host,editor:new NextEquipmentEditor(root,trackedApplication,playerRuntime,equipment())}:actionEditor?{host,editor:new NextActionEditor(root,trackedApplication,playerRuntime)}:spellEditor?{host,editor:new NextSpellEditor(root,trackedApplication,playerRuntime)}:gmModules&&gm?{host,gm:new gmModules[0].GmApp(root,trackedEncounter!,{...tracked(gm.runtime,mutation),diceRoller},new gmModules[2].NextGmCombat(),new gmModules[4].NextGmMonsters(gm.runtime.listPreferences),new gmModules[6].NextGmContent(gm.runtime.listPreferences))}:{host,player:new playerModules![0].BrowserApp(root,sectionApplication,{...sectionRuntime,diceRoller,spellExecutionChanged:update=>spellListeners.forEach(listener=>listener(update)),actionExecutionChanged:update=>spellListeners.forEach(listener=>listener(update))},sectionKey?{...playerModules![1].nextCharacterPanel,render:model=>playerModules![1].nextCharacterPanel.render({...model,section:true})}:playerModules![1].nextCharacterPanel)};
    views.set(key,view);
    try{if(!editing)await (view.player??view.gm)!.start();}catch(error){views.delete(key);view.player?.stop();view.gm?.stop();host.remove();throw error;}
    if(stopped){view.player?.stop();view.gm?.stop();view.editor?.stop();host.remove();}
    return view;
  }
  return {
    subscribeSectionUpdates(listener){sectionListeners.add(listener);return()=>sectionListeners.delete(listener);},
    detachSection(){
      ++sectionSequence;
      if(sectionView?.host.isConnected){sectionFocus=sectionView.host.shadowRoot?.activeElement as HTMLElement|null;sectionView.host.remove();}
    },
    async mountSection(anchor,request){
      const sequence=++sectionSequence;
      const key=JSON.stringify(['section',request.campaignId,request.characterId,request.purpose]);
      let loading=sections.get(key);
      if(!loading){
        loading=(async()=>{const view=await viewFor(false,undefined,key);if(!stopped)await view.player!.openWorkspaceContext(request);return view;})();
        sections.set(key,loading);
        void loading.catch(()=>{sections.delete(key);const view=views.get(key);view?.player?.stop();view?.host.remove();views.delete(key);});
      }
      const view=await loading;
      if(stopped||sequence!==sectionSequence||!anchor.isConnected)return;
      if(request.snapshot)view.player!.refreshWorkspaceSnapshot(request.snapshot);
      const focus=sectionView===view?sectionFocus:null;
      sectionView=view;sectionFocus=null;view.host.hidden=false;anchor.replaceChildren(view.host);
      const activeElement=document.activeElement;
      if(focus?.isConnected&&(!activeElement||activeElement===document.body))focus.focus({preventScroll:true});
    },
    detachCombat(){if(combatView?.host.isConnected&&!dialog.contains(combatView.host)){combatFocus=combatView.host.shadowRoot?.activeElement as HTMLElement|null;combatView.host.remove();}},
    async mountCombat(anchor,section='encounter'){
      if(!gm||stopped)return;
      const view=await getGmView();if(stopped||!anchor.isConnected||resolve||opening)return;
      combatView=view;const switched=view.gm!.showSection(section);view.host.hidden=false;anchor.replaceChildren(view.host);
      if(!switched){const notice=document.createElement('p');notice.setAttribute('role','status');notice.textContent='Guardá o descartá el borrador abierto para cambiar de sección.';anchor.prepend(notice);}
      combatFocus?.focus({preventScroll:true});combatFocus=null;
    },
    subscribeEquipmentUpdates(listener){equipmentListeners.add(listener);return()=>equipmentListeners.delete(listener);},
    subscribeSpellUpdates(listener){spellListeners.add(listener);return()=>spellListeners.delete(listener);},
    async perform(request, command) {
      if (stopped || opening || resolve) throw new Error('Terminá la operación abierta antes de iniciar otra.');
      opening = true;
      try {
        if (!dialog.isConnected) document.body.append(dialog);
        if(command.kind==='equipment'){
          if(request.characterId&&[...views.values()].some(view=>view.player?.workspaceHasPendingResolution(request.characterId!)))throw new Error('Terminá el ataque o conjuro pendiente antes de cambiar o usar el objeto.');
          const snapshot=await trackedApplication.loadCampaign();if(!snapshot||!request.characterId||!request.entityId)throw new Error('El objeto ya no está disponible.');
          const message=await equipment().perform(request.characterId,request.entityId,command.command);await drain();
          return withSnapshot({campaignId:snapshot.campaign.id,characterId:request.characterId,manual:request.manual??null,armed:request.armed??false,pending:[],message});
        }
        if(equipmentRuntime?.pending(request.characterId??undefined))throw new Error('Terminá el uso pendiente del objeto antes de iniciar otra resolución.');
        const view = await viewFor(false);
        if (stopped) throw new Error('La interfaz se cerró.');
        await view.player!.openWorkspaceContext(request);
        const result = await view.player!.performWorkspaceCommand(command);
        await drain();
        return withSnapshot(result);
      } finally { opening = false; }
    },
    async open(request, anchor){
      if(stopped)throw new Error('La interfaz se cerró.');
      if(opening||resolve)throw new Error('Terminá la operación abierta antes de iniciar otra.');
      opening=true;
      if(!dialog.isConnected)document.body.append(dialog);
      try{
        if(equipmentRuntime?.pending(request.characterId??undefined)||request.characterId&&[...views.values()].some(view=>view.player?.workspaceHasPendingResolution(request.characterId!)))throw new Error('Terminá la resolución pendiente antes de abrir otra operación.');
        const loading=request.gm?getGmView():viewFor(false,request.purpose==='edit-traits'?'trait':request.purpose==='rest'?'rest':['edit-spells','learn-spells'].includes(request.purpose??'')?'spell':request.purpose==='edit-actions'?'action':request.purpose==='inventory'?'equipment':undefined);pending.add(loading);
        let view:HostedView;try{view=await loading;}finally{pending.delete(loading);}
        if(stopped)return null;
        active=view;
        body.append(view.host);
        if(request.gmSection)view.gm?.showSection(request.gmSection);
        dialog.dataset.workspaceKind=request.gm?'gm':'character';
        for(const entry of views.values())if(body.contains(entry.host))entry.host.hidden=entry!==view;
        if(view.player)await view.player.openWorkspaceContext(request);
        if(view.editor)await view.editor.open(request);
        if(stopped)return null;
        if(await view.player?.performSimpleWorkspaceResource()) { await drain(); return state(); }
        title.textContent=request.title;
        body.hidden=false;minimize.textContent='Minimizar';minimize.setAttribute('aria-expanded','true');
        const result=new Promise<NextWorkspaceResult|null>(done=>{resolve=done;});
        if (anchor) {
          dialog.dataset.nextInlineWorkspace = request.purpose ?? '';
          dialog.dataset.nextWorkspaceCode=[request.purpose,request.entityId].filter(Boolean).join(':');
          anchor.append(dialog); dialog.show();
        } else { delete dialog.dataset.nextInlineWorkspace; document.body.append(dialog); dialog.showModal(); }
        close.focus();view.player?.focusWorkspaceEntity(request.entityId);return result;
      }catch(error){if(active?.editor){active.editor.stop();active.host.remove();for(const [key,view] of views)if(view===active)views.delete(key);active=null;}throw error;}finally{opening=false;}
    },
    savePendingChanges:()=>save(true),
    stop(){
      stopped=true;++sectionSequence;sectionListeners.clear();sections.clear();spellListeners.clear();equipmentListeners.clear();equipmentRuntime?.stop();finish();
      for(const entry of views.values()){entry.player?.stop();entry.gm?.stop();entry.editor?.stop();entry.host.remove();}
      views.clear();dialog.remove();
      // A load that finishes after teardown releases its own subscriptions in viewFor.
      for(const task of pending)void task.catch(()=>{});
    },
  };
}
