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
import {SymbiotePreferences} from '../../src/ui/symbiote-preferences';

const views:NextApp[]=[];afterEach(()=>{views.splice(0).forEach(v=>v.stop());document.body.replaceChildren();localStorage.clear();vi.restoreAllMocks();});
async function fixture(extra:Partial<GmAppRuntime>={}){
 document.body.replaceChildren();localStorage.clear();document.body.dataset.interfaceVersion='next';const f=await nativeCombatFixture();
 const monster=normalizeMonsterDefinition({...f.monster,abilities:{Str:18,Dex:14,Con:12,Int:10,Wis:14,Cha:8},saves:['Fuerza +6'],actions:[{name:'Mordisco',content:'Ataque: +4. 1d6+2 perforante. Salvación de Sabiduría CD 12.',usage:''}],spells:[PHB_SPELLS['burning-hands']!.name],spellcasting:{ability:'wisdom',attackBonus:4,saveDc:12,casterLevel:3}});
 let native:(queue:TaleSpireNativeInitiativeQueue)=>void=()=>{};const stopped=vi.fn(),subscribe=vi.fn((listener:typeof native)=>{native=listener;return stopped;}),roll=vi.fn(async()=>({kind:'rolled' as const,totals:[16],summary:'16'}));
 const runtime:GmAppRuntime={monsters:[monster],diceRoller:{roll},getNativeInitiative:async()=>f.queue,subscribeNativeInitiative:subscribe,...extra};
 const application=new EncounterApplication(new CombatSessionRepository(f.source)),reader=new CampaignApplication(f.source),root=document.createElement('main');document.body.append(root);const view=createGm(root,application,runtime,reader);views.push(view);await view.start();
 const navigate=(section:string)=>root.querySelector<HTMLButtonElement>(`[data-next-section="${section}"]`)!.click();navigate('combat');
 const panel=()=>root.querySelector('[data-next-combat]>div')?.shadowRoot;
 await vi.waitFor(()=>expect({count:panel()?.querySelectorAll('.ngc-actor').length,error:root.querySelector('[data-next-combat]')?.textContent}).toMatchObject({count:3}),{timeout:10000});
 const combat=()=>panel()!,cards=()=>[...combat().querySelectorAll<HTMLDetailsElement>('.ngc-actor')],monsterCard=()=>cards().find(c=>c.textContent?.includes('Mordisco'))!,unknownCard=()=>cards().find(c=>c.classList.contains('missing-association'))!;
 const click=(card:ParentNode,selector:string)=>{const b=card.querySelector<HTMLButtonElement>(selector);expect(b,selector).toBeTruthy();expect(b!.disabled,selector).toBe(false);b!.click();};
 const state=async()=>(await f.source.load())!.campaign.encounters[ACTIVE_COMBAT_ID]!;
 return {...f,monster,application,reader,runtime,root,view,roll,subscribe,stopped,navigate,combat,cards,monsterCard,unknownCard,click,state,native:(queue:TaleSpireNativeInitiativeQueue)=>native(queue)};
}
async function monsters(extra:Partial<GmAppRuntime>={}){
 const save=vi.fn(async()=>{}),remove=vi.fn(async()=>{});
 const definition=normalizeMonsterDefinition({Id:'wolf',Name:'Lobo',Type:'Bestia',Size:'Mediano',Challenge:'1/4',HP:{Value:11},AC:{Value:13},Abilities:{Str:12,Dex:15,Con:12,Int:3,Wis:12,Cha:6},Actions:[{Name:'Mordisco',Content:'Ataque: +4. 1d6+2 perforante. Salvación de Sabiduría CD 12.'}],Spells:[PHB_SPELLS['burning-hands']!.name],spellcasting:{ability:'wisdom',attackBonus:4,saveDc:12,casterLevel:3}});
 const s=await fixture({loadCustomMonsters:async()=>[definition],saveCustomMonster:save,deleteCustomMonster:remove,loadGmContent:async()=>({spells:[PHB_SPELLS['burning-hands']!],equipment:[],monsters:[],shops:[],checklist:[]}),...extra});
 s.navigate('monsters');await vi.waitFor(()=>expect(s.combat().querySelector('.ngm-monsters')).toBeTruthy(),{timeout:10000});
 const panel=()=>s.combat().querySelector<HTMLElement>('.ngm-monsters')!;
 const open=async(tab='checks')=>{if(!panel().querySelector<HTMLDetailsElement>('[data-ngm-profile]')!.open)panel().querySelector<HTMLElement>('[data-ngm-profile]>summary')!.click();await vi.waitFor(()=>expect(panel().querySelector('.ngm-tabs')).toBeTruthy());const button=panel().querySelector<HTMLButtonElement>(`[data-ngm-tab="${tab}"]`)!;if(button.getAttribute('aria-selected')!=='true')button.click();await vi.waitFor(()=>expect(panel().querySelector(`[data-ngm-tab="${tab}"]`)?.getAttribute('aria-selected')).toBe('true'));};
 return {...s,save,remove,definition,panel,open};
}
it('opens a standalone compact catalog, rolls creature checks and retains the single GM controller',async()=>{
 const s=await monsters();expect(s.panel().textContent).toContain('Lobo');expect(s.panel().querySelector('[data-gm-content-kind]')).toBeNull();expect(s.root.querySelector('#character-title-select')).toBeNull();
 await s.open();s.click(s.panel(),'.gm-roll.ns-ability');await vi.waitFor(()=>expect(s.roll).toHaveBeenCalledOnce());
 await vi.waitFor(()=>expect(s.panel().querySelector('[role="status"]')).toBeTruthy());await s.open('actions');expect(s.panel().querySelector('.save-difficulty')!.textContent).toContain('SAB 12');expect(s.panel().querySelector('[data-damage-tone="piercing"]')).toBeTruthy();expect(s.panel().querySelector<HTMLDetailsElement>('.gm-monster-card>details')!.open).toBe(true);
 s.navigate('combat');await vi.waitFor(()=>expect(s.combat().querySelector('.ngc-combat')).toBeTruthy());s.navigate('monsters');await vi.waitFor(()=>expect(s.panel()).toBeTruthy());expect(s.subscribe).toHaveBeenCalledOnce();
 await s.open();const check=s.panel().querySelector<HTMLButtonElement>('.gm-roll.ns-ability')!;check.focus();expect(check.getAttribute('aria-describedby')?.split(' ')).toHaveLength(1);expect(s.combat().querySelectorAll('[role="tooltip"]')).toHaveLength(1);
});
it('uses the selected roll mode and common higher-level spell formulas',async()=>{
 const s=await monsters();await s.open('spells');const mode=s.panel().querySelector<HTMLSelectElement>('[data-monster-roll-mode]')!;mode.value='advantage';
 const level=s.panel().querySelector<HTMLSelectElement>('[data-monster-spell-level]')!;level.value='2';level.dispatchEvent(new Event('change',{bubbles:true}));s.click(s.panel(),'[data-roll-expression="4d6"]');await vi.waitFor(()=>expect(s.roll).toHaveBeenCalledWith(expect.objectContaining({expressions:['4d6'],mode:'advantage'})));
 await vi.waitFor(()=>expect(s.panel().querySelector('[role="status"]')).toBeTruthy());expect(s.panel().querySelector<HTMLSelectElement>('[data-monster-spell-level]')!.value).toBe('2');expect(s.panel().querySelector<HTMLSelectElement>('[data-monster-roll-mode]')!.value).toBe('advantage');
});
it('keeps failed creation editable and supports explicit draft cancellation without writing',async()=>{
 const s=await monsters();s.save.mockRejectedValueOnce(new Error('CATALOG_OFFLINE'));s.click(s.panel(),'[data-action="new-custom-monster"]');const name=s.panel().querySelector<HTMLInputElement>('[name="name"]')!;name.value='Nuevo monstruo';name.dispatchEvent(new Event('input',{bubbles:true}));s.panel().querySelector('form')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
 await vi.waitFor(()=>expect(s.panel().querySelector('[role="alert"]')).toBeTruthy());expect(s.panel().querySelector<HTMLInputElement>('[name="name"]')!.value).toBe('Nuevo monstruo');expect(await s.view.savePendingChanges()).toBe(false);s.click(s.panel(),'[data-action="cancel-custom-monster"]');expect(await s.view.savePendingChanges()).toBe(true);expect(s.save).toHaveBeenCalledOnce();
});
it('protects pending native monster rolls across navigation until resolution or tray removal',async()=>{
 const dice=new TaleSpireDiceRoller({putDiceInTray:async()=>'monster-native-roll'}),spy=vi.spyOn(dice,'roll');const s=await monsters({diceRoller:dice,subscribeDiceResults:l=>dice.subscribe(l),subscribeDiceCancellations:l=>dice.subscribeCancellations(l)});
 await s.open();s.click(s.panel(),'.gm-roll.ns-ability');await vi.waitFor(()=>expect(spy).toHaveBeenCalledOnce());expect(await s.view.savePendingChanges()).toBe(false);s.navigate('combat');await vi.waitFor(()=>expect(s.combat().querySelector('.ngc-combat')).toBeTruthy());
 await dice.handleRollEvent({kind:'rollResults',payload:{rollId:'monster-native-roll',resultsGroups:[{result:{value:15}}]}});expect(await s.view.savePendingChanges()).toBe(true);s.navigate('monsters');await vi.waitFor(()=>expect(s.panel()).toBeTruthy());s.click(s.panel(),'.gm-roll.ns-ability');await vi.waitFor(()=>expect(spy).toHaveBeenCalledTimes(2));expect(await s.view.savePendingChanges()).toBe(false);await dice.handleRollEvent({kind:'rollRemoved',payload:{rollId:'monster-native-roll'}});expect(await s.view.savePendingChanges()).toBe(true);expect(s.subscribe).toHaveBeenCalledOnce();
});
it('keeps an editor draft through native updates and saves via the existing catalog command',async()=>{
 const s=await monsters();s.click(s.panel(),'[data-action="edit-custom-monster"]');const name=s.panel().querySelector<HTMLInputElement>('[name="name"]')!;name.value='Lobo de prueba';name.dispatchEvent(new Event('input',{bubbles:true}));expect(await s.view.savePendingChanges()).toBe(false);
 s.native({...s.queue,activeItemIndex:1});await vi.waitFor(()=>expect(s.panel().querySelector<HTMLInputElement>('[name="name"]')!.value).toBe('Lobo de prueba'));
 s.navigate('combat');await vi.waitFor(()=>expect(s.root.querySelector('[data-next-combat]>[role="status"]')?.textContent).toContain('borrador'));expect(s.panel().querySelector<HTMLInputElement>('[name="name"]')!.value).toBe('Lobo de prueba');
 s.panel().querySelector('form')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));await vi.waitFor(()=>expect(s.save).toHaveBeenCalledWith(expect.objectContaining({name:'Lobo de prueba',armorClass:13,hitPoints:11}), 'Lobo'));await vi.waitFor(()=>expect(s.panel().querySelector('form')).toBeNull());expect(await s.view.savePendingChanges()).toBe(true);
});
it('clones without changing the original and confirms deletion through the shared command',async()=>{
 const s=await monsters();s.click(s.panel(),'[data-action="template-custom-monster"]');expect(s.panel().querySelector<HTMLInputElement>('[name="name"]')!.value).toBe('COPIA DE Lobo');expect(s.save).not.toHaveBeenCalled();s.click(s.panel(),'[data-action="cancel-custom-monster"]');
 s.click(s.panel(),'[data-action="delete-custom-monster"]');expect(s.remove).not.toHaveBeenCalled();s.click(s.panel(),'[data-action="delete-custom-monster"]');await vi.waitFor(()=>expect(s.remove).toHaveBeenCalledWith('Lobo'));await vi.waitFor(()=>expect(s.panel().querySelector('.gm-monster-card')).toBeNull());
});
it('shares multi-select priority filters with players and persists through the supplied TaleSpire preferences',async()=>{
 const values=new Map<string,string>(),preferences=new SymbiotePreferences({getItem:k=>values.get(k)??null,setItem:(k,v)=>{values.set(k,v);},removeItem:k=>{values.delete(k);}});
 const s=await monsters({listPreferences:preferences});s.click(s.panel(),'[data-filter-command="toggle"]');s.click(s.panel(),'[data-filter-command="edit"][data-filter-id="type"]');
 const all=s.panel().querySelector<HTMLInputElement>('[data-filter-id="type"][data-filter-command="check-all"]')!;all.checked=false;all.dispatchEvent(new Event('change',{bubbles:true}));expect(s.panel().querySelectorAll('.gm-monster-card')).toHaveLength(0);expect(s.panel().textContent).toContain('0 de 1');
 const bestia=s.panel().querySelector<HTMLInputElement>('[data-filter-id="type"][value="bestia"]')!;bestia.checked=true;bestia.dispatchEvent(new Event('change',{bubbles:true}));expect(s.panel().querySelectorAll('.gm-monster-card')).toHaveLength(1);
 s.click(s.panel(),'[data-filter-command="direction"][data-filter-id="type"]');const chip=s.panel().querySelector<HTMLButtonElement>('.nf-chip[data-filter-id="type"]')!;chip.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft',altKey:true,bubbles:true}));
 const search=s.panel().querySelector<HTMLInputElement>('[data-ngm-query]')!;search.value='LOBO';search.focus();search.setSelectionRange(2,2);search.dispatchEvent(new Event('input',{bubbles:true}));expect(s.combat().activeElement).toBe(s.panel().querySelector('[data-ngm-query]'));expect(s.panel().querySelector<HTMLInputElement>('[data-ngm-query]')!.selectionStart).toBe(2);
 s.click(s.panel(),'.nf-chip[data-filter-id="type"]');const none=s.panel().querySelector<HTMLInputElement>('[data-filter-id="type"][data-filter-command="check-all"]')!;none.checked=false;none.dispatchEvent(new Event('change',{bubbles:true}));
 const campaignId=(await s.reader.loadCampaign())!.campaign.id,key=`next:lists:gm:${campaignId}:monsters`,stored=JSON.parse(preferences.get(key)!);expect(stored.query).toBe('LOBO');expect(stored.criteria[1]).toMatchObject({id:'type',direction:'desc',values:[]});s.view.stop();
 const root=document.createElement('main');document.body.append(root);const view=createGm(root,s.application,s.runtime,s.reader);views.push(view);await view.start();root.querySelector<HTMLButtonElement>('[data-next-section="monsters"]')!.click();await vi.waitFor(()=>expect(root.querySelector('[data-next-combat]>div')?.shadowRoot?.querySelector('[data-ngm-query]')).toBeTruthy(),{timeout:10000});
 const panel=root.querySelector('[data-next-combat]>div')!.shadowRoot!;expect(panel.querySelector<HTMLInputElement>('[data-ngm-query]')!.value).toBe('LOBO');expect([...panel.querySelectorAll<HTMLElement>('.nf-chip')].map(n=>n.dataset.filterId)[1]).toBe('type');expect(JSON.parse(preferences.get(key)!)).toEqual(stored);expect(panel.querySelectorAll('.gm-monster-card')).toHaveLength(0);expect(s.save).not.toHaveBeenCalled();
});
it('keeps closed cards light and builds only the selected creature section',async()=>{
 const s=await monsters();expect(s.panel().querySelector('.gm-roll')).toBeNull();expect(s.panel().querySelector('.nf-editor')).toBeNull();expect(s.panel().querySelector('[data-action="edit-custom-monster"]')?.textContent).toBe('');await s.open();expect(s.panel().querySelector('.gm-roll.ns-ability')).toBeTruthy();expect(s.panel().querySelector('[data-monster-spell]')).toBeNull();await s.open('spells');expect(s.panel().querySelector('[data-monster-spell]')).toBeTruthy();expect(s.panel().querySelector('.gm-roll.ns-ability')).toBeNull();
 s.panel().querySelector<HTMLElement>('[data-ngm-profile]>summary')!.click();await vi.waitFor(()=>expect(s.panel().querySelector('.ngm-profile')).toBeNull());expect(s.panel().querySelector('[data-action="edit-custom-monster"]')).toBeTruthy();
});
it('applies numeric sorting, drag priorities and multi-select counts without catalog writes',async()=>{
 const make=(Name:string,Type:string,Challenge:string,hp:number)=>normalizeMonsterDefinition({Name,Type,Challenge,HP:{Value:hp},AC:{Value:12}});
 const s=await monsters({loadCustomMonsters:async()=>[make('Zorro','Bestia','1/4',8),make('Águila','Bestia','1/2',2),make('Golem','Constructo','2',50)]}),names=()=>[...s.panel().querySelectorAll('h3')].map(n=>n.textContent);
 expect(names()).toEqual(['Zorro','Águila','Golem']);s.click(s.panel(),'[data-filter-command="toggle"]');s.click(s.panel(),'[data-filter-command="edit"][data-filter-id="hitPoints"]');s.click(s.panel(),'[data-filter-command="direction"][data-filter-id="hitPoints"]');
 const drag=(target:HTMLElement,type:string)=>{const event=new Event(type,{bubbles:true,cancelable:true});Object.assign(event,{clientX:0,clientY:0,dataTransfer:{setData:vi.fn()}});target.dispatchEvent(event);};
 drag(s.panel().querySelector('.nf-chip[data-filter-id="hitPoints"]')!,'dragstart');drag(s.panel().querySelector('.nf-chip[data-filter-id="favorite"]')!,'drop');expect(names()).toEqual(['Golem','Zorro','Águila']);expect(s.combat().activeElement).toBe(s.panel().querySelector('.nf-chip[data-filter-id="hitPoints"]'));
 s.click(s.panel(),'[data-filter-command="edit"][data-filter-id="type"]');const all=s.panel().querySelector<HTMLInputElement>('[data-filter-command="check-all"][data-filter-id="type"]')!;all.checked=false;all.dispatchEvent(new Event('change',{bubbles:true}));expect(names()).toEqual([]);
 const bestia=s.panel().querySelector<HTMLInputElement>('[data-filter-id="type"][value="bestia"]')!;bestia.checked=true;bestia.dispatchEvent(new Event('change',{bubbles:true}));expect(names()).toEqual(['Zorro','Águila']);expect(s.panel().querySelector<HTMLInputElement>('[data-filter-id="type"][data-filter-command="check-all"]')!.indeterminate).toBe(true);expect(s.panel().textContent).toContain('2 de 3');
 const query=s.panel().querySelector<HTMLInputElement>('[data-ngm-query]')!;query.value='aguila';query.dispatchEvent(new Event('input',{bubbles:true}));expect(names()).toEqual(['Águila']);s.click(s.panel(),'[data-filter-command="clear"]');expect(names()).toEqual(['Golem','Zorro','Águila']);expect(s.save).not.toHaveBeenCalled();expect(s.remove).not.toHaveBeenCalled();
});
