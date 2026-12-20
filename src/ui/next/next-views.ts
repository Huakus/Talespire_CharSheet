import "./next.css";
import type { CampaignApplication } from "../../application/campaign/campaign-application";
import type { EncounterApplication } from "../../application/encounter/encounter-application";
import type { BrowserAppRuntime } from "../browser-app";
import type { GmAppRuntime } from "../gm-app";
import { NextApp } from "./next-app";
import {NextSessionHistory} from "./next-session-history";
import type { NextWorkspace, NextSpellUpdate } from "./next-workspace-contract";

function workspace(application:CampaignApplication,runtime:BrowserAppRuntime,gm?:{application:EncounterApplication;runtime:GmAppRuntime}):NextWorkspace {
  let loaded:Promise<NextWorkspace>|null=null,instance:NextWorkspace|null=null,stopped=false;
  const equipmentListeners=new Set<(update:import('./next-equipment-runtime').EquipmentUpdate)=>void>();
  const listeners=new Set<(update:NextSpellUpdate)=>void>();
  const get=()=>loaded??=import('./next-workspace').then(module=>{const view=module.createNextWorkspace(application,runtime,gm);view.subscribeSpellUpdates?.(update=>listeners.forEach(listener=>listener(update)));view.subscribeEquipmentUpdates?.(update=>equipmentListeners.forEach(listener=>listener(update)));view.subscribeSectionUpdates?.(snapshot=>sectionListeners.forEach(listener=>listener(snapshot)));instance=view;if(stopped)view.stop();return view;});
  const sectionListeners=new Set<Parameters<NonNullable<NextWorkspace['subscribeSectionUpdates']>>[0]>();
  return {mountSection:async(host,request)=>{if(!stopped)await (await get()).mountSection?.(host,request);},detachSection:()=>instance?.detachSection?.(),subscribeSectionUpdates(listener){sectionListeners.add(listener);return()=>sectionListeners.delete(listener);},mountCombat:async (host,section)=>{if(!stopped)await (await get()).mountCombat?.(host,section);},detachCombat:()=>instance?.detachCombat?.(),subscribeEquipmentUpdates(listener){equipmentListeners.add(listener);return()=>equipmentListeners.delete(listener);},subscribeSpellUpdates(listener){listeners.add(listener);return()=>listeners.delete(listener);},perform:async(request,command)=>{if(stopped)throw new Error('La interfaz se cerró.');return (await get()).perform(request,command);},open:async (request,anchor)=>{if(stopped)throw new Error('La interfaz se cerró.');return (await get()).open(request,anchor);},savePendingChanges:async()=>loaded?(await loaded).savePendingChanges():true,stop(){stopped=true;sectionListeners.clear();listeners.clear();equipmentListeners.clear();if(instance)instance.stop();else if(loaded)void loaded.then(view=>view.stop()).catch(()=>{});}};
}

export function createPlayer(root: HTMLElement, application: CampaignApplication, runtime: BrowserAppRuntime, mountOracle?: (host:HTMLElement|null)=>void): NextApp {
  const history = new NextSessionHistory(application); application = history.application;
  return new NextApp(root, {
    role: "player", history, loadCampaign: () => application.loadCampaign(),
    pets:{application,runtime},
    ...(mountOracle ? {mountOracle} : {}),
    ...(runtime.listPreferences ? { preferences: runtime.listPreferences } : {}),
    play: { application, diceRoller: runtime.diceRoller },
    workspace:workspace(application,runtime),
    ...(runtime.playerNotes?{playerNotes:runtime.playerNotes}:{}),
    allowArchivedCharacters:runtime.allowArchivedCharacters??false,
    ...(runtime.loadCustomContent?{loadContent:runtime.loadCustomContent}:{}),
    ...(runtime.subscribeCustomContent?{subscribeContent:runtime.subscribeCustomContent}:{}),
    ...(runtime.subscribeCustomContentChanges?{subscribeContentChanges:runtime.subscribeCustomContentChanges}:{}),
    ...(runtime.subscribeCampaignChanges ? { subscribeChanges: listener => runtime.subscribeCampaignChanges!(snapshot => listener(snapshot)) } : {}),
    ...(runtime.storageEventKey !== undefined ? { storageEventKey: runtime.storageEventKey } : {}),
    ...(runtime.subscribeCharacterSummaryRequests && runtime.respondToCharacterSummaryRequest ? {
      connectCharacterQueries: (read, reportError) => runtime.subscribeCharacterSummaryRequests!(request => {
        const character = read();
        if (character) void runtime.respondToCharacterSummaryRequest!(character, request).catch(reportError);
      }),
    } : {}),
  });
}

export function createGm(root: HTMLElement, application: EncounterApplication, runtime: GmAppRuntime,
  reader: CampaignApplication, mountOracle?: (host:HTMLElement|null)=>void): NextApp {
  const history = new NextSessionHistory(reader); reader = history.application;
  const playerRuntime:BrowserAppRuntime={
    storageLabel:'Campaña',diceRoller:runtime.diceRoller,allowArchivedCharacters:true,canManageCharacters:!!runtime.manageCharacter,
    ...(runtime.listPreferences ? { listPreferences: runtime.listPreferences } : {}),
    ...(runtime.subscribeDiceResults?{subscribeDiceResults:runtime.subscribeDiceResults}:{}),
    ...(runtime.subscribeDiceCancellations?{subscribeDiceCancellations:runtime.subscribeDiceCancellations}:{}),
    ...(runtime.selectMiniature?{selectMiniature:runtime.selectMiniature}:{}),
    ...(runtime.subscribeCampaignChanges?{subscribeCampaignChanges:(listener)=>runtime.subscribeCampaignChanges!(()=>{void reader.loadCampaign().then(snapshot=>{if(snapshot)listener(snapshot);});})}:{}),
    ...(runtime.loreReader?{loreReader:runtime.loreReader}:{}),
    ...(runtime.playerNotes?{playerNotes:runtime.playerNotes}:{}),
    ...(runtime.loadGmContent?{loadCustomContent:async()=>{const content=await runtime.loadGmContent!();return {spells:content.spells,equipment:content.equipment,monsters:content.monsters,shops:content.shops};}}:{}),
  };
  return new NextApp(root, {
    role: "gm", history, loadCampaign: () => reader.loadCampaign(),
    pets:{application:reader,runtime:playerRuntime},
    ...(mountOracle ? {mountOracle} : {}),
    ...(runtime.listPreferences ? { preferences: runtime.listPreferences } : {}),
    play: { application: reader, diceRoller: runtime.diceRoller },
    workspace:workspace(reader,playerRuntime,{application,runtime}),
    ...(runtime.playerNotes?{playerNotes:runtime.playerNotes}:{}),
    ...(playerRuntime.loadCustomContent?{loadContent:playerRuntime.loadCustomContent}:{}),
    ...(runtime.subscribeCampaignChanges ? { subscribeChanges: listener => runtime.subscribeCampaignChanges!(() => listener()) } : {}),
  });
}
