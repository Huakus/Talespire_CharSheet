import type {CharacterV2,CampaignV2} from './character-v2';
import {normalizeMonsterDefinition,type MonsterDefinition} from '../monsters/monster-catalog';
import type {EncounterCombatant} from '../encounter/encounter-model';
import type {JsonObject} from '../../shared/json';

export interface PetReference {characterId:string;extraId:string;}
export type PetExtra=CharacterV2['extras'][number];
export interface PetOrigin {version:1;sourceId:string;sourceName:string;miniature?:NonNullable<CharacterV2['taleSpire']>;}
export const petProfileId=(owner:string,id:string)=>`pet:${owner}:${id}`;
export function petReference(id:string):PetReference|null{const match=/^pet:(chr_[a-f0-9]{32}):(ext_[a-f0-9]{32})$/.exec(id);return match?{characterId:match[1]!,extraId:match[2]!}:null;}
export function isPet(extra:PetExtra):boolean{return typeof extra.statBlock.pet==='object'&&extra.statBlock.pet!==null||Array.isArray(extra.statBlock.actions)&&typeof extra.statBlock.abilities==='object'&&typeof extra.statBlock.id==='string';}
export function petOrigin(extra:PetExtra):PetOrigin{
  const origin=extra.statBlock.pet as unknown as PetOrigin|undefined;
  return origin?.version===1?structuredClone(origin):{version:1,sourceId:String(extra.statBlock.id??''),sourceName:String(extra.statBlock.name??extra.name)};
}
export function petDefinition(owner:string,extra:PetExtra):MonsterDefinition{
  const definition=normalizeMonsterDefinition(extra.statBlock);
  return {...definition,id:petProfileId(owner,extra.id),name:extra.name,hitPoints:extra.hitPoints.maximum,catalog:null};
}
export function petStatBlock(definition:MonsterDefinition,origin:PetOrigin):JsonObject{return JSON.parse(JSON.stringify({...definition,pet:origin})) as JsonObject;}
export function validatePetDefinition(input:MonsterDefinition):MonsterDefinition{
  if(!input.name.trim())throw new Error('Escribí un nombre para la mascota.');
  if(!Number.isSafeInteger(input.hitPoints)||input.hitPoints<1)throw new Error('Los PG máximos deben ser un entero positivo.');
  if(!Number.isSafeInteger(input.armorClass)||input.armorClass<0||!Number.isSafeInteger(input.initiativeModifier))throw new Error('CA e iniciativa deben ser enteros válidos.');
  for(const key of ['Str','Dex','Con','Int','Wis','Cha'])if(!Number.isSafeInteger(input.abilities[key])||input.abilities[key]!<1||input.abilities[key]!>30)throw new Error('Las características deben estar entre 1 y 30.');
  for(const key of ['traits','actions','reactions','legendaryActions'] as const)for(const feature of input[key])if(!feature.name.trim())throw new Error('Cada rasgo o acción necesita un nombre.');
  return structuredClone(input);
}
export function petCombatant(campaign:CampaignV2,ref:PetReference):{encounterId:string;combatant:EncounterCombatant}|null{
  for(const encounter of Object.values(campaign.encounters))for(const combatant of encounter.combatants){const pet=combatant.kind==='monster'?petReference(combatant.monsterDefinitionId):null;if(pet?.characterId===ref.characterId&&pet.extraId===ref.extraId)return {encounterId:encounter.id,combatant};}return null;
}
/** Combat HP/conditions remain authoritative while deployed; persist their current values on the pet. */
export function synchronizePetCombatState(campaign:CampaignV2,updatedAt:string):CampaignV2{
  for(const encounter of Object.values(campaign.encounters))for(const combatant of encounter.combatants){
    const pet=combatant.kind==='monster'?petReference(combatant.monsterDefinitionId):null;if(!pet)continue;
    const owner=campaign.characters[pet.characterId],extra=owner?.extras.find(e=>e.id===pet.extraId);if(!owner||!extra||!isPet(extra))continue;
    if(JSON.stringify(extra.hitPoints)===JSON.stringify(combatant.hitPoints)&&JSON.stringify(extra.conditions)===JSON.stringify(combatant.conditions))continue;
    extra.hitPoints=structuredClone(combatant.hitPoints);extra.conditions=structuredClone(combatant.conditions);owner.revision++;owner.metadata.updatedAt=updatedAt;
  }
  return campaign;
}
