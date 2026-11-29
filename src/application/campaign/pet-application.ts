import type {CampaignRepository,CampaignSnapshot} from '../ports/campaign-repository';
import {loadCampaignVersion} from '../ports/campaign-repository';
import {CampaignV2Schema,type CharacterV2} from '../../domain/character/character-v2';
import {upsertExtra,removeExtra,applyExtraHitPoints,addExtraCondition,removeExtraCondition} from '../../domain/character/character-content';
import {isPet,petDefinition,petOrigin,petStatBlock,petCombatant,synchronizePetCombatState,validatePetDefinition,type PetReference} from '../../domain/character/pets';
import type {MonsterDefinition} from '../../domain/monsters/monster-catalog';
import {EncounterSchema,type MonsterCombatant} from '../../domain/encounter/encounter-model';
import {applyEncounterCommand,type EncounterCommand} from '../../domain/encounter/encounter';
import {createRandomId,createDeterministicId} from '../../shared/id';

export interface PetCommand extends PetReference {expectedCampaignChecksum:string;}
export type PetAction={kind:'damage'|'heal'|'temporary';amount:number}|{kind:'add-condition';key:string;label:string}|{kind:'remove-condition';conditionId:string}|{kind:'initiative';value:number;epoch:number;encounterId:string;combatantId:string};
export const PET_COMBAT_ID='enc_00000000000000000000000000000001';
export class PetApplication{
  constructor(private readonly repository:CampaignRepository){}
  private async current(command:PetCommand){const snapshot=await loadCampaignVersion(this.repository,command.expectedCampaignChecksum);if(!snapshot||snapshot.checksum!==command.expectedCampaignChecksum)throw new Error('La campaña cambió. Actualizá antes de continuar.');const owner=snapshot.campaign.characters[command.characterId];if(!owner)throw new Error('El personaje ya no está disponible.');return {snapshot,owner};}
  private extra(owner:CharacterV2,id:string){const extra=owner.extras.find(e=>e.id===id);if(!extra||!isPet(extra))throw new Error('La mascota ya no está disponible.');return extra;}
  private async persist(snapshot:CampaignSnapshot,updatedAt:string){const campaign=CampaignV2Schema.parse(synchronizePetCombatState({...snapshot.campaign,revision:snapshot.campaign.revision+1,metadata:{...snapshot.campaign.metadata,updatedAt}},updatedAt));return this.repository.save(campaign,{kind:'checksum',checksum:snapshot.checksum});}
  async save(command:PetCommand&{expectedCharacterRevision:number;definition:MonsterDefinition;sourceId?:string;sourceName?:string}):Promise<CampaignSnapshot>{
    const {snapshot,owner}=await this.current(command),definition=validatePetDefinition(command.definition),old=owner.extras.find(e=>e.id===command.extraId),now=new Date().toISOString();
    if(old&&!isPet(old))throw new Error('Esta entrada pertenece a otro extra del personaje.');
    const origin=old?petOrigin(old):{version:1 as const,sourceId:command.sourceId??definition.id,sourceName:command.sourceName??definition.name};
    const linked=petCombatant(snapshot.campaign,command),hp=linked?.combatant.hitPoints??old?.hitPoints;
    const next=upsertExtra(owner,{id:command.extraId,name:definition.name.trim(),order:old?.order??owner.extras.length,hitPoints:{current:Math.min(definition.hitPoints,hp?.current??definition.hitPoints),maximum:definition.hitPoints,temporary:hp?.temporary??0},conditions:linked?.combatant.conditions??old?.conditions??[],statBlock:petStatBlock(definition,origin)},{expectedRevision:command.expectedCharacterRevision,updatedAt:now});
    snapshot.campaign.characters[owner.id]=next;
    if(linked){const encounter=snapshot.campaign.encounters[linked.encounterId]!,pet=next.extras.find(e=>e.id===command.extraId)!;encounter.combatants=encounter.combatants.map(c=>c.id===linked.combatant.id?{...c,name:pet.name,armorClass:definition.armorClass,hitPoints:pet.hitPoints}:c);encounter.revision++;encounter.metadata.updatedAt=now;}
    const mini=origin.miniature;if(mini&&snapshot.campaign.gm.miniatureAssociations?.[mini.creatureId]?.monster?.definitionId===petDefinition(owner.id,next.extras.find(e=>e.id===command.extraId)!).id){const association=snapshot.campaign.gm.miniatureAssociations[mini.creatureId]!;association.combatantName=definition.name;association.monster={definitionId:petDefinition(owner.id,next.extras.find(e=>e.id===command.extraId)!).id,name:definition.name,armorClass:definition.armorClass,hitPoints:definition.hitPoints};association.updatedAt=now;}
    return this.persist(snapshot,now);
  }
  async deploy(command:PetCommand):Promise<CampaignSnapshot>{
    const {snapshot,owner}=await this.current(command),extra=this.extra(owner,command.extraId);if(petCombatant(snapshot.campaign,command))return snapshot;
    const now=new Date().toISOString(),definition=petDefinition(owner.id,extra),mini=petOrigin(extra).miniature;
    const encounter=snapshot.campaign.encounters[PET_COMBAT_ID]??EncounterSchema.parse({schemaVersion:1,id:PET_COMBAT_ID,revision:0,name:'Combate de TaleSpire',round:1,activeCombatantId:null,combatants:[],metadata:{createdAt:now,updatedAt:now}});
    const occupied=mini&&encounter.combatants.find(c=>c.taleSpireCreatureId===mini.creatureId);
    if(occupied&&occupied.kind!=='custom')throw new Error('La miniatura ya representa otro combatiente. Desvinculala primero.');
    const combatant:MonsterCombatant={id:occupied?.id??await createDeterministicId('cmb',owner.id,extra.id,encounter.id),kind:'monster',monsterDefinitionId:definition.id,name:extra.name,order:occupied?.order??encounter.combatants.length,initiative:occupied?.initiative??null,armorClass:definition.armorClass,hitPoints:structuredClone(extra.hitPoints),conditions:structuredClone(extra.conditions),visibleToPlayers:true,taleSpireCreatureId:mini?.creatureId??null,taleSpireDisplayName:mini?.displayName??null,taleSpireBoardAssetId:mini?.boardAssetId??null};
    snapshot.campaign.encounters[encounter.id]=applyEncounterCommand(encounter,occupied?{kind:'set-combatant-association',combatantId:occupied.id,association:combatant}:{kind:'add-combatant',combatant},{expectedRevision:encounter.revision,updatedAt:now}).encounter;
    return this.persist(snapshot,now);
  }
  async withdraw(command:PetCommand):Promise<CampaignSnapshot>{
    const {snapshot,owner}=await this.current(command);this.extra(owner,command.extraId);const linked=petCombatant(snapshot.campaign,command);if(!linked)return snapshot;
    if(linked.combatant.taleSpireCreatureId)throw new Error('Desvinculá la miniatura antes de retirar la mascota del combate.');
    const now=new Date().toISOString(),encounter=snapshot.campaign.encounters[linked.encounterId]!;
    synchronizePetCombatState(snapshot.campaign,now);snapshot.campaign.encounters[encounter.id]=applyEncounterCommand(encounter,{kind:'remove-combatant',combatantId:linked.combatant.id},{expectedRevision:encounter.revision,updatedAt:now}).encounter;return this.persist(snapshot,now);
  }
  async remove(command:PetCommand):Promise<CampaignSnapshot>{const {snapshot,owner}=await this.current(command);this.extra(owner,command.extraId);if(petCombatant(snapshot.campaign,command))throw new Error('Retirá la mascota del combate antes de eliminarla.');const now=new Date().toISOString();snapshot.campaign.characters[owner.id]=removeExtra(owner,command.extraId,{expectedRevision:owner.revision,updatedAt:now});for(const a of Object.values(snapshot.campaign.gm.miniatureAssociations??{}))if(a.monster?.definitionId===petDefinition(owner.id,this.extra(owner,command.extraId)).id){a.monster=null;a.combatantName=null;}return this.persist(snapshot,now);}
  async bindMiniature(command:PetCommand&{miniature:NonNullable<CharacterV2['taleSpire']>|null}):Promise<CampaignSnapshot>{
    const {snapshot,owner}=await this.current(command),extra=this.extra(owner,command.extraId),now=new Date().toISOString(),origin=petOrigin(extra),old=origin.miniature;
    const associations=snapshot.campaign.gm.miniatureAssociations??={};
    if(command.miniature&&Object.values(snapshot.campaign.characters).some(c=>c.taleSpire?.creatureId===command.miniature!.creatureId||c.extras.some(e=>isPet(e)&&!(c.id===owner.id&&e.id===extra.id)&&petOrigin(e).miniature?.creatureId===command.miniature!.creatureId)))throw new Error('La miniatura ya pertenece a otro personaje o mascota.');
    if(command.miniature){const occupied=associations[command.miniature.creatureId];if(occupied&&(occupied.characterId||occupied.monster&&occupied.monster.definitionId!==petDefinition(owner.id,extra).id))throw new Error('La miniatura ya está asociada a otra ficha o criatura.');for(const encounter of Object.values(snapshot.campaign.encounters))if(encounter.combatants.some(c=>c.taleSpireCreatureId===command.miniature!.creatureId&&!(c.kind==='monster'&&c.monsterDefinitionId===petDefinition(owner.id,extra).id)&&c.kind!=='custom'))throw new Error('La miniatura ya representa otro combatiente.');}
    if(old&&associations[old.creatureId]?.monster?.definitionId===petDefinition(owner.id,extra).id)delete associations[old.creatureId];
    if(command.miniature)origin.miniature=command.miniature;else delete origin.miniature;
    extra.statBlock=petStatBlock(petDefinition(owner.id,extra),origin);owner.revision++;owner.metadata.updatedAt=now;
    const linked=petCombatant(snapshot.campaign,command);if(linked){let encounter=snapshot.campaign.encounters[linked.encounterId]!;const placeholder=command.miniature?encounter.combatants.find(c=>c.kind==='custom'&&c.taleSpireCreatureId===command.miniature!.creatureId&&c.id!==linked.combatant.id):null;
      if(placeholder){encounter=applyEncounterCommand(encounter,{kind:'set-combatant-association',combatantId:placeholder.id,association:{...linked.combatant,id:placeholder.id,order:placeholder.order,initiative:placeholder.initiative??linked.combatant.initiative,taleSpireCreatureId:command.miniature!.creatureId,taleSpireDisplayName:command.miniature!.displayName,taleSpireBoardAssetId:command.miniature!.boardAssetId}},{expectedRevision:encounter.revision,updatedAt:now}).encounter;encounter=applyEncounterCommand(encounter,{kind:'remove-combatant',combatantId:linked.combatant.id},{expectedRevision:encounter.revision,updatedAt:now}).encounter;}
      else encounter=applyEncounterCommand(encounter,{kind:'set-talespire-creature',combatantId:linked.combatant.id,creatureId:command.miniature?.creatureId??null,displayName:command.miniature?.displayName??null,boardAssetId:command.miniature?.boardAssetId??null},{expectedRevision:encounter.revision,updatedAt:now}).encounter;
      snapshot.campaign.encounters[encounter.id]=encounter;}
    if(command.miniature){const d=petDefinition(owner.id,extra);associations[command.miniature.creatureId]={characterId:null,combatantName:extra.name,displayName:command.miniature.displayName,boardAssetId:command.miniature.boardAssetId,monster:{definitionId:d.id,name:d.name,armorClass:d.armorClass,hitPoints:d.hitPoints},updatedAt:now};}
    return this.persist(snapshot,now);
  }
  async act(command:PetCommand&{action:PetAction}):Promise<CampaignSnapshot>{
    const {snapshot,owner}=await this.current(command),extra=this.extra(owner,command.extraId),linked=petCombatant(snapshot.campaign,command),now=new Date().toISOString(),action=command.action;
    if(linked){const encounter=snapshot.campaign.encounters[linked.encounterId]!;let operation:EncounterCommand;
      if(action.kind==='initiative'){if(action.encounterId!==encounter.id||action.combatantId!==linked.combatant.id||action.epoch!==encounter.initiativeEpoch)return snapshot;operation={kind:'set-initiative',combatantId:linked.combatant.id,initiative:action.value,onlyIfMissing:true,epoch:action.epoch};}
      else if(action.kind==='add-condition')operation={kind:'add-condition',combatantId:linked.combatant.id,condition:{id:await createRandomId('cnd'),key:action.key,label:action.label,level:null,addedAt:now}};
      else if(action.kind==='remove-condition')operation={...action,combatantId:linked.combatant.id};
      else operation={kind:action.kind==='temporary'?'grant-temporary-hit-points':action.kind,combatantId:linked.combatant.id,amount:action.amount};
      snapshot.campaign.encounters[encounter.id]=applyEncounterCommand(encounter,operation,{expectedRevision:encounter.revision,updatedAt:now}).encounter;
    }else{
      const options={expectedRevision:owner.revision,updatedAt:now};
      if(action.kind==='initiative')return snapshot;
      snapshot.campaign.characters[owner.id]=action.kind==='add-condition'?addExtraCondition(owner,extra.id,{id:await createRandomId('cnd'),key:action.key,label:action.label,level:null,addedAt:now},options):action.kind==='remove-condition'?removeExtraCondition(owner,extra.id,action.conditionId,options):applyExtraHitPoints(owner,extra.id,action,options);
    }
    return this.persist(snapshot,now);
  }
}
