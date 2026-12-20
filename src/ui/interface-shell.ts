import type { CampaignOracle } from "../infrastructure/remote/supabase-campaign-oracle";
import { interfaceChoice, saveInterfacePreference, type InterfaceVersion, type InterfaceRole, type InterfaceChoice } from "./interface-preference";
import type { SymbiotePreferences } from "./symbiote-preferences";

import type { CampaignLoreReader } from "../application/ports/campaign-lore-reader";
import { mountChatGPTConnection } from "./chatgpt-connection";

interface ShellOptions {
  current: InterfaceVersion;
  preferences: SymbiotePreferences;
  role?: InterfaceRole;
  ready?: boolean;
  beforeChange?: () => Promise<boolean>;
  navigate?: (url: string) => void;
}

/** Lives outside the replaceable view; applying a choice waits for the active view. */
export function mountInterfaceShell(root: HTMLElement, options: ShellOptions): { showRecovery(): void; setContext(role:InterfaceRole,current:InterfaceVersion):void; setReady(ready:boolean):void; setLoreReader(reader: CampaignLoreReader | null):void; setOracleService(service: CampaignOracle | null):void; mountOracle(host:HTMLElement|null):void } {
  let role=options.role??'player',current=options.current,ready=options.ready??true,busy=false,failed=false;
  const controls=document.createElement('aside');controls.className='interface-shell';controls.setAttribute('aria-label','Selección de interfaz');
  controls.innerHTML=`<details><summary></summary><label>Interfaz<select aria-label="Interfaz"><option value="default"></option><option value="classic">Tradicional</option><option value="next">Nueva</option></select></label><p>La elección se guarda en este dispositivo para tu rol. Aplicar ahora guarda los cambios pendientes y recarga la vista.</p><p role="status" aria-live="polite" data-interface-status></p><button type="button" data-interface-apply>Aplicar ahora</button><button type="button" data-interface-recovery>Volver a Tradicional</button></details>`;
  root.before(controls);
  const chatGPT = mountChatGPTConnection(controls.querySelector('details')!);
  const select=controls.querySelector<HTMLSelectElement>('select')!,status=controls.querySelector<HTMLElement>('[data-interface-status]')!,apply=controls.querySelector<HTMLButtonElement>('[data-interface-apply]')!,recovery=controls.querySelector<HTMLButtonElement>('[data-interface-recovery]')!;
  const sync=()=>{controls.querySelector('summary')!.textContent='Interfaz: '+(current==='next'?'Nueva':'Tradicional');select.querySelector('[value="default"]')!.textContent='Predeterminada ('+(role==='gm'?'GM: Nueva':'jugador: Nueva')+')';select.value=interfaceChoice(options.preferences,role);select.disabled=busy;apply.disabled=busy||!ready;recovery.hidden=current==='classic'&&!failed;recovery.disabled=busy;};
  const change=async(recover=false)=>{
    if(busy||!recover&&!ready)return;
    busy=true;let keepChoice=false;const previousInert=root.inert;root.inert=true;const choice:InterfaceChoice=recover?'classic':select.value==='default'?'default':select.value==='next'?'next':'classic';select.disabled=true;apply.disabled=true;recovery.disabled=true;
    try{
      if(!failed&&options.beforeChange&&!await options.beforeChange()){keepChoice=true;status.textContent='Terminá las operaciones pendientes y guardá o descartá los borradores antes de cambiar de interfaz.';return;}
      if(!saveInterfacePreference(options.preferences,choice,role)&&!recover){status.textContent='No se pudo recordar la elección. La interfaz de esta sesión sigue activa.';return;}
      await options.preferences.flush();
      const url=new URL(window.location.href);if(recover)url.searchParams.set('ui','classic');else url.searchParams.delete('ui');
      (options.navigate??(target=>window.location.assign(target)))(url.href);
    }catch(error){status.textContent='No se pudo cambiar la interfaz: '+(error instanceof Error?error.message:String(error));}
    finally{root.inert=previousInert;busy=false;sync();if(keepChoice)select.value=choice;}
  };
  select.addEventListener('change',()=>{status.textContent='Selección preparada. Usá Aplicar ahora para cambiar de interfaz.';});
  apply.addEventListener('click',()=>{void change();});recovery.addEventListener('click',()=>{void change(true);});sync();
  return {
    setLoreReader(reader){chatGPT.setLoreReader(reader);},
    setOracleService(service){chatGPT.setOracleService(service);},
    mountOracle(host){chatGPT.mountOracle(host);},
    setContext(nextRole,nextCurrent){role=nextRole;current=nextCurrent;chatGPT.useOraclePage(current==="next");sync();},
    setReady(value){ready=value;sync();},
    showRecovery(){failed=true;recovery.hidden=false;controls.querySelector('details')!.open=true;status.textContent='No se pudo iniciar la vista. Podés volver a Tradicional; no se repetirán acciones de juego.';},
  };
}
