// @vitest-environment happy-dom
import {afterEach,expect,it,vi} from 'vitest';
import {CampaignApplication} from '../../src/application/campaign/campaign-application';
import {EncounterApplication} from '../../src/application/encounter/encounter-application';
import {InMemoryCampaignRepository} from '../../src/infrastructure/persistence/in-memory-campaign-repository';
import {CombatSessionRepository} from '../../src/infrastructure/persistence/combat-session-repository';
import {createPlayer} from '../../src/ui/next/next-views';
import type {NextApp} from '../../src/ui/next/next-app';
import type {BrowserAppRuntime} from '../../src/ui/browser-app';
import {normalizeMonsterDefinition} from '../../src/domain/monsters/monster-catalog';
import {petDefinition,petCombatant} from '../../src/domain/character/pets';
import {TaleSpireDiceRoller} from '../../src/infrastructure/talespire/talespire-dice-roller';
import {GmApp} from '../../src/ui/gm-app';
import {BrowserApp} from '../../src/ui/browser-app';
import {PHB_SPELLS} from '../../src/domain/character/phb-spells';
const extraId='ext_11111111111111111111111111111111';
const wolf=()=>normalizeMonsterDefinition({id:'wolf',name:'Lobo',type:'Bestia',armorClass:13,hitPoints:11,initiativeModifier:2,abilities:{Str:12,Dex:15,Con:12,Int:3,Wis:12,Cha:6},traits:[{name:'Olfato agudo',content:'Olfato sensible.',usage:''}],actions:[{name:'Mordisco',content:'Ataque: +4. Daño: 1d6+2 perforante.',usage:''}]});
const views:NextApp[]=[];afterEach(()=>{views.splice(0).forEach(v=>v.stop());document.body.replaceChildren();localStorage.clear();vi.restoreAllMocks();});
async function fixture(existing=false,extra:Partial<BrowserAppRuntime>={}){
 document.body.replaceChildren();localStorage.clear();document.body.dataset.interfaceVersion='next';const repository=new InMemoryCampaignRepository(),application=new CampaignApplication(repository);let snapshot=await application.createCampaign();snapshot=await application.createCharacter({name:'Lira',expectedCampaignChecksum:snapshot.checksum});const ownerId=Object.keys(snapshot.campaign.characters)[0]!;
 snapshot=(await application.applyCharacterResource({characterId:ownerId,expectedCharacterRevision:snapshot.campaign.characters[ownerId]!.revision,expectedCampaignChecksum:snapshot.checksum,action:{kind:'damage',amount:99}})).snapshot;
 if(existing)snapshot=await application.pets.save({characterId:ownerId,extraId,expectedCharacterRevision:snapshot.campaign.characters[ownerId]!.revision,expectedCampaignChecksum:snapshot.checksum,definition:{...wolf(),name:'Niebla'},sourceId:'wolf',sourceName:'Lobo'});
 const catalog=wolf(),roll=vi.fn(async()=>({kind:'rolled' as const,totals:[16],summary:'16'})),listeners:(()=>void)[]=[];
 const runtime:BrowserAppRuntime={storageLabel:'Test',diceRoller:{roll},loadCustomContent:async()=>({spells:[],equipment:[],monsters:[catalog],shops:[]}),subscribeCampaignChanges:l=>{const run=()=>void application.loadCampaign().then(s=>{if(s)l(s);});listeners.push(run);return()=>{listeners.splice(listeners.indexOf(run),1);};},...extra};
 const root=document.createElement('main');document.body.append(root);const view=createPlayer(root,application,runtime);views.push(view);await view.start();const click=(selector:string)=>{const button=root.querySelector<HTMLButtonElement>(selector);expect(button,selector).toBeTruthy();button!.click();};
 const page=()=>{click('[data-next-section="more"]');click('[data-next-workspace="pets"]');};page();
 const current=async()=>(await repository.load())!.campaign.characters[ownerId]!,idle=()=>vi.waitFor(()=>expect(root.querySelector('.np-pets')!.getAttribute('aria-busy')).toBe('false'));
 const input=(name:string,value:string)=>{const node=root.querySelector<HTMLInputElement|HTMLTextAreaElement>(`[name="${name}"]`)!;node.value=value;node.dispatchEvent(new Event('input',{bubbles:true}));return node;};
 const save=()=>root.querySelector('form[data-pet-profile]')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
 return {root,repository,application,ownerId,runtime,view,catalog,roll,click,page,current,idle,input,save,notify:()=>listeners.slice().forEach(l=>l())};
}
it('creates a named catalog copy, edits abilities and adds traits without changing the bestiary',async()=>{
 const s=await fixture(),original=structuredClone(s.catalog);s.click('[data-pet-action="catalog"]');await vi.waitFor(()=>expect(s.root.querySelector('[data-pet-base="wolf"]')).toBeTruthy());s.click('[data-pet-base="wolf"]');await vi.waitFor(()=>expect(s.root.querySelector('[data-pet-profile]')).toBeTruthy());
 s.input('name','Niebla');s.input('ability-Str','18');s.click('[data-feature-section="traits"] [data-add-feature]');
 const row=s.root.querySelector('[data-feature-section="traits"] .gm-monster-feature-row:last-child')!;row.querySelector<HTMLInputElement>('[data-feature-part="name"]')!.value='Lealtad';row.querySelector<HTMLTextAreaElement>('[data-feature-part="content"]')!.value='Rasgo aprendido.';s.save();
 await vi.waitFor(async()=>expect((await s.current()).extras).toHaveLength(1));await s.idle();s.click('[data-pet-action="tab:traits"]');expect(s.root.querySelector('[data-pet-sheet]')!.textContent).toContain('Lealtad');const d=petDefinition(s.ownerId,(await s.current()).extras[0]!);expect(d.abilities.Str).toBe(18);expect(s.catalog).toEqual(original);
});
it('preserves an invalid pet draft across navigation, interface checks and remote conflicts',async()=>{
 const s=await fixture(true);s.click('[data-pet-action="edit"]');await vi.waitFor(()=>expect(s.root.querySelector('[data-pet-profile]')).toBeTruthy());const name=s.input('name','Mi borrador');s.input('maximum','0');s.save();await vi.waitFor(()=>expect(s.root.textContent).toContain('PG máximos deben'));
 expect(await s.view.savePendingChanges()).toBe(false);s.click('[data-next-section="sheet"]');s.page();expect(s.root.querySelector('[name="name"]')).toBe(name);expect(name.value).toBe('Mi borrador');
 let current=(await s.repository.load())!;await s.application.pets.act({characterId:s.ownerId,extraId,expectedCampaignChecksum:current.checksum,action:{kind:'damage',amount:1}});s.notify();await vi.waitFor(()=>expect(s.root.textContent).toContain('otro cliente'));expect(name.value).toBe('Mi borrador');
 s.click('[data-pet-action="reload"]');await vi.waitFor(()=>expect(s.root.querySelector('[data-pet-profile]')).toBeNull());expect((await s.current()).extras[0]!.name).toBe('Niebla');
});
it('controls a living pet independently of an unconscious owner and uses its attacks, saves and temporary roll modes',async()=>{
 const s=await fixture(true);expect((await s.current()).combat.hitPoints.current).toBe(0);s.click('[data-pet-action="mode:advantage"]');s.click('[data-pet-action="tab:actions"]');s.click('.gm-roll[data-roll-expression="1d20+4"]');await vi.waitFor(()=>expect(s.roll).toHaveBeenCalledWith(expect.objectContaining({expressions:['1d20+4'],mode:'advantage'})));await s.idle();
 s.click('[data-pet-action="tab:sheet"]');s.click('.gm-save-roll');await vi.waitFor(()=>expect(s.roll).toHaveBeenCalledTimes(2));expect(s.roll).toHaveBeenLastCalledWith(expect.objectContaining({mode:'normal'}));await s.idle();
 const amount=s.root.querySelector<HTMLInputElement>('[data-pet-amount]')!;amount.value='99';s.click('[data-pet-action="damage"]');await vi.waitFor(async()=>expect((await s.current()).extras[0]!.hitPoints.current).toBe(0));await s.idle();expect(s.root.querySelector<HTMLButtonElement>('.gm-save-roll')!.disabled).toBe(true);s.click('[data-pet-action="heal"]');await vi.waitFor(async()=>expect((await s.current()).extras[0]!.hitPoints.current).toBe(11));
});
it('keeps native initiative correlated to the pet after navigation and blocks interface replacement until resolution or cancellation',async()=>{
 let n=0;const dice=new TaleSpireDiceRoller({putDiceInTray:async()=>`pet-roll-${++n}`}),spy=vi.spyOn(dice,'roll');
 const s=await fixture(true,{diceRoller:dice,subscribeDiceResults:l=>dice.subscribe(l),subscribeDiceCancellations:l=>dice.subscribeCancellations(l)});s.click('[data-pet-action="deploy"]');await vi.waitFor(async()=>expect(petCombatant((await s.repository.load())!.campaign,{characterId:s.ownerId,extraId})).toBeTruthy());await s.idle();s.click('[data-pet-action="initiative"]');await vi.waitFor(()=>expect(spy).toHaveBeenCalledOnce());await s.idle();
 const request=spy.mock.calls[0]![0]!;expect(request).toMatchObject({purpose:'initiative',combatantId:expect.any(String),expressions:['1d20+2']});expect(request.characterId).toBeUndefined();expect(await s.view.savePendingChanges()).toBe(false);
 s.click('[data-next-section="sheet"]');await dice.handleRollEvent({kind:'rollResults',payload:{rollId:'pet-roll-1',resultsGroups:[{result:{value:17}}]}});await vi.waitFor(async()=>expect(petCombatant((await s.repository.load())!.campaign,{characterId:s.ownerId,extraId})!.combatant.initiative).toBe(17));expect(await s.view.savePendingChanges()).toBe(true);
 s.page();s.click('[data-pet-action="initiative"]');await vi.waitFor(()=>expect(spy).toHaveBeenCalledTimes(2));await s.idle();await dice.handleRollEvent({kind:'rollRemoved',payload:{rollId:'pet-roll-2'}});expect(await s.view.savePendingChanges()).toBe(true);
});
it('shows a deployed pet to the real GM combat UI with its own actions and defenses',async()=>{
 const s=await fixture(true);s.click('[data-pet-action="deploy"]');await vi.waitFor(async()=>expect(petCombatant((await s.repository.load())!.campaign,{characterId:s.ownerId,extraId})).toBeTruthy());await s.idle();
 const host=document.createElement('div');document.body.append(host);const gm=new GmApp(host,new EncounterApplication(new CombatSessionRepository(s.repository)),{monsters:[],diceRoller:{roll:s.roll}});await gm.start();try{expect(host.querySelector('.gm-combatant')!.classList.contains('missing-association')).toBe(false);expect(host.textContent).toContain('Niebla');expect(host.textContent).toContain('Mordisco');expect(host.querySelector('.gm-combatant .gm-save-roll')).toBeTruthy();}finally{gm.stop();}
});
it('offers the same pet editing and combat commands in Tradicional without saving owner edits',async()=>{
 const s=await fixture(true);s.view.stop();const host=document.createElement('div');document.body.append(host);const classic=new BrowserApp(host,s.application,s.runtime);await classic.start();try{
  host.querySelector<HTMLButtonElement>('[data-sheet-tab="pets"]')!.click();await vi.waitFor(()=>expect(host.querySelector('[data-pet-sheet]')).toBeTruthy());
  host.querySelector<HTMLButtonElement>('[data-pet-action="edit"]')!.click();await vi.waitFor(()=>expect(host.querySelector('[data-pet-profile]')).toBeTruthy());
  const name=host.querySelector<HTMLInputElement>('[name="name"]')!;name.value='Niebla tradicional';name.dispatchEvent(new Event('input',{bubbles:true}));host.querySelector('form[data-pet-profile]')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
  await vi.waitFor(async()=>expect((await s.current()).extras[0]!.name).toBe('Niebla tradicional'));expect((await s.current()).name).toBe('Lira');expect(await classic.savePendingChanges()).toBe(true);
 }finally{classic.stop();}
});
it('retries recording a native pet result without rerolling or replacing the combatant initiative',async()=>{
 const dice=new TaleSpireDiceRoller({putDiceInTray:async()=>'pet-retry'}),roll=vi.spyOn(dice,'roll'),s=await fixture(true,{diceRoller:dice,subscribeDiceResults:l=>dice.subscribe(l)});
 s.click('[data-pet-action="deploy"]');await vi.waitFor(async()=>expect(petCombatant((await s.repository.load())!.campaign,{characterId:s.ownerId,extraId})).toBeTruthy());await s.idle();
 s.click('[data-pet-action="initiative"]');await vi.waitFor(()=>expect(roll).toHaveBeenCalledOnce());await s.idle();vi.spyOn(s.application.pets,'act').mockRejectedValueOnce(new Error('Guardado no disponible'));
 await dice.handleRollEvent({kind:'rollResults',payload:{rollId:'pet-retry',resultsGroups:[{result:{value:18}}]}});await vi.waitFor(()=>expect(s.root.querySelector('[data-pet-action="retry-result"]')).toBeTruthy());expect(await s.view.savePendingChanges()).toBe(false);
 s.click('[data-pet-action="retry-result"]');await vi.waitFor(async()=>expect(petCombatant((await s.repository.load())!.campaign,{characterId:s.ownerId,extraId})!.combatant.initiative).toBe(18));expect(roll).toHaveBeenCalledOnce();expect(await s.view.savePendingChanges()).toBe(true);
});
it('keeps temporary advantage for the next d20 when rolling damage first',async()=>{
 const s=await fixture(true);s.click('[data-pet-action="mode:advantage"]');s.click('[data-pet-action="tab:actions"]');s.click('.gm-roll[data-roll-expression="1d6+2"]');await vi.waitFor(()=>expect(s.roll).toHaveBeenCalledOnce());await s.idle();expect(s.roll).toHaveBeenLastCalledWith(expect.objectContaining({expressions:['1d6+2'],mode:'normal'}));
 expect(s.root.querySelector('[data-pet-action="mode:advantage"]')!.getAttribute('aria-pressed')).toBe('true');s.click('.gm-roll[data-roll-expression="1d20+4"]');await vi.waitFor(()=>expect(s.roll).toHaveBeenCalledTimes(2));expect(s.roll).toHaveBeenLastCalledWith(expect.objectContaining({mode:'advantage'}));
});
it('keeps health controls and their amount open after applying damage and a remote update',async()=>{
 const s=await fixture(true),health=s.root.querySelector<HTMLDetailsElement>('[data-pet-detail="health"]')!;
 expect(health.open).toBe(false);health.open=true;const amount=s.root.querySelector<HTMLInputElement>('[data-pet-amount]')!;amount.value='3';s.click('[data-pet-action="damage"]');
 await vi.waitFor(async()=>expect((await s.current()).extras[0]!.hitPoints.current).toBe(8));await s.idle();
 expect(s.root.querySelector<HTMLDetailsElement>('[data-pet-detail="health"]')!.open).toBe(true);expect(s.root.querySelector<HTMLInputElement>('[data-pet-amount]')!.value).toBe('3');
 const current=(await s.repository.load())!;await s.application.pets.act({characterId:s.ownerId,extraId,expectedCampaignChecksum:current.checksum,action:{kind:'heal',amount:1}});s.notify();
 await vi.waitFor(()=>expect(s.root.querySelector('.np-pet-hp')!.textContent).toContain('9'));
 expect(s.root.querySelector<HTMLDetailsElement>('[data-pet-detail="health"]')!.open).toBe(true);expect(s.root.querySelector<HTMLInputElement>('[data-pet-amount]')!.value).toBe('3');
 s.click('[data-pet-action="tab:traits"]');s.click('[data-pet-action="tab:sheet"]');expect(s.root.querySelector<HTMLDetailsElement>('[data-pet-detail="health"]')!.open).toBe(true);
});
it('navigates pet sections by keyboard and rolls from accessible modifier controls',async()=>{
 const s=await fixture(true),tab=s.root.querySelector<HTMLButtonElement>('[data-pet-action="tab:sheet"]')!;tab.focus();tab.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));
 await vi.waitFor(()=>expect(document.activeElement?.getAttribute('data-pet-action')).toBe('tab:actions'));expect(document.activeElement?.getAttribute('aria-selected')).toBe('true');
 document.activeElement!.dispatchEvent(new KeyboardEvent('keydown',{key:'Home',bubbles:true}));await vi.waitFor(()=>expect(document.activeElement?.getAttribute('data-pet-action')).toBe('tab:sheet'));
 const strength=s.root.querySelector<HTMLButtonElement>('.ns-ability[data-ability="strength"]')!;expect(strength.getAttribute('aria-label')).toContain('puntuación 12');expect(strength.textContent).toBe('+1');strength.click();
 await vi.waitFor(()=>expect(s.roll).toHaveBeenCalledWith(expect.objectContaining({expressions:['1d20+1']})));await s.idle();
 const save=s.root.querySelector<HTMLButtonElement>('.gm-save-roll[data-ability="wisdom"]')!;expect(save.getAttribute('aria-label')).toContain('Salvación de Sabiduría');save.click();await vi.waitFor(()=>expect(s.roll).toHaveBeenCalledTimes(2));
});
it('keeps source saves, damage colors and upcast rolls available across section changes',async()=>{
 const s=await fixture(true),snapshot=(await s.repository.load())!,definition=wolf(),spell=PHB_SPELLS['burning-hands']!;
 definition.actions=[{name:'Aullido',usage:'',content:'Salvación de Sabiduría CD 13; 2d6 de daño psíquico. Regla completa conservada.'}];definition.spells=[spell.name];definition.spellcasting={ability:'wisdom',attackBonus:4,saveDc:12,casterLevel:3};
 await s.application.pets.save({characterId:s.ownerId,extraId,expectedCharacterRevision:snapshot.campaign.characters[s.ownerId]!.revision,expectedCampaignChecksum:snapshot.checksum,definition});s.notify();
 await vi.waitFor(()=>expect(s.root.querySelector('[data-pet-action="tab:spells"]')).toBeTruthy());s.click('[data-pet-action="tab:actions"]');
 expect(s.root.querySelector('.save-difficulty')!.textContent).toContain('SAB 13');expect(s.root.querySelector('[data-damage-tone="psychic"]')).toBeTruthy();expect(s.root.querySelector('.np-pet-detail-body')!.textContent).toContain('Regla completa conservada');
 s.click('[data-pet-action="tab:spells"]');expect(s.root.querySelector('.save-difficulty')!.textContent).toContain('DES 12');expect(s.root.querySelector('[data-damage-tone="fire"]')).toBeTruthy();
 const level=s.root.querySelector<HTMLSelectElement>('[data-monster-spell-level]')!;level.value='2';level.dispatchEvent(new Event('change',{bubbles:true}));
 s.click('[data-pet-action="tab:sheet"]');s.click('[data-pet-action="tab:spells"]');expect(s.root.querySelector<HTMLSelectElement>('[data-monster-spell-level]')!.value).toBe('2');s.click('.gm-roll[data-roll-expression="4d6"]');
 await vi.waitFor(()=>expect(s.roll).toHaveBeenCalledWith(expect.objectContaining({expressions:['4d6'],mode:'normal'})));
});
