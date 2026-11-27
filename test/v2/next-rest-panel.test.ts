// @vitest-environment happy-dom
import {afterEach,expect,it,vi} from 'vitest';
import {NextRestPanel} from '../../src/ui/next/next-rest-panel';
import {previewRest,restChanges} from '../../src/ui/next/next-recovery';
import {CampaignApplication} from '../../src/application/campaign/campaign-application';
import {InMemoryCampaignRepository} from '../../src/infrastructure/persistence/in-memory-campaign-repository';
import {CampaignV2Schema,type CharacterV2} from '../../src/domain/character/character-v2';
import {createCharacter} from '../../src/domain/character/create-character';
import type {BrowserAppRuntime} from '../../src/ui/browser-app';

const id='chr_11111111111111111111111111111111',stamp='2026-11-26T15:00:00.000Z';
const panels:NextRestPanel[]=[];
afterEach(()=>{panels.splice(0).forEach(panel=>panel.stop());document.body.replaceChildren();vi.restoreAllMocks();});
async function fixture(configure:(c:CharacterV2)=>void=()=>{},extra:Partial<BrowserAppRuntime>={}){
  const c=createCharacter(id,'Lira',stamp);c.abilities.constitution=14;c.combat.hitPoints={current:3,maximum:30,temporary:0};
  c.combat.hitDice={current:'3',formula:'3d8',remaining:3,maximum:5,dieSize:8};c.spellcasting.slots['1']={used:2,maximum:2};configure(c);
  const repository=new InMemoryCampaignRepository();
  await repository.save(CampaignV2Schema.parse({schemaVersion:2,id:'cmp_22222222222222222222222222222222',revision:0,characters:{[id]:c},metadata:{createdAt:stamp,updatedAt:stamp}}),{kind:'empty'});
  const application=new CampaignApplication(repository),root=document.createElement('main');document.body.append(root);
  const roll=vi.fn(async()=>({kind:'rolled' as const,totals:[4],summary:'4'}));
  const runtime:BrowserAppRuntime={storageLabel:'Test',diceRoller:{roll},...extra};
  const panel=new NextRestPanel(root,application,runtime);panels.push(panel);
  await panel.open({characterId:id,tab:'summary',mode:'play',purpose:'rest',title:'Descansos'});
  const click=(selector:string)=>root.querySelector<HTMLButtonElement>(selector)!.click();
  const current=async()=>(await repository.load())!.campaign.characters[id]!;
  return {c,root,panel,repository,application,roll,click,current};
}

it('chooses and previews without writes, then commits dice, Constitution healing and rest in one revision',async()=>{
  const s=await fixture();const before=await s.repository.load();
  expect(s.root.querySelector('[data-rest-roll],[data-rest-complete]')).toBeNull();
  s.click('[data-rest-choice="short-rest"]');
  expect((await s.repository.load())!.checksum).toBe(before!.checksum);
  s.click('[data-rest-roll]');await vi.waitFor(()=>expect(s.root.querySelectorAll('.nr-rolls li')).toHaveLength(1));
  expect((await s.current()).combat.hitPoints.current).toBe(3);
  expect(s.root.querySelector('.nr-preview')!.textContent).toContain('3 → 9/30');
  s.click('[data-rest-roll]');await vi.waitFor(()=>expect(s.root.querySelectorAll('.nr-rolls li')).toHaveLength(2));
  s.click('[data-rest-complete]');await vi.waitFor(async()=>expect((await s.current()).revision).toBe(1));
  expect((await s.current()).combat.hitPoints.current).toBe(15);
  expect((await s.current()).combat.hitDice.remaining).toBe(1);
  expect((await s.current()).spellcasting.slots['1']!.used).toBe(2);
  expect(s.root.querySelector('[data-rest-complete]')).toBeNull();
  expect(await s.panel.savePendingChanges()).toBe(true);
});

it('completes a short rest without spending a die and a long rest without rolling',async()=>{
  const s=await fixture(c=>{c.combat.exhaustion=2;c.combat.hitDice.remaining=0;});
  s.click('[data-rest-choice="short-rest"]');expect(s.root.querySelector<HTMLButtonElement>('[data-rest-roll]')!.disabled).toBe(true);
  s.click('[data-rest-complete]');await vi.waitFor(async()=>expect((await s.current()).revision).toBe(1));
  expect((await s.current()).combat.hitPoints.current).toBe(3);
  s.click('[data-rest-back]');s.click('[data-rest-choice="long-rest"]');
  expect(s.root.querySelector('[data-rest-roll],.nr-hit-dice')).toBeNull();
  expect(s.root.querySelector('.nr-preview')!.textContent).toContain('0 → 2/5');
  expect((await s.current()).revision).toBe(1);
  s.click('[data-rest-complete]');await vi.waitFor(async()=>expect((await s.current()).revision).toBe(2));
  expect((await s.current()).combat.hitPoints.current).toBe(30);
  expect((await s.current()).combat.exhaustion).toBe(1);
  expect((await s.current()).spellcasting.slots['1']!.used).toBe(0);
  expect(s.roll).not.toHaveBeenCalled();
});

it('waits for correlated native results, ignores duplicates and stale events, and retries a removed tray',async()=>{
  let result:Parameters<NonNullable<BrowserAppRuntime['subscribeDiceResults']>>[0]=()=>{};
  let cancel:(id:string)=>void=()=>{};
  const roll=vi.fn(async(_request:unknown)=>({kind:'submitted' as const,summary:'tray',totals:[]}));
  const s=await fixture(()=>{},{diceRoller:{roll},subscribeDiceResults:fn=>{result=fn;return()=>{};},subscribeDiceCancellations:fn=>{cancel=fn;return()=>{};}});
  s.click('[data-rest-choice="short-rest"]');s.click('[data-rest-roll]');
  await vi.waitFor(()=>expect(roll).toHaveBeenCalledTimes(1));
  const first=roll.mock.calls[0]![0] as unknown as {correlationId:string};
  expect(await s.panel.savePendingChanges()).toBe(false);
  expect(s.root.querySelector<HTMLButtonElement>('[data-rest-complete]')!.disabled).toBe(true);
  cancel(first.correlationId);s.click('[data-rest-roll]');await vi.waitFor(()=>expect(roll).toHaveBeenCalledTimes(2));
  const second=roll.mock.calls[1]![0] as unknown as {correlationId:string};
  result({correlationId:first.correlationId,total:8} as never);expect(s.root.querySelector('.nr-rolls')).toBeNull();
  result({correlationId:second.correlationId,total:4} as never);result({correlationId:second.correlationId,total:4} as never);
  expect(s.root.querySelectorAll('.nr-rolls li')).toHaveLength(1);
  expect((await s.current()).revision).toBe(0);
  expect(await s.panel.savePendingChanges()).toBe(false);
  s.click('[data-rest-complete]');await vi.waitFor(async()=>expect((await s.current()).revision).toBe(1));
  expect((await s.current()).combat.hitDice.remaining).toBe(2);
});

it('keeps results after a failed save and retries without rolling or double-click duplication',async()=>{
  const s=await fixture();s.click('[data-rest-choice="short-rest"]');s.click('[data-rest-roll]');
  await vi.waitFor(()=>expect(s.root.querySelectorAll('.nr-rolls li')).toHaveLength(1));
  const apply=vi.spyOn(s.application,'applyCharacterResource').mockRejectedValueOnce(new Error('Offline'));
  s.click('[data-rest-complete]');await vi.waitFor(()=>expect(s.root.textContent).toContain('Offline'));
  expect((await s.current()).revision).toBe(0);expect(s.root.querySelectorAll('.nr-rolls li')).toHaveLength(1);
  s.click('[data-rest-complete]');s.click('[data-rest-complete]');
  await vi.waitFor(async()=>expect((await s.current()).revision).toBe(1));
  expect(apply).toHaveBeenCalledTimes(2);expect(s.roll).toHaveBeenCalledTimes(1);
});

it('rejects a changed character and permits explicit discard without applying a stale result',async()=>{
  const s=await fixture();s.click('[data-rest-choice="short-rest"]');s.click('[data-rest-roll]');
  await vi.waitFor(()=>expect(s.root.querySelectorAll('.nr-rolls li')).toHaveLength(1));
  const current=(await s.repository.load())!;
  await s.application.applyCharacterResource({characterId:id,expectedCharacterRevision:0,expectedCampaignChecksum:current.checksum,action:{kind:'damage',amount:1}});
  s.click('[data-rest-complete]');await vi.waitFor(()=>expect(s.root.querySelector('[role="alert"]')).toBeTruthy());
  expect((await s.current()).combat.hitDice.remaining).toBe(3);
  expect(s.root.querySelector<HTMLButtonElement>('[data-rest-complete]')!.disabled).toBe(true);
  s.click('[data-rest-discard]');await vi.waitFor(()=>expect(s.root.querySelector('[data-rest-choice]')).toBeTruthy());
  expect((await s.current()).combat.hitPoints.current).toBe(2);expect(await s.panel.savePendingChanges()).toBe(true);
});

it('does not replay a successful write whose acknowledgement was lost',async()=>{
  const s=await fixture();s.click('[data-rest-choice="short-rest"]');s.click('[data-rest-roll]');
  await vi.waitFor(()=>expect(s.root.querySelectorAll('.nr-rolls li')).toHaveLength(1));
  const original=s.application.applyCharacterResource.bind(s.application);
  const apply=vi.spyOn(s.application,'applyCharacterResource').mockImplementationOnce(async command=>{await original(command);throw new Error('Acknowledgement lost');});
  s.click('[data-rest-complete]');await vi.waitFor(()=>expect(s.root.textContent).toContain('Acknowledgement lost'));
  s.click('[data-rest-complete]');await vi.waitFor(()=>expect(s.root.querySelector('[role="alert"]')).toBeTruthy());
  expect((await s.current()).revision).toBe(1);expect((await s.current()).combat.hitDice.remaining).toBe(2);
  expect(apply).toHaveBeenCalledTimes(1);expect(s.roll).toHaveBeenCalledTimes(1);
});

it('ignores invalid totals and late results after teardown',async()=>{
  let result:Parameters<NonNullable<BrowserAppRuntime['subscribeDiceResults']>>[0]=()=>{};
  const stop=vi.fn(),roll=vi.fn(async(_request:unknown)=>({kind:'submitted' as const,summary:'tray',totals:[]}));
  const s=await fixture(()=>{},{diceRoller:{roll},subscribeDiceResults:fn=>{result=fn;return stop;}});
  s.click('[data-rest-choice="short-rest"]');s.click('[data-rest-roll]');
  await vi.waitFor(()=>expect(roll).toHaveBeenCalledTimes(1));
  result({correlationId:(roll.mock.calls[0]![0] as {correlationId:string}).correlationId,total:9} as never);
  expect(s.root.querySelector('.nr-rolls')).toBeNull();expect(s.root.querySelector<HTMLButtonElement>('[data-rest-roll]')!.disabled).toBe(false);
  s.click('[data-rest-roll]');await vi.waitFor(()=>expect(roll).toHaveBeenCalledTimes(2));
  s.panel.stop();result({correlationId:(roll.mock.calls[1]![0] as {correlationId:string}).correlationId,total:4} as never);
  expect(stop).toHaveBeenCalledTimes(1);expect((await s.current()).revision).toBe(0);
});

it('does not heal past maximum, does not lose HP with negative Constitution, and keeps previews pure',async()=>{
  const s=await fixture(c=>{c.abilities.constitution=4;c.combat.hitPoints.current=29;});
  const before=structuredClone(s.c),next=previewRest(s.c,'short-rest',[1,4]);
  expect(next.combat.hitPoints.current).toBe(30);expect(s.c).toEqual(before);
  s.click('[data-rest-choice="short-rest"]');s.click('[data-rest-roll]');
  await vi.waitFor(()=>expect(s.root.querySelectorAll('.nr-rolls li')).toHaveLength(1));
  expect(s.root.querySelector<HTMLButtonElement>('[data-rest-roll]')!.disabled).toBe(true);
});

it('previews minimum one die recovery at level one',async()=>{
  const s=await fixture(c=>{c.combat.hitDice.maximum=1;c.combat.hitDice.remaining=0;});
  const projected=previewRest(s.c,'long-rest');expect(projected.combat.hitDice.remaining).toBe(1);
  expect(restChanges(s.c,projected).join(' ')).toContain('0 → 1/1');
});
