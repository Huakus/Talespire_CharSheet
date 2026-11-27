import {expect,it} from 'vitest';
import {CampaignApplication} from '../../src/application/campaign/campaign-application';
import {InMemoryCampaignRepository} from '../../src/infrastructure/persistence/in-memory-campaign-repository';
import {createTestCampaign,createTestCharacter} from '../fixtures/native-campaign';
import type {SpellcastingProfile} from '../../src/domain/character/character-spell-model';

async function fixture(){
  const character=createTestCharacter({name:'Maga'}),repository=new InMemoryCampaignRepository();
  character.spellcasting.selectedLevel='2';character.spellcasting.showUpcast=true;
  const initial=await repository.save(createTestCampaign({character}),{kind:'empty'});
  const application=new CampaignApplication(repository);
  const profile:SpellcastingProfile={ability:'wisdom',attackBonus:2,saveDcBonus:1,slots:{'1':{maximum:4,used:2},'2':{maximum:2,used:1}}};
  const command={characterId:character.id,expectedCharacterRevision:character.revision,expectedCampaignChecksum:initial.checksum};
  return {character,repository,initial,application,profile,command};
}
it('saves all personal spell capabilities as one revision while retaining reference and presentation data',async()=>{
  const s=await fixture();const result=await s.application.setSpellcastingProfile({...s.command,profile:s.profile});
  const c=result.campaign.characters[s.character.id]!;
  expect(c.revision).toBe(s.character.revision+1);
  expect(c.spellcasting).toMatchObject({...s.profile,selectedLevel:'2',showUpcast:true});
  expect(c.spellcasting.spells).toEqual(s.character.spellcasting.spells);
  expect(c.inventory).toEqual(s.character.inventory);expect(c.combat).toEqual(s.character.combat);
});
it.each(['maximum','used','ability','definition'])('rejects an invalid %s profile without a partial write',async kind=>{
  const s=await fixture();const profile=structuredClone(s.profile);
  if(kind==='maximum')profile.slots['2']!.maximum=-1;
  if(kind==='used')profile.slots['2']!.used=3;
  if(kind==='ability')(profile as unknown as {ability:string}).ability='not-an-ability';
  if(kind==='definition')Object.assign(profile,{spells:[{name:'Edited definition'}]});
  await expect(s.application.setSpellcastingProfile({...s.command,profile})).rejects.toThrow();
  expect((await s.repository.load())!.checksum).toBe(s.initial.checksum);
});
it('rejects a stale profile instead of overwriting another spell-slot change',async()=>{
  const s=await fixture();const changed=await s.application.setSpellSlots({...s.command,level:1,maximum:1,used:1});
  await expect(s.application.setSpellcastingProfile({...s.command,profile:s.profile})).rejects.toThrow();
  expect((await s.repository.load())!.checksum).toBe(changed.checksum);
});
