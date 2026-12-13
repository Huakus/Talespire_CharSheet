import {expect,it,vi} from 'vitest';
import {CampaignApplication} from '../../src/application/campaign/campaign-application';
import {InMemoryCampaignRepository} from '../../src/infrastructure/persistence/in-memory-campaign-repository';
import {createTestCampaign,createTestCharacter} from '../fixtures/native-campaign';
import {NextSessionHistory} from '../../src/ui/next/next-session-history';

async function fixture() {
  const first=createTestCharacter({id:'first',name:'Primero'}),second=createTestCharacter({id:'second',name:'Segundo'});
  const campaign=createTestCampaign({character:first});campaign.characters[second.id]=second;
  const repository=new InMemoryCampaignRepository();await repository.save(campaign,{kind:'empty'});
  const source=new CampaignApplication(repository),history=new NextSessionHistory(source),application=history.application;
  await application.loadCampaign();
  const edit=async(id:string,color:string)=>{
    const snapshot=(await application.loadCampaign())!;
    return application.editCharacter({characterId:id,expectedCharacterRevision:snapshot.campaign.characters[id]!.revision,expectedCampaignChecksum:snapshot.checksum,patch:{color}});
  };
  return {first,second,source,application,repository,history,edit};
}

it('records confirmed shared commands without additional reads and undoes/redoes by character',async()=>{
  const s=await fixture(),load=vi.spyOn(s.repository,'load');
  const before=(await s.application.loadCampaign())!;load.mockClear();
  await s.application.editCharacter({characterId:s.first.id,expectedCharacterRevision:0,expectedCampaignChecksum:before.checksum,patch:{color:'#112233'}});
  expect(load).toHaveBeenCalledTimes(1); // the command's existing conflict check, no history read
  expect(s.history.view(s.first.id).undo).toBe('Editar ficha');expect(s.history.view(s.second.id).undo).toBeUndefined();
  const undone=await s.history.perform('undo',s.first.id);
  expect(undone.campaign.characters[s.first.id]!.color).toBe(s.first.color);
  expect(s.history.view(s.first.id).redo).toBe('Editar ficha');
  const redone=await s.history.perform('redo',s.first.id);
  expect(redone.campaign.characters[s.first.id]!.color).toBe('#112233');
  expect(redone.campaign.characters[s.first.id]!.revision).toBe(3);
});

it('does not record failed commands and retains undo/redo entries on failed saves',async()=>{
  const s=await fixture();await s.edit(s.first.id,'#112233');
  const save=vi.spyOn(s.repository,'save').mockRejectedValue(new Error('Sin conexión'));
  await expect(s.edit(s.first.id,'#223344')).rejects.toThrow('Sin conexión');
  expect(s.history.view(s.first.id).entries).toHaveLength(1);
  await expect(s.history.perform('undo',s.first.id)).rejects.toThrow('Sin conexión');
  expect(s.history.view(s.first.id).undo).toBe('Editar ficha');expect(s.history.view(s.first.id).redo).toBeUndefined();
  expect(s.history.view(s.first.id).busy).toBe(false);save.mockRestore();
  await s.history.perform('undo',s.first.id);
  vi.spyOn(s.repository,'save').mockRejectedValue(new Error('Sin conexión'));
  await expect(s.history.perform('redo',s.first.id)).rejects.toThrow('Sin conexión');
  expect(s.history.view(s.first.id).redo).toBe('Editar ficha');
});

it('refuses to overwrite another client changes but allows unrelated characters to keep changing',async()=>{
  const s=await fixture();await s.edit(s.first.id,'#112233');await s.edit(s.second.id,'#223344');
  const restored=await s.history.perform('undo',s.first.id);
  expect(restored.campaign.characters[s.second.id]!.color).toBe('#223344');
  await s.history.perform('redo',s.first.id);
  const current=(await s.source.loadCampaign())!;
  await s.source.editCharacter({characterId:s.first.id,expectedCharacterRevision:current.campaign.characters[s.first.id]!.revision,expectedCampaignChecksum:current.checksum,patch:{color:'#abcdef'}});
  await expect(s.history.perform('undo',s.first.id)).rejects.toThrow('cambió después');
  expect((await s.source.loadCampaign())!.campaign.characters[s.first.id]!.color).toBe('#abcdef');
  expect(s.history.view(s.first.id).undo).toBeDefined();
});

it('restores two-character transfers atomically and clears redo when a new operation branches history',async()=>{
  const s=await fixture();
  const initial=(await s.application.loadCampaign())!;
  await s.application.editCharacter({characterId:s.first.id,expectedCharacterRevision:0,expectedCampaignChecksum:initial.checksum,patch:{currency:{gold:10}}});
  const base=(await s.application.loadCampaign())!;
  await s.application.transferCurrency({sourceCharacterId:s.first.id,targetCharacterId:s.second.id,expectedSourceRevision:base.campaign.characters[s.first.id]!.revision,expectedTargetRevision:0,expectedCampaignChecksum:base.checksum,denomination:'gold',quantity:3});
  expect(s.history.view(s.second.id).undo).toBe('Cambiar equipo o monedas');
  const undone=await s.history.perform('undo',s.second.id);
  expect(undone.campaign.characters[s.first.id]!.currency.gold).toBe(10);expect(undone.campaign.characters[s.second.id]!.currency.gold).toBe(0);
  await s.edit(s.second.id,'#223344');expect(s.history.view(s.first.id).redo).toBeUndefined();
});

it('clears history when changing campaigns and preserves multiple consecutive undo/redo operations',async()=>{
  const s=await fixture();await s.edit(s.first.id,'#112233');await s.edit(s.first.id,'#223344');
  await s.history.perform('undo',s.first.id);await s.history.perform('undo',s.first.id);
  await s.history.perform('redo',s.first.id);const final=await s.history.perform('redo',s.first.id);
  expect(final.campaign.characters[s.first.id]!.color).toBe('#223344');
  s.history.observe({...final,campaign:{...final.campaign,id:'different'}});
  expect(s.history.view(s.first.id).undo).toBeUndefined();expect(s.history.view(s.first.id).entries).toEqual([]);
});

it('does not offer a partial character-only undo for commerce or miniature workflows',async()=>{
  const s=await fixture(),before=(await s.application.loadCampaign())!;
  await s.application.restoreCharacterState({characterId:s.first.id,expectedCharacterRevision:0,expectedCampaignChecksum:before.checksum,
    character:{...before.campaign.characters[s.first.id]!,currency:{...s.first.currency,gold:20}}});
  expect(s.history.view(s.first.id).undo).toBeUndefined();
  expect((await s.repository.load())!.campaign.characters[s.first.id]!.currency.gold).toBe(20);
});
