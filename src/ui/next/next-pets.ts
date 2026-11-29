import type {CampaignApplication} from '../../application/campaign/campaign-application';
import type {CampaignSnapshot} from '../../application/ports/campaign-repository';
import {normalizeMonsterDefinition,type MonsterDefinition} from '../../domain/monsters/monster-catalog';
import {isPet,petDefinition,petOrigin,petCombatant} from '../../domain/character/pets';
import {renderMonsterDefensesSummary} from '../monster-combat-summary';
import {renderMonsterFeatures,bindMonsterEditor,renderMonsterDefenses} from '../monster-editor';
import {renderMonsterChecksEditor,readMonsterChecksEditor} from '../monster-checks-editor';
import {renderMonsterSpellcastingEditor,readMonsterSpellcastingEditor} from '../monster-spellcasting-editor';
import {resolveMonsterSpell} from '../../domain/monsters/monster-spells';
import {PHB_SPELLS} from '../../domain/character/phb-spells';
import type {BrowserAppRuntime} from '../browser-app';
import {combineRollModes,consumeManualRollMode,toggleManualRollMode,toggleManualRollModeLock,type ManualRollModeState} from '../character-play-controls';
import {createRandomId} from '../../shared/id';
import {nextIcon} from './next-icons';
import {escapeNext as esc,conditionChoices} from './next-sheet';
import {normalizeFilterText} from './next-list-filters';
import type {DiceRollRequest} from '../../application/ports/dice-roller';
import type {TaleSpireResolvedRoll} from '../../infrastructure/talespire/talespire-dice-roller';
import {petChecks,petFeatures,petSpells,petSpellRolls} from './next-pet-sheet';
import {NextTooltips} from './next-tooltips';
import {abilityIcons} from './next-sheet';
import {SAVE_DEFINITIONS,type SaveKey} from '../../domain/character/character-checks';

interface Pending {request:DiceRollRequest;extraId:string;total?:number;}
export class NextPetsPanel{
  private readonly node=document.createElement('section');
  private snapshot:CampaignSnapshot|null=null;
  private selected:string|null=null;
  private editor:{id:string;definition:MonsterDefinition;sourceId:string;sourceName:string}|null=null;
  private dirty=false;private conflict=false;private busy=false;private stopped=false;private message='';private failure=false;
  private catalog:MonsterDefinition[]=[];private catalogError=false;private catalogOpen=false;private query='';private sourceType='';
  private spells=Object.values(PHB_SPELLS);private loaded=false;private loading=false;
  private modes=new Map<string,ManualRollModeState>();private pending=new Map<string,Pending>();
  private task:Promise<boolean>|null=null;private stops:(()=>void)[]=[];private focus:HTMLElement|null=null;
  private reading=new Map<string,{amount:string;condition:string;open:Set<string>}>();
  private views=new Map<string,'sheet'|'actions'|'traits'|'spells'>();
  private spellLevels=new Map<string,number>();
  private tooltips:NextTooltips|null=null;
  constructor(private readonly application:CampaignApplication,private readonly runtime:BrowserAppRuntime,private readonly ownerId:string,private readonly changed:(snapshot:CampaignSnapshot)=>void){
    this.node.className='np-pets';this.node.setAttribute('aria-label','Mascotas');
    this.node.addEventListener('click',this.click);this.node.addEventListener('input',this.input);this.node.addEventListener('change',this.input);this.node.addEventListener('submit',event=>{if((event.target as Element).matches('[data-pet-profile]')){event.preventDefault();event.stopPropagation();this.dirty=true;void this.savePendingChanges();}});
    this.node.addEventListener('keydown',event=>{const button=(event.target as Element).closest<HTMLButtonElement>('[role="tab"]');if(!button||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const buttons=[...this.node.querySelectorAll<HTMLButtonElement>('[role="tab"]')],index=buttons.indexOf(button),next=event.key==='Home'?buttons[0]:event.key==='End'?buttons.at(-1):buttons[(index+(event.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length];void this.action(next!.dataset.petAction!).then(()=>this.node.querySelector<HTMLButtonElement>(`[data-pet-action="${next!.dataset.petAction}"]`)?.focus());});
    const result=this.runtime.subscribeDiceResults?.(r=>void this.resolved(r));if(result)this.stops.push(result);
    const cancel=this.runtime.subscribeDiceCancellations?.(key=>{if(this.pending.delete(key)){this.message='Tirada retirada de la bandeja.';this.render();}});if(cancel)this.stops.push(cancel);
  }
  private detailKey(d:HTMLDetailsElement){return d.dataset.petDetail??d.querySelector('summary')?.textContent??'';}
  private rememberReading(){const id=this.node.querySelector<HTMLElement>('[data-pet-sheet]')?.dataset.petSheet;if(!id)return;const before=this.reading.get(id),present=[...this.node.querySelectorAll<HTMLDetailsElement>('details')],open=new Set(before?.open??[]);for(const d of present){if(d.open)open.add(this.detailKey(d));else open.delete(this.detailKey(d));}this.reading.set(id,{amount:this.node.querySelector<HTMLInputElement>('[data-pet-amount]')?.value??before?.amount??'1',condition:this.node.querySelector<HTMLSelectElement>('[data-pet-condition]')?.value??before?.condition??'',open});}
  beforeParentRender(){if(this.node.isConnected){this.rememberReading();this.focus=this.node.contains(document.activeElement)?document.activeElement as HTMLElement:null;this.node.remove();}}
  mount(host:HTMLElement,snapshot:CampaignSnapshot){
    host.append(this.node);
    if(!this.node.closest('.next-interface')&&!this.tooltips)this.tooltips=new NextTooltips(this.node);
    const previous=this.snapshot,owner=snapshot.campaign.characters[this.ownerId];
    if(!owner){this.conflict=true;this.message='El personaje ya no está disponible. El borrador se conserva.';this.sync();return;}
    if(this.busy){this.focus?.focus({preventScroll:true});this.focus=null;return;}
    if(this.dirty&&previous&&previous.campaign.characters[this.ownerId]?.revision!==owner.revision){this.conflict=true;this.message='La ficha cambió en otro cliente. Tu borrador se conserva; recargá para revisarlo.';this.sync();}
    else if(!this.dirty&&previous?.checksum!==snapshot.checksum){this.snapshot=snapshot;if(this.editor){const pet=owner.extras.find(e=>e.id===this.editor!.id);if(pet)this.editor.definition=petDefinition(this.ownerId,pet);}this.render();}
    else if(!this.snapshot){this.snapshot=snapshot;this.render();}
    this.focus?.focus({preventScroll:true});this.focus=null;if(!this.loaded&&!this.loading)void this.loadCatalog();
  }
  private owner(){return this.snapshot?.campaign.characters[this.ownerId];}
  private pets(){return this.owner()?.extras.filter(isPet)??[];}
  private pet(){return this.pets().find(e=>e.id===this.selected);}
  private command(id=this.selected!){return {characterId:this.ownerId,extraId:id,expectedCampaignChecksum:this.snapshot!.checksum};}
  private async loadCatalog(){this.loading=true;try{const content=await this.runtime.loadCustomContent?.();if(this.stopped)return;this.catalog=content?.monsters??[];this.spells=[...Object.values(PHB_SPELLS),...content?.spells??[]];this.catalogError=false;this.loaded=true;}catch{this.catalogError=true;this.message='No se pudo cargar el bestiario. Podés reintentar sin perder el borrador.';}finally{this.loading=false;if(!this.stopped&&!this.editor)this.render();}}
  private button(action:string,label:string,icon:Parameters<typeof nextIcon>[0]='check',disabled=false,iconOnly=false){return `<button type="button" class="np-pet-button ${iconOnly?'np-pet-icon':''}" data-pet-action="${action}" aria-label="${esc(label)}" title="${esc(label)}" data-next-tip="${esc(label)}" ${disabled?'disabled':''}>${nextIcon(icon)}<span ${iconOnly?'class="np-pet-sr-only"':''}>${label}</span></button>`;}
  private render(){
    if(this.stopped||!this.snapshot)return;
    this.rememberReading();const focused=this.focus??(this.node.contains(document.activeElement)?document.activeElement as HTMLElement:null),focusKey=focused?.dataset.nextFocus;
    const pets=this.pets();if(this.selected&&!this.pet())this.selected=null;if(!this.selected&&!this.editor)this.selected=pets[0]?.id??null;
    this.tooltips?.hide();
    this.node.innerHTML=`<div class="np-pet-heading"><h2 tabindex="-1">${nextIcon('paw-print')}Mascotas <small>${pets.length}</small></h2>${this.button('catalog','Crear mascota','plus',false,true)}</div><p data-pet-message role="status" ${this.message?'':'hidden'}>${esc(this.message)}</p>${this.button('reload','Recargar datos y descartar borrador','refresh-cw')}${this.catalogError?this.button('retry-catalog','Reintentar bestiario','refresh-cw'):''}
      ${this.editor?this.editorMarkup():this.catalogOpen?this.catalogMarkup():this.pet()?this.playMarkup():'<p class="na-empty">Todavía no hay mascotas. Elegí un animal o monstruo para crear la primera.</p>'}`;
    if(this.editor){bindMonsterEditor(this.node.querySelector('[data-pet-profile]'));for(const section of this.node.querySelectorAll<HTMLDetailsElement>('form .gm-monster-section')){section.open=false;const summary=section.querySelector('summary');if(summary){const glyph=section.dataset.featureSection==='traits'?'bookmark':section.dataset.featureSection==='reactions'?'undo-2':section.dataset.featureSection==='legendaryActions'?'star':section.dataset.featureSection==='actions'?'swords':section.classList.contains('gm-monster-checks')?'shield-check':'book-open';summary.insertAdjacentHTML('afterbegin',nextIcon(glyph));summary.insertAdjacentHTML('beforeend',nextIcon('chevron-down'));}}}
    for(const button of this.node.querySelectorAll<HTMLButtonElement>('[data-pet-action^="mode:"]'))button.setAttribute('aria-pressed',String(this.modes.get(this.selected!)?.mode===button.dataset.petAction!.split(':')[1]));
    const reading=this.selected?this.reading.get(this.selected):null;if(reading&&!this.editor){const amount=this.node.querySelector<HTMLInputElement>('[data-pet-amount]'),condition=this.node.querySelector<HTMLSelectElement>('[data-pet-condition]');if(amount)amount.value=reading.amount;if(condition&&reading.condition)condition.value=reading.condition;for(const details of this.node.querySelectorAll<HTMLDetailsElement>('details'))details.open=reading.open.has(this.detailKey(details));}
    this.sync();
    this.tooltips?.afterRender();
    if(focusKey)[...this.node.querySelectorAll<HTMLElement>('[data-next-focus]')].find(n=>n.dataset.nextFocus===focusKey)?.focus({preventScroll:true});
  }
  private catalogMarkup(){
    const filtered=this.catalog.filter(d=>(!this.sourceType||d.type===this.sourceType)&&normalizeFilterText(`${d.name} ${d.type}`).includes(normalizeFilterText(this.query)));
    return `<section class="np-pet-catalog"><div class="na-heading"><h3>Elegir animal o monstruo</h3>${this.button('back','Volver','undo-2')}</div><div class="nc-toolbar"><label class="nc-search">${nextIcon('search')}<input type="search" data-pet-search aria-label="Buscar animal o monstruo" value="${esc(this.query)}" placeholder="Buscar criatura…"></label><label>Tipo<select data-pet-type><option value="">Todos</option>${[...new Set(this.catalog.map(d=>d.type))].sort().map(type=>`<option value="${esc(type)}" ${this.sourceType===type?'selected':''}>${esc(type)}</option>`).join('')}</select></label></div>${this.loading?'<p role="status">Cargando bestiario…</p>':''}<p class="next-meta">${filtered.length} resultados · se muestran hasta 40; afiná la búsqueda.</p><div class="np-pet-list">${filtered.slice(0,40).map(d=>`<button type="button" data-pet-base="${esc(d.id)}"><strong>${esc(d.name)}</strong><small>${esc(d.type)} · CA ${d.armorClass} · ${d.hitPoints} PG · VD ${esc(d.challenge)}</small></button>`).join('')}</div>${this.button('blank','Crear criatura propia','pencil')}</section>`;
  }
  private editorMarkup(){
    const e=this.editor!,d=e.definition;
    const input=(name:string,label:string,value:string|number,type='text',glyph?:Parameters<typeof nextIcon>[0])=>`<label>${glyph?nextIcon(glyph):''}<span>${label}</span><input name="${name}" aria-label="${label}" type="${type}" ${type==='number'?'step="1"':''} value="${esc(value)}"></label>`;
    const section=(key:string,label:string,glyph:Parameters<typeof nextIcon>[0],body:string,open=false)=>`<details class="np-pet-editor-section" data-pet-detail="edit:${key}" ${open?'open':''}><summary>${nextIcon(glyph)}<span>${label}</span>${nextIcon('chevron-down')}</summary><div class="np-pet-detail-body">${body}</div></details>`;
    return `<form data-pet-profile><div class="np-pet-editor-heading"><span class="np-pet-origin">${esc(e.sourceName||'Criatura propia')}</span>${this.button('back','Volver a mascotas','undo-2',false,true)}</div>${input('name','Nombre de la mascota',d.name)}
      ${section('combat','Combate','swords',`<div class="np-pet-editor-grid">${input('ac','CA',d.armorClass,'number','shirt')}${input('maximum','PG máximos',d.hitPoints,'number','heart')}${input('initiative','Iniciativa',d.initiativeModifier,'number','dices')}</div><label class="np-pet-check"><input name="initiativeAdvantage" type="checkbox" ${d.initiativeAdvantage?'checked':''}>Ventaja propia en iniciativa</label>`,true)}
      ${section('abilities','Características','dumbbell',`<div class="np-pet-edit-abilities">${(Object.keys(SAVE_DEFINITIONS)as SaveKey[]).map((key,i)=>`<label data-ability="${key}" title="Puntuación de ${SAVE_DEFINITIONS[key].label}"><span>${nextIcon(abilityIcons[key])}<span class="np-pet-sr-only">${SAVE_DEFINITIONS[key].label}</span></span><input name="ability-${['Str','Dex','Con','Int','Wis','Cha'][i]}" aria-label="Puntuación de ${SAVE_DEFINITIONS[key].label}" type="number" min="1" max="30" step="1" value="${esc(d.abilities[['Str','Dex','Con','Int','Wis','Cha'][i]!]??'')}"></label>`).join('')}</div>`,true)}
      ${section('identity','Identidad y movimiento','paw-print',`<div class="np-pet-editor-grid">${input('type','Tipo',d.type)}${input('size','Tamaño',d.size??'')}${input('alignment','Alineamiento',d.alignment??'')}</div>${input('speed','Velocidades (separadas por punto y coma)',d.speed.join('; '),'text','footprints')}`)}
      ${renderMonsterChecksEditor(d)}${renderMonsterFeatures(d)}${renderMonsterDefenses(d,conditionChoices.map(c=>({value:c.key,label:c.label})))}
      ${section('magic','Sentidos, idiomas y magia','sparkles',`${input('senses','Sentidos (separados por punto y coma)',d.senses.join('; '))}${input('languages','Idiomas (separados por punto y coma)',d.languages.join('; '))}<label>Conjuros (un nombre por línea)<textarea name="spells">${esc(d.spells.join('\n'))}</textarea></label>${renderMonsterSpellcastingEditor(d)}`)}
      <footer><span data-pet-dirty>${this.dirty?'Cambios sin guardar':''}</span><button type="submit">${nextIcon('check')}Guardar mascota</button></footer></form>`;
  }
  private playMarkup(){
    const p=this.pet()!,d=petDefinition(this.ownerId,p),linked=petCombatant(this.snapshot!.campaign,this.command()),mode=this.modes.get(p.id),mini=petOrigin(p).miniature;
    const active=!!linked&&this.snapshot!.campaign.encounters[linked.encounterId]?.activeCombatantId===linked.combatant.id;
    const tab=this.views.get(p.id)??'sheet',view=tab==='spells'&&!d.spells.length?'sheet':tab;
    const title={sheet:'Ficha',actions:'Acciones',traits:'Rasgos',spells:'Magia'}[view];
    const tabs=[['sheet','Ficha','paw-print'],['actions','Acciones','swords'],['traits','Rasgos','bookmark'],...(d.spells.length?[['spells','Magia','sparkles']]:[])]as const;
    const percent=p.hitPoints.maximum?Math.max(0,Math.min(100,p.hitPoints.current/p.hitPoints.maximum*100)):0;
    const help=(value:string)=>`aria-label="${esc(value)}" title="${esc(value)}" data-next-tip="${esc(value)}"`;
    const body=view==='sheet'?petChecks(d)+`<details data-pet-detail="defenses"><summary>${nextIcon('shield-check')}Defensas${nextIcon('chevron-down')}</summary><div class="np-pet-detail-body">${renderMonsterDefensesSummary(d)||'<p>Sin defensas registradas.</p>'}</div></details>`
      :view==='actions'?(petFeatures(d,'actions','Acciones')+petFeatures(d,'reactions','Reacciones')+petFeatures(d,'legendaryActions','Acciones legendarias')||`<p class="na-empty">Sin acciones registradas.</p>${this.button('edit','Agregar acciones','plus')}`)
      :view==='traits'?(petFeatures(d,'traits','Rasgos')||`<p class="na-empty">Sin rasgos registrados.</p>${this.button('edit','Agregar rasgos','plus')}`)
      :petSpells(d,this.spells,name=>this.spellLevels.get(p.id+':'+name));
    return `<section class="np-pet-sheet" data-pet-sheet="${esc(p.id)}">
      <header class="np-pet-identity"><label><span class="np-pet-sr-only">Mascota seleccionada</span><select data-pet-select aria-label="Mascota seleccionada">${this.pets().map(pet=>`<option value="${esc(pet.id)}" ${pet.id===p.id?'selected':''}>${esc(pet.name)}</option>`).join('')}</select></label>${this.button('edit','Editar mascota','pencil',false,true)}
      <details class="np-pet-management" data-pet-detail="management"><summary ${help('Gestión de la mascota')}>${nextIcon('ellipsis')}</summary><div class="np-pet-management-body"><h3>Combate y miniatura</h3>${this.button(linked?'withdraw':'deploy',linked?'Retirar del combate':'Integrar al combate','swords',!!linked&&!!linked.combatant.taleSpireCreatureId)}${this.button(mini?'unlink':'link',mini?'Desvincular miniatura':'Vincular miniatura','link',!mini&&!this.runtime.selectMiniature)}${linked&&mini?'<p>Desvinculá la miniatura para retirar la mascota del combate.</p>':''}${mini?`<p>Miniatura: ${esc(mini.displayName)}. El orden nativo se administra en TaleSpire.</p>`:!this.runtime.selectMiniature?'<p>La vinculación con miniaturas está disponible dentro de TaleSpire.</p>':''}<details><summary>Eliminar mascota</summary><p>Se quitará del personaje. Retirala primero del combate.</p>${this.button('remove','Confirmar eliminación','x',!!linked)}</details></div></details></header>
      <div class="np-pet-context"><span ${help('Origen: '+petOrigin(p).sourceName+' · '+d.type)}>${esc(petOrigin(p).sourceName)}</span><span class="np-pet-status ${active?'active':''}">${linked?nextIcon('swords')+`<span>${active?'En turno':'En combate'}</span>`:''}${linked?.combatant.initiative!==null&&linked?.combatant.initiative!==undefined?`<span tabindex="0" ${help('Iniciativa registrada: '+linked.combatant.initiative)}>${nextIcon('dices')}${linked.combatant.initiative}</span>`:''}</span>${!linked?this.button('deploy','Integrar al combate','swords'):''}</div>
      <div class="np-pet-vitals"><details class="np-pet-hp" data-pet-detail="health"><summary class="np-pet-vital" ${help(`Puntos de golpe: ${p.hitPoints.current} de ${p.hitPoints.maximum}${p.hitPoints.temporary?' + '+p.hitPoints.temporary+' temporales':''}. Gestionar PG`)} style="--pet-health:${percent}%"><span>${nextIcon('heart')}PG</span><strong>${p.hitPoints.current}<small>/${p.hitPoints.maximum}</small>${p.hitPoints.temporary?`<small> +${p.hitPoints.temporary}</small>`:''}</strong><span class="np-pet-hp-meter" aria-hidden="true"></span></summary><div class="np-pet-health"><label><span class="np-pet-sr-only">Cantidad de puntos de golpe</span><input data-pet-amount aria-label="Cantidad de puntos de golpe" type="number" min="1" step="1" value="1"></label>${this.button('damage','Aplicar daño','swords',false,true)}${this.button('heal','Curar','heart-pulse',false,true)}${this.button('temporary','Otorgar PG temporales','heart',false,true)}<small>Aplicá el daño ya ajustado según sus defensas.</small></div></details>
      <span class="np-pet-vital" tabindex="0" ${help('Clase de armadura: '+d.armorClass)}><span>${nextIcon('shirt')}CA</span><strong>${d.armorClass}</strong></span>
      <button type="button" class="np-pet-vital" data-pet-action="initiative" ${help('Tirar iniciativa: '+(d.initiativeModifier>=0?'+':'')+d.initiativeModifier)} ${p.hitPoints.current<=0?'disabled':''}><span>${nextIcon('dices')}INIC</span><strong>${d.initiativeModifier>=0?'+':''}${d.initiativeModifier}</strong></button>
      <span class="np-pet-vital np-pet-speed" tabindex="0" ${help('Velocidad: '+(d.speed.join(' · ')||'sin dato'))}><span>${nextIcon('footprints')}VEL</span><strong>${esc(d.speed.join(' · ')||'—')}</strong></span></div>
      <div class="np-pet-control-strip"><div class="np-pet-modes" role="group" aria-label="Ventaja y desventaja para tiradas d20">${(['advantage','disadvantage']as const).map(m=>`<div data-roll-mode="${m}">${this.button('mode:'+m,m==='advantage'?'Ventaja':'Desventaja','dices',p.hitPoints.current<=0)}${this.button('lock:'+m,(mode?.mode===m&&mode.locked?'Desbloquear ':'Fijar ')+(m==='advantage'?'ventaja':'desventaja'),mode?.mode===m&&mode.locked?'lock':'lock-open',mode?.mode!==m||p.hitPoints.current<=0,true)}</div>`).join('')}</div>
      <div class="np-pet-conditions" aria-label="Condiciones de la mascota">${p.conditions.map(c=>{const known=conditionChoices.find(choice=>choice.key===c.key);return `<span class="np-pet-condition" tabindex="0" ${help(c.label)}>${nextIcon(known?.icon??'circle-help')}${known?'':`<small>${esc(c.label)}</small>`}<button type="button" data-pet-remove-condition="${esc(c.id)}" aria-label="Quitar ${esc(c.label)}">${nextIcon('x')}</button></span>`;}).join('')}<details data-pet-detail="condition-picker"><summary ${help('Agregar condición')}>${nextIcon('plus')}</summary><div class="np-pet-condition-picker"><label><span class="np-pet-sr-only">Condición de la mascota</span><select data-pet-condition aria-label="Condición de la mascota">${conditionChoices.map(c=>`<option value="${c.key}">${esc(c.label)}</option>`).join('')}</select></label>${this.button('condition','Agregar condición','check',false,true)}</div></details></div></div>
      ${this.pending.size?`<div class="np-pet-pending" role="status">${nextIcon('history')}<span>${this.pending.size} tirada(s) pendiente(s)</span>${[...this.pending.values()].some(p=>p.total!==undefined)?this.button('retry-result','Reintentar registrar resultado','check'):''}</div>`:''}
      <nav class="np-pet-tabs" role="tablist" aria-label="Secciones de la mascota">${tabs.map(([key,label,icon])=>`<button type="button" role="tab" data-pet-action="tab:${key}" aria-selected="${view===key}" tabindex="${view===key?'0':'-1'}">${nextIcon(icon as Parameters<typeof nextIcon>[0])}<span>${label}</span></button>`).join('')}</nav><div class="np-pet-content" role="tabpanel" aria-label="${title}">${body}</div>
    </section>`;
  }
  private sync(){
    for(const [index,field]of [...this.node.querySelectorAll<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>('input,select,textarea')].entries())field.dataset.nextFocus=`pet:${this.ownerId}:${this.editor?.id??this.selected}:${field.name||field.getAttribute('data-feature-part')||'field'}:${index}`;
    const disabled=this.busy||this.conflict;this.node.setAttribute('aria-busy',String(this.busy));
    for(const control of this.node.querySelectorAll<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement|HTMLButtonElement>('input,select,textarea,button')){if(!control.hasAttribute('data-pet-original-disabled'))control.dataset.petOriginalDisabled=String(control.disabled);control.disabled=control.dataset.petOriginalDisabled==='true'||disabled&&!control.matches('[data-pet-action="reload"]');}
    if(this.pet()?.hitPoints.current===0)for(const b of this.node.querySelectorAll<HTMLButtonElement>('.gm-roll'))b.disabled=true;
    if([...this.pending.values()].some(p=>p.extraId===this.selected))for(const b of this.node.querySelectorAll<HTMLButtonElement>('[data-pet-action]'))if(['edit','link','unlink','withdraw','remove'].includes(b.dataset.petAction!))b.disabled=true;
    const message=this.node.querySelector<HTMLElement>('[data-pet-message]');if(message){message.textContent=this.message;message.hidden=!this.message;message.setAttribute('role',this.conflict||this.failure?'alert':'status');}
    const dirty=this.node.querySelector('[data-pet-dirty]');if(dirty)dirty.textContent=this.dirty?'Cambios sin guardar':'';
    const reload=this.node.querySelector<HTMLElement>('[data-pet-action="reload"]');if(reload)reload.hidden=!this.conflict;
  }
  private readonly input=(event:Event)=>{const field=event.target as HTMLInputElement;
    if(field.hasAttribute('data-pet-select')){this.selected=field.value;this.message='';this.render();this.node.querySelector<HTMLSelectElement>('[data-pet-select]')?.focus({preventScroll:true});return;}
    if(field.hasAttribute('data-monster-spell-level')){const card=field.closest<HTMLElement>('[data-monster-spell]'),pet=this.pet();if(card&&pet){const resolved=resolveMonsterSpell(card.dataset.monsterSpell!,this.spells);if(resolved){this.spellLevels.set(pet.id+':'+card.dataset.monsterSpell,Number(field.value));card.querySelector('[data-monster-spell-output]')!.innerHTML=petSpellRolls(petDefinition(this.ownerId,pet),resolved.definition,resolved.key,Number(field.value));this.sync();}}return;}
    if(field.hasAttribute('data-pet-search')){const cursor=field.selectionStart;this.query=field.value;this.render();const replacement=this.node.querySelector<HTMLInputElement>('[data-pet-search]');replacement?.focus();replacement?.setSelectionRange(cursor,cursor);}
    else if(field.hasAttribute('data-pet-type')){this.sourceType=field.value;this.render();}
    else if(field.closest('[data-pet-profile]')){this.dirty=true;this.sync();}
  };
  private readonly click=(event:Event)=>{const b=(event.target as Element).closest<HTMLButtonElement>('button');if(!b||b.disabled||this.busy)return;
    if(b.dataset.petSelect){this.selected=b.dataset.petSelect;this.message='';this.render();return;}
    if(b.dataset.petBase){const base=this.catalog.find(d=>d.id===b.dataset.petBase);if(base)void this.startEditor(base);return;}
    if(b.dataset.petRemoveCondition){void this.run(()=>this.application.pets.act({...this.command(),action:{kind:'remove-condition',conditionId:b.dataset.petRemoveCondition!}}));return;}
    if(b.classList.contains('gm-roll')){void this.roll(b.dataset.rollExpression!,b.dataset.rollName??this.pet()!.name);return;}
    const action=b.dataset.petAction;if(action)void this.action(action);
    else if(b.dataset.action==='edit-encounter-monster')void this.action('edit');
  };
  private async startEditor(base:MonsterDefinition,existing=false){if(!await this.savePendingChanges())return;const pet=existing?this.pet():null;this.editor={id:pet?.id??await createRandomId('ext'),definition:structuredClone(base),sourceId:pet?petOrigin(pet).sourceId:base.id,sourceName:pet?petOrigin(pet).sourceName:base.name};this.dirty=false;this.catalogOpen=false;this.message='';this.render();this.node.querySelector<HTMLInputElement>('[name="name"]')?.focus();}
  private async action(action:string){
    if(action.startsWith('tab:')){const tab=action.slice(4);if(['sheet','actions','traits','spells'].includes(tab)){this.views.set(this.selected!,tab as 'sheet'|'actions'|'traits'|'spells');this.render();}return;}
    if(action==='retry-catalog'){this.loaded=false;await this.loadCatalog();return;}
    if(action==='reload'){const current=await this.application.loadCampaign();if(current?.campaign.id!==this.snapshot?.campaign.id){this.message='La campaña cambió. El borrador se conserva.';this.sync();return;}this.snapshot=current;this.editor=null;this.dirty=false;this.conflict=false;this.render();return;}
    if(action==='back'||action==='catalog'){if(!await this.savePendingChanges())return;this.editor=null;this.catalogOpen=action==='catalog';this.render();return;}
    if(action==='blank'){await this.startEditor(normalizeMonsterDefinition({name:'Nueva mascota',armorClass:10,hitPoints:1,abilities:{Str:10,Dex:10,Con:10,Int:10,Wis:10,Cha:10}}));return;}
    if(action==='edit'){if(this.pet())await this.startEditor(petDefinition(this.ownerId,this.pet()!),true);return;}
    if(action.startsWith('mode:')||action.startsWith('lock:')){const [kind,mode]=action.split(':');if(mode!=='advantage'&&mode!=='disadvantage')return;const current=this.modes.get(this.selected!)??null,next=kind==='mode'?toggleManualRollMode(current,mode):toggleManualRollModeLock(current,mode);if(next)this.modes.set(this.selected!,next);else this.modes.delete(this.selected!);this.render();return;}
    if(action==='initiative'){await this.roll(`1d20${petDefinition(this.ownerId,this.pet()!).initiativeModifier>=0?'+':''}${petDefinition(this.ownerId,this.pet()!).initiativeModifier}`,this.pet()!.name+' · Iniciativa',true);return;}
    if(action==='retry-result'){for(const [key,pending]of this.pending)if(pending.total!==undefined)await this.commitResult(key,pending);return;}
    await this.run(async()=>{
      if(action==='deploy')return this.application.pets.deploy(this.command());if(action==='withdraw')return this.application.pets.withdraw(this.command());
      if(action==='remove'){const saved=await this.application.pets.remove(this.command());this.selected=null;return saved;}
      if(action==='link'||action==='unlink'){const miniature=action==='link'?await this.runtime.selectMiniature!():null;return this.application.pets.bindMiniature({...this.command(),miniature});}
      if(action==='condition'){const key=this.node.querySelector<HTMLSelectElement>('[data-pet-condition]')!.value,choice=conditionChoices.find(c=>c.key===key)!;return this.application.pets.act({...this.command(),action:{kind:'add-condition',key,label:choice.label}});}
      if(action==='damage'||action==='heal'||action==='temporary'){const amount=Number(this.node.querySelector<HTMLInputElement>('[data-pet-amount]')!.value);if(!Number.isSafeInteger(amount)||amount<1)throw new Error('Ingresá una cantidad entera positiva.');return this.application.pets.act({...this.command(),action:{kind:action,amount}});}
      throw new Error('Operación no disponible.');
    });
  }
  async savePendingChanges():Promise<boolean>{
    if(this.task)await this.task;if(this.busy||this.conflict||this.pending.size){if(this.pending.size){this.message='Terminá las tiradas de la mascota antes de cambiar o recargar la interfaz.';this.sync();}return false;}if(!this.dirty)return true;
    const form=this.node.querySelector<HTMLFormElement>('[data-pet-profile]')!,data=new FormData(form);
    return this.run(async()=>{
      const e=this.editor!,d=structuredClone(e.definition);
      const value=(name:string)=>String(data.get(name)??''),integer=(name:string)=>{const raw=value(name);if(!raw.trim()||!Number.isSafeInteger(Number(raw)))throw new Error('Completá los valores numéricos con enteros.');return Number(raw);};
      d.name=value('name').trim();d.type=value('type');d.size=value('size');d.alignment=value('alignment');d.armorClass=integer('ac');d.hitPoints=integer('maximum');d.initiativeModifier=integer('initiative');d.initiativeAdvantage=data.has('initiativeAdvantage');d.speed=value('speed').split(/[;\n]/).map(s=>s.trim()).filter(Boolean);
      for(const key of ['Str','Dex','Con','Int','Wis','Cha'])d.abilities[key]=integer('ability-'+key);
      for(const section of ['traits','actions','reactions','legendaryActions']as const){const rows=[...form.querySelectorAll<HTMLElement>(`[data-feature-section="${section}"] .gm-monster-feature-row`)];d[section]=rows.map(row=>({name:row.querySelector<HTMLInputElement>('[data-feature-part="name"]')!.value,content:row.querySelector<HTMLTextAreaElement>('[data-feature-part="content"]')!.value,usage:row.querySelector<HTMLInputElement>('[data-feature-part="usage"]')!.value}));}
      d.saves=readMonsterChecksEditor(data,'saves');d.skills=readMonsterChecksEditor(data,'skills');d.senses=value('senses').split(';').map(s=>s.trim()).filter(Boolean);d.languages=value('languages').split(';').map(s=>s.trim()).filter(Boolean);d.spells=value('spells').split('\n').map(s=>s.trim()).filter(Boolean);const casting=readMonsterSpellcastingEditor(data,d);if(casting)d.spellcasting=casting;else delete d.spellcasting;
      for(const [field,key]of [['vulnerabilities','damageVulnerabilities'],['resistances','damageResistances'],['immunities','damageImmunities'],['conditionImmunities','conditionImmunities']]as const)d[key]=data.getAll(field).map(String);
      const saved=await this.application.pets.save({...this.command(e.id),expectedCharacterRevision:this.owner()!.revision,definition:d,sourceId:e.sourceId,sourceName:e.sourceName});this.selected=e.id;this.dirty=false;this.editor=null;return saved;
    });
  }
  private async run(action:()=>Promise<CampaignSnapshot>):Promise<boolean>{if(this.task)return this.task;this.busy=true;this.sync();this.task=(async()=>{try{const saved=await action();if(!this.stopped){this.snapshot=saved;this.message='Cambios guardados.';this.failure=false;this.changed(saved);}return true;}catch(error){if(!this.stopped){this.failure=true;this.message=error instanceof Error?error.message:String(error);const current=await this.application.loadCampaign().catch(()=>null);if(current&&current.campaign.id===this.snapshot?.campaign.id){if(this.dirty&&current.campaign.characters[this.ownerId]?.revision!==this.owner()?.revision)this.conflict=true;else if(!this.dirty)this.snapshot=current;}}return false;}finally{this.busy=false;this.task=null;if(!this.stopped){if(this.editor)this.sync();else this.render();}}})();return this.task;}
  private async roll(expression:string,name:string,initiative=false){
    const pet=this.pet();if(!pet||pet.hitPoints.current<=0||this.busy||this.conflict)return;const linked=petCombatant(this.snapshot!.campaign,this.command()),id=pet.id,manual=this.modes.get(id)??null,key=crypto.randomUUID(),d=petDefinition(this.ownerId,pet);
    const d20=/d20\b/i.test(expression);
    const request:DiceRollRequest={name,expressions:[expression],correlationId:key,mode:d20?combineRollModes(manual?.mode??'normal',initiative&&d.initiativeAdvantage?'advantage':'normal'):'normal',...(initiative&&linked?{purpose:'initiative',combatantId:linked.combatant.id,encounterId:linked.encounterId,initiativeEpoch:this.snapshot!.campaign.encounters[linked.encounterId]!.initiativeEpoch}:{})};
    this.pending.set(key,{request,extraId:id});this.busy=true;this.sync();
    try{const result=await this.runtime.diceRoller.roll(request);if(d20){const mode=consumeManualRollMode(manual);if(mode)this.modes.set(id,mode);else this.modes.delete(id);}this.message=result.summary;if(result.kind==='rolled'){const pending=this.pending.get(key)!;if(initiative&&linked&&result.totals[0]!==undefined){pending.total=result.totals[0];await this.commitResult(key,pending);}else this.pending.delete(key);}}
    catch(error){this.pending.delete(key);this.message=error instanceof Error?error.message:String(error);}finally{this.busy=false;if(!this.stopped)this.render();}
  }
  private async resolved(result:TaleSpireResolvedRoll){const key=result.correlationId,pending=key?this.pending.get(key):null;if(!key||!pending||this.stopped)return;this.message=`${result.name}: ${result.total}`;if(pending.request.purpose==='initiative'){pending.total=result.total;await this.commitResult(key,pending);}else this.pending.delete(key);if(!this.stopped)this.render();}
  private async commitResult(key:string,pending:Pending){
    const request=pending.request;if(pending.total===undefined||!request.encounterId||request.initiativeEpoch===undefined||!request.combatantId)return;
    try{const current=await this.application.loadCampaign();const linked=current?petCombatant(current.campaign,{characterId:this.ownerId,extraId:pending.extraId}):null;if(!current||current.campaign.id!==this.snapshot?.campaign.id||linked?.combatant.id!==request.combatantId||linked.encounterId!==request.encounterId||current.campaign.encounters[linked.encounterId]?.initiativeEpoch!==request.initiativeEpoch){this.pending.delete(key);this.message='La mascota o el combate cambiaron; el resultado no se aplicó.';return;}const saved=await this.application.pets.act({characterId:this.ownerId,extraId:pending.extraId,expectedCampaignChecksum:current.checksum,action:{kind:'initiative',value:pending.total,epoch:request.initiativeEpoch,encounterId:request.encounterId,combatantId:request.combatantId}});this.pending.delete(key);this.snapshot=saved;if(!this.stopped)this.changed(saved);}catch(error){this.message='No se pudo registrar la iniciativa. Reintentá sin volver a tirar. '+(error instanceof Error?error.message:String(error));}
  }
  stop(){this.stopped=true;this.tooltips?.stop();this.stops.splice(0).forEach(stop=>stop());this.node.remove();}
  canChangeInterface(){return !this.busy&&!this.pending.size&&!this.dirty&&!this.conflict;}
}
