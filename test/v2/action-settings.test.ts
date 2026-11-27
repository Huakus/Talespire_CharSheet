import {expect,it} from 'vitest';
import {CampaignApplication} from '../../src/application/campaign/campaign-application';
import {InMemoryCampaignRepository} from '../../src/infrastructure/persistence/in-memory-campaign-repository';
import {createTestCampaign,createTestCharacter} from '../fixtures/native-campaign';
import type {CharacterActionV2} from '../../src/domain/character/character-action-model';

async function fixture(){
 const c=createTestCharacter({name:'Guerrera'}),repository=new InMemoryCampaignRepository();
 const action:CharacterActionV2={id:'act_11111111111111111111111111111111',name:'Arma vinculada',order:0,categories:['attack','action'],activation:'Acción',reach:'5 pies',ability:'strength',proficient:true,attackBonus:0,damageExpression:'1d8',damageBonus:2,damageType:'slashing',weaponType:'melee',properties:'Versátil',description:'Regla de referencia',inventoryItemId:'inv_11111111111111111111111111111111',rollMode:'normal'};
 c.actions=[action];const initial=await repository.save(createTestCampaign({character:c}),{kind:'empty'});
 const application=new CampaignApplication(repository),settings={ability:'dexterity' as const,proficient:false,attackBonus:2,damageBonus:4,rollMode:'advantage' as const};
 return {c,repository,initial,application,settings,action,command:{characterId:c.id,actionId:action.id,expectedCharacterRevision:c.revision,expectedCampaignChecksum:initial.checksum}};
}
it('updates personal attack settings in one revision and preserves all source rules and equipment',async()=>{
 const s=await fixture(),saved=await s.application.setCharacterActionSettings({...s.command,settings:s.settings}),c=saved.campaign.characters[s.c.id]!;
 expect(c.actions[0]).toEqual({...s.action,...s.settings});expect(c.inventory).toEqual(s.c.inventory);expect(c.revision).toBe(s.c.revision+1);
});
it.each(['damageExpression','inventoryItemId','name'])('rejects source field %s without changing the campaign',async field=>{
 const s=await fixture();await expect(s.application.setCharacterActionSettings({...s.command,settings:{...s.settings,[field]:'altered source'}})).rejects.toThrow();
 expect((await s.repository.load())!.checksum).toBe(s.initial.checksum);
});
it('rejects an unknown action and stale settings without overwriting prior edits',async()=>{
 const s=await fixture();await expect(s.application.setCharacterActionSettings({...s.command,actionId:'act_22222222222222222222222222222222',settings:s.settings})).rejects.toThrow();
 const saved=await s.application.setCharacterActionSettings({...s.command,settings:s.settings});
 await expect(s.application.setCharacterActionSettings({...s.command,settings:s.settings})).rejects.toThrow();
 expect((await s.repository.load())!.checksum).toBe(saved.checksum);
});
