import {itemCapabilities,itemOperation,equipmentOngoing} from './next-equipment-controls';
import {actionCard} from './next-actions';
import {spellCard} from './next-spells';
import { listCard, booleanFacet, textFacet, numericFacet, defaultListFilters, filterAndSort, listFilterPanel, listFilterToggle, type ListFacet, type ListFilters } from './next-list-filters';
import type { CharacterV2 } from "../../domain/character/character-v2";
import type { CharacterInventoryItemV2 } from "../../domain/character/character-inventory-model";
import { CURRENCY_DENOMINATIONS } from "../../domain/character/character-currency";
import { projectInventory } from "../../domain/character/character-projection";
import { itemIsIdentified, unidentifiedItemView } from "../../domain/equipment/equipment-identification";
import { equipmentPropertyLabel } from "../../domain/equipment/equipment-constants";
import { escapeNext } from "./next-sheet";
import { nextIcon, type NextIcon } from "./next-icons";
import { consultation, workspaceControl, type SheetInteraction } from "./next-sheet-controls";

export const equipmentFilters: readonly { id:string; label:string; icon:NextIcon }[] = [
  {id:"all",label:"Todo",icon:"backpack"},{id:"equipped",label:"Equipado",icon:"shirt"},
  {id:"weapon",label:"Armas",icon:"swords"},{id:"armor",label:"Defensas",icon:"shield"},
  {id:"consumable",label:"Consumibles",icon:"flask-conical"},{id:"magic",label:"Mágico",icon:"sparkles"},
  {id:"other",label:"Otros",icon:"archive"},
];
export type EquipmentFilters = ListFilters;
export const equipmentFacets: readonly ListFacet<CharacterInventoryItemV2>[] = [
  {id:'kind',label:'Tipo de objeto',options:equipmentFilters.filter(kind=>!['all','equipped'].includes(kind.id)).map(kind=>({key:kind.id,label:kind.label})),values:i=>[{key:itemKind(i),label:equipmentFilters.find(kind=>kind.id===itemKind(i))?.label??'Sin identificar'}]},
  {id:'category',label:'Categoría registrada',values:i=>textFacet(i.category)},
  {id:'equipped',label:'Equipado',values:i=>itemIsIdentified(i)?booleanFacet(i.equipped,'Equipado','Guardado'):[]},
  {id:'magic',label:'Mágico',values:i=>itemIsIdentified(i)?booleanFacet(magical(i)):[]},
  {id:'attuned',label:'Sintonizado',values:i=>itemIsIdentified(i)?booleanFacet(i.attuned):[]},
  {id:'requiresAttunement',label:'Requiere sintonización',values:i=>itemIsIdentified(i)?booleanFacet(i.requiresAttunement):[]},
  {id:'consumable',label:'Consumible',values:i=>itemIsIdentified(i)?booleanFacet(i.consumable):[]},
  {id:'usable',label:'Utilizable',values:i=>itemIsIdentified(i)?booleanFacet(i.usable):[]},
  {id:'charges',label:'Estado de cargas',values:i=>itemIsIdentified(i)?textFacet(!i.charges?'Sin cargas':i.charges.current>0?'Con cargas disponibles':'Agotado'):[]},
  {id:'active',label:'Efecto activo',values:i=>itemIsIdentified(i)?booleanFacet(i.effect.active):[]},
  {id:'identified',label:'Identificación',values:i=>booleanFacet(itemIsIdentified(i),'Identificado','Sin identificar')},
  {id:'group',label:'Grupo',values:i=>itemIsIdentified(i)?textFacet(i.group):[]},
  {id:'quantity',label:'Cantidad',values:i=>numericFacet(i.quantity)},
  {id:'weight',label:'Peso unitario',values:i=>numericFacet(i.unitWeight,`${i.unitWeight} lb`)},
  {id:'totalWeight',label:'Peso total',values:i=>numericFacet(i.unitWeight*i.quantity,`${i.unitWeight*i.quantity} lb`)},
  {id:'cost',label:'Valor unitario',values:i=>itemIsIdentified(i)?[{key:`${i.cost.quantity}:${i.cost.unit}`,label:`${i.cost.quantity} ${i.cost.unit}`,rank:i.cost.quantity*({cp:1,sp:10,ep:50,gp:100,pp:1000}[i.cost.unit]??1)}]:[]},
  {id:'damage',label:'Genera daño',values:i=>itemIsIdentified(i)?booleanFacet(!!i.weapon?.damageExpression):[]},
  {id:'damageType',label:'Tipo de daño',values:i=>textFacet(i.weapon?.damageType)},
  {id:'weaponCategory',label:'Categoría de arma',values:i=>textFacet(i.weapon?.category)},
  {id:'armorCategory',label:'Categoría de defensa',values:i=>textFacet(i.armor?.armorCategory)},
  {id:'properties',label:'Propiedades',values:i=>i.properties.flatMap(value=>textFacet(equipmentPropertyLabel(value)))},
];
export const defaultEquipmentFilters=():EquipmentFilters=>defaultListFilters(equipmentFacets);
const normalized=(value:string)=>value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("es");
const number=(value:number)=>value.toLocaleString("es-AR",{maximumFractionDigits:2});
function magical(item:CharacterInventoryItemV2):boolean {
  return itemIsIdentified(item)&&(item.requiresAttunement||/magic|maravillos|wondrous/.test(normalized(item.category))||item.properties.some(value=>["magic","magica","magico"].includes(normalized(value))));
}
function itemKind(item:CharacterInventoryItemV2):string {
  if(!itemIsIdentified(item))return "unknown";
  const category=normalized(item.category);
  if(item.armor||/armor|armadura|shield|escudo/.test(category))return "armor";
  if(item.weapon||/weapon|arma/.test(category))return "weapon";
  if(item.consumable||/potion|pocion|scroll|pergamino/.test(category))return "consumable";
  return magical(item)?"magic":"other";
}
function itemCard(character:CharacterV2,item:CharacterInventoryItemV2,state:SheetInteraction):string {
  const known=itemIsIdentified(item),kind=itemKind(item),category=equipmentFilters.find(filter=>filter.id===kind);
  const label=known?(kind==="other"?item.category||"Objeto":category!.label):"Sin identificar";
  const tag=(glyph:NextIcon,text:string,help:string,tone="")=>`<span class="ne-tag ${tone}" tabindex="0" aria-label="${escapeNext(help)}" data-next-tip="${escapeNext(help)}">${nextIcon(glyph)}<span>${escapeNext(text)}</span></span>`;
  const fact=(glyph:NextIcon,text:string,help:string)=>`<span class="na-fact" tabindex="0" data-next-focus="equipment:${escapeNext(item.id)}:${glyph}" aria-label="${escapeNext(help)}" data-next-tip="${escapeNext(help)}">${nextIcon(glyph)}<span>${escapeNext(text)}</span></span>`;
  const units:Record<string,string>={gp:"PO",sp:"PP",cp:"PC",ep:"PE",pp:"PPL"};
  const unit=units[item.cost.unit]??item.cost.unit;
  const details=[item.description||"Sin descripción.",item.properties.map(equipmentPropertyLabel).join(" · "),item.effect.description,
    ...item.features.map(feature=>[feature.name,feature.description].filter(Boolean).join(": "))].filter(Boolean);
  return `<article class="na-card ne-card" data-equipment-kind="${kind}" data-next-item-card="${escapeNext(item.id)}"><details data-next-detail="${escapeNext(item.id)}"><summary class="na-summary" data-next-tip="Ver detalles del objeto"><span class="na-glyph">${nextIcon(known?category!.icon:"eye-off")}</span><span class="na-name"><span class="ne-name-line"><strong>${escapeNext(item.name)}</strong>${known?`<small>${escapeNext(label)}</small>`:""}<span class="ne-quantity" aria-label="Cantidad: ${item.quantity}">×${item.quantity}</span></span></span>${nextIcon("chevron-down")}</summary><div class="na-description">${details.map(text=>`<p class="next-description">${escapeNext(text)}</p>`).join("")}</div></details><div class="na-card-meta"><div class="ne-tags">${known?tag(item.equipped?"shirt":"backpack",item.equipped?"Equipado":"Guardado",item.equipped?"Objeto equipado":"Objeto en inventario",item.equipped?"equipped":"")+ (item.attuned?tag("link","Sintonizado","Objeto sintonizado","attuned"):item.requiresAttunement?tag("link","Sin sintonizar","Requiere sintonización","pending"):"")+(item.effect.active?tag("star","Activo","Efecto activo","equipped"):""):tag("eye-off","Sin identificar","Solo apariencia y datos públicos del objeto","unknown")}</div><div class="na-facts">${fact("backpack",`${number(item.unitWeight*item.quantity)} lb`,`Peso total: ${number(item.unitWeight*item.quantity)} lb\nPeso unitario: ${number(item.unitWeight)} lb; cantidad: ${item.quantity}`)}${known&&item.cost.quantity>0?fact("coins",`${number(item.cost.quantity)} ${unit}`,`Valor unitario registrado: ${number(item.cost.quantity)} ${unit}`):""}${known&&item.charges?`<span class="ne-charges ${item.charges.current===0?"exhausted":""}" tabindex="0" data-next-focus="equipment:${escapeNext(item.id)}:charges" data-next-tip="Cargas disponibles: ${item.charges.current}/${item.charges.maximum}${item.charges.reset?` · ${escapeNext(item.charges.reset)}`:""}"><span>${nextIcon("battery-low")}<strong>${item.charges.current}<small>/${item.charges.maximum}</small></strong></span>${item.charges.maximum>0?`<span class="ne-charge-meter" role="progressbar" aria-label="Cargas de ${escapeNext(item.name)}" aria-valuemin="0" aria-valuemax="${item.charges.maximum}" aria-valuenow="${item.charges.current}"><span style="width:${item.charges.current/item.charges.maximum*100}%"></span></span>`:""}</span>`:""}</div>${state.operational?`<div class="na-game-controls">${known&&!item.consumable?itemOperation(character,item,state,'equip',item.equipped?'Guardar':'Equipar',item.equipped?'backpack':'shirt')+(item.requiresAttunement?itemOperation(character,item,state,'attune',item.attuned?'Desintonizar':'Sintonizar','link',undefined,!item.equipped&&!item.attuned?'Equipá el objeto antes de sintonizar.':''):''):''}${workspaceControl(character,state,"inventory:"+item.id,"Gestionar","settings")}</div>`:""}</div>${itemCapabilities(character,item,state)}${known&&state.operational?character.actions.filter(a=>a.inventoryItemId===item.id).map(a=>actionCard(character,a,state)).join('')+character.spellcasting.spells.filter(s=>s.casting?.kind==='item'&&s.casting.source.startsWith(`inventory:${item.id}:`)).map(s=>spellCard(character,s,state)).join(''):''}</article>`;
}

/** Project public item data before filtering: hidden metadata never affects search or counts. */
export function characterEquipment(character:CharacterV2,filters:EquipmentFilters,state:SheetInteraction=consultation,cards?:Map<string,string>):string {
  const items=character.inventory.filter(item=>item.quantity>0).map(unidentifiedItemView);
  const search = (item: typeof items[number]) => `${item.name} ${item.description} ${item.category}`;
  const visible=filterAndSort(items,equipmentFacets,filters,search);
  const projection=projectInventory(character),weight=projection.totalWeight,capacity=Math.max(0,projection.carryingCapacity),percent=capacity>0?Math.max(0,Math.min(100,weight/capacity*100)):weight>0?100:0;
  const coins=CURRENCY_DENOMINATIONS.filter(coin=>character.currency[coin.key]!==0);
  return `<section class="na-actions ne-equipment" aria-label="Equipo"><div class="na-heading"><h2>Equipo <small>${items.length}</small></h2>${state.operational?workspaceControl(character,state,"inventory","Editar inventario","pencil"):`<span class="na-consultation" tabindex="0" data-next-tip="Consulta de equipo. Equipar, sintonizar, usar y transferir siguen disponibles en Actual.">${nextIcon("eye")}Consulta</span>`}</div>${state.operational?`<div class="na-game-controls">${workspaceControl(character,state,"currency","Monedas","coins")}${workspaceControl(character,state,"interactions","Comerciantes","store")}</div>`:""}<div class="ne-overview"><div class="ne-wallet" tabindex="0" data-next-focus="equipment:currency" data-next-tip="Monedas registradas en la ficha">${nextIcon("coins")}<div>${coins.map(coin=>`<span aria-label="${coin.label}: ${character.currency[coin.key]}"><strong>${number(character.currency[coin.key])}</strong><small>${coin.abbreviation}</small></span>`).join("")||"<span><strong>0</strong><small>PC</small></span>"}</div></div><div class="ne-weight ${projection.overCapacity?"overloaded":""}" tabindex="0" data-next-focus="equipment:weight" data-next-tip="Peso total: ${number(weight)} lb\nCapacidad: ${number(capacity)} lb${projection.overCapacity?' · Sobrecarga':''}"><span>${nextIcon("backpack")}<strong>${number(weight)}<small>/${number(capacity)} lb</small></strong></span><span class="ne-weight-meter" ${capacity>0?`role="meter" aria-label="Carga transportada" aria-valuemin="0" aria-valuemax="${capacity}" aria-valuenow="${Math.min(weight,capacity)}"`:`role="img" aria-label="Carga transportada: ${number(weight)} de 0 lb"`} aria-valuetext="${number(weight)} de ${number(capacity)} lb${projection.overCapacity?' · Sobrecarga':''}"><span style="width:${percent}%"></span></span></div></div><div class="ne-toolbar"><label class="ne-search">${nextIcon("search")}<input type="search" data-next-equipment-query aria-label="Buscar equipo" placeholder="Buscar objeto…" value="${escapeNext(filters.query)}"></label>${listFilterToggle('equipment','objetos',filters)}</div>${listFilterPanel('equipment','objetos',items,equipmentFacets,filters,false,true,search)}${equipmentOngoing(character,state)}<div class="na-list">${visible.map(item=>listCard(cards,'item:'+item.id,()=>itemCard(character,item,state))).join("")||`<p class="na-empty">${items.length?"Sin objetos con estos filtros.":"No hay objetos en el inventario."}</p>${filters.criteria.some(row=>row.values!==null)||filters.query?'<button type="button" data-next-equipment-reset>Limpiar filtros</button>':""}`}</div></section>`;
}
