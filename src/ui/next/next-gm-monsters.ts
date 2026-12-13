import {nextCardIdentity} from './next-card';
import type {GmMonstersPresentation} from '../gm-monsters-presentation';
import {browserSymbiotePreferences,type SymbiotePreferences} from '../symbiote-preferences';
import {nextIcon,type NextIcon} from './next-icons';
import {escapeNext as esc} from './next-sheet';
import {petChecks,petFeatures,petSpells} from './next-pet-sheet';
import {NextTooltips} from './next-tooltips';
import {applyListFilterCheckbox,filterAndSort,listFilterPanel,listFilterToggle,normalizeFilterText,positionListFilterEditors,syncListFilterCheckboxes,updateListFilters} from './next-list-filters';
import {rememberListPreferences,restoreListPreferences} from './next-filter-preferences';
import {ListFilterDrag} from './next-filter-drag';
import {defaultMonsterFilters,monsterChallenge,monsterFacets,monsterOrigin,monsterSearchText,monsterSize,monsterTags,monsterType} from './next-monster-filters';

type Context=Parameters<GmMonstersPresentation['render']>[1];
type Monster=Context['monsters'][number];
const html=(node:Element|null|undefined)=>node?.outerHTML??'';
const icons:Record<string,NextIcon>={'new-custom-monster':'plus','edit-custom-monster':'pencil','edit-encounter-monster':'pencil','delete-custom-monster':'x','template-custom-monster':'scroll-text','favorite-custom-monster':'star','cancel-custom-monster':'undo-2'};
const tabs=[['checks','Pruebas','dumbbell'],['traits','Rasgos','bookmark'],['actions','Acciones','swords'],['spells','Magia','sparkles'],['defenses','Defensas','shield-check']] as const;

/** Nueva list interactions stay local. GmApp owns every catalog and game command. */
export class NextGmMonsters implements GmMonstersPresentation {
  private open=new Map<string,boolean>();private modes=new Map<string,string>();private selected=new Map<string,string>();
  private tips:NextTooltips|null=null;private drag:ListFilterDrag|null=null;private root:HTMLElement|null=null;
  private filters=defaultMonsterFilters();private campaign:string|null|undefined;private refresh=()=>{};
  private focus='';private selection:number|null=null;private cursorEnd:number|null=null;
  constructor(private preferences:SymbiotePreferences=browserSymbiotePreferences()){}
  private key(){return `next:lists:gm:${this.campaign??'none'}:monsters`;}
  private save(){if(this.campaign)rememberListPreferences(this.preferences,this.key(),this.filters);}
  private localKey(name:string){return JSON.stringify([this.campaign,name]);}
  private restore(campaign:string|null){
    if(this.campaign===campaign)return;this.save();this.campaign=campaign;
    const defaults=defaultMonsterFilters();
    // Carry the preceding catalog choices forward once, including in TaleSpire profiles.
    if(!this.preferences.get(this.key()))try{
      const legacy=JSON.parse(localStorage.getItem('talespire-5e-toolset:v2:gm:monsters')??'null');
      if(legacy){defaults.query=typeof legacy.search==='string'?legacy.search:'';
        for(const token of Array.isArray(legacy.filters)?legacy.filters:[]){if(typeof token!=='string')continue;const [id,value]=token.split('\u0000'),row=defaults.criteria.find(r=>r.id===id);if(row&&value)(row.values??=[]).push(id==='challenge'?String(monsterChallenge(value)):normalizeFilterText(value));}
        if(legacy.favorites)defaults.criteria.find(r=>r.id==='favorite')!.values=['true'];
        const order=legacy.order==='hp'?'hitPoints':legacy.order==='challenge'?'challenge':null;
        if(order){const index=defaults.criteria.findIndex(r=>r.id===order),[row]=defaults.criteria.splice(index,1);row!.direction='desc';defaults.criteria.splice(1,0,row!);}
      }
    }catch{/* Unavailable or malformed local preferences must not block the catalog. */}
    this.filters=restoreListPreferences(this.preferences,this.key(),defaults);
  }
  beforeRender(root:HTMLElement){
    this.tips?.stop();this.tips=null;
    for(const d of root.querySelectorAll<HTMLDetailsElement>('.ngm-monsters details[data-ngm-detail]'))this.open.set(d.dataset.ngmDetail!,d.open);
    for(const select of root.querySelectorAll<HTMLSelectElement>('.ngm-monsters [data-monster-roll-mode]'))this.modes.set(select.closest<HTMLElement>('[data-ngm-monster]')?.dataset.ngmMonster??'',select.value);
    const active=(root.getRootNode() as Document|ShadowRoot).activeElement as HTMLInputElement|null;
    if(active&&root.contains(active)){this.focus=active.dataset.nextFocus??'';this.selection=active.selectionStart;this.cursorEnd=active.selectionEnd;}
  }
  render(source:string,context:Context):string{
    this.restore(context.campaignId);this.refresh=context.refresh;this.save();
    const t=document.createElement('template');t.innerHTML=source;
    const catalog=t.content.querySelector('.gm-content-catalog'),editor=t.content.querySelector('.gm-editor-surface');
    if(editor)for(const section of editor.querySelectorAll<HTMLFieldSetElement>('form>fieldset')){
      const details=document.createElement('details');details.className=section.className;details.open=true;
      const summary=document.createElement('summary');summary.textContent=section.querySelector('legend')?.textContent??'';section.querySelector('legend')?.remove();details.append(summary,...section.childNodes);section.replaceWith(details);
    }
    const originals=new Map([...t.content.querySelectorAll('.gm-monster-card')].map(card=>[card.querySelector('h3')?.textContent??'',card]));
    const visible=catalog?filterAndSort([...context.monsters],monsterFacets,this.filters,monsterSearchText):[];
    const create=html(catalog?.querySelector('[data-action="new-custom-monster"]'));
    const list=catalog?`<div class="ngm-toolbar"><label class="ngm-search">${nextIcon('search')}<input type="search" data-ngm-query data-next-focus="monsters:query" aria-label="Buscar monstruos" placeholder="Buscar monstruo, rasgo, acción…" value="${esc(this.filters.query)}"></label>${listFilterToggle('monsters','monstruos',this.filters)}</div>${listFilterPanel('monsters','monstruos',[...context.monsters],monsterFacets,this.filters,false,true,monsterSearchText)}<p class="ngm-count" role="status">${visible.length} de ${context.monsters.length} monstruos</p><div class="na-list">${visible.map(m=>this.card(m,originals.get(m.name),context)).join('')||`<div class="na-empty"><p>${context.monsters.length?'Sin monstruos con estos filtros.':'Todavía no hay monstruos en el catálogo.'}</p>${this.filters.query||this.filters.criteria.some(r=>r.values!==null)?'<button type="button" data-next-list="monsters" data-filter-command="clear">Limpiar filtros</button>':create}</div>`}</div>`:'<p>No hay un catálogo de monstruos disponible en esta campaña.</p>';
    const result=document.createElement('template');result.innerHTML=`<section class="ngm-monsters"><header class="ngm-heading"><h2>${nextIcon('angry')}Monstruos <small>${context.monsters.length}</small></h2>${editor?'':create}</header>${context.message?`<p class="ngm-message" role="${context.message.kind==='error'?'alert':'status'}">${esc(context.message.text)}</p>`:''}${html(editor)||list}</section>`;
    this.decorate(result.content);
    for(const select of result.content.querySelectorAll<HTMLSelectElement>('[data-monster-roll-mode]')){const mode=this.modes.get(select.closest<HTMLElement>('[data-ngm-monster]')?.dataset.ngmMonster??'');if(mode)for(const option of select.options)option.toggleAttribute('selected',option.value===mode);}
    for(const d of result.content.querySelectorAll<HTMLDetailsElement>('details')){if(!d.dataset.ngmDetail)d.dataset.ngmDetail=`${d.closest<HTMLElement>('[data-ngm-monster]')?.dataset.ngmMonster??'editor'}:${d.dataset.petDetail??d.querySelector(':scope>summary')?.textContent}`;if(this.open.has(d.dataset.ngmDetail))d.toggleAttribute('open',this.open.get(d.dataset.ngmDetail));}
    return result.innerHTML;
  }
  private card(m:Monster,original:Element|undefined,context:Context):string{
    const key=this.localKey(m.name),expanded=this.open.get(key)??false;
    const action=(name:string)=>html(original?.querySelector(`[data-action="${name}"]`));
    const fact=(icon:NextIcon,value:string|number,label:string)=>`<span class="na-fact" tabindex="0" data-next-tip="${esc(label)}" aria-label="${esc(label)}">${nextIcon(icon)}<strong>${esc(String(value))}</strong></span>`;
    const subtitle=[monsterType(m),monsterSize(m),m.alignment].filter(Boolean).join(' · ');
    return `<article class="na-card na-compact-card gm-monster-card" data-ngm-monster="${esc(key)}"><details data-ngm-profile data-ngm-detail="${esc(key)}" ${expanded?'open':''}><summary class="na-summary" data-next-focus="monster:${esc(key)}:summary">${nextCardIdentity(m.name,subtitle||'Sin clasificar',m.type.toLocaleLowerCase().includes('bestia')?'paw-print':'angry')}</summary>${expanded?this.profile(m,key,context):''}</details><div class="ngm-card-footer na-card-meta"><div class="na-facts">${fact('target',m.challenge||'—',`Valor de desafío: ${m.challenge||'sin registrar'}`)}${fact('shirt',m.armorClass,`Clase de armadura: ${m.armorClass}`)}${fact('heart',m.hitPoints,`PG máximos: ${m.hitPoints}${m.hitPointFormula?' · '+m.hitPointFormula:''}`)}${m.speed.length?fact('footprints',m.speed.join(' · '),'Velocidad: '+m.speed.join(', ')):''}${m.spells.length?fact('sparkles',m.spells.length,`${m.spells.length} conjuros registrados`):''}</div><div class="ngm-card-actions na-game-controls">${action('favorite-custom-monster')}${action('edit-custom-monster')}<details class="ngm-menu" data-ngm-detail="${esc(key)}:menu"><summary aria-label="Más opciones de ${esc(m.name)}" data-next-tip="Más opciones">${nextIcon('ellipsis')}</summary><div>${action('template-custom-monster')}${action('delete-custom-monster')}</div></details></div></div>${expanded?`<div class="ngm-origin">${monsterOrigin(m)}${monsterTags(m).map(tag=>`<span>${esc(tag)}</span>`).join('')}</div>`:''}</article>`;
  }
  private profile(m:Monster,key:string,context:Context):string{
    const available=tabs.filter(([id])=>id!=='spells'||m.spells.length),chosen=this.selected.get(key)??'checks',tab=available.some(([id])=>id===chosen)?chosen:'checks';
    let body='';
    if(tab==='checks')body=petChecks(m);
    else if(tab==='traits')body=petFeatures(m,'traits','Rasgos')||'<p>Sin rasgos registrados.</p>';
    else if(tab==='actions')body=petFeatures(m,'actions','Acciones')+petFeatures(m,'reactions','Reacciones')+petFeatures(m,'legendaryActions','Acciones legendarias')||'<p>Sin acciones registradas.</p>';
    else if(tab==='spells'){
      const magic=document.createElement('template');magic.innerHTML=petSpells(m,context.spells,name=>context.spellLevel(m.id,name));
      for(const c of magic.content.querySelectorAll<HTMLElement>('.np-pet-card')){c.dataset.monsterProfile=m.id;c.dataset.spellScope=m.id;c.dataset.spellActor=m.name;}
      body=`<section class="gm-monster-spells">${magic.innerHTML}</section>`;
    }else body=['damageResistances','damageVulnerabilities','damageImmunities','conditionImmunities'].map((k,i)=>{const values=m[k as 'damageResistances'];return values.length?`<div><h4>${['Resistencias','Vulnerabilidades','Inmunidades al daño','Inmunidades a condiciones'][i]}</h4><p>${esc(values.join(', '))}</p></div>`:'';}).join('')||'<p>Sin defensas registradas.</p>';
    return `<div class="gm-monster-details ngm-profile"><nav class="ngm-tabs" role="tablist" aria-label="Ficha de ${esc(m.name)}">${available.map(([id,label,icon])=>`<button type="button" role="tab" data-ngm-tab="${id}" data-next-focus="monster:${esc(key)}:${id}" aria-selected="${id===tab}" tabindex="${id===tab?0:-1}" aria-label="${label}" data-next-tip="${label}">${nextIcon(icon)}<span>${label}</span></button>`).join('')}</nav><details class="ngm-roll-options" data-ngm-detail="${esc(key)}:roll-options"><summary>${nextIcon('dices')}Opciones de tirada${nextIcon('chevron-down')}</summary>${context.rollOptions}</details><section class="np-pets" role="tabpanel" aria-label="${available.find(([id])=>id===tab)?.[1]??'Pruebas'}">${body}</section></div>`;
  }
  decorate(root:ParentNode){
    for(const b of root.querySelectorAll<HTMLButtonElement>('[data-pet-action="edit"]')){delete b.dataset.petAction;b.dataset.action='edit-encounter-monster';}
    for(const b of root.querySelectorAll<HTMLButtonElement>('button[data-action]')){
      const icon=icons[b.dataset.action!];if(!icon)continue;b.classList.add('ns-operation');const text=b.textContent?.trim()||'',label=b.title||text;
      const help=b.dataset.monsterKey?`${label} · ${b.dataset.monsterKey}`:label;
      b.dataset.nextTip=help;b.setAttribute('aria-label',help);b.dataset.nextFocus=`monster-command:${b.dataset.monsterKey??''}:${b.dataset.action}`;
      const compact=['favorite-custom-monster','edit-custom-monster'].includes(b.dataset.action!);
      b.innerHTML=nextIcon(icon)+(compact?'':esc(text));
    }
    for(const b of root.querySelectorAll<HTMLButtonElement>('.gm-roll')){if(b.querySelector('svg'))continue;const expression=b.dataset.rollExpression??'',label=b.textContent?.trim()??'Tirada';b.dataset.nextTip=label;b.setAttribute('aria-label',label);b.classList.add('np-pet-roll');b.innerHTML=nextIcon(/^1d20/i.test(expression)?'target':'swords')+`<strong>${esc(expression)}</strong>`;}
    for(const d of root.querySelectorAll<HTMLDetailsElement>('.gm-editor-surface form>details')){const summary=d.querySelector(':scope>summary');if(summary&&!summary.querySelector('svg'))summary.insertAdjacentHTML('afterbegin',nextIcon(/Combate/.test(summary.textContent??'')?'swords':/Caracter/.test(summary.textContent??'')?'dumbbell':'book-open'));}
    for(const summary of root.querySelectorAll<HTMLElement>('.gm-editor-surface summary'))if(summary.querySelectorAll(':scope>svg').length<2)summary.insertAdjacentHTML('beforeend',nextIcon('chevron-down'));
    const create=root.querySelector<HTMLButtonElement>('[data-action="new-custom-monster"]');if(create){create.innerHTML=nextIcon('plus')+'Crear';create.setAttribute('aria-label','Crear monstruo');}
    const save=root.querySelector<HTMLButtonElement>('button[type="submit"]');if(save&&!save.querySelector('svg'))save.insertAdjacentHTML('afterbegin',nextIcon('check'));
  }
  private focusControl(key:string){[...this.root?.querySelectorAll<HTMLElement>('[data-next-focus]')??[]].find(n=>n.dataset.nextFocus===key)?.focus({preventScroll:true});}
  private changed(key=''){this.save();this.refresh();if(key)this.focusControl(key);}
  private click=(event:Event)=>{
    const button=(event.target as Element).closest<HTMLButtonElement>('button');if(!button||button.disabled)return;
    if(button.dataset.nextList==='monsters'&&updateListFilters(this.filters,button.dataset.filterCommand??'',button.dataset.filterId??'')){
      const key=button.dataset.nextFocus;this.changed();
      if(button.dataset.filterCommand==='edit'&&this.filters.editing)this.root?.querySelector<HTMLElement>('.nf-editor:not([hidden]) input')?.focus();
      else this.focusControl(key??`filters:monsters:edit:${button.dataset.filterId}`);return;
    }
    if(button.dataset.ngmTab){const card=button.closest<HTMLElement>('[data-ngm-monster]')!;this.selected.set(card.dataset.ngmMonster!,button.dataset.ngmTab);this.changed(button.dataset.nextFocus);}
  };
  private input=(event:Event)=>{const input=event.target as HTMLInputElement;if(!input.hasAttribute('data-ngm-query')||(event as InputEvent).isComposing)return;this.filters.query=input.value;this.changed();};
  private change=(event:Event)=>{const field=event.target as HTMLInputElement;if(field.dataset.nextList==='monsters'&&applyListFilterCheckbox(this.filters,field))this.changed(field.dataset.nextFocus);};
  private toggle=(event:Event)=>{const detail=event.target as HTMLDetailsElement;if(!detail.hasAttribute('data-ngm-profile')||!detail.isConnected||this.open.get(detail.dataset.ngmDetail!)===detail.open)return;this.open.set(detail.dataset.ngmDetail!,detail.open);this.changed(detail.querySelector<HTMLElement>('summary')?.dataset.nextFocus);};
  private keydown=(event:KeyboardEvent)=>{
    if(event.key==='Escape'&&(event.target as Element).closest('.ngm-monsters .nf-panel')){event.preventDefault();const id=this.filters.editing;this.filters.editing=null;if(!id)this.filters.open=false;this.changed(id?`filters:monsters:edit:${id}`:'filters:monsters:toggle:');return;}
    const button=(event.target as Element).closest<HTMLButtonElement>('[data-ngm-tab]');if(!button||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    event.preventDefault();const buttons=[...button.parentElement!.querySelectorAll<HTMLButtonElement>('button')],i=buttons.indexOf(button),target=event.key==='Home'?buttons[0]:event.key==='End'?buttons.at(-1):buttons[(i+(event.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length];target?.click();
  };
  private position=()=>{if(this.root)positionListFilterEditors(this.root);};
  bind(root:HTMLElement){
    if(this.root!==root){this.root=root;root.addEventListener('click',this.click);root.addEventListener('input',this.input);root.addEventListener('change',this.change);root.addEventListener('toggle',this.toggle,true);root.addEventListener('keydown',this.keydown);root.ownerDocument.defaultView?.addEventListener('resize',this.position);root.ownerDocument.defaultView?.addEventListener('scroll',this.position,true);
      this.drag=new ListFilterDrag(root,scope=>scope==='monsters'?this.filters:undefined,(_,id)=>this.changed(`filters:monsters:edit:${id}`));}
    syncListFilterCheckboxes(root);this.position();this.tips=new NextTooltips(root);this.tips.afterRender();
    if(this.focus){this.focusControl(this.focus);const active=(root.getRootNode() as Document|ShadowRoot).activeElement;if(active instanceof HTMLInputElement&&active.type==='search'&&this.selection!==null)active.setSelectionRange(this.selection,this.cursorEnd);this.focus='';}
  }
  stop(){this.save();void this.preferences.flush();this.tips?.stop();this.drag?.stop();const root=this.root;if(root){root.removeEventListener('click',this.click);root.removeEventListener('input',this.input);root.removeEventListener('change',this.change);root.removeEventListener('toggle',this.toggle,true);root.removeEventListener('keydown',this.keydown);root.ownerDocument.defaultView?.removeEventListener('resize',this.position);root.ownerDocument.defaultView?.removeEventListener('scroll',this.position,true);}this.root=null;}
}
