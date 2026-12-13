import type {GmCombatPresentation} from '../gm-combat-presentation';
import {nextIcon,type NextIcon} from './next-icons';
import {escapeNext as esc,abilityIcons,conditionChoices} from './next-sheet';
import {SAVE_DEFINITIONS,type SaveKey} from '../../domain/character/character-checks';
import {projectCharacterStatistics} from '../../domain/character/character-projection';
import {petChecks,petFeatures,petSpells} from './next-pet-sheet';
import {NextTooltips} from './next-tooltips';

const outer=(node:Element|null|undefined)=>node?.outerHTML??'';
const signed=(n:number)=>`${n>=0?'+':''}${n}`;
const actionIcons:Record<string,NextIcon>={'refresh-combat':'refresh-cw','clear-initiatives':'x','roll-initiative':'dices',damage:'swords',heal:'heart-pulse','temporary-hit-points':'heart','save-combatant-name':'check','copy-combatant-name':'scroll-text','save-initiative':'check','clear-association':'link','edit-encounter-monster':'pencil','add-condition':'plus','remove-condition':'x'};
interface Draft {value:string;base:string;}

/** A native Nueva presentation over the existing GM combat controller and command bindings. */
export class NextGmCombat implements GmCombatPresentation{
  private tabs=new Map<string,string>();private fields=new Map<string,Draft>();private open=new Set<string>();
  private focus='';private cursor:number|null=null;private tips:NextTooltips|null=null;
  beforeRender(root:HTMLElement){
    this.tips?.stop();this.tips=null;
    const combat=root.querySelector('.ngc-combat');if(!combat)return;
    for(const field of combat.querySelectorAll<HTMLInputElement|HTMLSelectElement>('[data-ngc-field]')){
      const key=field.dataset.ngcField!,base=field.dataset.ngcBase??field.value;
      if(field.value!==base)this.fields.set(key,{value:field.value,base});else this.fields.delete(key);
    }
    for(const d of combat.querySelectorAll<HTMLDetailsElement>('details[data-ngc-detail]')){if(d.open)this.open.add(d.dataset.ngcDetail!);else this.open.delete(d.dataset.ngcDetail!);}
    const active=(root.getRootNode()as Document|ShadowRoot).activeElement as HTMLInputElement|null;
    this.focus=active&&combat.contains(active)?active.dataset.ngcFocus??active.dataset.ngcField??'':'';this.cursor=active?.type==='text'?active.selectionStart:null;
  }
  render(source:string,context:Parameters<GmCombatPresentation['render']>[1]):string{
    const template=document.createElement('template');template.innerHTML=source;
    const original=template.content,encounter=context.encounter,cards=[...original.querySelectorAll<HTMLDetailsElement>('.gm-combatant')];
    const current=encounter?.combatants.find(c=>c.id===encounter.activeCombatantId);
    const toolbar=original.querySelector('.gm-combat-toolbar'),refresh=toolbar?.querySelector<HTMLButtonElement>('[data-action="refresh-combat"]');
    if(refresh){refresh.setAttribute('aria-label','Actualizar cola de TaleSpire');refresh.dataset.nextTip='Actualizar la cola nativa de TaleSpire';refresh.innerHTML=nextIcon('refresh-cw');}
    const content=`<section class="ngc-combat">
      <header class="ngc-toolbar"><h2>${nextIcon('swords')}Combate <small>${cards.length}</small></h2><div>${outer(refresh)}<button type="button" data-ngc-current aria-label="Ir al turno activo" data-next-tip="Ir al turno activo" ${current?'':'disabled'}>${nextIcon('target')}</button><details data-ngc-detail="combat-menu"><summary aria-label="Opciones del combate" data-next-tip="Opciones del combate">${nextIcon('ellipsis')}</summary><div class="ngc-menu"><h3>Iniciativas</h3>${outer(toolbar?.querySelector('[data-action="clear-initiatives"]')??null)}<p>El orden y el turno se cambian en la cola de TaleSpire. Las flechas sólo indican la posición recomendada.</p><button type="button" data-ngc-discard-fields>Descartar nombres e iniciativas sin guardar</button>${outer(original.querySelector('.action-history-controls'))}</div></details></div></header>
      <p class="ngc-draft-notice" data-ngc-drafts role="status" hidden>Hay nombres o iniciativas sin guardar. Guardalos desde Gestión o descartalos en las opciones del combate.</p>
      <div class="ngc-session"><span>${nextIcon('play')}<strong>${esc(current?.name??'Sin turno activo')}</strong></span><span class="ngc-round" aria-label="Ronda actual">${nextIcon('history')}${encounter?.round??'—'}</span>${outer(original.querySelector('.gm-connected-count'))}</div>
      ${context.message?`<p class="ngc-message" role="${context.message.kind==='error'?'alert':'status'}">${esc(context.message.text)}</p>`:''}<p class="ngc-caption">${esc(original.querySelector('.gm-combat-caption')?.textContent??'La cola se administra en TaleSpire.')}</p>
      <div class="ngc-list">${cards.map((card,index)=>this.card(card,index,context)).join('')||outer(original.querySelector('.sheet-empty'))||'<p>No hay participantes en la cola nativa.</p>'}</div></section>`;
    const result=document.createElement('template');result.innerHTML=content;this.decorate(result.content);
    for(const d of result.content.querySelectorAll<HTMLDetailsElement>('details[data-ngc-detail]'))d.open=this.open.has(d.dataset.ngcDetail!);
    for(const field of result.content.querySelectorAll<HTMLInputElement|HTMLSelectElement>('input,select')){
      const actor=field.closest<HTMLElement>('[data-combatant-id]')?.dataset.combatantId??'combat',spell=field.closest<HTMLElement>('[data-monster-spell]')?.dataset.monsterSpell??'';
      const key=`${context.campaignId}:${actor}:${field.dataset.action??(field.hasAttribute('data-monster-roll-mode')?'mode':field.hasAttribute('data-monster-result-visibility')?'visibility':field.hasAttribute('data-monster-spell-level')?'spell-level':field.hasAttribute('data-association-search')?'association-search':field.hasAttribute('data-association-category')?'association-category':field.name)}:${spell}`;
      field.dataset.ngcField=key;field.dataset.ngcBase=field.value;field.dataset.ngcCurrent=field.value;
      const draft=this.fields.get(key);if(draft){if(field.value===draft.value)this.fields.delete(key);else if(!(field instanceof HTMLSelectElement)||[...field.options].some(o=>o.value===draft.value)){field.value=draft.value;field.dataset.ngcBase=draft.base;}}
      if(field instanceof HTMLInputElement)field.setAttribute('value',field.value);
      else for(const option of field.options)option.toggleAttribute('selected',option.value===field.value);
    }
    return result.innerHTML;
  }
  private card(card:HTMLDetailsElement,index:number,context:Parameters<GmCombatPresentation['render']>[1]):string{
    const id=card.dataset.combatantId!,actor=context.encounter!.combatants.find(c=>c.id===id)!,monster=context.monsters.get(id),character=actor.kind==='player'&&actor.characterId?context.characters[actor.characterId]:null;
    const summary=card.querySelector('.gm-combatant-summary')!,body=card.querySelector('.gm-combat-details')!;
    const name=summary.querySelector('.gm-combatant-identity>strong')?.textContent??actor.name;
    const health=summary.querySelector<HTMLElement>('.gm-combatant-hp-readout');
    const hp=health?`<${monster?'button type="button" data-ngc-health':'span'} class="ngc-hp" ${monster?'aria-label="Gestionar puntos de golpe"':''}>${outer(health)}</${monster?'button':'span'}>`:'';
    const init=summary.querySelector('.gm-combat-initiative');if(init){init.querySelector('small')!.innerHTML=nextIcon('dices');const b=init.querySelector<HTMLButtonElement>('button');if(b){b.setAttribute('aria-label',`Tirar iniciativa de ${name}`);b.dataset.nextTip=`Iniciativa de ${name}: ${actor.initiative??'sin asignar'}`;}}
    const armor=summary.querySelector('.gm-combat-ac');if(armor)armor.querySelector('small')!.innerHTML=nextIcon('shirt');
    const facts=[...summary.querySelectorAll<HTMLElement>('.gm-combat-fact')].map((fact,i)=>{const value=fact.querySelector('strong')?.textContent??'—',label=fact.title;return `<span tabindex="0" aria-label="${esc(label)}" data-next-tip="${esc(label)}">${nextIcon((['footprints','eye','search','scan-face','shield-check','target']as const)[i]??'info')}<strong>${esc(value)}</strong></span>`;}).join('');
    const statuses=[...summary.querySelectorAll<HTMLElement>('.gm-combat-status')].map(chip=>{const key=chip.dataset.conditionKey,condition=conditionChoices.find(c=>c.key===key),label=chip.textContent??'';return `<span class="ngc-status ${chip.classList.contains('gm-combat-active-label')?'ngc-active-status':''}" tabindex="0" aria-label="${esc(label)}" data-next-tip="${esc(label)}">${nextIcon(condition?.icon??(key==='bloodied'?'heart-pulse':key==='exhaustion'?'battery-low':chip.classList.contains('gm-combat-active-label')?'play':'circle-help'))}${condition?'':`<small>${esc(label)}</small>`}</span>`;}).join('');
    const association=body.querySelector('.gm-combat-binding'),picker=body.querySelector('.gm-combat-association-picker');
    const tabs=[['state','Estado','heart-pulse'],...(monster?[['checks','Pruebas','dumbbell'],['actions','Acciones','swords'],...(monster.spells.length?[['spells','Magia','sparkles']]:[])]:[])];
    let tab=this.tabs.get(id)??'state';if(!tabs.some(t=>t[0]===tab))tab='state';
    const group=(key:string,markup:string)=>`<div class="ngc-tab-panel" data-ngc-panel="${key}" role="tabpanel" aria-label="${esc(tabs.find(t=>t[0]===key)?.[1]??key)}" ${tab===key?'':'hidden'}>${markup}</div>`;
    let spells='';if(monster?.spells.length){const t=document.createElement('template');t.innerHTML=petSpells({...monster,name:actor.name},context.spells,name=>context.spellLevel(id,monster.id,name));for(const c of t.content.querySelectorAll<HTMLElement>('[data-monster-spell]')){c.dataset.monsterProfile=monster.id;c.dataset.spellScope=id;c.dataset.spellActor=actor.name;}spells=`<section class="gm-monster-spells" data-monster-profile="${esc(monster.id)}">${t.innerHTML}</section>`;}
    let characterChecks='';if(character){const stats=projectCharacterStatistics(character);characterChecks=`<div class="ngc-character-checks">${(Object.keys(SAVE_DEFINITIONS)as SaveKey[]).map(key=>`<span data-ability="${key}" tabindex="0" data-next-tip="${esc(SAVE_DEFINITIONS[key].label)}: puntuación ${stats.abilityScores[key]}, modificador ${signed(stats.abilityModifiers[key])}; salvación ${signed(stats.savingThrows[key])}">${nextIcon(abilityIcons[key])}<strong>${signed(stats.abilityModifiers[key])}</strong><small>${nextIcon('shield-check')}${signed(stats.savingThrows[key])}</small></span>`).join('')}</div>`;}
    const state=monster?outer(body.querySelector('.gm-combat-health-actions'))+outer(body.querySelector('.gm-combat-condition-toolbar')):character?outer(body.querySelector('.gm-linked-character-notice'))+characterChecks+outer(body.querySelector('.gm-character-state-grid')):outer(body.querySelector('.gm-combat-missing-notice'));
    const mode=outer(body.querySelector('.gm-monster-roll-toolbar'));
    const actions=monster?petFeatures({...monster,name:actor.name},'actions','Acciones')+petFeatures({...monster,name:actor.name},'reactions','Reacciones')+petFeatures({...monster,name:actor.name},'legendaryActions','Acciones legendarias')+petFeatures({...monster,name:actor.name},'traits','Rasgos'):'';
    const associationActions=association?[...association.querySelectorAll('button')].map(outer).join(''):'';
    const management=outer(body.querySelector('.gm-combat-name-editor'))+outer(body.querySelector('.gm-combatant-control-row'))+`<div class="ngc-binding-meta">${outer(summary.querySelector('.gm-combatant-classification'))}${outer(summary.querySelector('.gm-combatant-binding-labels'))}</div>`;
    const characterLink=character?`<button type="button" data-next-gm-character="${esc(character.id)}">${nextIcon('contact')}Abrir ficha</button>`:'';
    return `<details class="gm-combatant na-card na-compact-card ngc-actor ${card.classList.contains('active')?'active':''} ${card.classList.contains('missing-association')?'missing-association':''}" data-combatant-id="${id}" ${card.open?'open':''}><summary class="gm-combatant-summary ngc-summary"><span class="ngc-order" aria-label="Posición ${index+1} en TaleSpire">${index+1}</span><span class="ngc-core"><span class="ngc-name-line"><strong>${esc(name)}</strong><span class="ngc-header-stats">${outer(armor)}${outer(init)}</span>${nextIcon('chevron-down')}</span>${hp}${monster||character?'':outer(summary.querySelector('.gm-associate-actions'))}</span></summary><div class="ngc-detail gm-combat-details">${statuses?`<div class="ngc-statuses" aria-label="Estados actuales">${statuses}</div>`:''}${facts?`<div class="ngc-facts">${facts}</div>`:''}<div class="ngc-actor-actions" aria-label="Acciones de ${esc(name)}">${associationActions}${characterLink}</div>${outer(picker)}${monster?`<nav class="ngc-tabs" role="tablist" aria-label="Secciones de ${esc(name)}">${tabs.map(([key,label,glyph])=>`<button type="button" role="tab" data-ngc-tab="${key}" aria-selected="${tab===key}" tabindex="${tab===key?0:-1}">${nextIcon(glyph as NextIcon)}<span>${label}</span></button>`).join('')}</nav><details data-ngc-detail="${id}:roll-options" class="ngc-roll-options"><summary>${nextIcon('dices')}Opciones de tirada${nextIcon('chevron-down')}</summary>${mode}</details>`:''}<section class="np-pets ngc-panels">${group('state',state+management)}${monster?group('checks',petChecks({...monster,name:actor.name}))+group('actions',actions||'<p>Sin acciones registradas.</p>')+group('spells',spells):''}</section></div></details>`;
  }
  decorate(root:ParentNode){
    for(const b of root.querySelectorAll<HTMLButtonElement>('.gm-monster-spells [data-pet-action="edit"],.gm-monster-spells [data-action="edit-encounter-monster"]')){delete b.dataset.action;delete b.dataset.petAction;b.dataset.ngcEdit='true';b.insertAdjacentHTML('afterbegin',nextIcon('pencil'));}
    for(const b of root.querySelectorAll<HTMLButtonElement>('button[data-action]')){const icon=actionIcons[b.dataset.action!];if(icon&&!b.querySelector('svg')&&b.dataset.action!=='roll-initiative')b.insertAdjacentHTML('afterbegin',nextIcon(icon));b.dataset.ngcFocus=`${b.closest<HTMLElement>('[data-combatant-id]')?.dataset.combatantId??'combat'}:action:${b.dataset.action}:${b.dataset.conditionId??''}`;if(b.title)b.dataset.nextTip=b.title;}
    for(const b of root.querySelectorAll<HTMLButtonElement>('button.gm-roll')){const expression=b.dataset.rollExpression;if(!expression||b.querySelector('svg'))continue;const label=b.textContent?.trim()??'Tirada',attack=/^1d20/i.test(expression);b.setAttribute('aria-label',`${label}: ${expression}`);b.dataset.nextTip=b.getAttribute('aria-label')!;b.innerHTML=nextIcon(attack?'target':'swords')+`<strong>${esc(attack?signed(Number(expression.slice(4)||0)):expression)}</strong>`;}
    for(const details of root.querySelectorAll<HTMLDetailsElement>('details[data-pet-detail]'))details.dataset.ngcDetail=`${details.closest<HTMLElement>('[data-combatant-id]')?.dataset.combatantId}:${details.dataset.petDetail}`;
  }
  bind(root:HTMLElement){
    const combat=root.querySelector<HTMLElement>('.ngc-combat');if(!combat)return;this.tips??=new NextTooltips(root);this.tips.afterRender();
    const draftUi=()=>{const pending=this.hasPendingChanges(root);combat.querySelector<HTMLElement>('[data-ngc-drafts]')!.hidden=!pending;combat.querySelector<HTMLButtonElement>('[data-ngc-discard-fields]')!.disabled=!pending;};draftUi();
    combat.addEventListener('input',draftUi);
    for(const field of combat.querySelectorAll<HTMLInputElement>('[data-ngc-field]'))if(field.dataset.ngcField===this.focus){field.focus({preventScroll:true});if(field.type==='text'&&this.cursor!==null)field.setSelectionRange(this.cursor,this.cursor);}
    this.focus='';
    const selectTab=(card:HTMLElement,key:string)=>{const id=card.dataset.combatantId!;this.tabs.set(id,key);for(const p of card.querySelectorAll<HTMLElement>('[data-ngc-panel]'))p.hidden=p.dataset.ngcPanel!==key;for(const b of card.querySelectorAll<HTMLButtonElement>('[data-ngc-tab]')){const chosen=b.dataset.ngcTab===key;b.setAttribute('aria-selected',String(chosen));b.tabIndex=chosen?0:-1;}};
    combat.addEventListener('click',event=>{const b=(event.target as Element).closest<HTMLButtonElement>('button');if(!b||b.disabled)return;
      const card=b.closest<HTMLElement>('[data-combatant-id]');if(b.dataset.ngcTab&&card)selectTab(card,b.dataset.ngcTab);
      if(b.hasAttribute('data-ngc-edit')&&card)card.querySelector<HTMLButtonElement>('.ngc-actor-actions [data-action="edit-encounter-monster"]')?.click();
      if(b.hasAttribute('data-ngc-discard-fields')){for(const [key]of this.fields)if(key.includes(':combatant-name:')||key.includes(':initiative:'))this.fields.delete(key);for(const field of combat.querySelectorAll<HTMLInputElement>('[data-action="combatant-name"],[data-action="initiative"]')){field.value=field.dataset.ngcCurrent??field.dataset.ngcBase??'';field.dataset.ngcBase=field.value;}draftUi();}
      if(b.hasAttribute('data-ngc-health')&&card){const id=card.dataset.combatantId!;this.tabs.set(id,'state');if(!(card as HTMLDetailsElement).open)card.querySelector<HTMLElement>(':scope>summary')?.click();const updated=[...root.querySelectorAll<HTMLElement>('[data-combatant-id]')].find(n=>n.dataset.combatantId===id);if(updated){selectTab(updated,'state');updated.querySelector<HTMLInputElement>('[data-action="hp-amount"]')?.focus();}}
      if(b.hasAttribute('data-ngc-current')){const current=combat.querySelector<HTMLElement>('.gm-combatant.active>summary');current?.scrollIntoView?.({block:'nearest'});current?.focus();}
    });
    combat.addEventListener('keydown',event=>{const tab=(event.target as Element).closest<HTMLButtonElement>('[data-ngc-tab]');if(!tab||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const tabs=[...tab.parentElement!.querySelectorAll<HTMLButtonElement>('[data-ngc-tab]')],i=tabs.indexOf(tab),next=event.key==='Home'?tabs[0]:event.key==='End'?tabs.at(-1):tabs[(i+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length];selectTab(tab.closest<HTMLElement>('[data-combatant-id]')!,next!.dataset.ngcTab!);next?.focus();});
  }
  hasPendingChanges(root:HTMLElement):boolean{
    if([...this.fields].some(([key])=>key.includes(':combatant-name:')||key.includes(':initiative:')))return true;
    return [...root.querySelectorAll<HTMLInputElement>('.ngc-combat [data-action="combatant-name"],.ngc-combat [data-action="initiative"]')].some(field=>!field.readOnly&&field.value!==field.dataset.ngcBase);
  }
  stop(){this.tips?.stop();}
}
