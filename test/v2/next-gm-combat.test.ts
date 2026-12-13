// @vitest-environment happy-dom
import {afterEach,expect,it,vi} from 'vitest';
import {createGm} from '../../src/ui/next/next-views';
import type {NextApp} from '../../src/ui/next/next-app';
import type {GmAppRuntime} from '../../src/ui/gm-app';
import {CampaignApplication} from '../../src/application/campaign/campaign-application';
import {EncounterApplication} from '../../src/application/encounter/encounter-application';
import {CombatSessionRepository,ACTIVE_COMBAT_ID} from '../../src/infrastructure/persistence/combat-session-repository';
import {nativeCombatFixture} from '../fixtures/native-combat';
import {TaleSpireDiceRoller} from '../../src/infrastructure/talespire/talespire-dice-roller';
import type {TaleSpireNativeInitiativeQueue} from '../../src/infrastructure/talespire/talespire-gm-collaboration';
import {normalizeMonsterDefinition} from '../../src/domain/monsters/monster-catalog';
import {PHB_SPELLS} from '../../src/domain/character/phb-spells';

const views:NextApp[]=[];afterEach(()=>{views.splice(0).forEach(v=>v.stop());document.body.replaceChildren();localStorage.clear();vi.restoreAllMocks();});
async function fixture(extra:Partial<GmAppRuntime>={}){
 document.body.replaceChildren();localStorage.clear();document.body.dataset.interfaceVersion='next';const f=await nativeCombatFixture();
 const monster=normalizeMonsterDefinition({...f.monster,abilities:{Str:18,Dex:14,Con:12,Int:10,Wis:14,Cha:8},saves:['Fuerza +6'],actions:[{name:'Mordisco',content:'Ataque: +4. 1d6+2 perforante. Salvación de Sabiduría CD 12.',usage:''}],spells:[PHB_SPELLS['burning-hands']!.name],spellcasting:{ability:'wisdom',attackBonus:4,saveDc:12,casterLevel:3}});
 let native:(queue:TaleSpireNativeInitiativeQueue)=>void=()=>{};const stopped=vi.fn(),subscribe=vi.fn((listener:typeof native)=>{native=listener;return stopped;}),roll=vi.fn(async()=>({kind:'rolled' as const,totals:[16],summary:'16'}));
 const runtime:GmAppRuntime={monsters:[monster],diceRoller:{roll},getNativeInitiative:async()=>f.queue,subscribeNativeInitiative:subscribe,...extra};
 const application=new EncounterApplication(new CombatSessionRepository(f.source)),reader=new CampaignApplication(f.source),root=document.createElement('main');document.body.append(root);const view=createGm(root,application,runtime,reader);views.push(view);await view.start();
 const navigate=(section:string)=>root.querySelector<HTMLButtonElement>(`[data-next-section="${section}"]`)!.click();navigate('combat');
 const panel=()=>root.querySelector('[data-next-combat]')?.firstElementChild?.shadowRoot;
 await vi.waitFor(()=>expect({count:panel()?.querySelectorAll('.ngc-actor').length,error:root.querySelector('[data-next-combat]')?.textContent}).toMatchObject({count:3}),{timeout:10000});
 const combat=()=>panel()!,cards=()=>[...combat().querySelectorAll<HTMLDetailsElement>('.ngc-actor')],monsterCard=()=>cards().find(c=>c.textContent?.includes('Mordisco'))!,unknownCard=()=>cards().find(c=>c.classList.contains('missing-association'))!;
 const click=(card:ParentNode,selector:string)=>{const b=card.querySelector<HTMLButtonElement>(selector);expect(b,selector).toBeTruthy();expect(b!.disabled,selector).toBe(false);b!.click();};
 const state=async()=>(await f.source.load())!.campaign.encounters[ACTIVE_COMBAT_ID]!;
 return {...f,monster,application,reader,runtime,root,view,roll,subscribe,stopped,navigate,combat,cards,monsterCard,unknownCard,click,state,native:(queue:TaleSpireNativeInitiativeQueue)=>native(queue)};
}
it('mounts operational combat directly and preserves native order with one GM controller across navigation',async()=>{
 const s=await fixture();expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')?.open??false).toBe(false);expect(s.root.querySelector('#character-title-select')).toBeNull();expect(s.subscribe).toHaveBeenCalledOnce();
 expect(s.cards().map(c=>c.querySelector('.ngc-name-line>strong')!.textContent)).toEqual(['Goblin','Delerion','Sin combatiente asociado']);
 const card=s.monsterCard();card.querySelector<HTMLElement>(':scope>summary')!.click();expect(s.monsterCard().open).toBe(true);s.navigate('characters');s.navigate('combat');await vi.waitFor(()=>expect(s.combat().querySelector('.ngc-actor[open]')).toBeTruthy());expect(s.subscribe).toHaveBeenCalledOnce();
 s.navigate('content');await vi.waitFor(()=>expect(s.combat().querySelector('.ngt-content')).toBeTruthy());expect(s.subscribe).toHaveBeenCalledOnce();expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')?.open??false).toBe(false);
 s.navigate('combat');await vi.waitFor(()=>expect(s.combat().querySelectorAll('.ngc-actor')).toHaveLength(3));s.view.stop();expect(s.stopped).toHaveBeenCalledOnce();
});
it('uses shared HP and condition commands and retains the entered amount after saving',async()=>{
 const s=await fixture();s.click(s.monsterCard(),'[data-ngc-health]');expect(s.monsterCard().open).toBe(true);expect(s.combat().activeElement).toBe(s.monsterCard().querySelector('[data-action="hp-amount"]'));
 const amount=s.monsterCard().querySelector<HTMLInputElement>('[data-action="hp-amount"]')!;amount.value='3';s.click(s.monsterCard(),'[data-action="damage"]');await vi.waitFor(async()=>expect((await s.state()).combatants.find(c=>c.kind==='monster')!.hitPoints.current).toBe(4));
 await vi.waitFor(()=>expect(s.monsterCard().querySelector('.gm-combatant-hp-readout>strong')!.textContent).toBe('4'));expect(s.monsterCard().querySelector<HTMLInputElement>('[data-action="hp-amount"]')!.value).toBe('3');
 const condition=s.monsterCard().querySelector<HTMLSelectElement>('[data-action="condition-select"]')!;condition.value='poisoned';s.click(s.monsterCard(),'[data-action="add-condition"]');await vi.waitFor(async()=>expect((await s.state()).combatants.find(c=>c.kind==='monster')!.conditions.some(c=>c.key==='poisoned')).toBe(true));
 await vi.waitFor(()=>expect(s.monsterCard().querySelector('.ngc-statuses [aria-label="Envenenado"]')).toBeTruthy());
 const player=s.cards().find(c=>c.classList.contains('missing-association')===false&&c!==s.monsterCard())!;expect(player.querySelector('[data-action="hp-amount"]')).toBeNull();expect(player.textContent).toContain('PG y condiciones desde la hoja');
});
it('rolls accessible checks and actions with the selected mode and retains higher-level spell choices',async()=>{
 const s=await fixture();s.monsterCard().querySelector<HTMLElement>(':scope>summary')!.click();s.click(s.monsterCard(),'[data-ngc-tab="checks"]');
 const mode=s.monsterCard().querySelector<HTMLSelectElement>('[data-monster-roll-mode]')!;mode.value='advantage';s.click(s.monsterCard(),'.gm-save-roll[data-ability="strength"]');await vi.waitFor(()=>expect(s.roll).toHaveBeenCalledWith(expect.objectContaining({expressions:['1d20+6'],mode:'advantage',name:expect.stringContaining('Goblin')})));
 await vi.waitFor(()=>expect(s.combat().querySelector('[role="status"]')).toBeTruthy());s.click(s.monsterCard(),'[data-ngc-tab="actions"]');expect(s.monsterCard().querySelector('.save-difficulty')!.textContent).toContain('SAB 12');expect(s.monsterCard().querySelector('[data-damage-tone="piercing"]')).toBeTruthy();s.click(s.monsterCard(),'[data-roll-expression="1d20+4"]');await vi.waitFor(()=>expect(s.roll).toHaveBeenCalledTimes(2));
 s.click(s.monsterCard(),'[data-ngc-tab="spells"]');const level=s.monsterCard().querySelector<HTMLSelectElement>('[data-monster-spell-level]')!;level.value='2';level.dispatchEvent(new Event('change',{bubbles:true}));s.click(s.monsterCard(),'[data-ngc-tab="state"]');s.click(s.monsterCard(),'[data-ngc-tab="spells"]');expect(s.monsterCard().querySelector<HTMLSelectElement>('[data-monster-spell-level]')!.value).toBe('2');s.click(s.monsterCard(),'[data-roll-expression="4d6"]');await vi.waitFor(()=>expect(s.roll).toHaveBeenLastCalledWith(expect.objectContaining({expressions:['4d6']})));
});
it('associates an unbound miniature through the existing picker without changing the native turn order',async()=>{
 const s=await fixture(),before=(await s.state()).combatants.map(c=>c.taleSpireCreatureId);s.click(s.unknownCard(),'[data-open-association="monster"]');expect(s.unknownCard().querySelector('.gm-combat-association-picker')).toBeTruthy();expect(s.unknownCard().querySelector('[data-ngc-tab="manage"]')).toBeNull();s.click(s.unknownCard(),'[data-associate-id="goblin"]');await vi.waitFor(async()=>expect((await s.state()).combatants.filter(c=>c.kind==='monster')).toHaveLength(2));expect((await s.state()).combatants.map(c=>c.taleSpireCreatureId)).toEqual(before);
});
it('keeps initiative correlated while navigating and blocks interface replacement until native resolution',async()=>{
 const dice=new TaleSpireDiceRoller({putDiceInTray:async()=>'gm-next-roll'}),spy=vi.spyOn(dice,'roll'),s=await fixture({diceRoller:dice,subscribeDiceResults:l=>dice.subscribe(l),subscribeDiceCancellations:l=>dice.subscribeCancellations(l)});
 s.click(s.monsterCard(),'[data-action="roll-initiative"]');await vi.waitFor(()=>expect(spy).toHaveBeenCalledOnce());expect(await s.view.savePendingChanges()).toBe(false);s.navigate('characters');
 await dice.handleRollEvent({kind:'rollResults',payload:{rollId:'gm-next-roll',resultsGroups:[{result:{value:18}}]}});await vi.waitFor(async()=>expect((await s.state()).combatants.find(c=>c.kind==='monster')!.initiative).toBe(18));expect(await s.view.savePendingChanges()).toBe(true);s.navigate('combat');await vi.waitFor(()=>expect(s.monsterCard().querySelector('[data-action="roll-initiative"]')!.textContent).toBe('18'));
});
it('keeps a name draft and keyboard tab selection during native queue updates',async()=>{
 const s=await fixture();s.monsterCard().querySelector<HTMLElement>(':scope>summary')!.click();const tab=s.monsterCard().querySelector<HTMLButtonElement>('[data-ngc-tab="state"]')!;tab.dispatchEvent(new KeyboardEvent('keydown',{key:'End',bubbles:true}));expect(s.monsterCard().querySelector('[data-ngc-tab="spells"]')!.getAttribute('aria-selected')).toBe('true');s.click(s.monsterCard(),'[data-ngc-tab="state"]');
 const name=s.monsterCard().querySelector<HTMLInputElement>('[data-action="combatant-name"]')!;name.value='Mi borrador';name.focus();expect(await s.view.savePendingChanges()).toBe(false);
 s.native({...s.queue,activeItemIndex:1});await vi.waitFor(()=>expect(s.cards().find(c=>c.classList.contains('active'))!.textContent).toContain('Delerion'));expect(s.monsterCard().querySelector<HTMLInputElement>('[data-action="combatant-name"]')!.value).toBe('Mi borrador');expect((await s.state()).combatants.find(c=>c.kind==='monster')!.name).not.toBe('Mi borrador');
 s.click(s.monsterCard(),'[data-action="save-combatant-name"]');await vi.waitFor(async()=>expect((await s.state()).combatants.find(c=>c.kind==='monster')!.name).toBe('Mi borrador'));await vi.waitFor(async()=>expect(await s.view.savePendingChanges()).toBe(true));
});
it('clears initiative through the shared command and ignores a late native result without reordering',async()=>{
 const dice=new TaleSpireDiceRoller({putDiceInTray:async()=>'cleared-gm-roll'}),spy=vi.spyOn(dice,'roll'),s=await fixture({diceRoller:dice,subscribeDiceResults:l=>dice.subscribe(l),subscribeDiceCancellations:l=>dice.subscribeCancellations(l)}),before=await s.state();
 s.click(s.monsterCard(),'[data-action="roll-initiative"]');await vi.waitFor(()=>expect(spy).toHaveBeenCalledOnce());s.click(s.combat(),'[data-action="clear-initiatives"]');await vi.waitFor(async()=>expect((await s.state()).initiativeEpoch).toBe(before.initiativeEpoch+1));
 await dice.handleRollEvent({kind:'rollResults',payload:{rollId:'cleared-gm-roll',resultsGroups:[{result:{value:20}}]}});expect((await s.state()).combatants.every(c=>c.initiative===null)).toBe(true);expect((await s.state()).combatants.map(c=>c.taleSpireCreatureId)).toEqual(before.combatants.map(c=>c.taleSpireCreatureId));expect(await s.view.savePendingChanges()).toBe(true);
});
it('preserves a removed actor draft until it is explicitly discarded without a game mutation',async()=>{
 const s=await fixture();s.monsterCard().querySelector<HTMLElement>(':scope>summary')!.click();const name=s.monsterCard().querySelector<HTMLInputElement>('[data-action="combatant-name"]')!;name.value='Pendiente';name.dispatchEvent(new Event('input',{bubbles:true}));
 s.native({...s.queue,items:s.queue.items.slice(1),activeItemIndex:0});await vi.waitFor(()=>expect(s.cards()).toHaveLength(2));expect(await s.view.savePendingChanges()).toBe(false);const before=(await s.source.load())!.checksum;s.click(s.combat(),'[data-ngc-discard-fields]');expect(await s.view.savePendingChanges()).toBe(true);expect((await s.source.load())!.checksum).toBe(before);
});

it('expands one participant at a time and keeps association and sheet actions directly visible',async()=>{
 const s=await fixture(),before=await s.state();
 s.monsterCard().querySelector<HTMLElement>(':scope>summary')!.click();
 expect(s.monsterCard().querySelector('.ngc-summary .ngc-facts')).toBeNull();expect(s.monsterCard().querySelector('.ngc-detail .ngc-facts')).toBeTruthy();
 for(const selector of ['[data-open-association="monster"]','[data-action="edit-encounter-monster"]']){
  const action=s.monsterCard().querySelector(selector)!;expect(action.parentElement!.classList.contains('ngc-actor-actions')).toBe(true);expect(action.closest('[hidden]')).toBeNull();
 }
 expect(s.monsterCard().querySelector('.gm-defense-summary')).toBeNull();
 const player=()=>s.cards().find(card=>card.querySelector('.ngc-name-line>strong')!.textContent==='Delerion')!;
 player().querySelector<HTMLElement>(':scope>summary')!.click();expect(s.monsterCard().open).toBe(false);expect(player().open).toBe(true);
 expect(s.cards().filter(card=>card.open)).toHaveLength(1);
 expect(player().querySelector('[data-action="add-condition"],[data-action="remove-condition"],[data-next-play],[data-action="hp-amount"]')).toBeNull();
 expect(player().querySelector('.ngc-character-checks')).toBeTruthy();
 s.native({...s.queue,activeItemIndex:1});await vi.waitFor(()=>expect(s.cards().find(card=>card.classList.contains('active'))).toBe(player()));expect(s.cards().filter(card=>card.open)).toHaveLength(1);
 s.click(player(),'[data-next-gm-character]');expect(s.root.querySelector('[data-next-section="characters"]')!.getAttribute('aria-pressed')).toBe('true');
 const select=s.root.querySelector<HTMLSelectElement>('#character-title-select')!;expect(select.value).toBe(before.combatants.find(c=>c.kind==='player')!.characterId);expect(s.root.querySelector('.next-sheet')).toBeTruthy();
 s.navigate('combat');expect(s.root.querySelector('#character-title-select')).toBeNull();
 await vi.waitFor(()=>expect(s.cards().filter(card=>card.open)).toHaveLength(1));
 player().querySelector<HTMLElement>(':scope>summary')!.click();expect(s.cards().filter(card=>card.open)).toHaveLength(0);
 expect((await s.state()).combatants.map(c=>c.conditions)).toEqual(before.combatants.map(c=>c.conditions));
});
