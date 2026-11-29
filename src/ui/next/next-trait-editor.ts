import type {CampaignApplication} from '../../application/campaign/campaign-application';
import type {CampaignSnapshot} from '../../application/ports/campaign-repository';
import {CharacterTraitDraftSchema,CharacterTraitGroupDraftSchema} from '../../domain/character/character-content-model';
import {SAVE_DEFINITIONS,SKILL_DEFINITIONS} from '../../domain/character/character-checks';
import type {BrowserAppRuntime} from '../browser-app';
import {uiAccentStyle} from '../design-system/theme';
import {classResource} from './next-resource-controls';
import {normalizeFilterText} from './next-list-filters';
import {escapeNext as esc} from './next-sheet';
import {nextIcon} from './next-icons';
import type {NextWorkspaceRequest,NextWorkspaceResult} from './next-workspace-contract';

const adjustmentCategories=[['attributes','Características'],['skills','Habilidades e iniciativa'],['saves','Salvaciones'],['senses','Percepción e investigación pasivas'],['combatStats','Combate']] as const;
const abilityOptions=Object.entries(SAVE_DEFINITIONS).map(([key,d])=>[key,d.label]as const);
function adjustmentTargets(category:string):readonly (readonly [string,string])[]{
  if(category==='attributes'||category==='saves')return [['all','Todas'],...abilityOptions];
  if(category==='skills')return [['all','Todas'],['Initiative','Iniciativa'],...Object.entries(SKILL_DEFINITIONS).map(([key,d])=>[key,d.label]as const)];
  if(category==='senses')return [['all','Todas'],['PassivePerception','Percepción pasiva'],['PassiveInvestigation','Investigación pasiva'],['PassiveInsight','Perspicacia pasiva']];
  return [['all','Todos'],['AC','Clase de armadura'],['SpellAttack','Ataque con conjuros'],['SpellSaveDC','CD de conjuros'],['SpellAttackandSave','Ataque y CD de conjuros'],['CarryWeightBonus','Capacidad de carga']];
}
function selectOptions(options:readonly (readonly [string,string])[],value:string):string{
  return [...(value&&!options.some(([key])=>key===value)?[[value,`Valor registrado: ${value}`]as const]:[]),...options].map(([key,label])=>`<option value="${esc(key)}" ${key===value?'selected':''}>${esc(label)}</option>`).join('');
}

/** Edits character-owned traits with checked shared commands; class rules remain references. */
export class NextTraitEditor{
  private snapshot:CampaignSnapshot|null=null;
  private request:NextWorkspaceRequest|null=null;
  private groupId='';
  private traitId:string|null=null;
  private mode:'trait'|'group'='trait';
  private query='';
  private dirty=false;
  private busy=false;
  private conflict=false;
  private stopped=false;
  private incoming=false;
  private task:Promise<boolean>|null=null;
  private sequence=0;
  private message='';
  private stops:(()=>void)[]=[];
  constructor(private readonly root:HTMLElement,private readonly application:CampaignApplication,private readonly runtime:BrowserAppRuntime){}
  private character(){return this.snapshot?.campaign.characters[this.request?.characterId??''];}
  private group(){return this.character()?.traits.find(g=>g.id===this.groupId);}
  private trait(){return this.group()?.traits.find(t=>t.id===this.traitId);}
  private linked(){const t=this.trait();return !!t&&!!classResource(this.character()!,t.id);}
  private linkedGroup(){return this.group()?.traits.some(t=>classResource(this.character()!,t.id));}
  async open(request:NextWorkspaceRequest):Promise<void>{
    this.request=request;this.snapshot=await this.application.loadCampaign();if(!this.character())throw new Error('El personaje ya no está disponible.');if(this.stopped)return;
    const group=this.character()!.traits.find(g=>g.traits.some(t=>t.id===request.entityId))??this.character()!.traits[0];
    this.groupId=group?.id??'';this.traitId=request.entityId??group?.traits[0]?.id??null;this.mode=group?'trait':'group';this.render();
    this.root.addEventListener('input',this.onInput);this.root.addEventListener('change',this.onInput);this.root.addEventListener('click',this.onClick);this.root.addEventListener('submit',this.onSubmit);
    const refresh=()=>{if(this.busy)this.incoming=true;else void this.refresh();};
    const stop=this.runtime.subscribeCampaignChanges?.(refresh);if(stop)this.stops.push(stop);
    if(this.runtime.storageEventKey!==undefined){const listener=(event:StorageEvent)=>{if(event.key===this.runtime.storageEventKey)refresh();};window.addEventListener('storage',listener);this.stops.push(()=>window.removeEventListener('storage',listener));}
  }
  workspaceState():NextWorkspaceResult{return {campaignId:this.snapshot?.campaign.id??null,characterId:this.request?.characterId??null,manual:this.request?.manual??null,armed:this.request?.armed??false,message:this.message};}
  private status(text:string,error=false){this.message=text;const node=this.root.querySelector<HTMLElement>('[data-te-status]');if(node){node.textContent=text;node.hidden=!text;node.classList.toggle('error',error);node.setAttribute('role',error?'alert':'status');}}
  private sync(){
    const disabled=this.busy||this.conflict||!this.character()||this.character()!.combat.hitPoints.current<=0;
    this.root.querySelector('[data-next-trait-editor]')?.setAttribute('aria-busy',String(this.busy));
    this.root.querySelectorAll<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement|HTMLButtonElement>('[data-te-write],[data-te-field],[data-te-group],[data-te-select]').forEach(n=>n.disabled=disabled||n.hasAttribute('data-te-reference'));
    const reload=this.root.querySelector<HTMLElement>('[data-te-reload]');if(reload)reload.hidden=!this.conflict;
    const dirty=this.root.querySelector('[data-te-dirty]');if(dirty)dirty.textContent=this.dirty?'Cambios sin guardar':'';
  }
  private render(){
    const c=this.character()!;
    this.root.innerHTML=`<section class="se-editor nt-editor" data-next-trait-editor aria-label="Editar rasgos y recursos" style="${uiAccentStyle(c.color,document.documentElement.dataset.v2Theme==='light'?'light':'dark')}"><div class="se-heading"><h3>${nextIcon('bookmark')}Rasgos y recursos</h3><button type="button" data-te-write data-te-new-group>${nextIcon('plus')}Nuevo grupo</button></div><div class="nt-editor-groups"><label>Grupo<select data-te-group aria-label="Grupo de rasgos">${c.traits.map(g=>`<option value="${esc(g.id)}" ${g.id===this.groupId?'selected':''}>${esc(g.title)}</option>`).join('')}</select></label>${this.group()?'<button type="button" data-te-write data-te-edit-group>Editar grupo</button><button type="button" data-te-write data-te-new>Nuevo rasgo</button>':''}</div><label class="ae-search">${nextIcon('search')}<input type="search" data-te-query aria-label="Buscar rasgos para editar" value="${esc(this.query)}"></label><div data-te-list></div><p data-te-status role="status" hidden></p><button type="button" data-te-reload hidden>Recargar datos y descartar borrador</button><div data-te-form></div></section>`;
    this.renderList();this.renderForm();this.status(this.message,this.conflict);this.sync();
  }
  private renderList(){const query=normalizeFilterText(this.query.trim());this.root.querySelector('[data-te-list]')!.innerHTML=(this.group()?.traits??[]).filter(t=>normalizeFilterText(t.name).includes(query)).map(t=>`<button type="button" class="ae-row" data-te-select="${esc(t.id)}" aria-pressed="${this.mode==='trait'&&t.id===this.traitId}"><strong>${esc(t.name)}</strong><small>${classResource(this.character()!,t.id)?'Clase':t.uses.maximum?`${t.uses.maximum-t.uses.used}/${t.uses.maximum} usos`:'Rasgo'}</small></button>`).join('')||'<p class="se-hint">Sin rasgos en este grupo con esa búsqueda.</p>';this.sync();}
  private renderForm(){
    const group=this.group(),t=this.trait(),linked=this.linked();
    const input=(name:string,label:string,value:string|number,type='text',reference=false)=>`<label>${label}<input data-te-field ${reference?'data-te-reference':''} name="${name}" type="${type}" ${type==='number'?`step="${name==='value'?'any':'1'}"`:''} value="${esc(value)}"></label>`;
    const check=(name:string,label:string,value:boolean)=>`<label class="ae-check"><input data-te-field type="checkbox" name="${name}" ${value?'checked':''}>${label}</label>`;
    if(this.mode==='group'){
      this.root.querySelector('[data-te-form]')!.innerHTML=`<form data-te-profile class="se-section"><h3>${group?'Editar grupo':'Nuevo grupo'}</h3>${input('title','Nombre del grupo',group?.title??'')}${input('order','Orden',group?.order??this.character()!.traits.length,'number')}${check('collapsed','Plegado inicialmente',group?.collapsed??false)}${group&&this.linkedGroup()?'<p class="se-hint">Este grupo contiene rasgos de clase; se conserva su contenido.</p>':''}${this.footer(!!group&&!this.linkedGroup())}</form>`;
    }else if(!t&&this.traitId!==''||!group){this.root.querySelector('[data-te-form]')!.innerHTML='<p class="se-hint">Elegí un rasgo o agregá uno nuevo.</p>';}
    else{
      const adjustment=t?.adjustment;
      this.root.querySelector('[data-te-form]')!.innerHTML=`<form data-te-profile class="se-section"><h3>${linked?'Ajustes personales':t?'Editar rasgo':'Nuevo rasgo'}</h3>${linked?'<p class="se-hint">Rasgo de clase. Las reglas y el contador se gestionan por sus operaciones; podés ajustar el efecto y los modificadores personales.</p>':''}${input('name','Nombre',t?.name??'','text',linked)}<label>Regla completa<textarea data-te-field ${linked?'data-te-reference':''} name="description">${esc(t?.description??'')}</textarea></label><div class="ae-settings">${input('order','Orden',t?.order??group.traits.length,'number')}${input('maximum','Usos máximos',t?.uses.maximum??0,'number',linked)}${input('used','Usos gastados',t?.uses.used??0,'number',linked)}<label>Recuperación<select data-te-field ${linked?'data-te-reference':''} name="reset">${[['none','Sin recuperación por descanso'],['short-rest','Descanso corto o largo'],['long-rest','Descanso largo']].map(([key,label])=>`<option value="${key}" ${(t?.uses.reset??'none')===key?'selected':''}>${label}</option>`).join('')}</select></label></div><p class="se-hint">0 usos máximos indica un rasgo sin contador.</p>${input('effectDescription','Efecto breve',t?.effect.description??'')}${check('effectActive','Efecto activo',t?.effect.active??false)}<details class="ae-definition"><summary>Modificador personal ${nextIcon('chevron-down')}</summary>${check('hasAdjustment','Aplicar un modificador',!!adjustment)}<div class="ae-settings"><label>Modificar<select data-te-field name="category">${selectOptions(adjustmentCategories,adjustment?.category??'skills')}</select></label><label>Objetivo<select data-te-field name="subcategory">${selectOptions(adjustmentTargets(adjustment?.category??'skills'),adjustment?.subcategory??'all')}</select></label><label>Característica asociada<select data-te-field name="ability">${selectOptions([['','Ninguna'],...abilityOptions],adjustment?.ability??'')}</select></label>${input('value','Valor',adjustment?.value??0,'number')}</div>${check('advantage','Ventaja',adjustment?.advantage??false)}${check('disadvantage','Desventaja',adjustment?.disadvantage??false)}${check('applyToDerived','Aplicar a valores derivados',adjustment?.applyToDerived??false)}</details>${this.footer(!!t&&!linked)}</form>`;
    }
    this.sync();
  }
  private footer(remove:boolean){return `<footer class="se-save"><span data-te-dirty></span><div class="ae-buttons">${remove?'<button type="button" class="ae-remove" data-te-write data-te-remove>Quitar</button>':''}<button type="submit" data-te-write>${nextIcon('check')}Guardar cambios</button></div></footer><div data-te-confirm hidden><p>Se quitará ${this.mode==='group'?'el grupo con todos sus rasgos':'este rasgo'} de la ficha.</p><button type="button" data-te-write data-te-confirm-remove>Confirmar eliminación</button><button type="button" data-te-cancel-remove>Conservar</button></div>`;}
  private readonly onInput=(event:Event)=>{const field=event.target as HTMLInputElement;
    if(field.hasAttribute('data-te-query')){this.query=field.value;this.renderList();}
    else if(field.hasAttribute('data-te-group')){if(event.type==='change')void this.select(field.value,null,'trait');}
    else if(field.hasAttribute('data-te-field')){if(field.name==='category'&&event.type==='change'){this.root.querySelector<HTMLSelectElement>('[name="subcategory"]')!.innerHTML=selectOptions(adjustmentTargets(field.value),'all');}this.dirty=true;this.sync();}
  };
  private readonly onSubmit=(event:Event)=>{if((event.target as Element).matches('[data-te-profile]')){event.preventDefault();this.dirty=true;void this.savePendingChanges();}};
  private readonly onClick=(event:Event)=>{const b=(event.target as Element).closest<HTMLButtonElement>('button');if(!b||b.disabled)return;
    if(b.dataset.teSelect)void this.select(this.groupId,b.dataset.teSelect,'trait');
    else if(b.hasAttribute('data-te-new'))void this.select(this.groupId,'','trait');
    else if(b.hasAttribute('data-te-edit-group'))void this.select(this.groupId,null,'group');
    else if(b.hasAttribute('data-te-new-group'))void this.select('',null,'group');
    else if(b.hasAttribute('data-te-reload'))void this.reloadDraft();
    else if(b.hasAttribute('data-te-remove'))this.root.querySelector<HTMLElement>('[data-te-confirm]')!.hidden=false;
    else if(b.hasAttribute('data-te-cancel-remove'))this.root.querySelector<HTMLElement>('[data-te-confirm]')!.hidden=true;
    else if(b.hasAttribute('data-te-confirm-remove'))void this.remove();
  };
  private async select(group:string,trait:string|null,mode:'trait'|'group'){
    if(this.busy||!await this.savePendingChanges()||this.stopped){const select=this.root.querySelector<HTMLSelectElement>('[data-te-group]');if(select)select.value=this.groupId;return;}
    this.groupId=group;this.traitId=trait===null&&mode==='trait'?this.group()?.traits[0]?.id??null:trait;this.mode=mode;this.render();this.root.querySelector<HTMLElement>('[data-te-form] input:not(:disabled)')?.focus({preventScroll:true});
  }
  private command(){const c=this.character()!;return {characterId:c.id,expectedCharacterRevision:c.revision,expectedCampaignChecksum:this.snapshot!.checksum};}
  async savePendingChanges():Promise<boolean>{
    if(this.task)await this.task;if(this.conflict)return false;if(!this.dirty)return true;
    return this.run(async()=>{
      const value=(name:string)=>this.root.querySelector<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>(`[name="${name}"]`)!.value;
      const checked=(name:string)=>this.root.querySelector<HTMLInputElement>(`[name="${name}"]`)!.checked;
      const integer=(name:string)=>{const raw=value(name);if(!raw.trim()||!Number.isSafeInteger(Number(raw))||Number(raw)<0)throw new Error('Orden y usos deben ser enteros no negativos.');return Number(raw);};
      if(this.mode==='group'){
        const title=value('title').trim();if(!title)throw new Error('Escribí un nombre para el grupo.');
        const previous=new Set(this.character()!.traits.map(g=>g.id));
        this.snapshot=await this.application.upsertTraitGroup({...this.command(),...(this.group()?{groupId:this.groupId}:{}),group:CharacterTraitGroupDraftSchema.parse({title,order:integer('order'),collapsed:checked('collapsed')})});
        if(!this.groupId)this.groupId=this.character()!.traits.find(g=>!previous.has(g.id))!.id;
      }else{
        const t=this.trait(),linked=this.linked(),name=linked?t!.name:value('name').trim();if(!name)throw new Error('Escribí un nombre para el rasgo.');
        const maximum=linked?t!.uses.maximum:integer('maximum'),used=linked?t!.uses.used:integer('used');if(used>maximum)throw new Error('Los usos gastados no pueden superar los máximos.');
        const adjustment=checked('hasAdjustment')?{category:value('category'),subcategory:value('subcategory'),ability:value('ability'),value:Number(value('value')),advantage:checked('advantage'),disadvantage:checked('disadvantage'),applyToDerived:checked('applyToDerived')}:null;
        const trait=CharacterTraitDraftSchema.parse({order:integer('order'),name,description:linked?t!.description:value('description'),collapsed:t?.collapsed??false,uses:{maximum,used,reset:linked?t!.uses.reset:value('reset')},effect:{description:value('effectDescription'),active:checked('effectActive')},adjustment});
        const previous=new Set(this.group()!.traits.map(t=>t.id));this.snapshot=await this.application.upsertTrait({...this.command(),groupId:this.groupId,...(t?{traitId:t.id}:{}),trait});
        if(!t)this.traitId=this.group()!.traits.find(t=>!previous.has(t.id))!.id;
      }
      this.dirty=false;this.status(this.mode==='group'?'Grupo guardado.':'Rasgo guardado.');this.render();
    });
  }
  private async remove(){
    if(this.busy||this.conflict||this.stopped||this.mode==='trait'&&this.linked()||this.mode==='group'&&this.linkedGroup())return;
    await this.run(async()=>{if(this.mode==='group'){this.snapshot=await this.application.removeTraitGroup({...this.command(),groupId:this.groupId});this.groupId=this.character()!.traits[0]?.id??'';}
      else if(this.trait())this.snapshot=await this.application.removeTrait({...this.command(),groupId:this.groupId,traitId:this.traitId!});
      this.traitId=this.group()?.traits[0]?.id??null;this.dirty=false;this.mode=this.group()?'trait':'group';this.status('Contenido quitado de la ficha.');this.render();});
  }
  private async run(action:()=>Promise<void>):Promise<boolean>{if(this.task)return this.task;this.busy=true;this.sync();this.task=(async()=>{try{await action();return true;}catch(error){this.status(error instanceof Error?error.message:String(error),true);this.incoming=true;return false;}finally{if(this.incoming&&!this.stopped){this.incoming=false;await this.refresh();}this.busy=false;this.task=null;if(!this.stopped)this.sync();}})();return this.task;}
  private async refresh(){const seq=++this.sequence;try{const snapshot=await this.application.loadCampaign();if(this.stopped||seq!==this.sequence)return;
    const c=snapshot?.campaign.characters[this.request!.characterId!];if(!snapshot||snapshot.campaign.id!==this.snapshot?.campaign.id||!c){this.conflict=true;this.status('La campaña o el personaje ya no están disponibles. Se conserva el borrador.',true);this.sync();return;}
    const changed=c.revision!==this.character()!.revision;if(changed&&this.dirty){this.conflict=true;this.status('La ficha cambió en otro cliente. Tu borrador se conserva; recargá antes de guardar.',true);this.sync();return;}
    this.snapshot=snapshot;if(changed){if(!this.group())this.groupId=c.traits[0]?.id??'';if(!this.trait())this.traitId=this.group()?.traits[0]?.id??null;this.render();}
  }catch{this.status('No se pudo actualizar la ficha. El borrador se conserva.',true);}}
  private async reloadDraft(){if(this.busy)return;try{const snapshot=await this.application.loadCampaign();if(this.stopped)return;if(!snapshot||snapshot.campaign.id!==this.snapshot?.campaign.id||!snapshot.campaign.characters[this.request!.characterId!])throw new Error();this.snapshot=snapshot;this.dirty=false;this.conflict=false;if(!this.group())this.groupId=this.character()!.traits[0]?.id??'';if(!this.trait())this.traitId=this.group()?.traits[0]?.id??null;this.message='Datos actualizados.';this.render();}catch{if(!this.stopped)this.status('No se pudo recargar la ficha. El borrador se conserva.',true);}}
  stop(){this.stopped=true;++this.sequence;this.stops.splice(0).forEach(stop=>stop());this.root.removeEventListener('input',this.onInput);this.root.removeEventListener('change',this.onInput);this.root.removeEventListener('click',this.onClick);this.root.removeEventListener('submit',this.onSubmit);}
}
