import {readFileSync} from 'node:fs';
import {CharacterInventoryItemV2Schema} from '../../src/domain/character/character-inventory-model';
import reviewed from '../../docs/v2/equipment-preparation-2026-10-17/used-equipment-reviewed-definitions.json';
import {EquipmentDefinitionDraftSchema} from '../../src/domain/equipment/equipment-definition';
import {bindReviewedEquipment} from '../../src/domain/equipment/equipment-live';
import {inventoryHealingExpression} from '../../src/domain/equipment/equipment-healing';
// @vitest-environment happy-dom
import {describe,it,expect,vi} from 'vitest';
import {CampaignApplication} from '../../src/application/campaign/campaign-application';
import {InMemoryCampaignRepository} from '../../src/infrastructure/persistence/in-memory-campaign-repository';
import {createCharacter} from '../../src/domain/character/create-character';
import {CampaignV2Schema,type CharacterV2} from '../../src/domain/character/character-v2';
import {normalizeEquipmentDefinition} from '../../src/domain/equipment/equipment-catalog';
import {InventoryPersonalSettingsSchema} from '../../src/domain/character/character-inventory-model';
import {NextEquipmentRuntime,type EquipmentUpdate} from '../../src/ui/next/next-equipment-runtime';
import type {BrowserAppRuntime} from '../../src/ui/browser-app';

const id='chr_11111111111111111111111111111111',targetId='chr_22222222222222222222222222222222',itemId='inv_33333333333333333333333333333333',stamp='2026-11-23T15:00:00Z';
async function fixture(configure:(c:CharacterV2)=>void=()=>{}){
 const c=createCharacter(id,'Portador',stamp),target=createCharacter(targetId,'Receptor',stamp);c.combat.hitPoints={current:20,maximum:20,temporary:0};target.combat.hitPoints={current:3,maximum:20,temporary:0};
 c.inventory=[{...normalizeEquipmentDefinition({name:'Vara de pruebas'}),id:itemId,order:0,group:'backpack',quantity:1,equipped:true,usable:true,charges:{current:3,maximum:3,reset:'dawn'},features:[{id:'blast',order:0,kind:'action',name:'Descarga',description:'',active:false,toggleable:false,showInActions:true,chargeCost:1,uses:null,rolls:[{label:'Ataque',expression:'1d20+2',mode:'normal'},{label:'Daño',expression:'1d6',mode:'normal'}],bonuses:[]}]}];configure(c);
 const repository=new InMemoryCampaignRepository();await repository.save(CampaignV2Schema.parse({schemaVersion:2,id:'cmp_44444444444444444444444444444444',revision:0,characters:{[id]:c,[targetId]:target},metadata:{createdAt:stamp,updatedAt:stamp}}),{kind:'empty'});
 const app=new CampaignApplication(repository),updates:EquipmentUpdate[]=[];let result!:Parameters<NonNullable<BrowserAppRuntime['subscribeDiceResults']>>[0],cancel!:(key:string)=>void;
 const roll=vi.fn(async(_request:import('../../src/application/ports/dice-roller').DiceRollRequest)=>({kind:'submitted' as const,totals:[],summary:'En bandeja'}));
 const service=new NextEquipmentRuntime(app,{storageLabel:'test',diceRoller:{roll},subscribeDiceResults:l=>{result=l;return()=>{};},subscribeDiceCancellations:l=>{cancel=l;return()=>{};}},u=>updates.push(u));
 const current=async()=>(await repository.load())!.campaign.characters[id]!;
 const resolve=async(total:number)=>{const key=roll.mock.calls.at(-1)![0] as unknown as {correlationId:string};result({correlationId:key.correlationId,total} as never);await vi.waitFor(()=>expect(updates.at(-1)?.state?.stage).not.toBe('waiting'));};
 return {app,repository,service,updates,roll,current,resolve,result:()=>result,cancel:()=>cancel};
}
describe('shared item execution',()=>{
 it('resolves the last-charge check from its actual result before destroying only that copy',async()=>{
  const rows=Array.from({length:10},(_,i)=>JSON.parse(readFileSync(`docs/v2/equipment-functional-audit-2026-11-01/catalog-${String(i).padStart(2,'0')}.json`,'utf8'))).flat(),row=rows.find(r=>r.name==='Varita de Armadura de Mago');
  const f=await fixture(c=>{const definition=structuredClone(row.payload.rules.definition);definition.capabilities[0].effects.push({id:'last-charge',kind:'last-charge-destruction',condition:'Con la última carga.',sides:20,destroyAtOrBelow:1});c.inventory=[CharacterInventoryItemV2Schema.parse({...row.payload,id:itemId,order:0,group:'Equipo',equipped:true,attuned:true,charges:{current:0,maximum:3,reset:'manual'},rules:{...row.payload.rules,original:{},definition,lastChargePending:true}})];});
  await f.service.perform(id,itemId,{operation:'last-charge'});expect((await f.current()).inventory).toHaveLength(1);await f.resolve(1);await vi.waitFor(async()=>expect((await f.current()).inventory).toHaveLength(0));f.service.stop();
 });
 it('continues a persistent item effect even when the consumed source item no longer exists',async()=>{
  const effectId='ite_55555555555555555555555555555555';const f=await fixture(c=>{c.inventory=[];c.equipmentEffects=[{id:effectId,kind:'alchemist-fire',sourceItemId:itemId,sourceName:'Fuego de alquimista',conditionId:null,dice:1,phase:'start',concentrationDc:null}];});
  await f.service.perform(id,effectId,{operation:'ongoing',effectAction:'damage'});expect((await f.current()).combat.hitPoints.current).toBe(20);await f.resolve(3);await vi.waitFor(async()=>expect((await f.current()).combat.hitPoints.current).toBe(17));expect((await f.current()).equipmentEffects[0]!.phase).toBe('end');f.service.stop();
 });

 it('receives healing before consuming one dose and updating the recipient atomically',async()=>{
  const f=await fixture(c=>{const original=c.inventory[0]!;const definition=EquipmentDefinitionDraftSchema.parse(reviewed.find(d=>d.name==='Poción de curación'));c.inventory=[bindReviewedEquipment({...original,name:definition.name,quantity:2,equipped:false,consumable:true,charges:null,features:[]},definition)];});
  const item=(await f.current()).inventory[0]!,feature=item.features.find(feature=>inventoryHealingExpression(item,feature.id))!;
  await f.service.perform(id,itemId,{operation:'feature',featureId:feature.id,targetCharacterId:targetId});
  expect((await f.current()).inventory[0]!.quantity).toBe(2);expect((await f.repository.load())!.campaign.characters[targetId]!.combat.hitPoints.current).toBe(3);
  await f.resolve(7);await vi.waitFor(async()=>expect((await f.current()).inventory[0]!.quantity).toBe(1));expect((await f.repository.load())!.campaign.characters[targetId]!.combat.hitPoints.current).toBe(10);expect((await f.current()).revision).toBe(1);f.service.stop();
 });
 it('does not apply healing to a remotely changed recipient',async()=>{
  const f=await fixture(c=>{const original=c.inventory[0]!;const definition=EquipmentDefinitionDraftSchema.parse(reviewed.find(d=>d.name==='Poción de curación'));c.inventory=[bindReviewedEquipment({...original,name:definition.name,quantity:2,equipped:false,consumable:true,charges:null,features:[]},definition)];});
  const item=(await f.current()).inventory[0]!,feature=item.features.find(feature=>inventoryHealingExpression(item,feature.id))!;
  await f.service.perform(id,itemId,{operation:'feature',featureId:feature.id,targetCharacterId:targetId});const snap=(await f.repository.load())!;await f.app.editCharacter({characterId:targetId,expectedCharacterRevision:0,expectedCampaignChecksum:snap.checksum,patch:{name:'Cambio remoto'}});await f.resolve(7);expect(f.updates.at(-1)!.state!.error).toMatch(/objetivo cambió/);expect((await f.current()).inventory[0]!.quantity).toBe(2);await f.service.perform(id,itemId,{operation:'discard'});f.service.stop();
 });

 it('waits for both matching native results and spends the charge exactly once',async()=>{
  const f=await fixture();await f.service.perform(id,itemId,{operation:'feature',featureId:'blast'});expect((await f.current()).inventory[0]!.charges!.current).toBe(3);
  f.result()({correlationId:'other',total:20} as never);expect(f.updates.at(-1)!.state!.stage).toBe('waiting');
  await f.resolve(15);expect(f.updates.at(-1)!.state).toMatchObject({stage:'ready',tone:'damage',canCancel:true});expect((await f.current()).revision).toBe(0);
  await f.service.perform(id,itemId,{operation:'next'});await f.resolve(4);await vi.waitFor(async()=>expect((await f.current()).inventory[0]!.charges!.current).toBe(2));
  const key=(f.roll.mock.calls.at(-1)![0] as unknown as {correlationId:string}).correlationId;f.result()({correlationId:key,total:4} as never);await Promise.resolve();expect((await f.current()).revision).toBe(1);expect(f.service.pending()).toBe(false);f.service.stop();
 });
 it('finishes an attack without damage, spending its single cost',async()=>{
  const f=await fixture();await f.service.perform(id,itemId,{operation:'feature',featureId:'blast'});await f.resolve(3);await f.service.perform(id,itemId,{operation:'cancel'});expect(f.roll).toHaveBeenCalledTimes(1);expect((await f.current()).inventory[0]!.charges!.current).toBe(2);f.service.stop();
 });
 it('does not allow a free discard after the attack has already resolved',async()=>{
  const f=await fixture();await f.service.perform(id,itemId,{operation:'feature',featureId:'blast'});await f.resolve(12);await f.service.perform(id,itemId,{operation:'next'});const key=(f.roll.mock.calls.at(-1)![0] as {correlationId:string}).correlationId;f.cancel()(key);expect(f.updates.at(-1)!.state).toMatchObject({stage:'ready',canCancel:true,canDiscard:false});await expect(f.service.perform(id,itemId,{operation:'discard'})).rejects.toThrow(/pendiente/);await f.service.perform(id,itemId,{operation:'cancel'});expect((await f.current()).inventory[0]!.charges!.current).toBe(2);f.service.stop();
 });
 it('restores the pending step after tray removal and rejects other item changes',async()=>{
  const f=await fixture();await f.service.perform(id,itemId,{operation:'feature',featureId:'blast'});const key=(f.roll.mock.calls[0]![0] as unknown as {correlationId:string}).correlationId;await expect(f.service.perform(id,itemId,{operation:'equip'})).rejects.toThrow(/pendiente/);f.cancel()(key);expect(f.updates.at(-1)!.state).toMatchObject({stage:'ready',tone:'attack'});await f.service.perform(id,itemId,{operation:'next'});expect(f.roll).toHaveBeenCalledTimes(2);expect((await f.current()).revision).toBe(0);f.service.stop();
 });
 it('retains resolved dice after a save failure and retries only the commit',async()=>{
  const f=await fixture(c=>{c.inventory[0]!.features[0]!.rolls=[{label:'Daño',expression:'1d6',mode:'normal'}];});vi.spyOn(f.app,'useInventoryFeature').mockRejectedValueOnce(new Error('Escritura interrumpida'));await f.service.perform(id,itemId,{operation:'feature',featureId:'blast'});await f.resolve(4);await vi.waitFor(()=>expect(f.updates.at(-1)!.state?.stage).toBe('commit'));expect((await f.current()).revision).toBe(0);await f.service.perform(id,itemId,{operation:'next'});expect(f.roll).toHaveBeenCalledTimes(1);expect((await f.current()).inventory[0]!.charges!.current).toBe(2);f.service.stop();
 });
 it('prevents a stale item from spending and permits explicit discard of unapplied results',async()=>{
  const f=await fixture();await f.service.perform(id,itemId,{operation:'feature',featureId:'blast'});const snap=(await f.repository.load())!,c=await f.current();await f.app.setInventoryPersonalSettings({characterId:id,itemId,settings:{quantity:1,group:'Cambio remoto',personalNotes:''},expectedCharacterRevision:c.revision,expectedCampaignChecksum:snap.checksum});await f.resolve(10);expect(f.updates.at(-1)!.state!.error).toMatch(/cambió/);await f.service.perform(id,itemId,{operation:'discard'});expect((await f.current()).inventory[0]!.charges!.current).toBe(3);expect(f.service.pending()).toBe(false);f.service.stop();
 });
 it('updates only personal inventory fields and rejects rule injection or counter duplication',async()=>{
  const f=await fixture(),snap=(await f.repository.load())!,before=(await f.current()).inventory[0]!;const next=await f.app.setInventoryPersonalSettings({characterId:id,itemId,settings:{quantity:1,group:'Cinturón',personalNotes:'Mía'},expectedCharacterRevision:0,expectedCampaignChecksum:snap.checksum});expect(next.campaign.characters[id]!.inventory[0]).toMatchObject({...before,group:'Cinturón',personalNotes:'Mía'});expect(InventoryPersonalSettingsSchema.safeParse({quantity:1,group:'x',personalNotes:'',name:'Otra'}).success).toBe(false);await expect(f.app.setInventoryPersonalSettings({characterId:id,itemId,settings:{quantity:2,group:'x',personalNotes:''},expectedCharacterRevision:1,expectedCampaignChecksum:next.checksum})).rejects.toThrow(/individuales/);f.service.stop();
 });
 it('transfers remaining counters with all active states disabled in one campaign write',async()=>{
  const f=await fixture(c=>{c.inventory[0]!.effect={active:true,description:'Efecto'};c.inventory[0]!.features[0]!.active=true;c.inventory[0]!.attuned=true;c.inventory[0]!.requiresAttunement=true;});const snap=(await f.repository.load())!;const next=await f.app.transferInventoryItem({sourceCharacterId:id,targetCharacterId:targetId,itemId,quantity:1,expectedSourceRevision:0,expectedTargetRevision:0,expectedCampaignChecksum:snap.checksum});const moved=next.campaign.characters[targetId]!.inventory[0]!;expect(moved).toMatchObject({equipped:false,attuned:false,effect:{active:false},charges:{current:3}});expect(moved.features[0]!.active).toBe(false);expect(next.campaign.characters[id]!.inventory).toHaveLength(0);f.service.stop();
 });
});
