// @vitest-environment happy-dom
import {afterEach,expect,it,vi} from 'vitest';
import {createGm} from '../../src/ui/next/next-views';
import type {NextApp} from '../../src/ui/next/next-app';
import type {GmAppRuntime} from '../../src/ui/gm-app';
import {GmToolsPanel} from '../../src/ui/gm-tools-panel';
import {CampaignApplication} from '../../src/application/campaign/campaign-application';
import {EncounterApplication} from '../../src/application/encounter/encounter-application';
import {CombatSessionRepository} from '../../src/infrastructure/persistence/combat-session-repository';
import {nativeCombatFixture} from '../fixtures/native-combat';
import {normalizeSpellDefinition} from '../../src/domain/spells/spell-catalog';
import {normalizeEquipmentDefinition} from '../../src/domain/equipment/equipment-catalog';
import type {CampaignContent} from '../../src/domain/content/campaign-content';
import type {SpellDefinition} from '../../src/domain/character/character-spell-model';

const views:NextApp[]=[];
afterEach(()=>{views.splice(0).forEach(v=>v.stop());document.body.replaceChildren();localStorage.clear();vi.restoreAllMocks();});
async function fixture(extra:Partial<GmAppRuntime>={}){
 document.body.replaceChildren();localStorage.clear();document.body.dataset.interfaceVersion='next';
 const f=await nativeCombatFixture();
 const content:CampaignContent={spells:[normalizeSpellDefinition({name:'Brasa',level:1,school:'Evocación',classes:['wizard'],description:'Regla de fuego completa.',damageType:'Fuego'}),normalizeSpellDefinition({name:'Luz de prueba',level:0,school:'Evocación',classes:['cleric'],description:'Regla luminosa.'}),normalizeSpellDefinition({name:'Bendición de prueba',level:1,school:'Encantamiento',classes:['cleric'],description:'Regla divina.'})],equipment:[normalizeEquipmentDefinition({name:'Cuerda de prueba',category:'adventuring-gear',description:'Una cuerda resistente.',unitWeight:2,cost:{quantity:1,unit:'gp'}})],monsters:[f.monster],shops:[{name:'Tienda de prueba',npcId:f.monster.id,categories:{},interactions:{interaction:true,barter:true,loot:true,commissionPercent:15,fundsCopper:500,state:'active'}}]};
 const saveSpell=vi.fn<NonNullable<GmAppRuntime['saveCustomSpell']>>(async()=>{}),saveEquipment=vi.fn<NonNullable<GmAppRuntime['saveCustomEquipment']>>(async()=>{}),saveShop=vi.fn<NonNullable<GmAppRuntime['saveShop']>>(async()=>{}),deleteEquipment=vi.fn<NonNullable<GmAppRuntime['deleteCustomEquipment']>>(async()=>{}),subscribe=vi.fn(()=>()=>{});
 const runtime:GmAppRuntime={monsters:[f.monster],diceRoller:{roll:async()=>({kind:'rolled',totals:[12],summary:'12'})},getNativeInitiative:async()=>f.queue,subscribeNativeInitiative:subscribe,loadGmContent:vi.fn(async()=>content),saveCustomSpell:saveSpell,saveCustomEquipment:saveEquipment,saveShop,saveCustomMonster:vi.fn(async()=>{}),deleteCustomEquipment:deleteEquipment,...extra};
 const app=new EncounterApplication(new CombatSessionRepository(f.source)),reader=new CampaignApplication(f.source),root=document.createElement('main');document.body.append(root);
 const make=()=>{const view=createGm(root,app,runtime,reader);views.push(view);return view;};const view=make();await view.start();
 const navigate=(section:string)=>root.querySelector<HTMLButtonElement>(`[data-next-section="${section}"]`)!.click();navigate('content');
 const native=()=>root.querySelector('[data-next-combat]>div')?.shadowRoot;
 await vi.waitFor(()=>expect({catalog:native()?.querySelector('.ngt-content')?.getAttribute('data-ngt-kind'),error:root.textContent}).toMatchObject({catalog:'spell'}),{timeout:10000});
 const panel=()=>native()!;
 const click=(selector:string)=>{const button=panel().querySelector<HTMLButtonElement>(selector);expect(button,selector).toBeTruthy();expect(button!.disabled,selector).toBe(false);button!.click();};
 const kind=async(section:string)=>{click(`[data-gm-content-kind="${section}"]`);await vi.waitFor(()=>expect(panel().querySelector('.ngt-content')?.getAttribute('data-ngt-kind')).toBe(section));};
 const field=(name:string,value:string)=>{const input=panel().querySelector<HTMLInputElement|HTMLTextAreaElement>(`[name="${name}"]`)!;expect(input,name).toBeTruthy();input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));return input;};
 const submit=()=>panel().querySelector('form[data-gm-form]')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
 return {...f,root,view,make,runtime,content,panel,click,kind,field,submit,navigate,saveSpell,saveEquipment,saveShop,deleteEquipment,subscribe};
}

it('mounts all three campaign catalogs in the main page and shares the existing GM controller',async()=>{
 const s=await fixture();expect(s.panel().querySelector('.ngt-shell')).toBeTruthy();expect(s.panel().querySelector('.gm-shell')).toBeNull();expect(document.querySelector('.next-workspace-dialog[open]')).toBeNull();
 expect(s.panel().querySelector('[data-gm-content-kind="monster"]')).toBeNull();expect(s.panel().querySelectorAll('[data-ngt-card]')).toHaveLength(3);
 await s.kind('equipment');expect(s.panel().textContent).toContain('Cuerda de prueba');await s.kind('shop');expect(s.panel().textContent).toContain('Tienda de prueba');
 s.navigate('monsters');await vi.waitFor(()=>expect(s.panel().querySelector('.ngm-monsters')).toBeTruthy());s.navigate('content');await vi.waitFor(()=>expect(s.panel().querySelector('.ngt-content')).toBeTruthy());
 expect(s.subscribe).toHaveBeenCalledOnce();expect(document.querySelector('.next-workspace-dialog[open]')).toBeNull();
});

it('retains the same native search and caret while typing without campaign reads or writes',async()=>{
 const s=await fixture(),load=vi.spyOn(s.source,'load'),query=s.panel().querySelector<HTMLInputElement>('[data-ngt-query]')!,blur=vi.fn();query.addEventListener('blur',blur);query.focus();load.mockClear();
 const contentLoads=vi.mocked(s.runtime.loadGmContent!).mock.calls.length;
 for(const value of ['B','Br','Brasa']){query.value=value;query.setSelectionRange(1,value.length,'backward');query.dispatchEvent(new Event('input',{bubbles:true}));expect(s.panel().querySelector('[data-ngt-query]')).toBe(query);expect(s.panel().activeElement).toBe(query);expect(query.selectionDirection).toBe('backward');}
 expect(blur).not.toHaveBeenCalled();expect(s.panel().querySelectorAll('[data-ngt-card]')).toHaveLength(1);expect(load).not.toHaveBeenCalled();expect(s.saveSpell).not.toHaveBeenCalled();expect(s.runtime.loadGmContent).toHaveBeenCalledTimes(contentLoads);
});

it('uses shared multi-select facets and contextual counts and persists each catalog independently',async()=>{
 const s=await fixture();s.click('[data-next-list="gm-spell"][data-filter-command="toggle"]');s.click('[data-next-list="gm-spell"][data-filter-id="class"][data-filter-command="edit"]');
 const check=s.panel().querySelector<HTMLInputElement>('[data-filter-id="class"][value="wizard"]')!;expect(check).toBeTruthy();
 const all=s.panel().querySelector<HTMLInputElement>('[data-filter-id="class"][data-filter-command="check-all"]')!;all.checked=false;all.dispatchEvent(new Event('change',{bubbles:true}));
 const wizard=s.panel().querySelector<HTMLInputElement>('[data-filter-id="class"][value="wizard"]')!;wizard.checked=true;wizard.dispatchEvent(new Event('change',{bubbles:true}));expect(s.panel().querySelectorAll('[data-ngt-card]')).toHaveLength(1);
 s.click('[data-next-list="gm-spell"][data-filter-id="level"][data-filter-command="edit"]');
 const zero=s.panel().querySelector('[data-filter-id="level"][value="0"]')!.closest('label')!;expect(zero.textContent).toContain('0');expect(zero.textContent).toContain('(1)');
 await s.kind('equipment');const itemQuery=s.panel().querySelector<HTMLInputElement>('[data-ngt-query]')!;itemQuery.value='cuerda';itemQuery.dispatchEvent(new Event('input',{bubbles:true}));
 expect(await s.view.savePendingChanges()).toBe(true);s.view.stop();const reopened=s.make();await reopened.start();s.navigate('content');await vi.waitFor(()=>expect(s.panel().querySelector('[data-ngt-query]')).toBeTruthy());
 expect(s.panel().querySelectorAll('[data-ngt-card]')).toHaveLength(1);await s.kind('equipment');expect(s.panel().querySelector<HTMLInputElement>('[data-ngt-query]')!.value).toBe('cuerda');
});

it('constructs full rules only when expanded and preserves expansion through filters',async()=>{
 const render=vi.spyOn(GmToolsPanel.prototype as unknown as {renderSpellView(spell:SpellDefinition):string},'renderSpellView'),s=await fixture();expect(render).not.toHaveBeenCalled();
 const detail=s.panel().querySelector<HTMLDetailsElement>('[data-ngt-card="Brasa"] details')!;detail.open=true;detail.dispatchEvent(new Event('toggle'));
 expect(render).toHaveBeenCalledOnce();expect(s.panel().querySelector('[data-ngt-card="Brasa"] .ngt-rules')!.textContent).toContain('Regla de fuego completa.');
 const query=s.panel().querySelector<HTMLInputElement>('[data-ngt-query]')!;query.value='Brasa';query.dispatchEvent(new Event('input',{bubbles:true}));expect(s.panel().querySelector<HTMLDetailsElement>('[data-ngt-card="Brasa"] details')!.open).toBe(true);
});

it('preserves invalid and failed-save drafts and blocks changing catalogs or interfaces until cancellation',async()=>{
 const s=await fixture();s.saveSpell.mockRejectedValueOnce(new Error('CATALOG_OFFLINE'));s.click('[data-gm-new="spell"]');s.field('name','Brasa nueva');s.field('description','Regla personal completa.');s.submit();
 await vi.waitFor(()=>expect(s.panel().querySelector('[role="alert"]')!.textContent).toContain('CATALOG_OFFLINE'));expect(s.panel().querySelector<HTMLInputElement>('[name="name"]')!.value).toBe('Brasa nueva');
 s.click('[data-gm-content-kind="equipment"]');expect(s.panel().querySelector('.ngt-content')!.getAttribute('data-ngt-kind')).toBe('spell');expect(s.panel().querySelector<HTMLInputElement>('[name="name"]')!.value).toBe('Brasa nueva');expect(await s.view.savePendingChanges()).toBe(false);
 s.navigate('combat');await vi.waitFor(()=>expect(s.root.textContent).toContain('borrador'));expect(s.panel().querySelector('[data-gm-form="spell"]')).toBeTruthy();s.click('[data-gm-cancel-edit]');
 expect(await s.view.savePendingChanges()).toBe(true);s.navigate('content');await vi.waitFor(()=>expect(s.panel().querySelector('.ngt-content')).toBeTruthy());s.click('[data-gm-new="spell"]');s.field('name','Conjuro confirmado');s.field('description','Guardado desde Nueva.');s.submit();
 await vi.waitFor(()=>expect(s.saveSpell).toHaveBeenCalledTimes(2));await vi.waitFor(()=>expect(s.panel().querySelector('[data-gm-form]')).toBeNull());expect(s.saveSpell.mock.calls[1]![0]).toMatchObject({name:'Conjuro confirmado',description:'Guardado desde Nueva.'});
});

it('retains shared cloning, favorite and confirmed deletion commands',async()=>{
 const s=await fixture();await s.kind('equipment');const query=s.panel().querySelector<HTMLInputElement>('[data-ngt-query]')!;for(const value of ['C','Cue','Cuerda']){query.value=value;query.dispatchEvent(new Event('input',{bubbles:true}));}s.click('[data-gm-toggle-favorite="equipment"]');await vi.waitFor(()=>expect(s.saveEquipment).toHaveBeenCalledOnce());
 expect(s.saveEquipment.mock.calls[0]![0]).toMatchObject({name:'Cuerda de prueba',catalog:{tags:expect.arrayContaining(['favorite'])}});
 await vi.waitFor(()=>expect(s.panel().querySelector('[data-gm-toggle-favorite]')!.getAttribute('aria-pressed')).toBe('true'));
 s.click('[data-gm-template="equipment"]');expect(s.panel().querySelector<HTMLInputElement>('[name="name"]')!.value).toContain('COPIA DE');s.click('[data-gm-cancel-edit]');
 s.click('[data-gm-delete="equipment"]');expect(s.deleteEquipment).not.toHaveBeenCalled();expect(s.panel().querySelector('[data-gm-delete]')!.textContent).toContain('Confirmar');s.click('[data-gm-delete="equipment"]');await vi.waitFor(()=>expect(s.deleteEquipment).toHaveBeenCalledWith('Cuerda de prueba'));
 await vi.waitFor(()=>expect(s.panel().querySelectorAll('[data-ngt-card]')).toHaveLength(0));
});

it('keeps the simplified merchant editor and linked NPC stock without retired automated interactions',async()=>{
 const s=await fixture();await s.kind('shop');s.click('[data-gm-edit="shop"]');expect(s.panel().querySelector('[name="npcId"]')).toBeTruthy();
 for(const field of ['persuasion','intimidation','steal','assault','plantEvidence','suspicion'])expect(s.panel().querySelector(`[name="${field}"]`)).toBeNull();
 s.field('name','Tienda renovada');s.submit();await vi.waitFor(()=>expect(s.saveShop).toHaveBeenCalledOnce());expect(s.saveShop.mock.calls[0]![0]).toMatchObject({name:'Tienda renovada',npcId:s.monster.id,interactions:{commissionPercent:15,fundsCopper:500,barter:true,loot:true}});
});


it('keeps equipment preparation fields connected while filtering and protects the unfinished preparation',async()=>{
 const s=await fixture({saveEquipmentPreparation:async value=>value});await s.kind('equipment');s.click('[data-preparation-new]');
 const form=s.panel().querySelector<HTMLFormElement>('[data-preparation-form]')!,name=form.querySelector<HTMLInputElement>('[name="name"]')!;name.value='Borrador de objeto';name.dispatchEvent(new Event('input',{bubbles:true}));
 const query=s.panel().querySelector<HTMLInputElement>('[data-ngt-query]')!;query.value='cuerda';query.dispatchEvent(new Event('input',{bubbles:true}));
 expect(s.panel().querySelector('[data-preparation-form]')).toBe(form);expect(name.isConnected).toBe(true);expect(name.value).toBe('Borrador de objeto');expect(await s.view.savePendingChanges()).toBe(false);
 s.click('[data-gm-content-kind="spell"]');expect(s.panel().querySelector<HTMLInputElement>('[data-preparation-form] [name="name"]')!.value).toBe('Borrador de objeto');
 s.click('[data-preparation-cancel]');expect(await s.view.savePendingChanges()).toBe(true);
});


it('keeps primary GM navigation above the selected character without a global More hub',async()=>{
 const s=await fixture();s.navigate('characters');
 const main=s.root.querySelector('.next-interface')!,nav=main.querySelector('nav[aria-label="Secciones de la nueva interfaz"]')!,header=main.querySelector('header')!;
 expect(main.firstElementChild).toBe(nav);expect(nav.compareDocumentPosition(header)&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();expect(header.querySelector('#character-title-select')).toBeTruthy();
 expect(nav.querySelector('[data-next-section="more"]')).toBeNull();expect(s.root.querySelector('[data-next-character-section="more"]')).toBeTruthy();
});

it('uses the polished player card structure for every GM catalog while retaining shared actions',async()=>{
 const s=await fixture();
 for(const section of ['spell','equipment','shop']){
  await s.kind(section);const card=s.panel().querySelector<HTMLElement>('[data-ngt-card]')!;
  expect(card.classList.contains('na-compact-card')).toBe(true);expect(card.querySelector('.na-summary .na-glyph svg')).toBeTruthy();expect(card.querySelector('.na-summary .na-name strong')!.textContent).toBe(card.dataset.ngtCard);
  expect(card.querySelector('.na-card-meta .na-facts .na-fact')).toBeTruthy();expect(card.querySelectorAll('.na-game-controls button.ns-operation')).toHaveLength(4);
 }
});
