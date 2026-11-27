import type {CampaignApplication} from '../../application/campaign/campaign-application';
import type {CampaignSnapshot} from '../../application/ports/campaign-repository';
import {CharacterActionDraftSchema,CharacterActionSettingsSchema,type CharacterActionDraft,type CharacterActionV2} from '../../domain/character/character-action-model';
import {SAVE_DEFINITIONS} from '../../domain/character/character-checks';
import {projectActionAttackModifier,projectActionDamageBonus} from '../../domain/character/character-projection';
import {itemIsIdentified} from '../../domain/equipment/equipment-identification';
import {parseDiceExpression} from '../../domain/dice/dice-expression';
import {uiAccentStyle} from '../design-system/theme';
import type {BrowserAppRuntime} from '../browser-app';
import type {NextWorkspaceRequest,NextWorkspaceResult} from './next-workspace-contract';
import {escapeNext as esc} from './next-sheet';
import {nextIcon} from './next-icons';
import {normalizeFilterText} from './next-list-filters';

const categories=[['attack','Ataque'],['action','Acción'],['bonus-action','Adicional'],['reaction','Reacción'],['other','Otra']] as const;
const signed=(value:number)=>`${value>=0?'+':''}${value}`;

/** Character actions only: source equipment rules are read-only, personal settings are shared commands. */
export class NextActionEditor {
  private snapshot:CampaignSnapshot|null=null;
  private request:NextWorkspaceRequest|null=null;
  private selected:string|null=null;
  private query='';
  private limit=40;
  private dirty=false;
  private busy=false;
  private conflict=false;
  private stopped=false;
  private incoming=false;
  private message='';
  private task:Promise<boolean>|null=null;
  private stops:(()=>void)[]=[];
  constructor(private readonly root:HTMLElement,private readonly application:CampaignApplication,private readonly runtime:BrowserAppRuntime){}
  private character(){return this.snapshot?.campaign.characters[this.request?.characterId??''];}
  private actions(){const c=this.character()!;return c.actions.filter(action=>!action.inventoryItemId||c.inventory.some(item=>item.id===action.inventoryItemId&&itemIsIdentified(item)));}
  private action(){return this.actions().find(action=>action.id===this.selected);}
  async open(request:NextWorkspaceRequest):Promise<void>{
    this.request=request;this.snapshot=await this.application.loadCampaign();
    if(!this.character())throw new Error('El personaje ya no está disponible.');
    if(this.stopped)return;
    this.selected=this.actions()[0]?.id??null;this.render();
    this.root.addEventListener('input',this.onInput);this.root.addEventListener('change',this.onInput);
    this.root.addEventListener('click',this.onClick);this.root.addEventListener('submit',this.onSubmit);
    const stop=this.runtime.subscribeCampaignChanges?.(()=>{if(this.busy)this.incoming=true;else void this.refresh();});if(stop)this.stops.push(stop);
    if(this.runtime.storageEventKey!==undefined){const listener=(event:StorageEvent)=>{if(event.key===this.runtime.storageEventKey){if(this.busy)this.incoming=true;else void this.refresh();}};window.addEventListener('storage',listener);this.stops.push(()=>window.removeEventListener('storage',listener));}
  }
  workspaceState():NextWorkspaceResult{return {campaignId:this.snapshot?.campaign.id??null,characterId:this.request?.characterId??null,manual:this.request?.manual??null,armed:this.request?.armed??false,message:this.message};}
  private status(message:string,error=false){this.message=message;const node=this.root.querySelector<HTMLElement>('[data-ae-status]');if(node){node.textContent=message;node.hidden=!message;node.classList.toggle('error',error);node.setAttribute('role',error?'alert':'status');}}
  private sync(){
    const disabled=this.busy||this.conflict||!this.character()||this.character()!.combat.hitPoints.current<=0;
    this.root.querySelector('[data-next-action-editor]')?.setAttribute('aria-busy',String(this.busy));
    this.root.querySelectorAll<HTMLInputElement|HTMLButtonElement|HTMLTextAreaElement|HTMLSelectElement>('[data-ae-write],[data-ae-field],[data-ae-select],[data-ae-new]').forEach(node=>node.disabled=disabled);
    const reload=this.root.querySelector<HTMLElement>('[data-ae-reload]');if(reload)reload.hidden=!this.conflict;
    const dirty=this.root.querySelector('[data-ae-dirty]');if(dirty)dirty.textContent=this.dirty?'Cambios sin guardar':'';
  }
  private render(){
    const active=(this.root.getRootNode() as Document|ShadowRoot).activeElement;
    const queryFocused=active!==null&&active===this.root.querySelector('[data-ae-query]'),cursor=queryFocused?(active as HTMLInputElement).selectionStart:null;
    const c=this.character()!;
    this.root.innerHTML=`<section class="se-editor ae-editor" data-next-action-editor aria-label="Acciones del personaje" style="${uiAccentStyle(c.color,document.documentElement.dataset.v2Theme==='light'?'light':'dark')}">
      <div class="se-heading"><h3>${nextIcon('swords')}Acciones <small>${this.actions().length}</small></h3><button type="button" data-ae-new>${nextIcon('plus')}Nueva acción propia</button></div>
      <label class="ae-search">${nextIcon('search')}<input type="search" data-ae-query aria-label="Buscar acciones" placeholder="Buscar acción…" value="${esc(this.query)}"></label><div data-ae-list></div><button type="button" data-ae-more hidden>Ver más acciones</button>
      <p data-ae-status role="status" hidden></p><button type="button" data-ae-reload hidden>Recargar datos y descartar borrador</button><div data-ae-form></div></section>`;
    this.renderList();this.renderForm();this.status(this.message);this.sync();
    if(queryFocused){const input=this.root.querySelector<HTMLInputElement>('[data-ae-query]')!;input.focus({preventScroll:true});input.setSelectionRange(cursor,cursor);}
  }
  private renderList(){
    const matches=this.actions().filter(action=>normalizeFilterText(action.name).includes(normalizeFilterText(this.query.trim())));
    this.root.querySelector('[data-ae-list]')!.innerHTML=matches.slice(0,this.limit).map(action=>`<button type="button" class="ae-row" data-ae-select="${esc(action.id)}" aria-pressed="${this.selected===action.id}"><strong>${esc(action.name)}</strong><small>${action.inventoryItemId?nextIcon('link')+'Objeto':'Propia'}</small></button>`).join('')||'<p class="se-hint">Sin acciones con estos filtros.</p>';
    this.root.querySelector<HTMLElement>('[data-ae-more]')!.hidden=matches.length<=this.limit;this.sync();
  }
  private renderForm(){
    const action=this.action(),creating=this.selected==='';
    if(!action&&!creating){this.root.querySelector('[data-ae-form]')!.innerHTML='<p class="se-hint">Elegí una acción o añadí una propia.</p>';return;}
    const linked=!!action?.inventoryItemId;
    const value=(key:keyof CharacterActionV2,fallback:string|number='')=>esc(String(action?.[key]??fallback));
    const number=(name:string,label:string)=>`<label>${label}<input data-ae-field name="${name}" type="number" step="1" required value="${value(name as keyof CharacterActionV2,0)}"></label>`;
    this.root.querySelector('[data-ae-form]')!.innerHTML=`<form data-ae-profile class="se-section"><h3>${nextIcon('pencil')}${linked?esc(action!.name):creating?'Nueva acción propia':'Ajustes de la acción'}</h3>
      ${linked?`<p class="se-hint">Origen: ${esc(this.character()!.inventory.find(item=>item.id===action!.inventoryItemId)?.name??'Objeto')}. Sus reglas se consultan desde el objeto.</p><details class="ae-reference"><summary>Regla de la acción ${nextIcon('chevron-down')}</summary><p>${esc(action!.description||'Sin descripción.')}</p><p>${esc(action!.damageExpression)} ${esc(action!.damageType)} · ${esc(action!.reach)}</p></details>`:`<label>Nombre<input data-ae-field name="name" required value="${value('name')}"></label>`}
      <div class="ae-settings"><label>Característica<select data-ae-field name="ability"><option value="">Sin característica</option>${Object.entries(SAVE_DEFINITIONS).map(([key,definition])=>`<option value="${key}" ${action?.ability===key?'selected':''}>${esc(definition.label)}</option>`).join('')}</select></label>
      <label>Modo de tirada<select data-ae-field name="rollMode">${[['normal','Normal'],['advantage','Ventaja'],['disadvantage','Desventaja']].map(([key,label])=>`<option value="${key}" ${action?.rollMode===key?'selected':''}>${label}</option>`).join('')}</select></label>
      ${number('attackBonus','Bono extra de ataque')}${number('damageBonus','Modificador de daño')}<label class="ae-check"><input data-ae-field name="proficient" type="checkbox" ${action?.proficient?'checked':''}>Competencia en ataque</label></div>
      <p class="se-hint">El modificador de daño incluye la característica cuando corresponda.</p><output data-ae-projection></output>
      ${linked?'':`<details class="ae-definition" ${creating?'open':''}><summary>Datos de la acción propia ${nextIcon('chevron-down')}</summary><fieldset class="ae-categories"><legend>Categorías</legend>${categories.map(([key,label])=>`<label class="ae-check"><input data-ae-field type="checkbox" name="categories" value="${key}" ${(action?.categories??['attack','action']).includes(key)?'checked':''}>${label}</label>`).join('')}</fieldset><div class="ae-settings"><label>Activación<input data-ae-field name="activation" value="${value('activation','Acción')}"></label><label>Alcance<input data-ae-field name="reach" value="${value('reach')}"></label><label>Dados de daño<input data-ae-field name="damageExpression" placeholder="Ej.: 1d6" value="${value('damageExpression')}"></label><label>Tipo de daño<input data-ae-field name="damageType" value="${value('damageType')}"></label></div><label>Descripción<textarea data-ae-field name="description">${value('description')}</textarea></label></details>`}
      <footer class="se-save"><span data-ae-dirty></span><div class="ae-buttons">${action&&!linked?`<button type="button" class="ae-remove" data-ae-write data-ae-remove>${nextIcon('x')}Quitar acción propia</button>`:''}<button type="submit" data-ae-write>${nextIcon('check')}Guardar cambios</button></div></footer></form>`;
    this.projection();this.sync();
  }
  private settings(){
    const value=(name:string)=>(this.root.querySelector<HTMLInputElement|HTMLSelectElement>(`[name="${name}"]`)!).value;
    const integer=(name:string)=>{const raw=value(name);if(!raw.trim()||!Number.isInteger(Number(raw)))throw new Error('Completá los bonos con números enteros.');return Number(raw);};
    return CharacterActionSettingsSchema.parse({ability:value('ability')||null,proficient:this.root.querySelector<HTMLInputElement>('[name="proficient"]')!.checked,rollMode:value('rollMode'),attackBonus:integer('attackBonus'),damageBonus:integer('damageBonus')});
  }
  private draft():CharacterActionDraft{
    const action=this.action();
    const raw=(name:string)=>this.root.querySelector<HTMLInputElement|HTMLTextAreaElement>(`[name="${name}"]`)!.value;
    const name=raw('name').trim();if(!name)throw new Error('Escribí un nombre para la acción.');
    const selected=[...this.root.querySelectorAll<HTMLInputElement>('[name="categories"]:checked')].map(input=>input.value);
    if(!selected.length)throw new Error('Elegí al menos una categoría.');
    const damage=raw('damageExpression').trim();
    if(damage)try{damage.split('/').forEach(parseDiceExpression);}catch{throw new Error('Revisá los dados de daño. Por ejemplo: 1d6+2.');}
    return CharacterActionDraftSchema.parse({...action,order:action?.order??this.character()!.actions.length,weaponType:action?.weaponType??'',properties:action?.properties??'',inventoryItemId:null,
      ...this.settings(),name,categories:selected,activation:raw('activation'),reach:raw('reach'),damageExpression:damage,damageType:raw('damageType'),description:raw('description')});
  }
  private projection(){try{const action=this.action(),draft=action?.inventoryItemId?{...action,...this.settings()}:{...this.draft(),id:action?.id??''};
    const attack=projectActionAttackModifier(this.character()!,draft),bonus=projectActionDamageBonus(this.character()!,draft);
    this.root.querySelector('[data-ae-projection]')!.textContent=[draft.categories.includes('attack')?`Ataque ${signed(attack)}`:'',draft.damageExpression?`Daño ${draft.damageExpression}${bonus?signed(bonus):''}`:''].filter(Boolean).join(' · ');
  }catch{/* Preserve incomplete drafts. */}}
  private readonly onInput=(event:Event)=>{const field=event.target as HTMLInputElement;if(field.hasAttribute('data-ae-query')){this.query=field.value;this.limit=40;this.renderList();}else if(field.hasAttribute('data-ae-field')){this.dirty=true;this.sync();this.projection();}};
  private readonly onSubmit=(event:Event)=>{if((event.target as Element).matches('[data-ae-profile]')){event.preventDefault();void this.savePendingChanges();}};
  private readonly onClick=(event:Event)=>{const button=(event.target as Element).closest<HTMLButtonElement>('button');if(!button||button.disabled)return;
    if(button.hasAttribute('data-ae-new'))void this.select('');else if(button.dataset.aeSelect)void this.select(button.dataset.aeSelect);
    else if(button.hasAttribute('data-ae-more')){this.limit+=40;this.renderList();}else if(button.hasAttribute('data-ae-remove'))void this.remove();else if(button.hasAttribute('data-ae-reload'))void this.reloadDraft();};
  private async select(id:string){if(this.busy||!await this.savePendingChanges()||this.stopped)return;this.selected=id;this.renderList();this.renderForm();this.root.querySelector<HTMLElement>('[data-ae-form] input,[data-ae-form] select')?.focus();}
  private command(){const c=this.character()!;return {characterId:c.id,expectedCharacterRevision:c.revision,expectedCampaignChecksum:this.snapshot!.checksum};}
  async savePendingChanges():Promise<boolean>{
    if(this.task)await this.task;if(this.conflict)return false;if(!this.dirty)return true;
    return this.run(async()=>{const action=this.action();
      if(action?.inventoryItemId)this.snapshot=await this.application.setCharacterActionSettings({...this.command(),actionId:action.id,settings:this.settings()});
      else {const existing=new Set(this.character()!.actions.map(action=>action.id));this.snapshot=await this.application.upsertCharacterAction({...this.command(),...(action?{actionId:action.id}:{}),action:this.draft()});if(!action)this.selected=this.character()!.actions.find(action=>!existing.has(action.id))!.id;}
      this.dirty=false;this.status('Acción guardada.');this.renderList();if(!action)this.renderForm();else this.projection();
    });
  }
  private async remove(){if(this.busy||!await this.savePendingChanges()||this.stopped)return;const action=this.action();if(!action||action.inventoryItemId)return;
    await this.run(async()=>{this.snapshot=await this.application.removeCharacterAction({...this.command(),actionId:action.id});this.selected=this.actions()[0]?.id??null;this.status('Acción propia quitada.');this.renderList();this.renderForm();});}
  private async run(action:()=>Promise<void>):Promise<boolean>{if(this.task)return this.task;this.busy=true;this.sync();this.task=(async()=>{try{await action();return true;}catch(error){this.status(error instanceof Error?error.message:String(error),true);this.incoming=true;return false;}finally{if(!this.stopped&&this.incoming){this.incoming=false;await this.refresh();}this.busy=false;this.task=null;if(!this.stopped)this.sync();}})();return this.task;}
  private async refresh(){try{const snapshot=await this.application.loadCampaign();if(this.stopped)return;
    if(!snapshot||snapshot.campaign.id!==this.snapshot?.campaign.id||!snapshot.campaign.characters[this.request!.characterId!]){this.conflict=true;this.status('La campaña o el personaje ya no están disponibles.',true);this.sync();return;}
    const changed=snapshot.campaign.characters[this.request!.characterId!]!.revision!==this.character()!.revision;
    if(changed&&this.dirty){this.conflict=true;this.status('La ficha cambió en otro cliente. Tu borrador se conserva; recargá antes de guardar.',true);this.sync();return;}
    this.snapshot=snapshot;if(changed){if(this.selected&&!this.action())this.selected=this.actions()[0]?.id??null;this.render();}
  }catch{this.status('No se pudo actualizar la ficha. El borrador se conserva.',true);}}
  private async reloadDraft(){if(this.busy)return;try{const snapshot=await this.application.loadCampaign();if(this.stopped)return;if(!snapshot||snapshot.campaign.id!==this.snapshot?.campaign.id||!snapshot.campaign.characters[this.request!.characterId!])throw new Error();this.snapshot=snapshot;this.dirty=false;this.conflict=false;if(!this.action())this.selected=this.actions()[0]?.id??null;this.message='Datos actualizados.';this.render();}catch{this.status('No se pudo recargar la ficha. El borrador se conserva.',true);}}
  stop(){this.stopped=true;this.stops.splice(0).forEach(stop=>stop());this.root.removeEventListener('input',this.onInput);this.root.removeEventListener('change',this.onInput);this.root.removeEventListener('click',this.onClick);this.root.removeEventListener('submit',this.onSubmit);}
}
