import {MONSTER_SIZES,MONSTER_TYPES,type MonsterDefinition} from '../../domain/monsters/monster-catalog';
import {booleanFacet,defaultListFilters,normalizeFilterText,numericFacet,textFacet,type ListFacet} from './next-list-filters';

export const monsterFavorite=(m:MonsterDefinition)=>m.catalog?.tags.some(tag=>normalizeFilterText(tag)==='favorite')??false;
export const monsterTags=(m:MonsterDefinition)=>(m.catalog?.tags??[]).filter(tag=>normalizeFilterText(tag)!=='favorite');
export const monsterOrigin=(m:MonsterDefinition)=>({official:'Oficial',gm:'Propio',imported:'Importado'}[m.catalog?.origin??'gm']);
export function monsterType(m:MonsterDefinition){return MONSTER_TYPES.find(type=>normalizeFilterText(m.type).includes(normalizeFilterText(type)))??m.type.split(/[ ,]/)[0]??'';}
export const monsterSize=(m:MonsterDefinition)=>m.size||MONSTER_SIZES.find(size=>normalizeFilterText(m.type).includes(normalizeFilterText(size)))||'';
export function monsterChallenge(value:string){const parts=value.split('/').map(Number);return parts.length===2?(parts[0]??0)/(parts[1]||1):Number(value)||0;}
export const monsterFacets:ListFacet<MonsterDefinition>[]=[
  {id:'favorite',label:'Favoritos',values:m=>booleanFacet(monsterFavorite(m),'Favorito','Sin favorito')},
  {id:'challenge',label:'VD',values:m=>m.challenge?numericFacet(monsterChallenge(m.challenge),m.challenge):[]},
  {id:'type',label:'Tipo',values:m=>textFacet(monsterType(m))},
  {id:'size',label:'Tamaño',values:m=>textFacet(monsterSize(m)).map(v=>({...v,rank:MONSTER_SIZES.findIndex(size=>size===monsterSize(m))}))},
  {id:'alignment',label:'Alineamiento',values:m=>textFacet(m.alignment||m.type.split(',').slice(1).join(',').trim())},
  {id:'armorClass',label:'CA',values:m=>numericFacet(m.armorClass)},
  {id:'hitPoints',label:'PG',values:m=>numericFacet(m.hitPoints)},
  {id:'magic',label:'Magia',values:m=>booleanFacet(m.spells.length>0,'Con conjuros','Sin conjuros')},
  {id:'resistance',label:'Resistencias',values:m=>m.damageResistances.flatMap(textFacet)},
  {id:'vulnerability',label:'Vulnerabilidades',values:m=>m.damageVulnerabilities.flatMap(textFacet)},
  {id:'immunity',label:'Inmunidad al daño',values:m=>m.damageImmunities.flatMap(textFacet)},
  {id:'conditionImmunity',label:'Inmunidad a condiciones',values:m=>m.conditionImmunities.flatMap(textFacet)},
  {id:'origin',label:'Origen',values:m=>textFacet(monsterOrigin(m))},
  {id:'tag',label:'Etiquetas',values:m=>monsterTags(m).flatMap(textFacet)},
];
export function defaultMonsterFilters(){const filters=defaultListFilters(monsterFacets);filters.criteria[0]!.direction='desc';return filters;}
export const monsterSearchText=(m:MonsterDefinition)=>[m.name,m.type,m.size,m.alignment,m.challenge,monsterOrigin(m),...monsterTags(m),...m.traits.flatMap(f=>[f.name,f.content]),...m.actions.flatMap(f=>[f.name,f.content]),...m.reactions.flatMap(f=>[f.name,f.content]),...m.legendaryActions.flatMap(f=>[f.name,f.content]),...m.spells].join(' ');
