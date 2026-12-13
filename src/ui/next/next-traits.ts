import type {CharacterV2} from '../../domain/character/character-v2';
import {SAVE_DEFINITIONS,SKILL_DEFINITIONS} from '../../domain/character/character-checks';
import {classResource} from './next-resource-controls';
import {resourceRow,resourceRecoveryLabel} from './next-recovery';
import {escapeNext as esc} from './next-sheet';
import {nextIcon} from './next-icons';
import {canPlay,workspaceControl,type SheetInteraction} from './next-sheet-controls';
import {defaultListFilters,filterAndSort,listFilterPanel,listFilterToggle,textFacet,booleanFacet,type ListFacet,type ListFilters} from './next-list-filters';

export type TraitEntry=CharacterV2['traits'][number]['traits'][number]&{groupId:string;groupTitle:string};
export const traitEntries=(c:CharacterV2):TraitEntry[]=>c.traits.flatMap(group=>group.traits.map(trait=>({...trait,groupId:group.id,groupTitle:group.title})));
export const traitFacets:readonly ListFacet<TraitEntry>[]=[
  {id:'group',label:'Grupo',values:t=>textFacet(t.groupTitle)},
  {id:'resource',label:'Con contador',values:t=>booleanFacet(t.uses.maximum>0)},
  {id:'available',label:'Disponibilidad',values:t=>textFacet(t.uses.maximum===0?'Sin contador':t.uses.used<t.uses.maximum?'Disponible':'Agotado')},
  {id:'recovery',label:'Recuperación',values:t=>textFacet(t.uses.maximum?resourceRecoveryLabel(t.uses.reset):'Sin contador')},
  {id:'effect',label:'Efecto activo',values:t=>booleanFacet(t.effect.active)},
];
export const defaultTraitFilters=()=>defaultListFilters(traitFacets);
const adjustmentLabels:Record<string,string>={attributes:'Características',skills:'Habilidades e iniciativa',saves:'Salvaciones',senses:'Pasivas',combatStats:'Combate',all:'Todos',Initiative:'Iniciativa',AC:'Clase de armadura',SpellAttack:'Ataque con conjuros',SpellSaveDC:'CD de conjuros',SpellAttackandSave:'Ataque y CD de conjuros',CarryWeightBonus:'Capacidad de carga',PassivePerception:'Percepción pasiva',PassiveInvestigation:'Investigación pasiva',PassiveInsight:'Perspicacia pasiva',...Object.fromEntries(Object.entries(SAVE_DEFINITIONS).map(([key,d])=>[key,d.label])),...Object.fromEntries(Object.entries(SKILL_DEFINITIONS).map(([key,d])=>[key,d.label]))};

export function characterTraits(c:CharacterV2,filters:ListFilters,state:SheetInteraction):string{
  const search = (t: TraitEntry) => `${t.name} ${t.description} ${t.groupTitle} ${t.effect.description}`;
  const entries=traitEntries(c),visible=filterAndSort(entries,traitFacets,filters,search);
  const button=(t:TraitEntry,action:string,label:string,icon:Parameters<typeof nextIcon>[0],disabled=false)=>`<button type="button" class="ns-operation" data-next-trait="${esc(t.id)}" data-trait-command="${action}" aria-label="${esc(label+': '+t.name)}" data-next-focus="trait:${esc(t.id)}:${action}" ${!canPlay(c,state)||disabled?'disabled':''}>${nextIcon(icon)}<span>${label}</span></button>`;
  return `<section class="nt-traits" aria-label="Rasgos y recursos"><div class="na-heading"><h2 tabindex="-1">Rasgos y recursos <small>${entries.length}</small></h2>${workspaceControl(c,state,'edit-traits','Editar rasgos','pencil')}</div><div class="nc-toolbar"><label class="nc-search">${nextIcon('search')}<input type="search" data-next-trait-query data-next-focus="trait-query" aria-label="Buscar rasgos y recursos" placeholder="Buscar rasgo…" value="${esc(filters.query)}"></label>${listFilterToggle('traits','rasgos',filters)}</div>${listFilterPanel('traits','rasgos',entries,traitFacets,filters,false,true,search)}<div class="na-list">${visible.map(t=>{
    const linked=classResource(c,t.id);
    return `<article class="na-card nt-card" data-next-trait-card="${esc(t.id)}"><details data-next-detail="trait-rule:${esc(t.id)}"><summary class="na-summary"><span class="na-glyph">${nextIcon(t.uses.maximum?'sparkles':'bookmark')}</span><span class="na-name"><strong>${esc(t.name)}</strong><small>${esc(t.groupTitle)}</small></span>${nextIcon('chevron-down')}</summary><div class="na-description"><p class="next-description">${esc(t.description||'Sin descripción.')}</p>${t.adjustment?`<p class="next-meta">${esc(adjustmentLabels[t.adjustment.category]??t.adjustment.category)} · ${esc(adjustmentLabels[t.adjustment.subcategory]??t.adjustment.subcategory)} ${t.adjustment.value>=0?'+':''}${t.adjustment.value}${t.adjustment.advantage?' · Ventaja':''}${t.adjustment.disadvantage?' · Desventaja':''}</p>`:''}</div></details>
      ${t.uses.maximum?resourceRow(c,t,state,true):''}
      ${!linked&&t.uses.maximum&&state.operational?`<div class="nt-secondary">${button(t,'recover','Recuperar un uso','undo-2',t.uses.used===0)}</div>`:''}
      ${t.effect.description||t.effect.active?`<div class="nt-effect" data-effect-state="${t.effect.active?'active':'inactive'}"><span>${nextIcon('sparkles')}<span><strong>${t.effect.active?'Efecto activo':'Efecto inactivo'}</strong><small>${esc(t.effect.description||t.name)}</small></span></span>${state.operational?button(t,'effect',t.effect.active?'Desactivar':'Activar','sparkles'):''}</div>`:''}</article>`;
  }).join('')||`<p class="na-empty">${entries.length?'Sin rasgos con estos filtros.':'Todavía no hay rasgos registrados. Agregá un grupo y su primer rasgo desde Editar rasgos.'}</p>`}</div></section>`;
}
