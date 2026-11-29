import {expect,it} from 'vitest';
import {CampaignApplication} from '../../src/application/campaign/campaign-application';
import {EncounterApplication} from '../../src/application/encounter/encounter-application';
import {InMemoryCampaignRepository} from '../../src/infrastructure/persistence/in-memory-campaign-repository';
import {CombatSessionRepository} from '../../src/infrastructure/persistence/combat-session-repository';
import {PET_COMBAT_ID} from '../../src/application/campaign/pet-application';
import {normalizeMonsterDefinition} from '../../src/domain/monsters/monster-catalog';
import {petDefinition,petCombatant,petOrigin,isPet} from '../../src/domain/character/pets';
import {CampaignV2Schema} from '../../src/domain/character/character-v2';
import {fragmentCampaign,assembleCampaign} from '../../src/infrastructure/remote/campaign-fragments';
const extraId='ext_11111111111111111111111111111111';
export const wolf=()=>normalizeMonsterDefinition({id:'wolf',name:'Lobo',type:'Bestia',challenge:'1/4',armorClass:13,hitPoints:11,initiativeModifier:2,abilities:{Str:12,Dex:15,Con:12,Int:3,Wis:12,Cha:6},speed:['40 ft'],traits:[{name:'Olfato agudo',content:'Ventaja en Percepción basada en olfato.',usage:''}],actions:[{name:'Mordisco',content:'Ataque: +4. Daño: 1d6+2 perforante.',usage:''}]});
async function setup(){const repository=new InMemoryCampaignRepository(),app=new CampaignApplication(repository);let s=await app.createCampaign();s=await app.createCharacter({name:'Lira',expectedCampaignChecksum:s.checksum});const owner=Object.values(s.campaign.characters)[0]!;const command=()=>({characterId:owner.id,extraId,expectedCampaignChecksum:s.checksum});const save=async()=>{s=await app.pets.save({...command(),expectedCharacterRevision:s.campaign.characters[owner.id]!.revision,definition:{...wolf(),name:'Niebla'},sourceId:'wolf',sourceName:'Lobo'});};await save();return {repository,app,ownerId:owner.id,command,get s(){return s;},set s(value){s=value;},pet:()=>s.campaign.characters[owner.id]!.extras[0]!,combat:()=>petCombatant(s.campaign,command())!};}

it('creates an independent named copy, preserves source rules and serializes through the existing campaign schema',async()=>{
 const source=wolf(),original=structuredClone(source),s=await setup();expect(s.pet().name).toBe('Niebla');expect(petOrigin(s.pet()).sourceName).toBe('Lobo');expect(isPet(s.pet())).toBe(true);
 const definition=petDefinition(s.ownerId,s.pet());definition.abilities.Str=18;definition.traits.push({name:'Lealtad',content:'Un rasgo adquirido.',usage:'1/día'});
 s.s=await s.app.pets.save({...s.command(),expectedCharacterRevision:s.s.campaign.characters[s.ownerId]!.revision,definition});
 expect(petDefinition(s.ownerId,s.pet()).abilities.Str).toBe(18);expect(petDefinition(s.ownerId,s.pet()).traits).toHaveLength(2);expect(source).toEqual(original);
 const parsed=CampaignV2Schema.parse(JSON.parse(JSON.stringify(s.s.campaign)));expect(parsed.characters[s.ownerId]!.extras[0]!.statBlock.pet).toBeTruthy();
});
it('deploys a full monster combatant once and retains it and its edited definition on reload',async()=>{
 const s=await setup();s.s=await s.app.pets.deploy(s.command());const id=s.combat().combatant.id;
 s.s=await s.app.pets.deploy(s.command());expect(s.s.campaign.encounters[PET_COMBAT_ID]!.combatants).toHaveLength(1);expect(s.combat().combatant.kind).toBe('monster');
 const definition=petDefinition(s.ownerId,s.pet());definition.name='Niebla mayor';definition.armorClass=16;definition.hitPoints=20;
 s.s=await s.app.pets.save({...s.command(),expectedCharacterRevision:s.s.campaign.characters[s.ownerId]!.revision,definition});expect(s.combat().combatant.id).toBe(id);expect(s.combat().combatant).toMatchObject({name:'Niebla mayor',armorClass:16,hitPoints:{current:11,maximum:20}});
 expect(petCombatant((await s.repository.load())!.campaign,s.command())!.combatant.id).toBe(id);
});
it('applies HP and conditions through shared commands and synchronizes GM changes through the real combat repository',async()=>{
 const s=await setup();s.s=await s.app.pets.deploy(s.command());s.s=await s.app.pets.act({...s.command(),action:{kind:'temporary',amount:3}});
 const repository=new CombatSessionRepository(s.repository),gm=new EncounterApplication(repository);let state=(await repository.load())!,encounter=state.campaign.encounters[PET_COMBAT_ID]!;
 await gm.apply({encounterId:encounter.id,expectedEncounterRevision:encounter.revision,expectedCampaignChecksum:state.checksum,action:{kind:'damage',combatantId:s.combat().combatant.id,amount:5}});
 s.s=(await s.repository.load())!;expect(s.pet().hitPoints).toEqual({current:9,maximum:11,temporary:0});expect(s.combat().combatant.hitPoints).toEqual(s.pet().hitPoints);
 s.s=await s.app.pets.act({...s.command(),action:{kind:'add-condition',key:'prone',label:'Derribado'}});expect(s.combat().combatant.conditions[0]!.key).toBe('prone');expect(s.pet().conditions[0]!.key).toBe('prone');
 s.s=await s.app.applyExtraHitPoints({...s.command(),expectedCharacterRevision:s.s.campaign.characters[s.ownerId]!.revision,action:{kind:'heal',amount:100}});expect(s.combat().combatant.hitPoints.current).toBe(11);
 s.s=await s.app.pets.act({...s.command(),action:{kind:'remove-condition',conditionId:s.pet().conditions[0]!.id}});expect(s.pet().conditions).toHaveLength(0);
});
it('uses the original combatant and initiative epoch and never replaces a chosen initiative',async()=>{
 const s=await setup();s.s=await s.app.pets.deploy(s.command());const ref=s.combat(),epoch=s.s.campaign.encounters[ref.encounterId]!.initiativeEpoch;
 const action={kind:'initiative' as const,value:17,epoch,encounterId:ref.encounterId,combatantId:ref.combatant.id};
 s.s=await s.app.pets.act({...s.command(),action});s.s=await s.app.pets.act({...s.command(),action:{...action,value:99}});expect(s.combat().combatant.initiative).toBe(17);
 const gm=new EncounterApplication(s.repository),encounter=s.s.campaign.encounters[ref.encounterId]!;s.s=(await gm.apply({encounterId:encounter.id,expectedEncounterRevision:encounter.revision,expectedCampaignChecksum:s.s.checksum,action:{kind:'clear-initiatives'}})).snapshot;
 const checksum=s.s.checksum;s.s=await s.app.pets.act({...s.command(),action});expect(s.combat().combatant.initiative).toBeNull();expect(s.s.checksum).toBe(checksum);
});
it('links miniatures without stealing other identities and reuses the pet association when TaleSpire recreates the queue',async()=>{
 const s=await setup(),mini={creatureId:'mini-wolf',displayName:'Mini de Niebla',boardAssetId:'asset-wolf'};
 s.s=await s.app.pets.bindMiniature({...s.command(),miniature:mini});s.s=await s.app.pets.deploy(s.command());s.s=await s.app.pets.act({...s.command(),action:{kind:'damage',amount:4}});
 const gm=new EncounterApplication(s.repository);let encounter=s.s.campaign.encounters[PET_COMBAT_ID]!;
 s.s=await gm.synchronizeTaleSpireInitiative({encounterId:encounter.id,expectedEncounterRevision:encounter.revision,expectedCampaignChecksum:s.s.checksum,queue:{items:[],activeItemIndex:-1,retainUnlisted:false}});encounter=s.s.campaign.encounters[PET_COMBAT_ID]!;
 s.s=await gm.synchronizeTaleSpireInitiative({encounterId:encounter.id,expectedEncounterRevision:encounter.revision,expectedCampaignChecksum:s.s.checksum,queue:{items:[{id:mini.creatureId,name:mini.displayName,kind:'creature'}],activeItemIndex:0,retainUnlisted:false}});
 expect(s.combat().combatant.kind).toBe('monster');expect(s.combat().combatant.hitPoints.current).toBe(7);expect(s.combat().combatant.taleSpireCreatureId).toBe(mini.creatureId);
 await expect(s.app.pets.withdraw(s.command())).rejects.toThrow('Desvinculá');s.s=await s.app.pets.bindMiniature({...s.command(),miniature:null});s.s=await s.app.pets.withdraw(s.command());expect(petCombatant(s.s.campaign,s.command())).toBeNull();expect(s.pet().hitPoints.current).toBe(7);
});
it('rejects conflicting edits and deletion while a pet is deployed, and validates names, scores and HP',async()=>{
 const s=await setup(),old=s.command(),definition=petDefinition(s.ownerId,s.pet());
 s.s=await s.app.pets.act({...s.command(),action:{kind:'damage',amount:1}});
 await expect(s.app.pets.save({...old,expectedCharacterRevision:1,definition:{...definition,name:'Sobrescribir'}})).rejects.toThrow();
 expect((await s.repository.load())!.campaign.characters[s.ownerId]!.extras[0]!.name).toBe('Niebla');
 await expect(s.app.pets.save({...s.command(),expectedCharacterRevision:s.s.campaign.characters[s.ownerId]!.revision,definition:{...definition,hitPoints:0}})).rejects.toThrow('PG máximos');
 s.s=await s.app.pets.deploy(s.command());await expect(s.app.pets.remove(s.command())).rejects.toThrow('Retirá');await expect(s.app.deleteCharacter({characterId:s.ownerId,expectedCampaignChecksum:s.s.checksum})).rejects.toThrow('mascotas');
});
it('merges a deployed pet into an existing unassigned native miniature without creating a duplicate',async()=>{
 const s=await setup();s.s=await s.app.pets.deploy(s.command());const gm=new EncounterApplication(s.repository);let encounter=s.s.campaign.encounters[PET_COMBAT_ID]!;
 s.s=await gm.synchronizeTaleSpireInitiative({encounterId:encounter.id,expectedEncounterRevision:encounter.revision,expectedCampaignChecksum:s.s.checksum,queue:{items:[{id:'mini',name:'Miniatura',kind:'creature'}],activeItemIndex:0,retainUnlisted:true}});
 expect(s.s.campaign.encounters[PET_COMBAT_ID]!.combatants).toHaveLength(2);
 s.s=await s.app.pets.bindMiniature({...s.command(),miniature:{creatureId:'mini',displayName:'Miniatura',boardAssetId:'asset'}});
 expect(s.s.campaign.encounters[PET_COMBAT_ID]!.combatants).toHaveLength(1);expect(s.combat().combatant.taleSpireCreatureId).toBe('mini');expect(s.combat().combatant.name).toBe('Niebla');
});
it('preserves pets, their copied features and combat identity through fragmented persistence',async()=>{
 const s=await setup();s.s=await s.app.pets.deploy(s.command());const c=s.s.campaign;
 const restored=assembleCampaign({campaignRevision:c.revision,campaignUpdatedAt:c.metadata.updatedAt,updatedBy:null,characters:Object.values(c.characters).map(owner=>({characterId:owner.id,revision:owner.revision,createdAt:owner.metadata.createdAt,updatedAt:owner.metadata.updatedAt})),fragments:fragmentCampaign(c).map(f=>({...f,revision:1}))});
 expect(petDefinition(s.ownerId,restored.characters[s.ownerId]!.extras[0]!).actions[0]!.name).toBe('Mordisco');expect(petCombatant(restored,s.command())!.combatant.id).toBe(s.combat().combatant.id);
});
