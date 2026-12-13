// @vitest-environment happy-dom
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {CampaignApplication} from '../../src/application/campaign/campaign-application';
import {InMemoryCampaignRepository} from '../../src/infrastructure/persistence/in-memory-campaign-repository';
import {CampaignV2Schema,type CharacterV2} from '../../src/domain/character/character-v2';
import {createCharacter} from '../../src/domain/character/create-character';
import {createGuidedWizard,advanceGuidedWizard} from '../../src/domain/character/wizard-builder';
import {phbWizardCreation,completeWizardChoice} from '../fixtures/phb-wizard-builder';
import {createPlayer,createGm} from '../../src/ui/next/next-views';
import type {NextApp} from '../../src/ui/next/next-app';
import type {BrowserAppRuntime} from '../../src/ui/browser-app';
import {EncounterApplication} from '../../src/application/encounter/encounter-application';
import {NextProgressionPanel} from '../../src/ui/next/next-progression';

const id='chr_11111111111111111111111111111111',other='chr_22222222222222222222222222222222',groupId='trg_11111111111111111111111111111111',traitId='trt_11111111111111111111111111111111',stamp='2026-11-28T15:00:00.000Z';
const views:NextApp[]=[];
beforeEach(()=>{document.body.replaceChildren();localStorage.clear();document.body.dataset.interfaceVersion='next';});
afterEach(()=>{views.splice(0).forEach(view=>view.stop());document.body.replaceChildren();localStorage.clear();vi.restoreAllMocks();});
async function fixture(configure:(c:CharacterV2)=>void=()=>{},extra:Partial<BrowserAppRuntime>={},gm=false){
  const c=createCharacter(id,'Mira',stamp);c.combat.hitPoints={current:10,maximum:10,temporary:0};
  c.traits=[{id:groupId,order:0,title:'Personales',collapsed:false,traits:[{id:traitId,order:0,name:'Reserva del alba',description:'Regla completa del rasgo',collapsed:false,uses:{maximum:2,used:0,reset:'short-rest'},effect:{active:false,description:'Luz encendida'},adjustment:null}]}];configure(c);
  const repository=new InMemoryCampaignRepository();await repository.save(CampaignV2Schema.parse({schemaVersion:2,id:'cmp_11111111111111111111111111111111',revision:0,characters:{[id]:c,[other]:createCharacter(other,'Otro',stamp)},metadata:{createdAt:stamp,updatedAt:stamp}}),{kind:'empty'});
  const application=new CampaignApplication(repository),root=document.createElement('div');document.body.append(root);
  const listeners:((snapshot?:unknown)=>void)[]=[];
  const runtime:BrowserAppRuntime={storageLabel:'Prueba',diceRoller:{roll:vi.fn(async()=>({kind:'rolled' as const,totals:[12],summary:'12'}))},subscribeCampaignChanges:listener=>{const run=()=>void application.loadCampaign().then(s=>{if(s)listener(s);});listeners.push(run);return()=>{const n=listeners.indexOf(run);if(n>=0)listeners.splice(n,1);};},...extra};
  const view=gm?createGm(root,new EncounterApplication(repository),{diceRoller:runtime.diceRoller,monsters:[]},application):createPlayer(root,application,runtime);views.push(view);await view.start();
  if(gm)root.querySelector<HTMLButtonElement>('[data-next-section="characters"]')!.click();
  const selected=root.querySelector<HTMLSelectElement>('#character-title-select')!;selected.value=id;selected.dispatchEvent(new Event('change',{bubbles:true}));
  const click=(selector:string)=>{const button=root.querySelector<HTMLButtonElement>(selector);expect(button,selector).toBeTruthy();button!.click();};
  const page=(kind:string)=>{if(gm){click('[data-next-section="characters"]');click('[data-next-character-section="more"]');}else click('[data-next-section="more"]');click(`[data-next-workspace="${kind}"]`);};
  const current=async()=>(await repository.load())!.campaign.characters[id]!;
  const editor=async()=>{if(!root.querySelector('[data-next-workspace="edit-traits"]'))page('traits');click('[data-next-workspace="edit-traits"]');await vi.waitFor(()=>expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')?.open).toBe(true));return document.querySelector('.next-workspace-body')!.lastElementChild!.shadowRoot!;};
  const notify=()=>listeners.slice().forEach(l=>l());
  const idle=()=>vi.waitFor(()=>expect(root.querySelector('.next-interface')!.getAttribute('aria-busy')).toBe('false'));
  return {root,view,application,repository,runtime,click,page,current,editor,notify,idle};
}
const field=(root:ParentNode,name:string,value:string)=>{const input=root.querySelector<HTMLInputElement|HTMLTextAreaElement>(`[name="${name}"]`)!;input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));return input;};
const submit=(root:ParentNode)=>root.querySelector('form')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
const close=()=>document.querySelector<HTMLButtonElement>('[data-next-close-workspace]')!.click();

it('keeps the summary trait menu local, collapsible and independent per character across refresh and reopening',async()=>{
  const s=await fixture(),before=(await s.repository.load())!.checksum;
  const menu=s.root.querySelector<HTMLDetailsElement>('[data-next-summary-traits]')!;expect(menu.open).toBe(false);
  menu.open=true;menu.dispatchEvent(new Event('toggle'));s.notify();await vi.waitFor(()=>expect(s.root.querySelector<HTMLDetailsElement>('[data-next-summary-traits]')!.open).toBe(true));
  s.page('traits');s.click('[data-next-section="sheet"]');expect(s.root.querySelector<HTMLDetailsElement>('[data-next-summary-traits]')!.open).toBe(true);
  const select=s.root.querySelector<HTMLSelectElement>('#character-title-select')!;select.value=other;select.dispatchEvent(new Event('change',{bubbles:true}));expect(s.root.querySelector('[data-next-summary-traits]')).toBeNull();
  s.view.stop();const next=createPlayer(s.root,s.application,s.runtime);views.push(next);await next.start();
  const restored=s.root.querySelector<HTMLSelectElement>('#character-title-select')!;restored.value=id;restored.dispatchEvent(new Event('change',{bubbles:true}));
  expect(s.root.querySelector<HTMLDetailsElement>('[data-next-summary-traits]')!.open).toBe(true);expect((await s.repository.load())!.checksum).toBe(before);
});

it('uses and recovers personal resources and toggles effects in the native list without opening the old panel',async()=>{
  const s=await fixture();s.page('traits');expect(s.root.querySelector('[data-next-trait-card]')).toBeTruthy();expect(document.querySelector('.next-workspace-dialog')).toBeNull();
  s.click(`[data-next-workspace="resource:${traitId}"]`);await vi.waitFor(async()=>expect((await s.current()).traits[0]!.traits[0]!.uses.used).toBe(1),{timeout:10000});await s.idle();
  expect(s.root.querySelector('[role="meter"]')!.getAttribute('aria-valuenow')).toBe('1');
  s.click('[data-trait-command="recover"]');await vi.waitFor(async()=>expect((await s.current()).traits[0]!.traits[0]!.uses.used).toBe(0));await s.idle();
  s.click('[data-trait-command="effect"]');await vi.waitFor(async()=>expect((await s.current()).traits[0]!.traits[0]!.effect.active).toBe(true));await s.idle();
  expect(s.root.querySelector('[data-effect-state="active"]')!.textContent).toContain('Luz encendida');
  expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')!.open).toBe(false);
});

it('preserves resource state after a failed command, rejects repeated clicks, and disables exhausted uses',async()=>{
  const s=await fixture(c=>{c.traits[0]!.traits[0]!.uses.used=1;});s.page('traits');
  const save=vi.spyOn(s.application,'setTraitUsed').mockRejectedValueOnce(new Error('No se pudo guardar'));
  s.click('[data-trait-command="recover"]');await vi.waitFor(()=>expect(s.root.textContent).toContain('No se pudo guardar'));await s.idle();expect((await s.current()).traits[0]!.traits[0]!.uses.used).toBe(1);
  s.click(`[data-next-workspace="resource:${traitId}"]`);s.click(`[data-next-workspace="resource:${traitId}"]`);await vi.waitFor(async()=>expect((await s.current()).traits[0]!.traits[0]!.uses.used).toBe(2));await s.idle();
  expect(save).toHaveBeenCalledTimes(2);expect(s.root.querySelector<HTMLButtonElement>(`[data-next-workspace="resource:${traitId}"]`)!.disabled).toBe(true);
});

it('persists trait filter ordering and queries locally without saving campaign data',async()=>{
  const s=await fixture();s.page('traits');const before=(await s.repository.load())!.checksum;
  const query=s.root.querySelector<HTMLInputElement>('[data-next-trait-query]')!;query.value='inexistente';query.dispatchEvent(new Event('input',{bubbles:true}));expect(s.root.querySelector('[data-next-trait-card]')).toBeNull();
  s.click('[data-next-list="traits"][data-filter-command="toggle"]');s.click('[data-next-list="traits"][data-filter-command="edit"]');s.click('[data-next-list="traits"][data-filter-command="direction"]');
  await s.view.savePendingChanges();s.view.stop();const next=createPlayer(s.root,s.application,s.runtime);views.push(next);await next.start();s.page('traits');
  expect(s.root.querySelector<HTMLInputElement>('[data-next-trait-query]')!.value).toBe('inexistente');expect(s.root.querySelector('.nf-panel')).toBeTruthy();expect((await s.repository.load())!.checksum).toBe(before);
});

it('creates groups and traits with the shared editor, validates counters and saves valid drafts on close',async()=>{
  const subscribeDice=vi.fn(()=>()=>{}),s=await fixture(()=>{},{subscribeDiceResults:subscribeDice}),native=await s.editor();
  expect(native.querySelector('[data-next-character-panel],[data-character-panel-tab],.trait-play-card')).toBeNull();expect(subscribeDice).not.toHaveBeenCalled();
  native.querySelector<HTMLButtonElement>('[data-te-new-group]')!.click();await vi.waitFor(()=>expect(native.querySelector('[name="title"]')).toBeTruthy());field(native,'title','Propios nuevos');submit(native);
  await vi.waitFor(async()=>expect((await s.current()).traits.some(g=>g.title==='Propios nuevos')).toBe(true));
  native.querySelector<HTMLButtonElement>('[data-te-new]')!.click();await vi.waitFor(()=>expect(native.querySelector('[name="name"]')).toBeTruthy());
  field(native,'name','Carga del sol');field(native,'maximum','1');field(native,'used','2');submit(native);
  await vi.waitFor(()=>expect(native.querySelector('[role="alert"]')!.textContent).toContain('no pueden superar'));close();await Promise.resolve();expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')!.open).toBe(true);
  await vi.waitFor(()=>expect(document.querySelector<HTMLButtonElement>('[data-next-close-workspace]')!.disabled).toBe(false));
  field(native,'used','0');close();await vi.waitFor(()=>expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')!.open).toBe(false));await s.idle();
  expect((await s.current()).traits.find(g=>g.title==='Propios nuevos')!.traits[0]!.name).toBe('Carga del sol');expect(s.root.textContent).toContain('Carga del sol');
});

it('preserves invalid drafts when selecting another trait or applying an interface change',async()=>{
  const s=await fixture(),native=await s.editor(),name=field(native,'name','');
  native.querySelector<HTMLButtonElement>('[data-te-new]')!.click();await vi.waitFor(()=>expect(native.querySelector('[role="alert"]')!.textContent).toContain('nombre'));
  expect(native.querySelector('[name="name"]')).toBe(name);expect(await s.view.savePendingChanges()).toBe(false);expect((await s.current()).traits[0]!.traits[0]!.name).toBe('Reserva del alba');
  field(native,'name','Reserva corregida');close();await vi.waitFor(()=>expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')!.open).toBe(false));expect((await s.current()).traits[0]!.traits[0]!.name).toBe('Reserva corregida');
});

it('keeps remote conflicts and the exact draft until explicit reload, and unsubscribes when closing',async()=>{
  const s=await fixture(),native=await s.editor(),name=field(native,'name','Mi borrador');
  let snapshot=(await s.repository.load())!;await s.application.upsertTrait({...{characterId:id,groupId,traitId,expectedCharacterRevision:snapshot.campaign.characters[id]!.revision,expectedCampaignChecksum:snapshot.checksum},trait:{...snapshot.campaign.characters[id]!.traits[0]!.traits[0]!,name:'Versión remota'}});s.notify();
  await vi.waitFor(()=>expect(native.querySelector('[role="alert"]')!.textContent).toContain('otro cliente'));expect(native.querySelector('[name="name"]')).toBe(name);expect(name.value).toBe('Mi borrador');
  close();await Promise.resolve();expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')!.open).toBe(true);
  native.querySelector<HTMLButtonElement>('[data-te-reload]')!.click();await vi.waitFor(()=>expect(native.querySelector<HTMLInputElement>('[name="name"]')!.value).toBe('Versión remota'));close();await vi.waitFor(()=>expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')!.open).toBe(false));
  snapshot=(await s.repository.load())!;expect(snapshot.campaign.characters[id]!.traits[0]!.traits[0]!.name).toBe('Versión remota');
});

it('requires a concrete removal confirmation and keeps source class rules read-only',async()=>{
  const s=await fixture(),native=await s.editor();native.querySelector<HTMLButtonElement>('[data-te-remove]')!.click();expect((await s.current()).traits[0]!.traits).toHaveLength(1);
  native.querySelector<HTMLButtonElement>('[data-te-cancel-remove]')!.click();expect(native.querySelector<HTMLElement>('[data-te-confirm]')!.hidden).toBe(true);
  native.querySelector<HTMLButtonElement>('[data-te-remove]')!.click();native.querySelector<HTMLButtonElement>('[data-te-confirm-remove]')!.click();await vi.waitFor(async()=>expect((await s.current()).traits[0]!.traits).toHaveLength(0));
  close();await vi.waitFor(()=>expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')!.open).toBe(false));
  s.view.stop();
  const wizard=await createGuidedWizard(id,'build_11111111111111111111111111111111',phbWizardCreation(),stamp);wizard.combat.hitPoints.current=wizard.combat.hitPoints.maximum;
  const w=await fixture(c=>Object.assign(c,wizard)),editor=await w.editor();
  const resourceId=wizard.spellcasting.wizard!.resourceIds['arcane-recovery']!,sourceGroup=wizard.traits.find(g=>g.traits.some(t=>t.id===resourceId))!;
  const groupSelect=editor.querySelector<HTMLSelectElement>('[data-te-group]')!;groupSelect.value=sourceGroup.id;groupSelect.dispatchEvent(new Event('change',{bubbles:true}));
  await vi.waitFor(()=>expect(editor.querySelector(`[data-te-select="${resourceId}"]`)).toBeTruthy());editor.querySelector<HTMLButtonElement>(`[data-te-select="${resourceId}"]`)!.click();
  await vi.waitFor(()=>expect(editor.querySelector<HTMLInputElement>('[name="name"]')!.disabled).toBe(true));
  expect(editor.querySelector<HTMLInputElement>('[name="name"]')!.disabled).toBe(true);expect(editor.querySelector('[data-te-remove]')).toBeNull();
  const find=async()=>(await w.current()).traits.flatMap(g=>g.traits).find(t=>t.id===resourceId)!;
  const original=await find();field(editor,'effectDescription','Apunte personal');submit(editor);
  await vi.waitFor(async()=>expect((await find()).effect.description).toBe('Apunte personal'));expect((await find()).description).toBe(original.description);
});

it('allows consulting traits and progression at zero HP for players and GM while blocking mutations',async()=>{
  const s=await fixture(c=>{c.combat.hitPoints.current=0;}, {},true);s.page('traits');expect(s.root.querySelector('[data-next-trait-card]')).toBeTruthy();expect(s.root.querySelector<HTMLButtonElement>('[data-next-workspace="edit-traits"]')!.disabled).toBe(true);
  expect(s.root.querySelector<HTMLButtonElement>('[data-trait-command="effect"]')!.disabled).toBe(true);s.click('[data-next-more]');s.click('[data-next-workspace="progression"]');expect(s.root.textContent).toContain('no tiene un historial');
});

it('shows actual guided decisions, benefits and spell access, supports search and keeps history read-only',async()=>{
  let wizard=await createGuidedWizard(id,'build_11111111111111111111111111111111',phbWizardCreation(),stamp);wizard=await advanceGuidedWizard(wizard,completeWizardChoice(wizard),stamp);
  const s=await fixture(c=>Object.assign(c,wizard)),before=(await s.repository.load())!.checksum;s.page('progression');
  await vi.waitFor(()=>expect(s.root.querySelectorAll('[data-ng-level]')).toHaveLength(2));expect(s.root.querySelector('.ng-progression')!.textContent).toContain('Decisiones');expect(s.root.querySelector('.ng-progression')!.textContent).toContain('Magia incorporada');
  expect(document.querySelector('.next-workspace-dialog')).toBeNull();const search=s.root.querySelector<HTMLInputElement>('[data-ng-search]')!;search.value='ninguna coincidencia';search.dispatchEvent(new Event('input',{bubbles:true}));expect(s.root.querySelector<HTMLElement>('[data-ng-empty]')!.hidden).toBe(false);
  const jump=s.root.querySelector<HTMLSelectElement>('[data-ng-jump]')!;jump.value='1';jump.dispatchEvent(new Event('change',{bubbles:true}));expect(search.value).toBe('');expect(s.root.querySelector<HTMLDetailsElement>('[data-ng-level="1"]')!.open).toBe(true);
  s.click('[data-ng-collapse]');expect(s.root.querySelector('[data-ng-level][open]')).toBeNull();s.click('[data-ng-expand]');expect(s.root.querySelectorAll('[data-ng-level][open]')).toHaveLength(2);expect((await s.repository.load())!.checksum).toBe(before);
  expect(s.root.querySelector<HTMLButtonElement>('[data-next-play="level-up"]')!.disabled).toBe(true);
});

it('offers a retry after progression projection errors',async()=>{
  const refresh=vi.fn(),panel=new NextProgressionPanel(refresh),root=document.createElement('div');document.body.append(root);
  const c=await createGuidedWizard(id,'build_11111111111111111111111111111111',phbWizardCreation(),stamp),broken=structuredClone(c);broken.builder!.levels=[{level:20} as never];
  root.innerHTML=panel.render(broken,{enabled:true,busy:false,armed:false,manual:null});await vi.waitFor(()=>expect(refresh).toHaveBeenCalled());
  root.innerHTML=panel.render(broken,{enabled:true,busy:false,armed:false,manual:null});panel.bind(root);expect(root.querySelector('[role="alert"]')).toBeTruthy();root.querySelector<HTMLButtonElement>('[data-ng-retry]')!.click();expect(refresh).toHaveBeenCalledTimes(2);panel.stop();
});

it('opens the focused class resource operation from the new list and applies its real recovery',async()=>{
  const wizard=await createGuidedWizard(id,'build_11111111111111111111111111111111',phbWizardCreation(),stamp);wizard.spellcasting.slots['1']!.used=1;
  const s=await fixture(c=>Object.assign(c,wizard));s.page('traits');const resource=wizard.spellcasting.wizard!.resourceIds['arcane-recovery']!;
  s.click(`[data-next-workspace="resource:${resource}"]`);
  await vi.waitFor(()=>expect(document.querySelector<HTMLDialogElement>('[data-next-inline-workspace]')?.open).toBe(true));
  const native=document.querySelector('.next-workspace-body')!.lastElementChild!.shadowRoot!;
  expect(document.querySelector('[data-next-inline-workspace]')!.closest('.nt-card')).toBeTruthy();expect(native.querySelector('.trait-play-card,[data-character-panel-tab]')).toBeNull();
  native.querySelector<HTMLInputElement>('[data-wizard-field="recover-1"]')!.value='1';native.querySelector<HTMLButtonElement>('[data-wizard-action="arcane-recovery"]')!.click();
  await vi.waitFor(async()=>expect((await s.current()).spellcasting.slots['1']!.used).toBe(0));
  close();await vi.waitFor(()=>expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')!.open).toBe(false));await s.idle();
  expect(s.root.querySelector<HTMLElement>(`[data-next-trait-card="${resource}"] [data-resource-state]`)!.dataset.resourceState).toBe('exhausted');
});

it('uses Spanish modifier choices to update the actual initiative roll without altering the original rule',async()=>{
  const s=await fixture(),native=await s.editor();
  const select=(name:string,value:string)=>{const input=native.querySelector<HTMLSelectElement>(`[name="${name}"]`)!;input.value=value;input.dispatchEvent(new Event('change',{bubbles:true}));};
  const check=(name:string)=>{const input=native.querySelector<HTMLInputElement>(`[name="${name}"]`)!;input.checked=true;input.dispatchEvent(new Event('input',{bubbles:true}));};
  check('hasAdjustment');select('category','skills');select('subcategory','Initiative');field(native,'value','2');check('applyToDerived');close();
  await vi.waitFor(()=>expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')!.open).toBe(false));await s.idle();s.click('[data-next-section="sheet"]');
  expect(s.root.querySelector('.ns-vital-inic')!.textContent).toContain('+2');s.click('[data-next-play="roll:initiative"]');
  await vi.waitFor(()=>expect(s.runtime.diceRoller.roll).toHaveBeenCalledWith(expect.objectContaining({purpose:'initiative',expressions:['1d20+2']})));
  expect((await s.current()).traits[0]!.traits[0]!.description).toBe('Regla completa del rasgo');
});

it('starts the shared guided level-up from progression and cancelling leaves the campaign unchanged',async()=>{
  const wizard=await createGuidedWizard(id,'build_11111111111111111111111111111111',phbWizardCreation(),stamp);wizard.identity.experience=300;
  const s=await fixture(c=>Object.assign(c,wizard)),before=(await s.repository.load())!.checksum;s.page('progression');
  expect(s.root.querySelector<HTMLButtonElement>('[data-next-play="level-up"]')!.disabled).toBe(false);s.click('[data-next-play="level-up"]');
  await vi.waitFor(()=>expect(document.querySelector('#character-builder-title')!.textContent).toBe('Subir de nivel'));
  document.querySelector<HTMLButtonElement>('[data-builder-discard]')!.click();await s.idle();expect((await s.repository.load())!.checksum).toBe(before);
});
