import type { CharacterV2 } from '../../domain/character/character-v2';
import { applyCharacterResourceCommand, hitDieHealing } from '../../domain/character/character-resources';
import { abilityModifier, projectAbilityScore } from '../../domain/character/character-projection';
import { nextIcon } from './next-icons';
import { workspaceControl, type SheetInteraction } from './next-sheet-controls';

type Resource = CharacterV2['traits'][number]['traits'][number];
const escape = (value: string) => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#039;');
export const resourceRecoveryLabel = (reset: Resource['uses']['reset']): string =>
  reset === 'short-rest' ? 'Descanso corto o largo' : reset === 'long-rest' ? 'Descanso largo' : 'Sin recuperación por descanso';

function resourceMeter(resource: Resource): string {
  const available=Math.max(0,resource.uses.maximum-resource.uses.used),maximum=resource.uses.maximum;
  return `<span class="nr-meter" role="meter" aria-label="Usos disponibles de ${escape(resource.name)}" aria-valuemin="0" aria-valuemax="${Math.max(1,maximum)}" aria-valuenow="${available}" aria-valuetext="${available} de ${maximum} usos disponibles"><span style="width:${maximum?available/maximum*100:0}%"></span></span>`;
}

export function resourceHeader(resource: Resource, compact=false): string {
  const available=Math.max(0,resource.uses.maximum-resource.uses.used);
  const help=`${resource.name}\n${resource.uses.maximum} usos máximos registrados\n−${resource.uses.used} usos consumidos\n${resource.description}`;
  return `<header class="nr-resource-heading"><span class="nr-glyph">${nextIcon('sparkles')}</span><div>${compact?'':`<h3>${escape(resource.name)}</h3>`}<small>${escape(resourceRecoveryLabel(resource.uses.reset))}${available?'':' · Agotado'}</small></div><strong class="nr-count" tabindex="0" title="${escape(help)}" data-next-tip="${escape(help)}" aria-label="${available} de ${resource.uses.maximum} usos disponibles">${available}<small>/${resource.uses.maximum}</small></strong></header>${resourceMeter(resource)}`;
}

export function resourceRow(character: CharacterV2, resource: Resource, state: SheetInteraction, compact=false): string {
  const available=Math.max(0,resource.uses.maximum-resource.uses.used);
  const control=state.operational?workspaceControl(character,{...state,busy:state.busy||available===0},'resource:'+resource.id,'Usar','circle-check'):
    `<span class="ns-unavailable" tabindex="0" aria-disabled="true" data-next-tip="Usar ${escape(resource.name)} · disponible en Actual">${nextIcon('circle-check')}</span>`;
  return `<div class="ns-resource" data-resource-state="${available?'available':'exhausted'}"><div class="nr-resource-summary">${resourceHeader(resource,compact)}</div>${control}</div>`;
}

export interface RestPresentation {
  kind?: 'short-rest' | 'long-rest' | null;
  rolls?: number[];
  waiting?: boolean;
  busy?: boolean;
  conflict?: boolean;
  completed?: boolean;
  message?: string;
}

/** Preview uses exactly the shared resource command, without saving its result. */
export function previewRest(character: CharacterV2, kind: 'short-rest' | 'long-rest', rolls: number[] = []) {
  return applyCharacterResourceCommand(character, kind === 'short-rest' ? {kind, hitDiceRolls: rolls} : {kind}, {
    expectedRevision: character.revision, updatedAt: character.metadata.updatedAt,
  }).character;
}

export function restChanges(before: CharacterV2, after: CharacterV2): string[] {
  const changes: string[] = [];
  const add = (label: string, a: number, b: number, maximum?: number) => {
    if(a !== b) changes.push(`${label}: ${a} → ${b}${maximum === undefined ? '' : '/' + maximum}`);
  };
  add('PG',before.combat.hitPoints.current,after.combat.hitPoints.current,after.combat.hitPoints.maximum);
  add('Dados de Golpe',before.combat.hitDice.remaining,after.combat.hitDice.remaining,after.combat.hitDice.maximum);
  add('PG temporales',before.combat.hitPoints.temporary,after.combat.hitPoints.temporary);
  add('Agotamiento',before.combat.exhaustion,after.combat.exhaustion);
  for(const [level,slot] of Object.entries(before.spellcasting.slots)) {
    const next=after.spellcasting.slots[level];if(next)add('Espacios de nivel '+level,slot.maximum-slot.used,next.maximum-next.used,next.maximum);
  }
  for(const group of before.traits)for(const trait of group.traits){
    const next=after.traits.flatMap(g=>g.traits).find(t=>t.id===trait.id);
    if(next)add(trait.name,trait.uses.maximum-trait.uses.used,next.uses.maximum-next.uses.used,next.uses.maximum);
  }
  for(const item of before.inventory){
    const next=after.inventory.find(i=>i.id===item.id);if(!next)continue;
    // Unidentified equipment must not disclose its hidden name or capacities.
    const name=item.identification?.identified===false?'Objeto sin identificar':item.name;
    if(item.charges&&next.charges)add(name+' · cargas',item.charges.current,next.charges.current,next.charges.maximum);
    if(item.identification?.identified!==false)for(const feature of item.features){
      const changed=next.features.find(f=>f.id===feature.id);
      if(feature.uses&&changed?.uses)add(name+' · '+feature.name,feature.uses.current,changed.uses.current,changed.uses.maximum);
    }
  }
  const removed=before.combat.conditions.filter(condition=>!after.combat.conditions.some(c=>c.id===condition.id));
  for(const condition of removed)changes.push(condition.label+': finaliza');
  return changes;
}

export function restPanel(character: CharacterV2, state: RestPresentation = {}): string {
  const {hitPoints:hp,hitDice}=character.combat, rolls=state.rolls??[], kind=state.kind;
  const locked=state.busy||state.waiting||state.conflict, disabled=locked?'disabled':'';
  const context=`<div class="nr-context" aria-label="Estado antes del descanso"><span>${nextIcon('heart-pulse')}<span>PG <strong>${hp.current}<small>/${hp.maximum}</small></strong></span></span><span>${nextIcon('dices')}<span>Dados <strong>${hitDice.remaining}<small>/${hitDice.maximum} · d${hitDice.dieSize}</small></strong></span></span></div>`;
  const choice=(value:string,title:string,help:string,glyph:Parameters<typeof nextIcon>[0])=>`<button type="button" class="nr-rest-choice" data-rest-choice="${value}">${nextIcon(glyph)}<span><strong>${title}</strong><small>${help}</small></span>${nextIcon('chevron-right')}</button>`;
  let content='';
  if(state.completed)content='<p role="status">Descanso completado. Los cambios ya están guardados.</p><button type="button" data-rest-back>Preparar otro descanso</button>';
  else if(!kind)content=`<div class="nr-rest-choices" role="group" aria-label="Elegir descanso">${choice('short-rest','Descanso corto','1 hora · curación opcional con dados','moon')}${choice('long-rest','Descanso largo','8 horas · recuperación sin tiradas','bed')}</div><p class="nr-hint">Elegí un descanso para revisar sus efectos antes de completarlo.</p>`;
  else {
    const projected=previewRest(character,kind,rolls),changes=restChanges(character,projected);
    const constitution=abilityModifier(projectAbilityScore(character,'constitution')),sign=constitution>=0?'+':'';
    const remaining=hitDice.remaining-rolls.length, full=projected.combat.hitPoints.current>=projected.combat.hitPoints.maximum;
    const shape=!!character.spellcasting.druid?.form;
    content=`<div class="nr-section-heading"><h3>${nextIcon(kind==='short-rest'?'moon':'bed')}${kind==='short-rest'?'Descanso corto · 1 hora':'Descanso largo · 8 horas'}</h3><button type="button" data-rest-back ${locked||rolls.length?'disabled':''}>Cambiar</button></div>
      ${kind==='short-rest'?`<p class="nr-hint">Recuperás los recursos de descanso corto. Curarte con Dados de Golpe es opcional.</p>
      <section class="nr-hit-dice" aria-label="Dados de Golpe del descanso corto"><div class="nr-section-heading"><h3>${nextIcon('dices')}Curarte con Dados de Golpe</h3><span>${remaining}d${hitDice.dieSize} disponibles</span></div>
      <p class="nr-hint">${shape?'En Forma Salvaje usás los dados de la criatura; revertí para gastar los de tu ficha.':remaining===0?'Sin dados disponibles. Se recuperan con un descanso largo.':full?'Ya alcanzarás tus PG máximos.':`Tirá un d${hitDice.dieSize} y sumá Constitución (${sign}${constitution}). Después podés decidir si gastar otro.`}</p>
      ${rolls.length?`<ol class="nr-rolls">${rolls.map((roll,i)=>`<li>Dado ${i+1}: ${roll} ${sign}${constitution} CON · ${hitDieHealing(character,roll)} PG</li>`).join('')}</ol>`:''}
      <button type="button" class="nr-apply" data-rest-roll ${locked||remaining===0||full||shape?'disabled':''}>${nextIcon('dices')}${state.waiting?'Esperando resultado…':rolls.length?'Tirar otro Dado de Golpe':'Tirar un Dado de Golpe'}</button>
      <p class="nr-hint">${state.waiting?'Lanzá los dados en TaleSpire. Enviarlos a la bandeja todavía no aplica curación.':'Los dados y la curación se aplican al completar este descanso.'}</p></section>`:'<p class="nr-hint">Recuperás PG sin gastar dados. Se reponen hasta la mitad de tus Dados de Golpe máximos (mínimo uno), junto con los recursos correspondientes.</p><p class="nr-hint">Confirmá con el GM que cumpliste el descanso y que no recibiste otro descanso largo en las últimas 24 horas.</p>'}
      <section class="nr-preview" aria-label="Cambios al completar"><h3>Al completar</h3>${changes.length?`<ul>${changes.map(line=>`<li>${escape(line)}</li>`).join('')}</ul>`:'<p class="nr-hint">No hay contadores por recuperar.</p>'}</section>
      <button type="button" class="nr-apply" data-rest-complete ${disabled}>${nextIcon('circle-check')}Completar descanso ${kind==='short-rest'?'corto':'largo'}</button>
      ${rolls.length||state.conflict?`<button type="button" data-rest-discard ${state.waiting||state.busy?'disabled':''}>Descartar preparación sin aplicar</button>`:''}`;
  }
  return `<section class="np-rest nr-rest" aria-label="Descansos">${context}${state.message?`<p data-rest-status role="${state.conflict?'alert':'status'}">${escape(state.message)}</p>`:''}${content}</section>`;
}
