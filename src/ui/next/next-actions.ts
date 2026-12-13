import {featureControl,itemPending} from './next-equipment-controls';
import { inventoryEquipmentDefinition } from '../../domain/equipment/equipment-live';
import { hasNativeWeaponEffects } from '../../domain/equipment/equipment-weapon-effects';
import { SAVE_DEFINITIONS } from '../../domain/character/character-checks';
import { renderDamageTypes } from '../damage-types';
import { listCard, booleanFacet, textFacet, timeFacet, defaultListFilters, filterAndSort, listFilterPanel, listFilterToggle, type ListFacet, type ListFilters } from './next-list-filters';
import type { CharacterV2 } from "../../domain/character/character-v2";
import type { CharacterActionV2 } from "../../domain/character/character-action-model";
import { itemIsIdentified } from "../../domain/equipment/equipment-identification";
import { projectActionAttackModifier, projectActionDamageBonus } from "../../domain/character/character-projection";
import { escapeNext } from "./next-sheet";
import { nextIcon, type NextIcon } from "./next-icons";
import { consultation, workspaceControl, type SheetInteraction } from "./next-sheet-controls";

type Category = CharacterActionV2["categories"][number];
export type ActionFilter = "all" | Category;
export const actionKinds: readonly { id: ActionFilter; label: string; icon: NextIcon }[] = [
  { id: "all", label: "Todas", icon: "library" },
  { id: "attack", label: "Ataques", icon: "swords" },
  { id: "action", label: "Acciones", icon: "play" },
  { id: "bonus-action", label: "Adicionales", icon: "zap" },
  { id: "reaction", label: "Reacciones", icon: "undo-2" },
  { id: "other", label: "Otras", icon: "ellipsis" },
];
export const actionFacets: readonly ListFacet<CharacterActionV2>[] = [
  {id:'category',label:'Categoría',options:actionKinds.filter(kind=>kind.id!=='all').map(kind=>({key:kind.id,label:kind.label})),values:a=>a.categories.map(key=>({key,label:actionKinds.find(kind=>kind.id===key)!.label}))},
  {id:'activation',label:'Activación',values:a=>timeFacet(a.activation)},
  {id:'damage',label:'Genera daño',values:a=>booleanFacet(!!a.damageExpression && !/^(healing|curaci[oó]n)$/i.test(a.damageType))},
  {id:'damageType',label:'Tipo de daño',values:a=>textFacet(a.damageType)},
  {id:'reach',label:'Alcance',values:a=>textFacet(a.reach)},
  {id:'ability',label:'Característica',values:a=>textFacet(a.ability ? SAVE_DEFINITIONS[a.ability].label : '')},
  {id:'proficient',label:'Competencia',values:a=>booleanFacet(a.proficient)},
  {id:'weaponType',label:'Tipo de arma',values:a=>textFacet(a.weaponType)},
  {id:'properties',label:'Propiedades',values:a=>textFacet(a.properties)},
  {id:'rollMode',label:'Modo de tirada',values:a=>textFacet({normal:'Normal',advantage:'Ventaja',disadvantage:'Desventaja'}[a.rollMode])},
  {id:'source',label:'Origen',values:a=>textFacet(a.inventoryItemId?'Objeto':'Ficha')},
];
export type ActionFilters = ListFilters;
export const defaultActionFilters = (): ActionFilters => defaultListFilters(actionFacets);
const labels: Record<Category, string> = { attack: "Ataque", action: "Acción", "bonus-action": "Adicional", reaction: "Reacción", other: "Otra" };
const signed = (value: number) => `${value >= 0 ? "+" : ""}${value}`;

export function actionCard(character: CharacterV2, action: CharacterActionV2, state:SheetInteraction): string {
  const kind = (["reaction", "bonus-action", "attack", "action", "other"] as const).find(kind => action.categories.includes(kind))!;
  const glyph = actionKinds.find(entry => entry.id === kind)!.icon;
  const fact = (icon: NextIcon, value: string, label: string, tone = "") => `<span class="na-fact ${tone}" tabindex="0" data-next-focus="action:${escapeNext(action.id)}:${icon}" aria-label="${escapeNext(label)}" data-next-tip="${escapeNext(label)}">${nextIcon(icon)}<span>${escapeNext(value)}</span></span>`;
  const attack = projectActionAttackModifier(character, action);
  const bonus = projectActionDamageBonus(character, action);
  const damage = action.damageExpression ? action.damageExpression + (bonus ? signed(bonus) : "") : "";
  const weapon = character.inventory.find(item => item.id === action.inventoryItemId);
  const nativeWeapon = !!weapon && hasNativeWeaponEffects(weapon);
  const pending=state.actionResolutions?.get(character.id+':'+action.id),stage=pending?.stage;
  const waiting=stage?.startsWith('waiting-')||stage==='committing';
  const otherPending=[...state.actionResolutions?.keys()??[]].some(key=>key.startsWith(character.id+':')&&key!==character.id+':'+action.id);
  const weaponOptions=state.operational&&nativeWeapon&&(stage==='damage'||stage==='waiting-damage')?`<div class="na-impact-options"><label><span class="ns-sr-only">Resultado del impacto</span><select aria-label="Resultado del impacto" title="Elegí 20 natural sólo si el dado mostró 20." ${waiting?'disabled':''} data-next-weapon-outcome data-next-weapon-action="${escapeNext(action.id)}"><option value="hit">Normal</option><option value="critical">Crítico</option><option value="natural-20">20 natural</option></select></label>${weapon&&inventoryEquipmentDefinition(weapon)?.capabilities.some(capability=>capability.id==='phase-blade')?`<label><input type="checkbox" data-next-phase-blade data-next-weapon-action="${escapeNext(action.id)}" ${waiting?'disabled':''} checked>Hoja Fásica con 20 natural</label>`:''}</div>`:'';
  const control=(resolution:'launch'|'attack'|'damage'|'cancel'|'commit',label:string,icon:NextIcon)=>`<button type="button" class="ns-operation na-resolve na-resolve-${resolution}" data-next-action-id="${escapeNext(action.id)}" data-next-action-resolution="${resolution}" aria-label="${escapeNext(label)}" data-next-tip="${resolution==='cancel'?'Ataque fallido: finalizar sin daño':escapeNext(label)}" ${state.busy||otherPending||waiting||character.combat.hitPoints.current<=0?'disabled':''}>${nextIcon(icon)}${resolution==='cancel'?`<span class="ns-sr-only">${label}</span>`:`<span>${label}</span>`}</button>`;
  const controls=state.operational?(stage==='commit'?control('commit','Finalizar acción','check')
    :stage==='damage'?control('damage','Daño','swords')+(pending?.canCancel?control('cancel','Cancelar daño','x'):'')
    :waiting?`<span class="nc-awaiting" role="status" tabindex="-1" data-next-action-status="${escapeNext(action.id)}">${nextIcon('history')}${stage==='committing'?'Registrando…':'Esperando resultado…'}</span>`
    :action.categories.includes('attack')?control('attack','Ataque','target'):damage?control('damage','Daño','swords'):control('launch','Usar','play')):'';
  const facts = [
    action.reach ? fact("route", action.reach, `Alcance: ${action.reach}`) : "",
    action.categories.includes("attack") ? fact("target", signed(attack), `Ataque: 1d20${signed(attack)}\nBono de ataque total: ${signed(attack)}. Desglose de aportes no disponible.`, "na-attack") : "",
    damage ? fact("swords", damage, `Daño: ${damage}${action.damageType ? ` · ${action.damageType}` : ""}\nBonificación total de daño: ${signed(bonus)}. Desglose de aportes no disponible.`, "na-damage") : "",
    action.damageType && damage ? `<span class="na-damage-type">${renderDamageTypes(action.damageType)}</span>` : "",
  ].join("");
  return `<article class="na-card na-action-card" data-next-action-card="${escapeNext(action.id)}" data-action-kind="${kind}"><details data-next-detail="${escapeNext(action.id)}"><summary class="na-summary" data-next-tip="${escapeNext(action.categories.map(category => labels[category]).join(" · "))}\nVer regla completa"><span class="na-glyph">${nextIcon(glyph)}</span><span class="na-name"><strong>${escapeNext(action.name)}</strong><small>${escapeNext(action.activation || labels[kind])}</small></span>${nextIcon("chevron-down")}</summary><div class="na-description"><p class="next-description">${escapeNext(action.description || "Sin descripción.")}</p>${action.properties ? `<p>${escapeNext(action.properties)}</p>` : ""}${action.weaponType ? `<p>${escapeNext(action.weaponType)}</p>` : ""}</div></details>${facts||state.operational ? `<div class="na-card-meta"><div class="na-facts">${facts}</div><div class="na-game-controls">${controls}</div>${weaponOptions}</div>` : ""}</article>`;
}

/** Presentation only: filtering never changes campaign data or executes an action. */
export function characterActions(character: CharacterV2, filters: ActionFilters, state:SheetInteraction=consultation, cards?:Map<string,string>): string {
  const hidden = new Set(character.inventory.filter(item => !itemIsIdentified(item)).map(item => item.id));
  const sourceFeatures=character.inventory.filter(item=>itemIsIdentified(item)).flatMap(item=>item.features.filter(feature=>feature.showInActions&&!character.spellcasting.spells.some(s=>s.casting?.kind==='item'&&s.casting.source===`inventory:${item.id}:${feature.id}`)).map(feature=>({item,feature})));
  const featureMap=new Map(sourceFeatures.map(({item,feature})=>[`feature:${item.id}:${feature.id}`,{item,feature}]));
  const projected:CharacterActionV2[]=sourceFeatures.map(({item,feature})=>({id:`feature:${item.id}:${feature.id}`,order:feature.order,name:feature.name,categories:[feature.rolls.some(roll=>/ataque|attack/i.test(roll.label))?'attack':feature.kind==='bonus-action'?'bonus-action':feature.kind==='reaction'?'reaction':'action'],activation:feature.kind==='bonus-action'?'Acción adicional':feature.kind==='reaction'?'Reacción':'Acción',reach:'',ability:null,proficient:false,attackBonus:0,damageExpression:feature.rolls.find(roll=>/daño|damage/i.test(roll.label))?.expression??'',damageBonus:0,damageType:'',weaponType:'',properties:'',description:item.name+' '+feature.description,inventoryItemId:item.id,rollMode:'normal'}));
  const actions = [...character.actions.filter(action => !action.inventoryItemId || !hidden.has(action.inventoryItemId)),...projected];
  const search = (action: typeof actions[number]) => `${action.name} ${action.description} ${action.properties}`;
  const visible = filterAndSort(actions,actionFacets,filters,search);
  return `<section class="na-actions" aria-label="Acciones"><div class="na-heading"><h2>Acciones <small>${actions.length}</small></h2>${state.operational?workspaceControl(character,state,"edit-actions","Editar acciones","pencil"):`<span class="na-consultation" tabindex="0" data-next-tip="Consulta de acciones. Para tirar o usar recursos, volvé a Actual.">${nextIcon("eye")}Consulta</span>`}</div><div class="nc-toolbar"><label class="nc-search">${nextIcon('search')}<input type="search" data-next-action-query aria-label="Buscar acciones" placeholder="Buscar acción…" value="${escapeNext(filters.query)}"></label>${listFilterToggle('actions','acciones',filters)}</div>${listFilterPanel('actions','acciones',actions,actionFacets,filters,false,true,search)}<div class="na-list">${visible.map(action => listCard(cards,'action:'+action.id,()=>{const source=featureMap.get(action.id);if(!source)return actionCard(character,action,state);const pending=state.equipmentResolutions?.get(character.id+':'+source.item.id);return `<article class="na-card ne-feature-action"><h3>${escapeNext(source.item.name)}</h3>${featureControl(character,source.item,source.feature,state)}${pending?.featureId===source.feature.id?itemPending(character,source.item,state):''}</article>`;})).join("") || `<p class="na-empty">${actions.length ? "Sin acciones de este tipo." : "Sin acciones registradas."}</p>${filters.criteria.some(row=>row.values!==null)||filters.query ? '<button type="button" data-next-action-reset>Ver todas</button>' : ""}`}</div></section>`;
}
