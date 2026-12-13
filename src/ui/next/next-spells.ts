import type { CharacterV2 } from "../../domain/character/character-v2";
import type { CharacterSpellV2 } from "../../domain/character/character-spell-model";
import { SAVE_DEFINITIONS } from "../../domain/character/character-checks";
import { saveDifficulty } from "../save-difficulty";
import { renderDamageTypes } from "../damage-types";
import { spellCastControls, spellCastExtras, compactSpellSelection } from "../spell-cast-controls";
import { itemIsIdentified } from "../../domain/equipment/equipment-identification";
import { projectEquipmentSpellSlots } from "../../domain/equipment/equipment-spell-slots";
import { projectSpellcasting, projectSpellDamageExpression } from "../../domain/character/character-projection";
import { spellSchoolKey, spellSchoolName, spellDamageTypeName, spellDamageTypeKeys } from "../../domain/spells/spell-catalog";
import { spellPersonalInfo } from "../spell-casting-filters";
import { escapeNext } from "./next-sheet";
import { nextIcon, type NextIcon } from "./next-icons";
import { consultation, workspaceControl, type SheetInteraction } from "./next-sheet-controls";

import { spellLaunchState } from '../spell-launch-state';
import { listCard, booleanFacet, textFacet, numericFacet, timeFacet, defaultListFilters, filterAndSort, listFilterPanel, listFilterToggle, type ListFacet, type ListFilters } from './next-list-filters';

export type SpellFilters = ListFilters;
export function spellFacets(character: CharacterV2): ListFacet<CharacterSpellV2>[] {
  const personalCache = new Map<CharacterSpellV2, ReturnType<typeof spellPersonalInfo>>();
  const personal = (spell: CharacterSpellV2) => {
    let info = personalCache.get(spell);
    if (!info) { info = spellPersonalInfo(character, spell); personalCache.set(spell, info); }
    return info;
  };
  return [
    {id:'level', label:'Nivel', values:s=>numericFacet(s.level,s.level ? `Nivel ${s.level}` : 'Truco')},
    {id:'castingTime', label:'Tiempo de lanzamiento', values:s=>timeFacet(s.definition?.castingTime)},
    {id:'damage', label:'Genera daño', values:s=>booleanFacet(s.definition ? !!s.definition.damageExpression && (!spellDamageTypeKeys(s.definition.damageType).includes('healing') || spellDamageTypeKeys(s.definition.damageType).some(type=>type!=='healing')) : undefined)},
    {id:'concentration', label:'Concentración', values:s=>booleanFacet(s.definition?.concentration,'Con concentración','Sin concentración')},
    {id:'duration', label:'Duración', values:s=>timeFacet(s.definition?.duration)},
    {id:'attackType', label:'Ataque o salvación', values:s=>textFacet(s.definition ? ({attack:'Ataque',save:'Salvación',none:'Sin ataque ni salvación'}[s.definition.attackType]) : '')},
    {id:'school', label:'Escuela', values:s=>textFacet(spellSchoolName(s.definition?.school))},
    {id:'damageType', label:'Tipo de daño o curación', values:s=>spellDamageTypeKeys(s.definition?.damageType).flatMap(type=>textFacet(spellDamageTypeName(type)))},
    {id:'availability', label:'Estado de lanzamiento', values:s=>booleanFacet(spellLaunchState(character,s).canLaunch,'Listo para usar','No listo para usar')},
    {id:'requiresPreparation', label:'Requiere preparación', values:s=>booleanFacet(personal(s).preparation!=='unnecessary')},
    {id:'preparation', label:'Preparación', values:s=>[{key:personal(s).preparation,label:personal(s).preparation==='prepared'?'Preparado':personal(s).preparation==='unprepared'?'Sin preparar':'No requiere preparación'}]},
    {id:'ritual', label:'Ritual', values:s=>booleanFacet(s.definition?.ritual)},
    {id:'range', label:'Alcance', values:s=>textFacet(s.definition?.range)},
    {id:'components', label:'Componentes', values:s=>textFacet(s.definition?.components)},
    {id:'saveAbility', label:'Característica de salvación', values:s=>textFacet(s.definition?.attackType==='save' ? SAVE_DEFINITIONS[s.definition.saveAbility as keyof typeof SAVE_DEFINITIONS]?.label || s.definition.saveAbility : '')},
    {id:'origin', label:'Origen', values:s=>textFacet(personal(s).learningLabel)},
    {id:'ability', label:'Característica de lanzamiento', values:s=>textFacet(SAVE_DEFINITIONS[personal(s).ability as keyof typeof SAVE_DEFINITIONS]?.label)},
    {id:'active', label:'Efecto activo', values:s=>booleanFacet(s.effect.active)},
  ];
}
// The definitions are character-dependent; only their ids are needed for initial local state.
export const defaultSpellFilters = (): SpellFilters => defaultListFilters(['level','castingTime','damage','concentration','duration','attackType','school','damageType','availability','requiresPreparation','preparation','ritual','range','components','saveAbility','origin','ability','active'].map(id=>({id})));
const schools: Record<string, NextIcon> = { abjuration:"shield", divination:"eye", conjuration:"orbit", enchantment:"heart-handshake", evocation:"flame", illusion:"drama", necromancy:"skull", transmutation:"refresh-cw" };
const signed = (value: number) => `${value >= 0 ? "+" : ""}${value}`;

export function spellCard(character: CharacterV2, spell: CharacterSpellV2, state:SheetInteraction): string {
  const definition=spell.definition, personal=spellPersonalInfo(character,spell), projection=projectSpellcasting(character,spell);
  const school=spellSchoolKey(definition?.school), schoolName=spellSchoolName(definition?.school), icon=schools[school]??"book-open";
  const schoolHelp=schoolName?`Escuela: ${schoolName}`:"Escuela sin registrar";
  const preparation=personal.preparation, label=preparation==="prepared"?"Preparado":preparation==="unprepared"?"Sin preparar":"No requiere preparación";
  const casting = spellCastControls(character, spell);
  const pending = state.spellResolutions?.get(character.id + ':' + spell.id);
  const otherPending = [...state.spellResolutions?.keys() ?? []].some(key => key.startsWith(character.id + ':') && key !== character.id + ':' + spell.id);
  const stage = pending?.stage;
  const waiting = stage?.startsWith('waiting-') || stage === 'committing';
  const control = (resolution: 'launch'|'attack'|'damage'|'cancel'|'commit', label: string, icon: NextIcon) => `<button type="button" class="ns-operation nc-resolve nc-resolve-${resolution}" data-next-spell-id="${escapeNext(spell.id)}" data-next-spell-resolution="${resolution}" aria-label="${escapeNext(label)}${resolution==='cancel'?' · registrar el conjuro sin daño':''}" data-next-tip="${resolution==='cancel'?'Ataque fallido: finalizar y gastar el conjuro sin tirar daño':escapeNext(label)}" ${state.busy || otherPending || waiting || character.combat.hitPoints.current <= 0 ? 'disabled' : ''}>${nextIcon(icon)}${resolution==='cancel'?`<span class="ns-sr-only">${label}</span>`:`<span>${label}</span>`}</button>`;
  const first = definition?.attackType === 'attack' ? control('attack','Ataque','target') : projectSpellDamageExpression(character,spell) ? control('damage','Daño','swords') : control('launch','Lanzar','sparkles');
  const resolution = stage === 'commit' ? control('commit','Registrar gasto','sparkles')
    : stage === 'damage' ? control('damage','Daño','swords') + (pending?.canCancel ? control('cancel','Cancelar daño','x') : '')
    : stage === 'attack' ? control('attack','Ataque','target')
    : waiting ? `<span class="nc-awaiting" role="status" tabindex="-1" data-next-spell-status="${escapeNext(spell.id)}">${nextIcon('history')}${stage==='committing'?'Registrando…':'Esperando resultado…'}</span>`
    : casting.canLaunch ? first : '';
  const controls=state.operational && (casting.canLaunch || pending) ? compactSpellSelection(casting.selection) + resolution : '';
  const tag=(glyph:NextIcon,text:string,help:string,tone:string)=>`<span class="nc-tag ${tone}" tabindex="0" aria-label="${escapeNext(help)}" data-next-tip="${escapeNext(help)}">${nextIcon(glyph)}${text?`<span>${text}</span>`:`<span class="ns-sr-only">${escapeNext(help)}</span>`}</span>`;
  const fact=(glyph:NextIcon,value:string,help:string,tone="")=>`<span class="na-fact ${tone}" tabindex="0" data-next-focus="spell:${escapeNext(spell.id)}:${glyph}" aria-label="${escapeNext(help)}" data-next-tip="${escapeNext(help)}">${nextIcon(glyph)}<span>${escapeNext(value)}</span></span>`;
  const damage=projectSpellDamageExpression(character,spell), healing=spellDamageTypeKeys(definition?.damageType).includes("healing");
  const save=saveDifficulty(definition?.saveAbility??"",projection.saveDc);
  const facts=[
    definition?.castingTime?fact("play",definition.castingTime,`Tiempo de lanzamiento: ${definition.castingTime}`):"",
    definition?.range?fact("route",definition.range,`Alcance: ${definition.range}`):"",
    definition?.duration?fact("history",definition.duration,`Duración: ${definition.duration}`):"",
    definition?.attackType==="attack"?fact("target",signed(projection.attackModifier),`Ataque de conjuro: 1d20${signed(projection.attackModifier)}\nDesglose de aportes no disponible.`,"na-attack"):"",
    definition?.attackType==="save"?fact("shield-check",save.text,`${save.help}\nDesglose de aportes no disponible.`,"na-attack"):"",
    damage?fact(healing?"heart-pulse":"swords",damage,`${healing?"Curación":"Daño"} a nivel base: ${damage}${definition?.damageType?` · ${spellDamageTypeName(definition.damageType)}`:""}`,healing?"nc-healing":"na-damage"):"",
    damage&&definition?.damageType?`<span class="na-damage-type">${renderDamageTypes(definition.damageType)}</span>`:"",
  ].join("");
  return `<article class="na-card nc-card" data-next-spell-card="${escapeNext(spell.id)}" data-spell-school="${schools[school]?school:"other"}" data-preparation="${preparation}"><details data-next-detail="${escapeNext(spell.id)}"><summary class="na-summary" data-next-tip="Ver regla completa"><button type="button" class="na-glyph nc-school" data-next-focus="spell:${escapeNext(spell.id)}:school" data-next-tip="${escapeNext(schoolHelp)}" aria-label="${escapeNext(schoolHelp)}">${nextIcon(icon)}</button><span class="na-name"><strong>${escapeNext(spell.name)}</strong><small>${spell.level===0?"Truco":`N${spell.level}`}</small></span>${nextIcon("chevron-down")}</summary><div class="na-description"><p class="next-description">${escapeNext(definition?.description||"Sin descripción.")}</p>${definition?.higherLevels?`<p>A niveles superiores: ${escapeNext(definition.higherLevels)}</p>`:""}${definition?.components?`<p>Componentes: ${escapeNext(definition.components)}${definition.material?` · ${escapeNext(definition.material)}`:""}</p>`:""}<p>${escapeNext(personal.learningLabel)}</p></div></details><div class="na-card-meta"><div class="nc-tags">${tag(preparation==="unprepared"?"circle-dashed":"circle-check",preparation==="unnecessary"?"":label,label,preparation)}${definition?.concentration?tag("focus","C","Requiere concentración","concentration"):""}${definition?.ritual?tag("book-open","R","Admite ritual","ritual"):""}${spell.effect.active?tag("star","Activo","Efecto activo","prepared"):""}</div>${facts?`<div class="na-facts">${facts}</div>`:""}${controls?`<div class="na-game-controls">${controls}</div>${casting.canLaunch?`<div class="nc-cast-extras">${spellCastExtras(character,spell)}</div>`:""}`:""}</div></article>`;
}

export function characterSpells(character: CharacterV2, filters: SpellFilters, state:SheetInteraction=consultation, cards?:Map<string,string>): string {
  const hidden=character.inventory.filter(item=>!itemIsIdentified(item)).map(item=>item.id);
  const spells=character.spellcasting.spells.filter(spell=>!hidden.some(id=>spell.casting?.source.startsWith(`inventory:${id}:`)))
;
  const pools=Array.from({length:9},(_,i)=>({level:i+1,...projectEquipmentSpellSlots(character,i+1)})).filter(pool=>pool.maximum>0);
  const facets=spellFacets(character);
  const search = (spell: typeof spells[number]) => `${spell.name} ${spell.definition?.school??''} ${spell.definition?.description??''}`;
  const visible=filterAndSort(spells,facets,filters,search);
  return `<section class="na-actions nc-spells" aria-label="Conjuros"><div class="na-heading"><h2>Conjuros <small>${spells.length}</small></h2>${state.operational?`<div class="nc-heading-controls">${workspaceControl(character,state,"learn-spells","Aprender conjuros","book-open")}${workspaceControl(character,state,"prepare","Preparar conjuros","circle-check")}${workspaceControl(character,state,"edit-spells","Editar conjuros","pencil")}</div>`:`<span class="na-consultation" tabindex="0" data-next-tip="Consulta de conjuros. Preparación y lanzamiento disponibles en Actual.">${nextIcon("eye")}Consulta</span>`}</div>${pools.length?`<div class="nc-pools" role="group" aria-label="Espacios de conjuro">${pools.map(pool=>{const remaining=Math.max(0,Math.min(pool.maximum,pool.maximum-pool.used));return `<div class="nc-pool ${remaining===0?"exhausted":""}" tabindex="0" data-next-focus="spell-pool:${pool.level}" data-next-tip="Espacios de nivel ${pool.level}: ${remaining}/${pool.maximum} disponibles"><span>N${pool.level}</span><strong>${remaining}<small>/${pool.maximum}</small></strong><span class="nc-pool-meter" role="progressbar" aria-label="Espacios de nivel ${pool.level}" aria-valuemin="0" aria-valuemax="${pool.maximum}" aria-valuenow="${remaining}"><span style="width:${remaining/pool.maximum*100}%"></span></span></div>`;}).join("")}</div>`:""}<div class="nc-toolbar"><label class="nc-search">${nextIcon("search")}<input type="search" data-next-spell-query aria-label="Buscar conjuros" placeholder="Buscar conjuro…" value="${escapeNext(filters.query)}"></label>${listFilterToggle('spells','conjuros',filters)}</div>${listFilterPanel('spells','conjuros',spells,facets,filters,false,true,search)}<div class="na-list">${visible.map(spell=>listCard(cards,'spell:'+spell.id,()=>spellCard(character,spell,state))).join("")||`<p class="na-empty">${spells.length?"Sin conjuros con estos filtros.":"Sin conjuros registrados."}</p>${filters.criteria.some(row=>row.values!==null)||filters.query?'<button type="button" data-next-spell-reset>Limpiar filtros</button>':""}`}</div></section>`;
}
