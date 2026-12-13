import { TaleSpireDiceRoller } from '../../src/infrastructure/talespire/talespire-dice-roller';
// @vitest-environment happy-dom
import { afterEach,beforeEach,expect,it,vi } from 'vitest';
import { readFileSync } from 'node:fs';
import reviewedEquipment from '../../docs/v2/equipment-preparation-2026-10-17/used-equipment-reviewed-definitions.json';
import {EquipmentDefinitionDraftSchema} from '../../src/domain/equipment/equipment-definition';
import {bindReviewedEquipment} from '../../src/domain/equipment/equipment-live';
import { browserSymbiotePreferences,SymbiotePreferences } from '../../src/ui/symbiote-preferences';
import { CharacterInventoryItemV2Schema } from '../../src/domain/character/character-inventory-model';
import { createPlayer,createGm } from '../../src/ui/next/next-views';
import { CampaignApplication } from '../../src/application/campaign/campaign-application';
import { EncounterApplication } from '../../src/application/encounter/encounter-application';
import { InMemoryCampaignRepository } from '../../src/infrastructure/persistence/in-memory-campaign-repository';
import { CombatSessionRepository, ACTIVE_COMBAT_ID } from '../../src/infrastructure/persistence/combat-session-repository';
import { createCharacter } from '../../src/domain/character/create-character';
import { CampaignV2Schema,type CharacterV2 } from '../../src/domain/character/character-v2';
import { normalizeEquipmentDefinition } from '../../src/domain/equipment/equipment-catalog';
import { normalizeSpellDefinition } from '../../src/domain/spells/spell-catalog';
import { createSpeakWithDeadNecklace, SPEAK_WITH_DEAD_FEATURE } from '../../src/domain/equipment/campaign-magic-items';
import { itemSpellSource } from '../../src/domain/character/item-spells';
import { PHB_SPELLS } from '../../src/domain/character/phb-spells';
import type { BrowserAppRuntime } from '../../src/ui/browser-app';
import type { NextApp } from '../../src/ui/next/next-app';
import { advanceGuidedWizard, createGuidedWizard } from '../../src/domain/character/wizard-builder';
import { advanceGuidedCleric, createGuidedCleric } from '../../src/domain/character/cleric-builder';
import { clericCreation, clericChoice } from '../fixtures/cleric-builder';
import { completeWizardChoice, phbWizardCreation } from '../fixtures/phb-wizard-builder';
import * as spellControls from '../../src/ui/spell-cast-controls';

const id='chr_11111111111111111111111111111111',otherId='chr_33333333333333333333333333333333',itemId='inv_44444444444444444444444444444444',spellId='spl_55555555555555555555555555555555',actionId='act_66666666666666666666666666666666',stamp='2026-11-15T15:00:00.000Z';
const views:NextApp[]=[];
beforeEach(()=>{document.body.replaceChildren();localStorage.clear();document.body.dataset.interfaceVersion='next';});
afterEach(()=>{views.splice(0).forEach(view=>view.stop());document.body.replaceChildren();localStorage.clear();vi.restoreAllMocks();});

async function fixture(configure:(character:CharacterV2)=>void=()=>{},extra:Partial<BrowserAppRuntime>={}){
  const character=createCharacter(id,'Lira real',stamp);character.combat.hitPoints={current:20,maximum:20,temporary:0};character.spellcasting.ability='intelligence';character.abilities.intelligence=16;
  character.inventory=[{...normalizeEquipmentDefinition({name:'Bastón real',description:'Objeto de campaña',category:'weapon',unitWeight:4}),id:itemId,group:'backpack',order:0,quantity:2,equipped:false,attuned:false}];
  character.spellcasting.slots['1']={maximum:2,used:0};
  character.spellcasting.spells=[{id:spellId,order:0,name:'Velo de campaña',level:1,prepared:true,casting:null,definition:normalizeSpellDefinition({name:'Velo de campaña',level:1,year:'2014',school:'Abjuración',castingTime:'Acción',range:'Personal',duration:'1 minuto',concentration:true,description:'Regla guardada en campaña',catalog:{contentKey:'test-veil',origin:'gm',revision:1,tags:['custom']}}),effect:{active:false,description:''}}];
  character.actions=[{id:actionId,order:0,name:'Bastón de campaña',categories:['attack','action'],activation:'Acción',reach:'5 pies',ability:'strength',proficient:true,attackBonus:1,damageExpression:'1d6',damageBonus:2,damageType:'Contundente',weaponType:'Bastón',properties:'',description:'Acción real',inventoryItemId:null,rollMode:'normal'}];
  configure(character);
  const repository=new InMemoryCampaignRepository();
  const snapshot=await repository.save(CampaignV2Schema.parse({schemaVersion:2,id:'cmp_22222222222222222222222222222222',revision:0,characters:{[id]:character,[otherId]:createCharacter(otherId,'Otro personaje',stamp)},metadata:{createdAt:stamp,updatedAt:stamp}}),{kind:'empty'});
  const application=new CampaignApplication(repository),root=document.createElement('div');document.body.append(root);
  const roll=vi.fn(async()=>({kind:'rolled' as const,totals:[12],summary:'12'}));
  const runtime:BrowserAppRuntime={storageLabel:'Prueba',diceRoller:{roll},...extra};
  const view=createPlayer(root,application,runtime);views.push(view);await view.start();
  const current=async()=>(await repository.load())!.campaign.characters[id]!;
  const navigate=(section:string)=>root.querySelector<HTMLButtonElement>(`[data-next-section="${section}"]`)!.click();
  const open=async(code:string)=>{const button=root.querySelector<HTMLButtonElement>(`[data-next-workspace="${code}"]`)!;button.click();if(button.hasAttribute('data-next-page')){await vi.waitFor(()=>expect(root.querySelector('[data-next-section-host]')?.firstElementChild?.shadowRoot?.querySelector('[data-active-sheet-tab]')).toBeTruthy(),{timeout:10000});return root.querySelector('[data-next-section-host]')!.firstElementChild!.shadowRoot!;}await vi.waitFor(()=>expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')?.open).toBe(true),{timeout:10000});return panel();};
  const close=async()=>{document.querySelector<HTMLButtonElement>('[data-next-close-workspace]')!.click();await vi.waitFor(()=>expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')!.open).toBe(false));await vi.waitFor(()=>expect(root.querySelector('.next-interface')!.getAttribute('aria-busy')).toBe('false'));};
  return {view,root,repository,application,runtime,roll,snapshot,current,navigate,open,close};
}
function panel():ShadowRoot{
  const host=[...document.querySelector('.next-workspace-body')!.children].find(node=>!(node as HTMLElement).hidden)!;
  return host.shadowRoot!;
}

it('exposes the same undo/redo history for a dedicated editor and direct compact resource commands',async()=>{
  const s=await fixture();s.navigate('spells');
  const editor=await s.open('edit-spells');
  const attack=editor.querySelector<HTMLInputElement>('[name="attackBonus"]')!;
  attack.value='3';attack.dispatchEvent(new Event('input',{bubbles:true}));
  editor.querySelector('form')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
  await vi.waitFor(async()=>expect((await s.current()).spellcasting.attackBonus).toBe(3));
  await s.close();
  const history=(kind:string)=>s.root.querySelector<HTMLButtonElement>(`[data-next-history-command="${kind}"]`)!;
  expect(history('undo').disabled).toBe(false);expect(history('redo').disabled).toBe(true);
  history('undo').click();await vi.waitFor(async()=>expect((await s.current()).spellcasting.attackBonus).toBe(0));
  await vi.waitFor(()=>expect(history('redo').disabled).toBe(false));
  history('redo').click();await vi.waitFor(async()=>expect((await s.current()).spellcasting.attackBonus).toBe(3));
  await vi.waitFor(()=>expect(history('undo').disabled).toBe(false));
  s.navigate('sheet');s.root.querySelector<HTMLButtonElement>('[data-next-play="inspiration"]')!.click();
  await vi.waitFor(async()=>expect((await s.current()).combat.inspiration).toBe(true));
  await vi.waitFor(()=>expect(history('undo').disabled).toBe(false));history('undo').click();
  await vi.waitFor(async()=>expect((await s.current()).combat.inspiration).toBe(false));
  await vi.waitFor(()=>expect(history('redo').disabled).toBe(false));
  const selector=s.root.querySelector<HTMLSelectElement>('#character-title-select')!;
  selector.value=otherId;selector.dispatchEvent(new Event('change',{bubbles:true}));
  expect(history('undo').disabled).toBe(true);expect(history('redo').disabled).toBe(true);
});

it('keeps navigation, filters and character consultation working during a slow save, preserving the editor and avoiding a second read on close',async()=>{
  const s=await fixture();s.navigate('spells');const editor=await s.open('edit-spells');
  const dialog=document.querySelector<HTMLDialogElement>('.next-workspace-dialog')!;
  expect(dialog.hasAttribute('data-next-inline-workspace')).toBe(true);
  const load=vi.spyOn(s.application,'loadCampaign'),original=s.repository.save.bind(s.repository);
  let release!:()=>void;const gate=new Promise<void>(resolve=>{release=resolve;});
  const save=vi.spyOn(s.repository,'save').mockImplementationOnce(async(...args)=>{await gate;return original(...args);});
  const attack=editor.querySelector<HTMLInputElement>('[name="attackBonus"]')!;
  attack.value='4';attack.dispatchEvent(new Event('input',{bubbles:true}));
  editor.querySelector('form')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
  await vi.waitFor(()=>expect(save).toHaveBeenCalledOnce());
  dialog.querySelector<HTMLButtonElement>('[data-next-minimize-workspace]')!.click();
  expect(dialog.querySelector<HTMLElement>('.next-workspace-body')!.hidden).toBe(true);
  s.navigate('equipment');
  const search=s.root.querySelector<HTMLInputElement>('[data-next-equipment-query]')!;
  search.value='ausente';search.dispatchEvent(new Event('input',{bubbles:true}));
  expect(s.root.querySelectorAll('.ne-card')).toHaveLength(0);
  s.root.querySelector<HTMLButtonElement>('[data-next-list="equipment"][data-filter-command="toggle"]')!.click();
  s.root.querySelector<HTMLButtonElement>('.nf-chip[data-filter-id="kind"]')!.click();
  expect(s.root.querySelector('.nf-count-available')!.textContent).toBe('0');
  expect(attack.value).toBe('4');expect(attack.isConnected).toBe(true);
  const selector=s.root.querySelector<HTMLSelectElement>('#character-title-select')!;
  expect(selector.disabled).toBe(false);selector.value=otherId;selector.dispatchEvent(new Event('change',{bubbles:true}));
  expect(s.root.querySelector<HTMLSelectElement>('#character-title-select')!.value).toBe(otherId);
  release();await vi.waitFor(async()=>expect((await s.current()).spellcasting.attackBonus).toBe(4));
  await s.close();
  expect(load).not.toHaveBeenCalled();
  expect(s.root.querySelector<HTMLSelectElement>('#character-title-select')!.value).toBe(otherId);
  expect(s.root.querySelector<HTMLInputElement>('[data-next-equipment-query]')!.value).toBe('ausente');
});

it('keeps the actual search field connected while typing with a minimized editor open',async()=>{
  const s=await fixture();s.navigate('spells');await s.open('edit-spells');
  document.querySelector<HTMLButtonElement>('[data-next-minimize-workspace]')!.click();s.navigate('equipment');
  const search=s.root.querySelector<HTMLInputElement>('[data-next-equipment-query]')!,blur=vi.fn();
  search.addEventListener('blur',blur);search.focus();
  for(const value of ['B','Ba','Bas']){
    search.value=value;search.dispatchEvent(new Event('input',{bubbles:true}));
    expect(s.root.querySelector('[data-next-equipment-query]')).toBe(search);
    expect(document.activeElement).toBe(search);expect(blur).not.toHaveBeenCalled();
  }
  await s.close();
});

it('does not steal search focus when a deferred close finishes saving the inventory editor',async()=>{
  const s=await fixture();s.navigate('equipment');const editor=await s.open('inventory');
  const note=editor.querySelector<HTMLTextAreaElement>('[name="personalNotes"]')!;
  note.value='Nota pendiente';note.dispatchEvent(new Event('input',{bubbles:true}));
  const original=s.repository.save.bind(s.repository);let release!:()=>void;
  const gate=new Promise<void>(resolve=>{release=resolve;});
  const save=vi.spyOn(s.repository,'save').mockImplementationOnce(async(...args)=>{await gate;return original(...args);});
  document.querySelector<HTMLButtonElement>('[data-next-close-workspace]')!.click();
  await vi.waitFor(()=>expect(save).toHaveBeenCalledOnce());
  document.querySelector<HTMLButtonElement>('[data-next-minimize-workspace]')!.click();
  const search=s.root.querySelector<HTMLInputElement>('[data-next-equipment-query]')!;
  search.focus();search.value='Bast';search.dispatchEvent(new Event('input',{bubbles:true}));
  s.root.querySelector<HTMLInputElement>('[data-next-equipment-query]')!.setSelectionRange(1,3,'backward');
  release();await vi.waitFor(()=>expect(s.root.querySelector('.next-interface')!.getAttribute('aria-busy')).toBe('false'));
  const current=s.root.querySelector<HTMLInputElement>('[data-next-equipment-query]')!;
  expect(document.activeElement).toBe(current);expect(current.value).toBe('Bast');
  expect([current.selectionStart,current.selectionEnd,current.selectionDirection]).toEqual([1,3,'backward']);
});

it('keeps search focus and selection when campaign content updates during typing',async()=>{
  let update!:Parameters<NonNullable<BrowserAppRuntime['subscribeCustomContent']>>[0];
  const s=await fixture(()=>{},{subscribeCustomContent:listener=>{update=listener;return()=>{};}});
  s.navigate('spells');const search=s.root.querySelector<HTMLInputElement>('[data-next-spell-query]')!;
  search.focus();search.value='Velo';search.dispatchEvent(new Event('input',{bubbles:true}));search.setSelectionRange(1,3,'backward');
  update({spells:[],equipment:[],monsters:[]});
  const current=s.root.querySelector<HTMLInputElement>('[data-next-spell-query]')!;
  expect(document.activeElement).toBe(current);expect(current.value).toBe('Velo');
  expect([current.selectionStart,current.selectionEnd,current.selectionDirection]).toEqual([1,3,'backward']);
});

it('filters the equipment catalog without replacing its focused native search field',async()=>{
  const s=await fixture();s.navigate('equipment');const editor=await s.open('inventory');
  editor.querySelector<HTMLButtonElement>('[data-ie-catalog]')!.click();
  const search=editor.querySelector<HTMLInputElement>('[data-ie-catalog-query]')!,blur=vi.fn();
  search.addEventListener('blur',blur);search.focus();
  for(const value of ['C','Cu','Cue']){
    search.value=value;search.dispatchEvent(new Event('input',{bubbles:true}));
    expect(editor.querySelector('[data-ie-catalog-query]')).toBe(search);
    expect(editor.activeElement).toBe(search);expect(blur).not.toHaveBeenCalled();
  }
  await s.close();
});

it('preserves an open card editor when its card disappears from the search results',async()=>{
  const s=await fixture();s.navigate('equipment');const editor=await s.open('inventory:'+itemId);
  const note=editor.querySelector<HTMLTextAreaElement>('[name="personalNotes"]')!;
  note.value='Borrador conservado';note.dispatchEvent(new Event('input',{bubbles:true}));
  const dialog=document.querySelector<HTMLDialogElement>('.next-workspace-dialog')!,search=s.root.querySelector<HTMLInputElement>('[data-next-equipment-query]')!;
  search.focus();search.value='ausente';search.dispatchEvent(new Event('input',{bubbles:true}));
  expect(s.root.querySelectorAll('.ne-card')).toHaveLength(0);
  expect(dialog.isConnected).toBe(true);expect(dialog.open).toBe(true);
  expect(note.isConnected).toBe(true);expect(note.value).toBe('Borrador conservado');
  expect(document.activeElement).toBe(search);
  await s.close();expect((await s.current()).inventory[0]!.personalNotes).toBe('Borrador conservado');
});

it('lets the user keep typing when a pending equipment operation completes on the same page',async()=>{
  const s=await fixture();s.navigate('equipment');const original=s.repository.save.bind(s.repository);
  let release!:()=>void;const gate=new Promise<void>(resolve=>{release=resolve;});
  const save=vi.spyOn(s.repository,'save').mockImplementationOnce(async(...args)=>{await gate;return original(...args);});
  s.root.querySelector<HTMLButtonElement>('[data-next-item-operation="equip"]')!.click();
  await vi.waitFor(()=>expect(save).toHaveBeenCalledOnce());
  const search=s.root.querySelector<HTMLInputElement>('[data-next-equipment-query]')!;
  search.focus();search.value='Bast';search.dispatchEvent(new Event('input',{bubbles:true}));
  s.root.querySelector<HTMLInputElement>('[data-next-equipment-query]')!.setSelectionRange(2,4);
  release();await vi.waitFor(()=>expect(s.root.querySelector('.next-interface')!.getAttribute('aria-busy')).toBe('false'));
  const current=s.root.querySelector<HTMLInputElement>('[data-next-equipment-query]')!;
  expect(document.activeElement).toBe(current);expect(current.value).toBe('Bast');
  expect([current.selectionStart,current.selectionEnd]).toEqual([2,4]);
});

async function panelTab(native:ShadowRoot,tab:string) {
  const select=native.querySelector<HTMLSelectElement>('[data-character-panel-tab]')!;
  select.value=tab;select.dispatchEvent(new Event('change',{bubbles:true}));
  await vi.waitFor(()=>expect(native.querySelector('[data-active-sheet-tab]')?.getAttribute('data-active-sheet-tab')).toBe(tab));
  expect(native.activeElement).toBe(native.querySelector('[data-character-panel-tab]'));
}
async function panelMode(native:ShadowRoot,mode:string) {
  native.querySelector<HTMLButtonElement>(`[data-sheet-mode-choice="${mode}"]`)!.click();
  await vi.waitFor(()=>expect(native.querySelector('[data-next-character-panel]')?.getAttribute('data-sheet-mode')).toBe(mode));
}

it('opens a dedicated character spell editor with an atomic profile save and no spell-definition fields',async()=>{
  const subscribeDice=vi.fn(()=>()=>{});
  const s=await fixture(()=>{},{subscribeDiceResults:subscribeDice});s.navigate('spells');
  const native=await s.open('edit-spells');
  expect(native.querySelector('[data-next-spell-editor]')).toBeTruthy();
  expect(native.querySelector('[data-next-character-panel],.spell-card,[data-spell-field],textarea,[data-sheet-mode-choice],[data-character-panel-tab],[data-spell-action],[data-wizard-panel]')).toBeNull();
  expect(subscribeDice).not.toHaveBeenCalled();
  expect(native.querySelectorAll('[data-se-slot="9"]')).toHaveLength(2);
  expect(native.querySelector<HTMLElement>('[data-se-slot="9"]')!.hidden).toBe(true);
  native.querySelector<HTMLButtonElement>('[data-se-slots-toggle]')!.click();
  expect(native.querySelector<HTMLElement>('[data-se-slot="9"]')!.hidden).toBe(false);
  const set=(selector:string,value:string)=>{const field=native.querySelector<HTMLInputElement|HTMLSelectElement>(selector)!;field.value=value;field.dispatchEvent(new Event('input',{bubbles:true}));};
  set('[name="ability"]','wisdom');set('[name="attackBonus"]','2');set('[name="saveDcBonus"]','1');
  set('[data-se-slot="1"][data-slot-value="maximum"]','4');set('[data-se-slot="1"][data-slot-value="used"]','2');
  set('[data-se-slot="9"][data-slot-value="maximum"]','1');
  native.querySelector('form')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
  await vi.waitFor(async()=>expect((await s.current()).spellcasting.ability).toBe('wisdom'));
  expect((await s.current()).revision).toBe(1);
  expect((await s.current()).spellcasting).toMatchObject({attackBonus:2,saveDcBonus:1,slots:{'1':{maximum:4,used:2},'9':{maximum:1,used:0}}});
  expect((await s.current()).spellcasting.spells).toEqual(s.snapshot.campaign.characters[id]!.spellcasting.spells);
  await s.close();expect(s.root.querySelector('[aria-label="Espacios de nivel 1"]')!.getAttribute('aria-valuenow')).toBe('2');
});

it('adds and removes known references from the new editor without modifying the catalog or existing definitions',async()=>{
  const custom=normalizeSpellDefinition({name:'Conjuro del faro',level:2,description:'Regla de campaña inmutable',year:'2014',catalog:{contentKey:'faro',origin:'gm',revision:1,tags:['custom']}});
  const original=structuredClone(custom);
  const s=await fixture(()=>{},{loadCustomContent:async()=>({spells:[custom],equipment:[],monsters:[],shops:[]})});s.navigate('spells');
  const native=await s.open('edit-spells');native.querySelector<HTMLButtonElement>('[data-se-toggle]')!.click();
  const search=native.querySelector<HTMLInputElement>('[data-se-query]')!;search.focus();search.value='faro';search.dispatchEvent(new Event('input',{bubbles:true}));
  expect(native.activeElement).toBe(search);
  native.querySelector<HTMLButtonElement>('[aria-label="Añadir Conjuro del faro a los conocidos"]')!.click();
  await vi.waitFor(async()=>expect((await s.current()).spellcasting.spells).toHaveLength(2));
  const added=(await s.current()).spellcasting.spells.find(spell=>spell.name===custom.name)!;
  expect(added.definition).toEqual(original);expect(added.prepared).toBe(false);
  expect(custom).toEqual(original);
  expect(native.querySelector('[aria-label="Añadir Conjuro del faro a los conocidos"]')).toBeNull();
  native.querySelector<HTMLButtonElement>(`[data-se-remove="${added.id}"]`)!.click();
  await vi.waitFor(async()=>expect((await s.current()).spellcasting.spells).toHaveLength(1));
  expect((await s.current()).spellcasting.spells[0]!.definition).toEqual(s.snapshot.campaign.characters[id]!.spellcasting.spells[0]!.definition);
  await s.close();
});

it('learns a found wizard spell from Nueva through the class command, paying materials and retaining preparation',async()=>{
  const wizard=await createGuidedWizard(id,'build_11111111111111111111111111111111',phbWizardCreation(),stamp);
  wizard.name='Lira maga';wizard.currency={copper:0,silver:0,electrum:0,gold:200,platinum:0};
  const s=await fixture(c=>Object.assign(c,wizard));s.navigate('spells');
  expect(s.root.querySelector('[data-next-workspace="learn-spells"]')!.textContent).toBe('Aprender conjuros');
  const native=await s.open('learn-spells'),dispatch=vi.spyOn(s.application,'wizardAction');
  expect(native.querySelector<HTMLElement>('[data-se-catalog]')!.hidden).toBe(false);
  const search=native.querySelector<HTMLInputElement>('[data-se-query]')!;
  search.value=PHB_SPELLS['alarm']!.name;search.dispatchEvent(new Event('input',{bubbles:true}));
  expect(native.querySelector('[data-se-add]')).toBeNull();
  const copy=native.querySelector<HTMLButtonElement>('[data-se-copy="alarm"]')!;
  expect(copy.parentElement!.textContent).toContain('50 po · 2 horas');
  const prepared=wizard.spellcasting.spells.filter(spell=>spell.prepared).map(spell=>spell.id);
  copy.click();copy.click();
  await vi.waitFor(async()=>expect((await s.current()).spellcasting.wizard!.book).toContain('alarm'));
  const current=await s.current();expect(dispatch).toHaveBeenCalledTimes(1);
  expect(dispatch.mock.calls[0]![0].action).toEqual({kind:'copy',key:'alarm',source:'external',scrollCheckSucceeded:false});
  expect(current.currency.gold).toBe(150);
  expect(current.spellcasting.wizard!.copied.at(-1)).toMatchObject({key:'alarm',gold:50,hours:2,source:'external'});
  expect(current.spellcasting.spells.filter(spell=>spell.prepared).map(spell=>spell.id)).toEqual(prepared);
  const learned=current.spellcasting.spells.find(spell=>spell.casting?.key==='alarm')!;
  expect(learned).toMatchObject({prepared:false,casting:{kind:'wizard'}});
  expect(native.querySelector('[data-se-copy="alarm"]')).toBeNull();
  await s.close();expect(s.root.querySelector(`[data-next-spell-card="${learned.id}"]`)!.textContent).toContain('Libro ajeno');
  const prepare=await s.open('prepare');
  prepare.querySelectorAll<HTMLInputElement>('[data-wizard-prepared-key]').forEach(input=>input.checked=false);
  const check=prepare.querySelector<HTMLInputElement>('[data-wizard-prepared-key="alarm"]')!;check.checked=true;
  prepare.querySelector<HTMLButtonElement>('[data-wizard-action="prepare"]')!.click();
  await vi.waitFor(async()=>expect((await s.current()).spellcasting.spells.find(spell=>spell.casting?.key==='alarm')!.prepared).toBe(true));
  await s.close();
});

it('keeps wizard copy failures retryable, requires the scroll check and prevents copying without a book',async()=>{
  const wizard=await createGuidedWizard(id,'build_11111111111111111111111111111111',phbWizardCreation(),stamp);
  wizard.name='Lira maga';wizard.currency={copper:0,silver:0,electrum:0,gold:100,platinum:0};
  const s=await fixture(c=>Object.assign(c,wizard));s.navigate('spells');const native=await s.open('learn-spells');
  const search=native.querySelector<HTMLInputElement>('[data-se-query]')!;search.value=PHB_SPELLS['alarm']!.name;search.dispatchEvent(new Event('input',{bubbles:true}));
  const source=native.querySelector<HTMLSelectElement>('[data-se-copy-source]')!;source.value='scroll';source.dispatchEvent(new Event('change',{bubbles:true}));
  const copy=()=>native.querySelector<HTMLButtonElement>('[data-se-copy="alarm"]')!;
  copy().click();
  await vi.waitFor(()=>expect(native.querySelector('[role="alert"]')!.textContent).toContain('Arcano'));
  expect((await s.repository.load())!.checksum).toBe(s.snapshot.checksum);
  native.querySelector<HTMLInputElement>('[data-se-scroll-check]')!.checked=true;
  const save=vi.spyOn(s.repository,'save').mockRejectedValueOnce(new Error('Fallo de guardado de copia'));
  copy().click();await vi.waitFor(()=>expect(native.querySelector('[role="alert"]')!.textContent).toContain('Fallo de guardado'));
  expect((await s.repository.load())!.checksum).toBe(s.snapshot.checksum);
  expect(source.value).toBe('scroll');expect(native.querySelector<HTMLInputElement>('[data-se-scroll-check]')!.checked).toBe(true);
  save.mockRestore();copy().click();
  await vi.waitFor(async()=>expect((await s.current()).spellcasting.wizard!.copied.at(-1)?.source).toBe('scroll'));
  expect((await s.current()).currency.gold).toBe(50);await s.close();
  const snapshot=(await s.repository.load())!;
  await s.application.wizardAction({characterId:id,expectedCharacterRevision:(await s.current()).revision,expectedCampaignChecksum:snapshot.checksum,operationId:'wizard_99999999999999999999999999999999',action:{kind:'book-access',available:false}});
  const unavailable=await s.open('learn-spells');
  expect(unavailable.querySelector<HTMLButtonElement>('[data-se-copy]')!.disabled).toBe(true);
  expect(unavailable.querySelector('[data-se-book-status]')!.textContent).toContain('recuperar el libro');await s.close();
});

it('opens manual learning directly for characters without a wizard book',async()=>{
  const s=await fixture();s.navigate('spells');const native=await s.open('learn-spells');
  expect(native.querySelector<HTMLElement>('[data-se-catalog]')!.hidden).toBe(false);
  expect(native.querySelector('[data-se-add]')).toBeTruthy();expect(native.querySelector('[data-se-copy]')).toBeNull();
  await s.close();expect((await s.repository.load())!.checksum).toBe(s.snapshot.checksum);
});

it('reuses spell controls while filtering and rebuilds them when game data changes',async()=>{
  const listeners:Parameters<NonNullable<BrowserAppRuntime['subscribeCampaignChanges']>>[0][]=[];
  const s=await fixture(()=>{},{subscribeCampaignChanges:listener=>{listeners.push(listener);return()=>{};}});
  const controls=vi.spyOn(spellControls,'spellCastControls');s.navigate('spells');
  expect(controls).toHaveBeenCalled();controls.mockClear();
  const originalCard=s.root.querySelector<HTMLElement>('[data-next-spell-card]')!;
  originalCard.querySelector('details')!.open=true;
  s.root.querySelector<HTMLButtonElement>('[data-next-list="spells"][data-filter-command="toggle"]')!.click();
  expect(s.root.querySelectorAll('.nf-editor')).toHaveLength(0);
  s.root.querySelector<HTMLButtonElement>('[data-next-list="spells"][data-filter-command="edit"][data-filter-id="level"]')!.click();
  expect(s.root.querySelectorAll('.nf-editor')).toHaveLength(1);
  const query=s.root.querySelector<HTMLInputElement>('[data-next-spell-query]')!;
  query.value='ausente';query.dispatchEvent(new Event('input',{bubbles:true}));
  expect(s.root.querySelector('[data-next-spell-card]')).toBeNull();
  const replacement=s.root.querySelector<HTMLInputElement>('[data-next-spell-query]')!;
  replacement.value='velo';replacement.dispatchEvent(new Event('input',{bubbles:true}));
  expect(s.root.querySelector('[data-next-spell-card]')).toBe(originalCard);
  expect(originalCard.querySelector('details')!.open).toBe(true);
  expect(controls).not.toHaveBeenCalled();expect((await s.repository.load())!.checksum).toBe(s.snapshot.checksum);
  const snapshot=await s.application.setSpellSlots({characterId:id,level:1,maximum:2,used:2,expectedCharacterRevision:0,expectedCampaignChecksum:s.snapshot.checksum});
  listeners.forEach(listener=>listener(snapshot));
  await vi.waitFor(()=>expect(controls).toHaveBeenCalled());
  expect(s.root.querySelector('[data-next-spell-card]')).not.toBe(originalCard);
  expect(s.root.querySelector('[data-next-spell-resolution="launch"]')).toBeNull();
});

it.each(['spells','equipment','actions'])('updates only the %s list and never writes preferences or reloads the campaign inside a filter click',async scope=>{
  const values=new Map<string,string>(),write=vi.fn((key:string,value:string)=>{values.set(key,value);});
  const preferences=new SymbiotePreferences({getItem:key=>values.get(key)??null,setItem:write,removeItem:key=>{values.delete(key);}});
  const s=await fixture(()=>{},{listPreferences:preferences});s.navigate(scope);
  const header=s.root.querySelector('header'),navigation=s.root.querySelector('nav'),load=vi.spyOn(s.application,'loadCampaign');
  write.mockClear();
  s.root.querySelector<HTMLButtonElement>(`[data-next-list="${scope}"][data-filter-command="toggle"]`)!.click();
  s.root.querySelector<HTMLButtonElement>(`[data-next-list="${scope}"][data-filter-command="edit"]`)!.click();
  s.root.querySelector<HTMLInputElement>(`[data-next-list="${scope}"][data-filter-command="check-all"]`)!.click();
  expect(s.root.querySelector('header')).toBe(header);expect(s.root.querySelector('nav')).toBe(navigation);
  expect(write).not.toHaveBeenCalled();expect(load).not.toHaveBeenCalled();
  expect(s.root.querySelector('.na-list .na-card')).toBeNull();
  expect(window.__talespireFilterTimings?.at(-1)).toMatchObject({scope,frameDelayMs:null});
  expect(await s.view.savePendingChanges()).toBe(true);
  expect(write).toHaveBeenCalled();
  const key=`next:lists:player:${s.snapshot.campaign.id}:${scope}`;
  expect(JSON.parse(preferences.get(key)!).criteria[0].values).toEqual([]);
  write.mockClear();await s.view.savePendingChanges();expect(write).not.toHaveBeenCalled();
});

it('keeps linked class spells and unrecognized item identities out of manual membership controls',async()=>{
  const wizard=await createGuidedWizard(id,'build_11111111111111111111111111111111',phbWizardCreation(),stamp);wizard.name='Lira maga';
  const s=await fixture(c=>Object.assign(c,wizard));s.navigate('spells');const native=await s.open('edit-spells');
  expect(native.querySelectorAll('.se-origin').length).toBeGreaterThan(0);
  for(const spell of wizard.spellcasting.spells.filter(spell=>spell.casting))expect(native.querySelector(`[data-se-remove="${spell.id}"]`)).toBeNull();
  expect(native.querySelector('[data-wizard-action],[data-character-panel-tab],.np-management')).toBeNull();
  await s.close();expect((await s.repository.load())!.checksum).toBe(s.snapshot.checksum);
});

it('preserves an invalid spell profile on close and writes nothing until it is corrected',async()=>{
  const s=await fixture();s.navigate('spells');const native=await s.open('edit-spells');
  const used=native.querySelector<HTMLInputElement>('[data-se-slot="1"][data-slot-value="used"]')!;used.value='9';used.dispatchEvent(new Event('input',{bubbles:true}));
  document.querySelector<HTMLButtonElement>('[data-next-close-workspace]')!.click();
  await vi.waitFor(()=>expect(native.querySelector('[role="alert"]')!.textContent).toContain('no pueden superar'));
  expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')!.open).toBe(true);
  expect((await s.repository.load())!.checksum).toBe(s.snapshot.checksum);
  expect(used.value).toBe('9');used.value='1';used.dispatchEvent(new Event('input',{bubbles:true}));
  await s.close();expect((await s.current()).spellcasting.slots['1']!.used).toBe(1);
});

it('keeps pending spell edits during a remote conflict and reloads only after an explicit discard',async()=>{
  const listeners:Parameters<NonNullable<BrowserAppRuntime['subscribeCampaignChanges']>>[0][]=[];
  const s=await fixture(()=>{},{subscribeCampaignChanges:listener=>{listeners.push(listener);return()=>{};}});s.navigate('spells');const native=await s.open('edit-spells');
  const bonus=native.querySelector<HTMLInputElement>('[name="attackBonus"]')!;bonus.value='7';bonus.dispatchEvent(new Event('input',{bubbles:true}));
  const current=(await s.repository.load())!;
  const remote=await s.application.setSpellSlots({characterId:id,level:1,maximum:3,used:1,expectedCharacterRevision:(await s.current()).revision,expectedCampaignChecksum:current.checksum});
  listeners.forEach(listener=>listener(remote));
  await vi.waitFor(()=>expect(native.querySelector('[role="alert"]')!.textContent).toContain('otro cliente'));
  expect(native.querySelector('[name="attackBonus"]')).toBe(bonus);expect(bonus.value).toBe('7');
  document.querySelector<HTMLButtonElement>('[data-next-close-workspace]')!.click();
  await Promise.resolve();expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')!.open).toBe(true);
  native.querySelector<HTMLButtonElement>('[data-se-reload]')!.click();
  await vi.waitFor(()=>expect(native.querySelector<HTMLInputElement>('[name="attackBonus"]')!.value).toBe('0'));
  expect(native.querySelector<HTMLInputElement>('[data-se-slot="1"][data-slot-value="maximum"]')!.value).toBe('3');
  await s.close();expect((await s.current()).spellcasting.attackBonus).toBe(0);
});

it('waits for the complete spell-profile write before closing the new editor',async()=>{
  const s=await fixture();s.navigate('spells');const native=await s.open('edit-spells');
  const original=s.application.setSpellcastingProfile.bind(s.application);let release!:()=>void;
  const blocked=new Promise<void>(done=>{release=done;});
  vi.spyOn(s.application,'setSpellcastingProfile').mockImplementationOnce(async command=>{await blocked;return original(command);});
  const bonus=native.querySelector<HTMLInputElement>('[name="attackBonus"]')!;bonus.value='3';bonus.dispatchEvent(new Event('input',{bubbles:true}));
  native.querySelector('form')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
  document.querySelector<HTMLButtonElement>('[data-next-close-workspace]')!.click();await Promise.resolve();await Promise.resolve();
  expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')!.open).toBe(true);
  release();await vi.waitFor(()=>expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')!.open).toBe(false));
  expect((await s.current()).spellcasting.attackBonus).toBe(3);
});

it('opens the dedicated equipment editor without mounting Actual and equips directly from the card',async()=>{
  const subscribeDice=vi.fn(()=>()=>{});const s=await fixture(()=>{},{subscribeDiceResults:subscribeDice});s.navigate('equipment');
  const native=await s.open('inventory:'+itemId);
  expect(native.querySelector('[data-next-equipment-editor]')).toBeTruthy();
  expect(native.querySelector('[data-next-character-panel],.sheet-hero,[data-inventory-field],[data-sheet-mode-choice],[data-character-panel-tab]')).toBeNull();
  expect(native.querySelector('style')!.textContent).not.toContain('.sheet-hero');
  await s.close();
  s.root.querySelector<HTMLButtonElement>('[data-next-item-operation="equip"]')!.click();
  await vi.waitFor(async()=>expect((await s.current()).inventory[0]!.equipped).toBe(true));
  await vi.waitFor(()=>expect(s.root.querySelector('.ne-tag.equipped')).toBeTruthy());
  expect((await s.current()).inventory.map(i=>i.quantity)).toEqual([1,1]);
});

it('equips and attunes from the inventory editor, preserving notes and showing its state back on the card',async()=>{
 const s=await fixture(c=>{const item=c.inventory[0]!;item.quantity=1;item.requiresAttunement=true;item.catalog={contentKey:'attune-test',origin:'gm',revision:1,tags:[]};});s.navigate('equipment');
 const native=await s.open('inventory:'+itemId);
 expect(native.querySelector('.ie-equipment')!.textContent).toContain('0/3');
 expect(native.querySelector<HTMLButtonElement>('[data-ie-equipment="attune"]')!.disabled).toBe(true);
 const notes=native.querySelector<HTMLTextAreaElement>('[name="personalNotes"]')!;notes.value='Nota conservada';notes.dispatchEvent(new Event('input',{bubbles:true}));
 native.querySelector<HTMLButtonElement>('[data-ie-equipment="equip"]')!.click();
 await vi.waitFor(()=>expect(native.querySelector<HTMLButtonElement>('[data-ie-equipment="attune"]')!.disabled).toBe(false));
 expect((await s.current()).inventory[0]!.personalNotes).toBe('Nota conservada');
 native.querySelector<HTMLButtonElement>('[data-ie-equipment="attune"]')!.click();
 await vi.waitFor(()=>expect(native.querySelector<HTMLButtonElement>('[data-ie-equipment="attune"]')!.getAttribute('aria-pressed')).toBe('true'));
 expect((await s.current()).inventory[0]!.attuned).toBe(true);expect(native.querySelector('.ie-equipment')!.textContent).toContain('1/3');
 await s.close();expect(s.root.querySelector('.ne-tag.attuned')).toBeTruthy();
 const reopened=await s.open('inventory:'+itemId);reopened.querySelector<HTMLButtonElement>('[data-ie-equipment="attune"]')!.click();
 await vi.waitFor(async()=>expect((await s.current()).inventory[0]!.attuned).toBe(false));await s.close();
});

it('explains the attunement limit in the editor and keeps unidentified equipment controls hidden',async()=>{
 const s=await fixture(c=>{const item=c.inventory[0]!;item.quantity=1;item.requiresAttunement=true;item.equipped=true;c.inventory.push(...[7,8,9].map(n=>({...normalizeEquipmentDefinition({name:'Reserva '+n}),id:'inv_'+String(n).repeat(32),order:n,quantity:1,group:'backpack',requiresAttunement:true,equipped:true,attuned:true})));});s.navigate('equipment');
 const native=await s.open('inventory:'+itemId);expect(native.querySelector('.ie-equipment')!.textContent).toContain('3/3');
 expect(native.querySelector<HTMLButtonElement>('[data-ie-equipment="attune"]')!.disabled).toBe(true);
 expect(native.querySelector('.ie-equipment')!.textContent).toContain('Desintonizá uno');await s.close();s.view.stop();
 const hidden=await fixture(c=>{c.inventory[0]!.identification={identified:false,name:'',appearance:'Piedra oscura'};c.inventory[0]!.requiresAttunement=true;});hidden.navigate('equipment');
 const unknown=await hidden.open('inventory:'+itemId);expect(unknown.querySelector('[data-ie-equipment],.ie-equipment')).toBeNull();await hidden.close();
});

it('keeps potion recipients behind Dar a, requires a recipient and keeps Beber routed to self',async()=>{
 const s=await fixture(c=>{c.combat.hitPoints.current=3;const definition=EquipmentDefinitionDraftSchema.parse(reviewedEquipment.find(d=>d.name==='Poción de curación'));c.inventory=[bindReviewedEquipment({...c.inventory[0]!,name:definition.name,quantity:3,equipped:false,consumable:true,charges:null,features:[]},definition)];});
 s.roll.mockResolvedValue({kind:'rolled',totals:[7],summary:'7'});const administer=vi.spyOn(s.application,'administerInventoryHealingFeature');s.navigate('equipment');
 let give=s.root.querySelector<HTMLDetailsElement>('.ne-give')!;expect(give.open).toBe(false);expect(give.querySelector('summary')!.textContent).toContain('Dar a');
 expect(s.root.querySelectorAll('[data-item-field="targetCharacterId"]')).toHaveLength(1);give.open=true;
 give.querySelector<HTMLButtonElement>('[data-next-item-operation="feature"]')!.click();await vi.waitFor(()=>expect(s.root.textContent).toContain('Elegí un personaje al alcance'));
 expect(s.roll).not.toHaveBeenCalled();expect((await s.current()).inventory[0]!.quantity).toBe(3);
 give=s.root.querySelector<HTMLDetailsElement>('.ne-give')!;expect(give.open).toBe(true);give.querySelector<HTMLSelectElement>('select')!.value=otherId;
 give.querySelector<HTMLButtonElement>('[data-next-item-operation="feature"]')!.click();await vi.waitFor(()=>expect(administer).toHaveBeenCalledWith(expect.objectContaining({targetCharacterId:otherId,healing:7})));
 await vi.waitFor(async()=>expect((await s.current()).inventory[0]!.quantity).toBe(2));expect((await s.current()).combat.hitPoints.current).toBe(3);
 await vi.waitFor(()=>expect(s.root.querySelector('.ne-give')).toBeTruthy());give=s.root.querySelector<HTMLDetailsElement>('.ne-give')!;give.open=true;give.querySelector<HTMLSelectElement>('select')!.value=otherId;
 s.root.querySelector<HTMLButtonElement>('[data-item-option-key="targetCharacterId"]')!.click();await vi.waitFor(async()=>expect((await s.current()).combat.hitPoints.current).toBe(10));
 expect((await s.current()).inventory[0]!.quantity).toBe(1);expect(administer).toHaveBeenCalledTimes(1);
});

it('waits for a pending inventory settings write before closing',async()=>{
  const s=await fixture(c=>{c.inventory[0]!.catalog={contentKey:'own-ref',origin:'gm',revision:1,tags:[]};});s.navigate('equipment');const native=await s.open('inventory:'+itemId);
  const original=s.application.setInventoryPersonalSettings.bind(s.application);let release!:()=>void;const blocked=new Promise<void>(done=>release=done);
  const save=vi.spyOn(s.application,'setInventoryPersonalSettings').mockImplementationOnce(async command=>{await blocked;return original(command);});
  const field=native.querySelector<HTMLInputElement>('[name="group"]')!;field.value='Bolsa';field.dispatchEvent(new Event('input',{bubbles:true}));
  native.querySelector('[data-ie-profile]')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
  document.querySelector<HTMLButtonElement>('[data-next-close-workspace]')!.click();await Promise.resolve();await Promise.resolve();
  expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')!.open).toBe(true);release();
  await vi.waitFor(()=>expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')!.open).toBe(false));
  expect((await s.current()).inventory[0]!.group).toBe('Bolsa');expect(save).toHaveBeenCalledTimes(1);
});

it('keeps an integrated panel and its entered fields through a remote campaign update',async()=>{
  const listeners:Parameters<NonNullable<BrowserAppRuntime['subscribeCampaignChanges']>>[0][]=[];
  const s=await fixture(()=>{},{subscribeCampaignChanges:listener=>{listeners.push(listener);return()=>{};}});
  s.navigate('equipment');const native=await s.open('inventory:'+itemId);
  // Use the native transfer target to check the controller DOM survives parent updates.
  const target=native.querySelector<HTMLSelectElement>('[data-ie-transfer] [name="target"]')!;
  target.value=otherId;target.dispatchEvent(new Event('change',{bubbles:true}));target.focus();
  const dialog=document.querySelector<HTMLDialogElement>('[data-next-inline-workspace]')!;
  listeners[0]!(structuredClone((await s.repository.load())!));
  expect(document.querySelector('[data-next-inline-workspace]')).toBe(dialog);
  expect(dialog.open).toBe(true);expect(dialog.closest('.ne-card')).toBeTruthy();
  expect(native.querySelector('[data-ie-transfer] [name="target"]')).toBe(target);
  expect(target.value).toBe(otherId);expect(native.activeElement).toBe(target);
  await s.close();
});

it('keeps a failed edit open and saves a corrected real character before closing',async()=>{
  const s=await fixture();const native=await s.open('edit');
  const input=native.querySelector<HTMLInputElement>('#character-form [name="name"]')!;
  expect(input).toBeTruthy();input.value='';input.dispatchEvent(new Event('input',{bubbles:true}));
  document.querySelector<HTMLButtonElement>('[data-next-close-workspace]')!.click();
  await vi.waitFor(()=>expect(native.querySelector('[data-workspace-save-error]')).toBeTruthy());
  expect(native.querySelector<HTMLInputElement>('#character-form [name="name"]')!.value).toBe('');
  expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')!.open).toBe(true);
  const replacement=native.querySelector<HTMLInputElement>('#character-form [name="name"]')!;
  replacement.value='Nombre guardado';replacement.dispatchEvent(new Event('input',{bubbles:true}));
  await s.close();expect((await s.current()).name).toBe('Nombre guardado');expect(s.root.textContent).toContain('Nombre guardado');
});

it('transfers a real inventory quantity through the shared controller and updates both characters',async()=>{
  const s=await fixture();s.navigate('equipment');const native=await s.open('inventory:'+itemId);
  const form=native.querySelector<HTMLFormElement>('[data-ie-transfer]')!;
  const select=form.querySelector<HTMLSelectElement>('[name="target"]')!;
  select.closest<HTMLDetailsElement>('details')!.open=true;select.value=otherId;
  form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
  await vi.waitFor(async()=>expect((await s.current()).inventory[0]!.quantity).toBe(1));
  expect((await s.repository.load())!.campaign.characters[otherId]!.inventory.some(item=>item.name==='Bastón real'&&item.quantity===1)).toBe(true);
  await s.close();expect(s.root.querySelector('.ne-quantity')!.textContent).toBe('×1');
});

it('preserves an open draft on a remote edit and requires explicit discard before reloading',async()=>{
  const listeners:Parameters<NonNullable<BrowserAppRuntime['subscribeCampaignChanges']>>[0][]=[];
  const s=await fixture(()=>{},{subscribeCampaignChanges:listener=>{listeners.push(listener);return()=>{};}});
  const native=await s.open('edit');
  const input=native.querySelector<HTMLInputElement>('#character-form [name="name"]')!;
  input.value='Borrador local';input.dispatchEvent(new Event('input',{bubbles:true}));
  const remote=await s.application.editCharacter({characterId:id,expectedCharacterRevision:(await s.current()).revision,expectedCampaignChecksum:s.snapshot.checksum,patch:{name:'Nombre remoto'}});
  listeners.forEach(listener=>listener(remote));
  await vi.waitFor(()=>expect(native.querySelector('[data-workspace-save-error]')?.textContent).toContain('otro cliente'));
  expect(input.value).toBe('Borrador local');
  document.querySelector<HTMLButtonElement>('[data-next-close-workspace]')!.click();
  await Promise.resolve();await Promise.resolve();
  expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')!.open).toBe(true);
  expect((await s.current()).name).toBe('Nombre remoto');
  native.querySelector<HTMLButtonElement>('[data-workspace-discard]')!.click();
  await vi.waitFor(()=>expect(document.querySelector('[data-confirm-action]')).toBeTruthy());
  document.querySelector<HTMLButtonElement>('[data-confirm-action]')!.click();
  await vi.waitFor(()=>expect(native.querySelector<HTMLInputElement>('#character-form [name="name"]')!.value).toBe('Nombre remoto'));
  await s.close();expect(s.root.textContent).toContain('Nombre remoto');
});

it('changes real conditions directly from the new sheet through application commands',async()=>{
  const s=await fixture();s.root.querySelector<HTMLButtonElement>('[data-next-conditions]')!.click();
  s.root.querySelector<HTMLButtonElement>('[data-next-play="condition:invisible"]')!.click();
  await vi.waitFor(async()=>expect((await s.current()).combat.conditions.some(condition=>condition.key==='invisible')).toBe(true));
  s.root.querySelector<HTMLButtonElement>('[data-next-play="condition:invisible"]')!.click();
  await vi.waitFor(async()=>expect((await s.current()).combat.conditions.some(condition=>condition.key==='invisible')).toBe(false));
});

async function spellClick(s: Awaited<ReturnType<typeof fixture>>, resolution: string, id = spellId) {
  const button = s.root.querySelector<HTMLButtonElement>(`[data-next-spell-id="${id}"][data-next-spell-resolution="${resolution}"]`)!;
  expect(button).toBeTruthy(); expect(button.disabled).toBe(false); button.click();
  await vi.waitFor(()=>expect(s.root.querySelector('.next-interface')!.getAttribute('aria-busy')).toBe('false'));
}

it('casts once from the compact card, persisting its slot and concentration without opening a panel',async()=>{
  const s=await fixture();s.navigate('spells');
  await spellClick(s,'launch');
  expect((await s.current()).spellcasting.slots['1']!.used).toBe(1);
  expect((await s.current()).combat.conditions.some(condition=>condition.key==='concentration')).toBe(true);
  expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')!.open).toBe(false);
  expect(s.root.querySelector('details[data-next-detail]')!.hasAttribute('open')).toBe(false);
  expect(s.root.querySelector('[data-next-spell-resolution="attack"],[data-next-spell-resolution="damage"]')).toBeNull();
  expect(s.root.querySelector('[aria-label="Espacios de nivel 1"]')!.getAttribute('aria-valuenow')).toBe('1');
  expect(s.roll).not.toHaveBeenCalled();
});

it('resolves attack then damage with real dice, selected upcasting and one spent slot',async()=>{
  const s=await fixture(c=>{c.spellcasting.slots['2']={maximum:1,used:0};Object.assign(c.spellcasting.spells[0]!.definition!,{attackType:'attack',damageExpression:'2d6',upcastDamageExpression:'1d6',damageType:'fire'});});
  s.navigate('spells');
  expect(s.root.querySelector('[data-next-spell-resolution="attack"]')).toBeTruthy();
  expect(s.root.querySelector('[data-next-spell-resolution="launch"],[data-next-spell-resolution="damage"]')).toBeNull();
  const select=s.root.querySelector<HTMLSelectElement>('[data-cast-slot-level]')!;select.value='2';select.dispatchEvent(new Event('change',{bubbles:true}));
  // Preserve the chosen level across unrelated UI updates.
  s.navigate('sheet');s.root.querySelector<HTMLButtonElement>('[data-next-play="mode:advantage"]')!.click();s.navigate('spells');
  expect(s.root.querySelector<HTMLSelectElement>('[data-cast-slot-level]')!.value).toBe('2');
  expect((await s.current()).spellcasting.slots['2']!.used).toBe(0);
  expect((await s.current()).spellcasting.slots['1']!.used).toBe(0);
  expect(s.root.querySelector('[data-next-spell-resolution="attack"]')).toBeTruthy();
  expect(s.root.querySelector('[data-next-spell-resolution="damage"]')).toBeNull();
  expect(s.roll).not.toHaveBeenCalled();
  s.roll.mockRejectedValueOnce(new Error('Ataque sin dados'));
  await spellClick(s,'attack');
  expect(s.root.querySelector('[data-next-spell-resolution="attack"]')).toBeTruthy();
  expect(s.root.querySelector('[data-next-spell-resolution="damage"]')).toBeNull();
  await spellClick(s,'attack');
  expect(s.roll).toHaveBeenLastCalledWith(expect.objectContaining({expressions:['1d20+5'],mode:'advantage'}));
  expect((await s.current()).spellcasting.slots['2']!.used).toBe(0);
  expect(s.root.querySelector('[data-next-spell-resolution="attack"]')).toBeNull();
  expect(document.activeElement).toBe(s.root.querySelector('[data-next-spell-resolution="damage"]'));
  await spellClick(s,'damage');
  expect(s.roll).toHaveBeenLastCalledWith(expect.objectContaining({expressions:['3d6'],mode:'normal'}));
  expect(s.root.querySelector('[data-next-spell-resolution="attack"]')).toBeTruthy();
  expect((await s.current()).spellcasting.slots['2']!.used).toBe(1);
  expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')!.open).toBe(false);
});

it('starts a save spell with damage and spends only after its successful result',async()=>{
  const s=await fixture(c=>{c.spellcasting.slots['1']!.maximum=1;Object.assign(c.spellcasting.spells[0]!.definition!,{attackType:'save',saveAbility:'dexterity',damageExpression:'2d6'});});
  s.navigate('spells');
  expect(s.root.querySelector('[data-next-spell-resolution="launch"],[data-next-spell-resolution="attack"]')).toBeNull();
  s.roll.mockRejectedValueOnce(new Error('Dados no disponibles'));
  await spellClick(s,'damage');
  expect(s.root.textContent).toContain('Dados no disponibles');
  expect((await s.current()).spellcasting.slots['1']!.used).toBe(0);
  expect(s.root.querySelector('[data-next-spell-resolution="damage"]')).toBeTruthy();
  await spellClick(s,'damage');expect(s.roll).toHaveBeenCalledTimes(2);
  expect((await s.current()).spellcasting.slots['1']!.used).toBe(1);
  expect(s.root.querySelector('[data-next-spell-resolution="damage"]')).toBeNull();
});

it('retains a failed final cost for retry without rerolling or spending twice',async()=>{
  const s=await fixture(c=>{Object.assign(c.spellcasting.spells[0]!.definition!,{damageExpression:'1d6'});});s.navigate('spells');
  const cast=vi.spyOn(s.application,'castCharacterSpell').mockRejectedValueOnce(new Error('Lanzamiento rechazado'));
  const button=s.root.querySelector<HTMLButtonElement>('[data-next-spell-resolution="damage"]')!;button.click();button.click();
  await vi.waitFor(()=>expect(s.root.querySelector('.next-interface')!.getAttribute('aria-busy')).toBe('false'));
  expect(s.root.textContent).toContain('Lanzamiento rechazado');
  expect((await s.current()).spellcasting.slots['1']!.used).toBe(0);
  expect(s.roll).toHaveBeenCalledTimes(1);
  await spellClick(s,'commit');
  expect(cast).toHaveBeenCalledTimes(2);expect(s.roll).toHaveBeenCalledTimes(1);
  expect((await s.current()).spellcasting.slots['1']!.used).toBe(1);
});

it('offers a cross after attack to register a miss and spend the captured level without damage',async()=>{
  const s=await fixture(c=>{c.spellcasting.slots['2']={maximum:1,used:0};Object.assign(c.spellcasting.spells[0]!.definition!,{attackType:'attack',damageExpression:'2d6',upcastDamageExpression:'1d6'});});
  s.navigate('spells');const slot=s.root.querySelector<HTMLSelectElement>('[data-cast-slot-level]')!;slot.value='2';
  await spellClick(s,'attack');
  expect((await s.current()).spellcasting.slots['2']!.used).toBe(0);
  expect(s.root.querySelector<HTMLSelectElement>('[data-cast-slot-level]')!.disabled).toBe(true);
  expect(s.root.querySelector('[data-next-spell-resolution="cancel"]')!.getAttribute('aria-label')).toContain('sin daño');
  await spellClick(s,'cancel');
  expect((await s.current()).spellcasting.slots['1']!.used).toBe(0);
  expect((await s.current()).spellcasting.slots['2']!.used).toBe(1);
  expect(s.roll).toHaveBeenCalledTimes(1);
});

it('waits for matching native results, ignores duplicates and finishes the original character after navigation',async()=>{
  let sequence=0;
  const tray=vi.fn(async()=>`roll-${++sequence}`);
  const dice=new TaleSpireDiceRoller({putDiceInTray:tray});
  const s=await fixture(c=>{Object.assign(c.spellcasting.spells[0]!.definition!,{attackType:'attack',damageExpression:'2d6'});},
    {diceRoller:dice,subscribeDiceResults:listener=>dice.subscribe(listener),subscribeDiceCancellations:listener=>dice.subscribeCancellations(listener)});
  s.navigate('spells');await spellClick(s,'attack');
  expect((await s.current()).spellcasting.slots['1']!.used).toBe(0);
  expect(s.root.textContent).toContain('Esperando resultado');
  expect(s.root.querySelector('[data-next-spell-resolution="damage"],[data-next-spell-resolution="cancel"]')).toBeNull();
  const result=(rollId:string,value:number)=>dice.handleRollEvent({kind:'rollResults',payload:{rollId,resultsGroups:[{result:{value}}]}});
  await result('unrelated',10);expect(s.root.querySelector('[data-next-spell-resolution="damage"]')).toBeNull();
  await result('roll-1',10);
  expect(s.root.querySelector('[data-next-spell-resolution="damage"]')).toBeTruthy();
  expect((await s.current()).spellcasting.slots['1']!.used).toBe(0);
  await spellClick(s,'damage');
  expect((await s.current()).spellcasting.slots['1']!.used).toBe(0);
  const character=s.root.querySelector<HTMLSelectElement>('#character-title-select')!;character.value=otherId;character.dispatchEvent(new Event('change',{bubbles:true}));
  await result('roll-2',7);
  await vi.waitFor(async()=>expect((await s.current()).spellcasting.slots['1']!.used).toBe(1));
  await result('roll-2',7);expect((await s.current()).spellcasting.slots['1']!.used).toBe(1);
  expect((await s.repository.load())!.campaign.characters[otherId]!.revision).toBe(0);
  expect(s.root.querySelector<HTMLSelectElement>('#character-title-select')!.value).toBe(otherId);
});

it('restores a removed native damage roll without charging and waits for the retried result',async()=>{
  let sequence=0;const dice=new TaleSpireDiceRoller({putDiceInTray:async()=>`roll-${++sequence}`});
  const s=await fixture(c=>{c.spellcasting.slots['1']!.maximum=1;c.spellcasting.spells[0]!.definition!.damageExpression='2d6';},
    {diceRoller:dice,subscribeDiceResults:listener=>dice.subscribe(listener),subscribeDiceCancellations:listener=>dice.subscribeCancellations(listener)});
  s.navigate('spells');await spellClick(s,'damage');
  await dice.handleRollEvent({kind:'rollRemoved',payload:{rollId:'roll-1'}});
  expect((await s.current()).spellcasting.slots['1']!.used).toBe(0);
  expect(s.root.querySelector('[data-next-spell-resolution="damage"]')).toBeTruthy();
  await spellClick(s,'damage');
  await dice.handleRollEvent({kind:'rollResults',payload:{rollId:'roll-2',resultsGroups:[{result:{value:8}}]}});
  await vi.waitFor(async()=>expect((await s.current()).spellcasting.slots['1']!.used).toBe(1));
  await vi.waitFor(()=>expect(s.root.querySelector('[data-next-spell-resolution="damage"]')).toBeNull());
});

it('keeps search and its single filter toggle together, with the expandable panel immediately below',async()=>{
  const s=await fixture();
  for(const [section,scope] of [['spells','spells'],['actions','actions'],['equipment','equipment']]){
    s.navigate(section!);
    const button=s.root.querySelector<HTMLButtonElement>(`[data-next-list="${scope}"][data-filter-command="toggle"]`)!;
    const toolbar=button.closest('.nc-toolbar,.ne-toolbar')!;
    expect(toolbar.querySelector('input[type="search"]')).toBeTruthy();
    expect(s.root.querySelectorAll(`[data-next-list="${scope}"][data-filter-command="toggle"]`)).toHaveLength(1);
    expect(toolbar.nextElementSibling?.id).toBe('filters-'+scope);
    button.click();expect(s.root.querySelector<HTMLElement>('#filters-'+scope)!.hidden).toBe(false);
  }
});

it('renders compact levels with full accessible mode information and semantic resolution colors',async()=>{
  const s=await fixture(c=>{c.spellcasting.slots['2']={maximum:1,used:0};});s.navigate('spells');
  const select=s.root.querySelector<HTMLSelectElement>('.nc-cast-level select')!;
  expect(select.getAttribute('aria-label')).toBe('Nivel y modo de lanzamiento');
  expect(select.selectedOptions[0]!.textContent).toBe('N1');expect(select.title).toContain('Nivel 1');
  expect(s.root.querySelector('.nc-resolve-launch')).toBeTruthy();
  expect(s.root.querySelector('.cast-as')).toBeNull();
});

it.each(['cantrip','ritual','at-will'] as const)('casts %s directly without spending ordinary slots',async kind=>{
  const s=await fixture(c=>{
    const spell=c.spellcasting.spells[0]!;
    if(kind==='cantrip'){spell.level=0;spell.definition!.level=0;spell.prepared=false;}
    if(kind==='ritual'){spell.prepared=false;spell.definition!.ritual=true;}
    if(kind==='at-will'){spell.prepared=false;spell.casting={source:'custom:at-will',kind:'at-will',key:'veil',ability:'intelligence',level:1,traitId:null};}
  });
  s.navigate('spells');await spellClick(s,'launch');
  expect((await s.current()).spellcasting.slots['1']!.used).toBe(0);
  expect(s.root.textContent).toMatch(/Lanzamiento registrado|sin gastar espacio/);
});

it('spends the real item charge from the compact cast button and removes launch when exhausted',async()=>{
  const s=await fixture(c=>{
    const item=createSpeakWithDeadNecklace(itemId,0);item.equipped=item.attuned=true;c.inventory=[item];
    Object.assign(c.spellcasting.spells[0]!,{name:PHB_SPELLS['speak-with-dead']!.name,level:3,prepared:false,definition:PHB_SPELLS['speak-with-dead'],casting:{source:itemSpellSource(itemId,SPEAK_WITH_DEAD_FEATURE),kind:'item',key:'speak-with-dead',ability:'intelligence',level:3,traitId:null}});
  });
  s.navigate('spells');await spellClick(s,'launch');
  expect((await s.current()).inventory[0]!.charges!.current).toBe(0);
  expect((await s.current()).spellcasting.slots['1']!.used).toBe(0);
  expect(s.root.querySelector('[data-next-spell-resolution="launch"]')).toBeNull();
});

it('forwards the shared wizard casting choices from the card to the actual class command',async()=>{
  let wizard=await createGuidedWizard(id,'build_11111111111111111111111111111111',phbWizardCreation(),stamp);
  wizard=await advanceGuidedWizard(wizard,completeWizardChoice(wizard,'abjuration'),stamp);
  wizard.name='Lira maga';
  const spell=wizard.spellcasting.spells.find(spell=>spell.casting?.key==='mage-armor')!;spell.prepared=true;
  const s=await fixture(c=>Object.assign(c,wizard));s.navigate('spells');
  const card=()=>[...s.root.querySelectorAll<HTMLElement>('[data-next-spell-card]')].find(card=>card.dataset.nextSpellCard===spell.id)!;
  const ward=card().querySelector<HTMLInputElement>('[data-wizard-create-ward]')!;
  expect(ward.checked).toBe(true);ward.checked=false;ward.dispatchEvent(new Event('change',{bubbles:true}));
  await spellClick(s,'launch',spell.id);
  expect((await s.current()).spellcasting.wizard!.ward.created).toBe(false);
  card().querySelector<HTMLInputElement>('[data-wizard-create-ward]')!.checked=true;
  await spellClick(s,'launch',spell.id);
  expect((await s.current()).spellcasting.wizard!.ward.created).toBe(true);
  expect((await s.current()).spellcasting.slots['1']!.used).toBe(2);
});

async function actionClick(s: Awaited<ReturnType<typeof fixture>>, resolution: string) {
  s.root.querySelector<HTMLButtonElement>(`[data-next-action-id="${actionId}"][data-next-action-resolution="${resolution}"]`)!.click();
  await vi.waitFor(()=>expect(s.root.querySelector('.next-interface')!.getAttribute('aria-busy')).toBe('false'));
}

it('starts with attack and resolves damage only after the result, consuming the temporary mode once',async()=>{
  const s=await fixture();s.root.querySelector<HTMLButtonElement>('[data-next-play="mode:advantage"]')!.click();
  s.navigate('actions');
  expect(s.root.querySelector('[data-next-workspace="actions:'+actionId+'"]')).toBeNull();
  expect(s.root.querySelector<HTMLButtonElement>('[data-next-action-resolution="attack"]')!.disabled).toBe(false);
  expect(s.root.querySelector('[data-next-action-resolution="launch"],[data-next-action-resolution="damage"]')).toBeNull();
  expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')?.open??false).toBe(false);
  await actionClick(s,'attack');
  expect(s.roll).toHaveBeenCalledTimes(1);
  expect(s.roll.mock.calls[0]).toEqual([expect.objectContaining({mode:'advantage',expressions:['1d20+3']})]);
  expect(s.root.querySelector('[data-next-action-resolution="attack"]')).toBeNull();
  expect(s.root.querySelector<HTMLButtonElement>('[data-next-action-resolution="damage"]')!.disabled).toBe(false);
  await actionClick(s,'damage');
  expect(s.roll).toHaveBeenLastCalledWith(expect.objectContaining({mode:'normal',expressions:['1d6+2']}));
  expect(s.root.querySelector('[data-next-action-resolution="damage"]')).toBeNull();
  s.navigate('sheet');expect(s.root.querySelector('[data-next-play="mode:advantage"]')!.getAttribute('aria-pressed')).toBe('false');
});

it('retains an armed resolution after a failed roll and rejects duplicate clicks while a roll is pending',async()=>{
  const s=await fixture();s.navigate('actions');
  s.roll.mockRejectedValueOnce(new Error('Dados sin conexión'));
  await actionClick(s,'attack');
  expect(s.root.textContent).toContain('Dados sin conexión');
  expect(s.root.querySelector<HTMLButtonElement>('[data-next-action-resolution="attack"]')!.disabled).toBe(false);
  let release!:()=>void; const pending=new Promise<void>(done=>{release=done;});
  s.roll.mockImplementationOnce(async()=>{await pending;return {kind:'rolled',totals:[12],summary:'12'};});
  const button=s.root.querySelector<HTMLButtonElement>('[data-next-action-resolution="attack"]')!;
  button.click();button.click();
  await vi.waitFor(()=>expect(s.roll).toHaveBeenCalledTimes(2));
  expect(s.root.querySelector('.next-interface')!.getAttribute('aria-busy')).toBe('true');
  release();await vi.waitFor(()=>expect(s.root.querySelector('.next-interface')!.getAttribute('aria-busy')).toBe('false'));
  expect(s.roll).toHaveBeenCalledTimes(2);
});

it('uses the selected natural-20 weapon outcome in direct damage and preserves the selection while rendering',async()=>{
  const rows=JSON.parse(readFileSync('docs/v2/equipment-functional-audit-2026-11-01/catalog-00.json','utf8')) as {name:string;payload:Record<string,unknown>}[];
  const row=rows.find(row=>row.name==='Alabarda feroz')!;
  const s=await fixture(c=>{
    const weapon=CharacterInventoryItemV2Schema.parse({...row.payload,id:itemId,order:0,group:'Mochila',equipped:true,attuned:true,rules:{...(row.payload.rules as object),original:{}}});
    c.inventory=[weapon];c.abilities.strength=14;
    Object.assign(c.actions[0]!,{inventoryItemId:itemId,damageExpression:weapon.weapon!.damageExpression,damageBonus:2});
  });
  s.navigate('actions');await actionClick(s,'attack');const outcome=s.root.querySelector<HTMLSelectElement>('[data-next-weapon-outcome]')!;
  outcome.value='natural-20';
  expect(s.root.querySelector<HTMLSelectElement>('[data-next-weapon-outcome]')!.value).toBe('natural-20');
  await actionClick(s,'damage');
  expect(s.roll).toHaveBeenCalledWith(expect.objectContaining({expressions:['2d10+2','7']}));
  expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')!.open).toBe(false);
});

it('keeps the natural-20 weapon choice while native damage waits and after the tray roll is removed',async()=>{
  const rows=JSON.parse(readFileSync('docs/v2/equipment-functional-audit-2026-11-01/catalog-00.json','utf8')) as {name:string;payload:Record<string,unknown>}[];
  const row=rows.find(row=>row.name==='Alabarda feroz')!;let sequence=0;const tray=vi.fn(async()=>`weapon-${++sequence}`),dice=new TaleSpireDiceRoller({putDiceInTray:tray});
  const s=await fixture(c=>{
    const weapon=CharacterInventoryItemV2Schema.parse({...row.payload,id:itemId,order:0,group:'Mochila',equipped:true,attuned:true,rules:{...(row.payload.rules as object),original:{}}});
    c.inventory=[weapon];c.abilities.strength=14;Object.assign(c.actions[0]!,{inventoryItemId:itemId,damageExpression:weapon.weapon!.damageExpression,damageBonus:2});
  },{diceRoller:dice,subscribeDiceResults:listener=>dice.subscribe(listener),subscribeDiceCancellations:listener=>dice.subscribeCancellations(listener)});
  s.navigate('actions');await actionClick(s,'attack');await dice.handleRollEvent({kind:'rollResults',payload:{rollId:'weapon-1',resultsGroups:[{result:{value:20}}]}});
  const outcome=()=>s.root.querySelector<HTMLSelectElement>('[data-next-weapon-outcome]')!;outcome().value='natural-20';await actionClick(s,'damage');
  expect(outcome().value).toBe('natural-20');expect(outcome().disabled).toBe(true);
  await dice.handleRollEvent({kind:'rollRemoved',payload:{rollId:'weapon-2'}});
  expect(outcome().value).toBe('natural-20');expect(outcome().disabled).toBe(false);await actionClick(s,'damage');
  expect(tray).toHaveBeenLastCalledWith(expect.arrayContaining([expect.objectContaining({roll:'2d10+2'}),expect.objectContaining({roll:'7'})]),true);
});

it('keeps zero-HP restrictions in the shared workspace even for forced events and permits real healing',async()=>{
  const s=await fixture();const native=await s.open('hp');
  native.querySelector<HTMLInputElement>('#resource-amount')!.value='99';
  native.querySelector<HTMLButtonElement>('[data-resource-action="damage"]')!.click();
  await vi.waitFor(async()=>expect((await s.current()).combat.hitPoints.current).toBe(0));
  const temporary=native.querySelector<HTMLButtonElement>('[data-resource-action="temporary"]')!;
  expect(temporary.disabled).toBe(true);temporary.disabled=false;temporary.click();
  expect((await s.current()).combat.hitPoints.temporary).toBe(0);
  native.querySelector<HTMLInputElement>('#resource-amount')!.value='3';
  native.querySelector<HTMLButtonElement>('[data-resource-action="heal"]')!.click();
  await vi.waitFor(async()=>expect((await s.current()).combat.hitPoints.current).toBe(3));
  await s.close();expect(s.root.querySelector('.ns-vital-pg')!.textContent).toContain('3');
});

it('resolves catalog spell data in the live facade without overwriting stored snapshots',async()=>{
  const custom=normalizeSpellDefinition({name:'Conjuro del campamento',level:1,year:'2014',range:'75 pies',description:'Definición propia de la campaña',school:'Ilusión',catalog:{contentKey:'camp-spell',origin:'gm',revision:1,tags:['custom']}});
  const s=await fixture(c=>{c.spellcasting.spells=[{...c.spellcasting.spells[0]!,name:'Escudo',definition:null},{...c.spellcasting.spells[0]!,id:'spl_77777777777777777777777777777777',name:custom.name,definition:null}];},{loadCustomContent:async()=>({spells:[custom],equipment:[],monsters:[],shops:[]})});
  s.navigate('spells');
  expect(s.root.textContent).toContain('75 pies');expect(s.root.textContent).toContain('Definición propia de la campaña');
  expect(s.root.querySelector('[aria-label="Escuela: Abjuración"]')).toBeTruthy();
  expect((await s.current()).spellcasting.spells.every(spell=>spell.definition===null)).toBe(true);
  expect((await s.repository.load())!.checksum).toBe(s.snapshot.checksum);
});

it('releases all shared player subscriptions when the live interface stops',async()=>{
  const stops=Array.from({length:7},()=>vi.fn()),subscribe=(index:number)=>()=>stops[index]!;
  const s=await fixture(()=>{}, {subscribeDiceResults:subscribe(0),subscribeInitiative:subscribe(1),subscribeInitiativeDelivery:subscribe(2),subscribeTransportDiagnostics:subscribe(3),subscribeEncounterSync:subscribe(4),subscribeCustomContent:subscribe(5),subscribeCustomContentChanges:subscribe(6)});
  await s.open('hp');await s.close();s.view.stop();
  expect(stops.slice(0,5).every(stop=>stop.mock.calls.length===1)).toBe(true);
  expect(stops[5]).toHaveBeenCalledTimes(2);expect(stops[6]).toHaveBeenCalledTimes(2);
});

it('exposes real GM controls and real character sections from Nueva',async()=>{
  const s=await fixture();s.view.stop();s.root.replaceChildren();
  const gm=createGm(s.root,new EncounterApplication(s.repository),{diceRoller:{roll:s.roll},monsters:[]},s.application);views.push(gm);await gm.start();
  s.root.querySelector<HTMLButtonElement>('[data-next-section="characters"]')!.click();
  s.root.querySelector<HTMLButtonElement>('[data-next-character-section="equipment"]')!.click();
  expect(s.root.querySelector('.ne-equipment')!.textContent).toContain('Bastón real');
  s.root.querySelector<HTMLButtonElement>('[data-next-section="combat"]')!.click();
  const combat=()=>s.root.querySelector('[data-next-combat]')?.firstElementChild?.shadowRoot;
  await vi.waitFor(()=>expect(combat()?.querySelector('.ngc-combat')).toBeTruthy(),{timeout:10000});
  expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')?.open??false).toBe(false);
  expect(combat()!.textContent).toContain('Combate');expect(combat()!.querySelector('button')).toBeTruthy();
});

it('prepares a short rest, rolls with Constitution and commits before closing Nueva resources',async()=>{
  const s=await fixture(c=>{c.combat.hitPoints.current=8;c.abilities.constitution=14;c.combat.hitDice.remaining=2;c.combat.hitDice.maximum=2;});
  s.roll.mockResolvedValue({kind:'rolled',totals:[4],summary:'4'});
  const native=await s.open('rest');
  expect(native.querySelector('.nr-context')!.textContent).toContain('8/20');
  expect(native.querySelectorAll('[data-rest-choice]')).toHaveLength(2);
  expect(native.querySelector('[data-resource-action],#hit-dice-count')).toBeNull();
  native.querySelector<HTMLButtonElement>('[data-rest-choice="short-rest"]')!.click();
  native.querySelector<HTMLButtonElement>('[data-rest-roll]')!.click();
  await vi.waitFor(()=>expect(native.querySelectorAll('.nr-rolls li')).toHaveLength(1));
  expect((await s.current()).combat.hitPoints.current).toBe(8);
  native.querySelector<HTMLButtonElement>('[data-rest-complete]')!.click();
  await vi.waitFor(async()=>expect((await s.current()).combat.hitPoints.current).toBe(14));
  expect((await s.current()).combat.hitDice.remaining).toBe(1);
  expect(native.querySelector('#exhaustion-level,[data-character-panel-tab],[data-wizard-panel],.np-health-actions,.np-management,.np-roll-controls')).toBeNull();
  await s.close();const health=await s.open('hp');
  health.querySelector<HTMLInputElement>('#exhaustion-level')!.value='2';
  health.querySelector<HTMLButtonElement>('[data-resource-action="exhaustion"]')!.click();
  await vi.waitFor(async()=>expect((await s.current()).combat.exhaustion).toBe(2));
  await s.close();expect(s.root.textContent).toContain('14');
});

it('previews long-rest recovery before applying it and reopens with fresh dice',async()=>{
  const s=await fixture(c=>{c.combat.hitDice.remaining=0;});
  const native=await s.open('rest');
  native.querySelector<HTMLButtonElement>('[data-rest-choice="short-rest"]')!.click();
  expect(native.querySelector<HTMLButtonElement>('[data-rest-roll]')!.disabled).toBe(true);
  native.querySelector<HTMLButtonElement>('[data-rest-back]')!.click();
  native.querySelector<HTMLButtonElement>('[data-rest-choice="long-rest"]')!.click();
  expect((await s.current()).combat.hitDice.remaining).toBe(0);
  expect(native.querySelector('[data-rest-roll]')).toBeNull();
  native.querySelector<HTMLButtonElement>('[data-rest-complete]')!.click();
  await vi.waitFor(async()=>expect((await s.current()).combat.hitDice.remaining).toBeGreaterThan(0));
  await s.close();const reopened=await s.open('rest');
  reopened.querySelector<HTMLButtonElement>('[data-rest-choice="short-rest"]')!.click();
  expect(reopened.querySelector('.nr-hit-dice')).toBeTruthy();await s.close();
});

it('uses shared rest rules to reset traits, charges, slots and health',async()=>{
  const s=await fixture(c=>{
    c.combat.hitPoints.current=8;c.combat.exhaustion=2;c.spellcasting.slots['1']!.used=2;
    c.inventory[0]!.charges={current:0,maximum:3,reset:'short-rest'};
    c.traits=[{id:'trg_11111111111111111111111111111111',order:0,title:'Recursos',collapsed:false,traits:[{id:'trt_11111111111111111111111111111111',order:0,name:'Reserva',description:'',collapsed:false,adjustment:null,effect:{active:false,description:''},uses:{used:2,maximum:2,reset:'short-rest'}}]}];
  });
  const native=await s.open('rest');
  native.querySelector<HTMLButtonElement>('[data-rest-choice="short-rest"]')!.click();
  native.querySelector<HTMLButtonElement>('[data-rest-complete]')!.click();
  await vi.waitFor(async()=>expect((await s.current()).traits[0]!.traits[0]!.uses.used).toBe(0));
  expect((await s.current()).inventory[0]!.charges!.current).toBe(3);
  expect((await s.current()).spellcasting.slots['1']!.used).toBe(2);
  native.querySelector<HTMLButtonElement>('[data-rest-back]')!.click();
  native.querySelector<HTMLButtonElement>('[data-rest-choice="long-rest"]')!.click();
  native.querySelector<HTMLButtonElement>('[data-rest-complete]')!.click();
  await vi.waitFor(async()=>expect((await s.current()).spellcasting.slots['1']!.used).toBe(0));
  expect((await s.current()).combat.hitPoints.current).toBe(20);
  expect((await s.current()).combat.exhaustion).toBe(1);
  await s.close();
});

it('edits a personal action through the dedicated editor and uses its updated damage directly',async()=>{
  const s=await fixture();s.navigate('actions');const native=await s.open('edit-actions');
  expect(native.querySelector('[data-next-action-editor]')).toBeTruthy();
  expect(native.querySelector('[data-next-character-panel],[data-field],[data-save-action],[data-character-panel-tab],.np-management')).toBeNull();
  const damage=native.querySelector<HTMLInputElement>('[name="damageExpression"]')!;damage.value='2d6';damage.dispatchEvent(new Event('input',{bubbles:true}));
  native.querySelector('form')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
  await vi.waitFor(async()=>expect((await s.current()).actions[0]!.damageExpression).toBe('2d6'));
  await s.close();await actionClick(s,'attack');await actionClick(s,'damage');
  expect(s.roll).toHaveBeenCalledWith(expect.objectContaining({expressions:['2d6+2']}));
  expect(s.root.textContent).toContain('2d6+2');
});

it('edits linked action settings without exposing or changing the source rules',async()=>{
  const subscribeDice=vi.fn(()=>()=>{});
  const s=await fixture(c=>{c.actions[0]!.inventoryItemId=itemId;},{subscribeDiceResults:subscribeDice});s.navigate('actions');
  const native=await s.open('edit-actions'),before=await s.current();
  expect(native.querySelector('[data-next-action-editor]')).toBeTruthy();expect(subscribeDice).not.toHaveBeenCalled();
  expect(native.querySelector('[name="name"],[name="damageExpression"],[name="description"],[data-ae-remove]')).toBeNull();
  const field=native.querySelector<HTMLInputElement>('[name="attackBonus"]')!;field.value='3';field.dispatchEvent(new Event('input',{bubbles:true}));
  native.querySelector('form')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
  await vi.waitFor(async()=>expect((await s.current()).actions[0]!.attackBonus).toBe(3));
  expect((await s.current()).actions[0]).toEqual({...before.actions[0]!,attackBonus:3});expect((await s.current()).inventory).toEqual(before.inventory);
  await s.close();
});

it('creates and removes a manual action in Nueva and keeps invalid drafts open without writes',async()=>{
  const s=await fixture(c=>{c.actions=[];});s.navigate('actions');const native=await s.open('edit-actions');
  native.querySelector<HTMLButtonElement>('[data-ae-new]')!.click();await vi.waitFor(()=>expect(native.querySelector('form')).toBeTruthy());
  const damage=native.querySelector<HTMLInputElement>('[name="damageExpression"]')!;damage.value='invalid dice';damage.dispatchEvent(new Event('input',{bubbles:true}));
  const name=native.querySelector<HTMLInputElement>('[name="name"]')!;name.value='Golpe propio';name.dispatchEvent(new Event('input',{bubbles:true}));
  document.querySelector<HTMLButtonElement>('[data-next-close-workspace]')!.click();
  await vi.waitFor(()=>expect(native.querySelector('[role="alert"]')!.textContent).toContain('dados de daño'));
  expect((await s.repository.load())!.checksum).toBe(s.snapshot.checksum);
  expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')!.open).toBe(true);
  damage.value='1d8';damage.dispatchEvent(new Event('input',{bubbles:true}));
  native.querySelector('form')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
  await vi.waitFor(async()=>expect((await s.current()).actions).toHaveLength(1));
  await vi.waitFor(()=>expect(native.querySelector<HTMLButtonElement>('[data-ae-remove]')?.disabled).toBe(false));
  native.querySelector<HTMLButtonElement>('[data-ae-remove]')!.click();
  await vi.waitFor(async()=>expect((await s.current()).actions).toHaveLength(0));await s.close();
});

it('preserves an action draft through a remote conflict and waits for a write before closing',async()=>{
  const listeners:Parameters<NonNullable<BrowserAppRuntime['subscribeCampaignChanges']>>[0][]=[];
  const s=await fixture(()=>{},{subscribeCampaignChanges:listener=>{listeners.push(listener);return()=>{};}});s.navigate('actions');const native=await s.open('edit-actions');
  const bonus=native.querySelector<HTMLInputElement>('[name="attackBonus"]')!;bonus.value='7';bonus.dispatchEvent(new Event('input',{bubbles:true}));
  const current=(await s.repository.load())!,action=(await s.current()).actions[0]!;
  const remote=await s.application.upsertCharacterAction({characterId:id,actionId,expectedCharacterRevision:0,expectedCampaignChecksum:current.checksum,action:{...action,attackBonus:2}});
  listeners.forEach(listener=>listener(remote));await vi.waitFor(()=>expect(native.querySelector('[role="alert"]')!.textContent).toContain('otro cliente'));
  expect(native.querySelector('[name="attackBonus"]')).toBe(bonus);expect(bonus.value).toBe('7');
  native.querySelector<HTMLButtonElement>('[data-ae-reload]')!.click();await vi.waitFor(()=>expect(native.querySelector<HTMLInputElement>('[name="attackBonus"]')!.value).toBe('2'));
  const original=s.application.upsertCharacterAction.bind(s.application);let release!:()=>void;const pending=new Promise<void>(done=>{release=done;});
  vi.spyOn(s.application,'upsertCharacterAction').mockImplementationOnce(async command=>{await pending;return original(command);});
  const field=native.querySelector<HTMLInputElement>('[name="attackBonus"]')!;field.value='3';field.dispatchEvent(new Event('input',{bubbles:true}));
  native.querySelector('form')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));document.querySelector<HTMLButtonElement>('[data-next-close-workspace]')!.click();
  await Promise.resolve();expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')!.open).toBe(true);
  release();await vi.waitFor(()=>expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')!.open).toBe(false));expect((await s.current()).actions[0]!.attackBonus).toBe(3);
});

it('keeps action-editor search and cursor through a remote update with no unsaved form changes',async()=>{
  const listeners:Parameters<NonNullable<BrowserAppRuntime['subscribeCampaignChanges']>>[0][]=[];
  const s=await fixture(()=>{},{subscribeCampaignChanges:listener=>{listeners.push(listener);return()=>{};}});s.navigate('actions');const native=await s.open('edit-actions');
  const query=native.querySelector<HTMLInputElement>('[data-ae-query]')!;query.value='Bastón';query.dispatchEvent(new Event('input',{bubbles:true}));query.focus();query.setSelectionRange(2,2);
  const current=(await s.repository.load())!,action=(await s.current()).actions[0]!;
  const remote=await s.application.upsertCharacterAction({characterId:id,actionId,expectedCharacterRevision:0,expectedCampaignChecksum:current.checksum,action:{...action,name:'Bastón actualizado'}});
  listeners.forEach(listener=>listener(remote));await vi.waitFor(()=>expect(native.querySelector('[data-ae-list]')!.textContent).toContain('Bastón actualizado'));
  const restored=native.querySelector<HTMLInputElement>('[data-ae-query]')!;expect(native.activeElement).toBe(restored);expect(restored.value).toBe('Bastón');expect(restored.selectionStart).toBe(2);
  await s.close();expect((await s.repository.load())!.checksum).toBe(remote.checksum);
});

it('waits for native action results, restores removed dice, and ignores duplicate final results',async()=>{
  let sequence=0;const tray=vi.fn(async()=>`action-${++sequence}`),dice=new TaleSpireDiceRoller({putDiceInTray:tray});
  const s=await fixture(()=>{},{diceRoller:dice,subscribeDiceResults:listener=>dice.subscribe(listener),subscribeDiceCancellations:listener=>dice.subscribeCancellations(listener)});s.navigate('actions');
  const result=(rollId:string,value:number)=>dice.handleRollEvent({kind:'rollResults',payload:{rollId,resultsGroups:[{result:{value}}]}});
  await actionClick(s,'attack');expect(s.root.querySelector('[data-next-action-status]')).toBeTruthy();
  expect(s.root.querySelector('[data-next-action-resolution="damage"],[data-next-action-resolution="cancel"]')).toBeNull();
  await result('unrelated',8);expect(s.root.querySelector('[data-next-action-resolution="damage"]')).toBeNull();
  await result('action-1',15);expect(s.root.querySelector('[data-next-action-resolution="damage"]')).toBeTruthy();
  await actionClick(s,'damage');await dice.handleRollEvent({kind:'rollRemoved',payload:{rollId:'action-2'}});
  expect(s.root.querySelector('[data-next-action-resolution="damage"]')).toBeTruthy();
  await actionClick(s,'damage');expect(s.root.querySelector('[data-next-action-resolution="attack"]')).toBeNull();
  await result('action-2',6);expect(s.root.querySelector('[data-next-action-resolution="attack"]')).toBeNull();
  await result('action-3',6);await vi.waitFor(()=>expect(s.root.querySelector('[data-next-action-resolution="attack"]')).toBeTruthy());
  await result('action-3',6);expect(tray).toHaveBeenCalledTimes(3);expect((await s.repository.load())!.checksum).toBe(s.snapshot.checksum);
});

it.each(['actions','spells'] as const)('keeps a fast native %s result newer than the captured submission response',async section=>{
  const dice=new TaleSpireDiceRoller({putDiceInTray:async()=>'race-roll'});let submitted=false,delivered=false;
  const s=await fixture(c=>{Object.assign(c.spellcasting.spells[0]!.definition!,{attackType:'attack',damageExpression:'1d6'});},
    {diceRoller:{roll:async request=>{const result=await dice.roll(request);submitted=true;return result;}},subscribeDiceResults:listener=>dice.subscribe(listener)});
  const workspace=(Reflect.get(s.view,'options') as import('../../src/ui/next/next-app').NextAppOptions).workspace!;
  const perform=workspace.perform.bind(workspace);
  vi.spyOn(workspace,'perform').mockImplementation(async(...args)=>{
    const captured=await perform(...args);
    if(submitted&&!delivered){delivered=true;await dice.handleRollEvent({kind:'rollResults',payload:{rollId:'race-roll',resultsGroups:[{result:{value:15}}]}});}
    return captured;
  });
  s.navigate(section);if(section==='actions')await actionClick(s,'attack');else await spellClick(s,'attack');
  const prefix=section==='actions'?'action':'spell';
  expect(delivered).toBe(true);expect(s.root.querySelector(`[data-next-${prefix}-resolution="damage"]`)).toBeTruthy();
  expect(s.root.querySelector(`[data-next-${prefix}-status]`)).toBeNull();
});

it('finishes a missed action with the cross without rolling damage',async()=>{
  const s=await fixture();s.navigate('actions');await actionClick(s,'attack');
  expect(s.root.querySelector('[data-next-action-resolution="cancel"]')).toBeTruthy();await actionClick(s,'cancel');
  expect(s.root.querySelector('[data-next-action-resolution="attack"]')).toBeTruthy();expect(s.roll).toHaveBeenCalledTimes(1);
});

it.each(['damage','utility'] as const)('starts a %s action with only its corresponding control',async kind=>{
  const s=await fixture(c=>{c.actions[0]!.categories=['action'];if(kind==='utility')c.actions[0]!.damageExpression='';});s.navigate('actions');
  expect(s.root.querySelectorAll('[data-next-action-resolution]')).toHaveLength(1);await actionClick(s,kind==='damage'?'damage':'launch');
  expect(s.roll).toHaveBeenCalledTimes(kind==='damage'?1:0);expect(s.root.textContent).toContain('Acción completada');
});

it('opens preparation once from the header and changes ordinary spells through the shared command',async()=>{
  const s=await fixture();s.navigate('spells');
  expect(s.root.querySelectorAll('[data-next-workspace="prepare"]')).toHaveLength(1);
  expect(s.root.querySelector('.nc-card [data-next-workspace^="prepare"]')).toBeNull();
  expect(s.root.querySelector('[data-next-workspace="prepare"]')!.textContent).toBe('Preparar conjuros');
  const native=await s.open('prepare');
  expect(native.querySelector('[data-character-panel-tab],.np-management,[data-spell-action="cast"],.spell-discovery')).toBeNull();
  native.querySelector<HTMLButtonElement>('[data-spell-action="prepare"]')!.click();
  await vi.waitFor(async()=>expect((await s.current()).spellcasting.spells[0]!.prepared).toBe(false));
  expect(native.querySelector('.np-preparation-row')!.textContent).toContain('Sin preparar');
  await s.close();
  expect(s.root.querySelector('[data-next-spell-resolution="launch"]')).toBeNull();
  const again=await s.open('prepare');again.querySelector<HTMLButtonElement>('[data-spell-action="prepare"]')!.click();
  await vi.waitFor(async()=>expect((await s.current()).spellcasting.spells[0]!.prepared).toBe(true));
  await s.close();expect(s.root.querySelector('[data-next-spell-resolution="launch"]')).toBeTruthy();
});

it('offers Lanzar only for usable spells while retaining valid rituals and at-will magic',async()=>{
  const cases:Array<[string,(character:CharacterV2)=>void,boolean]>=[
    ['unprepared',c=>{c.spellcasting.spells[0]!.prepared=false;},false],
    ['no slots',c=>{c.spellcasting.slots['1']!.used=2;},false],
    ['no definition',c=>{c.spellcasting.spells[0]!.definition=null;},false],
    ['zero HP',c=>{c.combat.hitPoints.current=0;},false],
    ['ritual',c=>{c.spellcasting.spells[0]!.prepared=false;c.spellcasting.spells[0]!.definition!.ritual=true;c.spellcasting.slots['1']!.used=2;},true],
    ['at will',c=>{c.spellcasting.spells[0]!.prepared=false;c.spellcasting.spells[0]!.casting={source:'custom:at-will',kind:'at-will',key:'veil',ability:'intelligence',level:1,traitId:null};c.spellcasting.slots['1']!.used=2;},true],
  ];
  for(const [name,configure,available]of cases){
    const s=await fixture(configure);s.navigate('spells');
    expect(!!s.root.querySelector(`[data-next-spell-id="${spellId}"][data-next-spell-resolution="launch"]`),name).toBe(available);
    expect((await s.repository.load())!.checksum,name).toBe(s.snapshot.checksum);
  }
});

it('shows the class preparation list directly, with its shared preparation limit',async()=>{
  const wizard=await createGuidedWizard(id,'build_11111111111111111111111111111111',phbWizardCreation(),stamp);
  wizard.name='Lira maga';
  const spell=wizard.spellcasting.spells.find(spell=>spell.level>0)!;
  const s=await fixture(c=>Object.assign(c,wizard));s.navigate('spells');
  expect(s.root.querySelector('[data-next-workspace="prepare"]')!.textContent).toBe('Preparar conjuros');
  const native=await s.open('prepare');
  const prepare=native.querySelector<HTMLButtonElement>('[data-wizard-action="prepare"]')!;
  expect(prepare.closest('details')!.open).toBe(true);
  expect(native.querySelector('[data-character-panel-tab],.spell-card,.np-management')).toBeNull();
  expect(native.querySelector('[data-wizard-action="arcane-recovery"]')!.closest('[hidden]')).toBeTruthy();
  prepare.click();
  await vi.waitFor(()=>expect(native.querySelector('.np-message.success')).toBeTruthy());
  await s.close();
});

it('creates a note group and note, then an extra and changes its HP within Nueva',async()=>{
  const s=await fixture();s.navigate('more');let native=await s.open('edit-notes');
  native.querySelector<HTMLInputElement>('[data-note-group] [data-group-field="title"]')!.value='Diario de mesa';
  native.querySelector<HTMLButtonElement>('[data-save-note-group]')!.click();
  await vi.waitFor(async()=>expect((await s.current()).notes).toHaveLength(1));
  const note=native.querySelector<HTMLElement>('[data-note-card]')!;
  note.querySelector<HTMLInputElement>('[data-note-field="title"]')!.value='Pista guardada';
  note.querySelector<HTMLTextAreaElement>('[data-note-field="content"]')!.value='La llave está en la torre.';
  note.querySelector<HTMLButtonElement>('[data-save-note]')!.click();
  await vi.waitFor(async()=>expect((await s.current()).notes[0]!.notes[0]!.content).toBe('La llave está en la torre.'));
  s.navigate('more');native=await s.open('extras');await panelMode(native,'edit');
  native.querySelector<HTMLInputElement>('[data-extra-field="name"]')!.value='Compañero';
  native.querySelector<HTMLInputElement>('[data-extra-field="current"]')!.value='10';
  native.querySelector<HTMLInputElement>('[data-extra-field="maximum"]')!.value='10';
  native.querySelector<HTMLButtonElement>('[data-save-extra]')!.click();
  await vi.waitFor(async()=>expect((await s.current()).extras).toHaveLength(1));
  await panelMode(native,'play');
  native.querySelector<HTMLInputElement>('[data-extra-amount]')!.value='3';
  native.querySelector<HTMLButtonElement>('[data-extra-hp="damage"]')!.click();
  await vi.waitFor(async()=>expect((await s.current()).extras[0]!.hitPoints.current).toBe(7));
  s.navigate('more');native=await s.open('edit-notes');expect(native.querySelector<HTMLInputElement>('[data-note-field="title"]')!.value).toBe('Pista guardada');
});

it('transfers currency in the native money panel and persists both balances',async()=>{
  const s=await fixture(c=>{c.currency.gold=8;});s.navigate('equipment');const native=await s.open('currency');
  const amount=native.querySelector<HTMLInputElement>('[data-currency-amount="gold"]')!;
  amount.value='3';amount.dispatchEvent(new Event('input',{bubbles:true}));
  const target=native.querySelector<HTMLSelectElement>('[data-currency-batch-target]')!;
  target.value=otherId;target.dispatchEvent(new Event('change',{bubbles:true}));
  native.querySelector<HTMLButtonElement>('[data-currency-batch-action="transfer"]')!.click();
  await vi.waitFor(async()=>expect((await s.current()).currency.gold).toBe(5));
  expect((await s.repository.load())!.campaign.characters[otherId]!.currency.gold).toBe(3);
  await s.close();expect(s.root.textContent).toContain('5');
});

it('keeps invalid summary edits when changing section or mode and isolates classic preferences',async()=>{
  localStorage.setItem('talespire-5e-toolset:v2:sheet-tab','traits');
  localStorage.setItem('talespire-5e-toolset:v2:sheet-mode','play');
  const s=await fixture();const native=await s.open('edit');
  const name=native.querySelector<HTMLInputElement>('[name="name"]')!;
  name.value='';name.dispatchEvent(new Event('input',{bubbles:true}));
  const tab=native.querySelector<HTMLSelectElement>('[data-character-panel-tab]')!;
  tab.value='notes';tab.dispatchEvent(new Event('change',{bubbles:true}));
  await vi.waitFor(()=>expect(native.querySelector('[data-workspace-save-error]')).toBeTruthy());
  await vi.waitFor(()=>expect(tab.value).toBe('summary'));
  expect(native.querySelector('[name="name"]')).toBe(name);
  native.querySelector<HTMLButtonElement>('[data-sheet-mode-choice="play"]')!.click();
  await Promise.resolve();await Promise.resolve();
  expect(native.querySelector('[data-next-character-panel]')!.getAttribute('data-sheet-mode')).toBe('edit');
  name.value='Borrador válido';name.dispatchEvent(new Event('input',{bubbles:true}));
  await panelTab(native,'notes');await panelMode(native,'play');
  expect((await s.current()).name).toBe('Borrador válido');
  expect(localStorage.getItem('talespire-5e-toolset:v2:sheet-tab')).toBe('traits');
  expect(localStorage.getItem('talespire-5e-toolset:v2:sheet-mode')).toBe('play');
  await s.close();
});

it('rolls initiative directly from Nueva with projected bonuses and the temporary mode, without a separate panel',async()=>{
  const s=await fixture(c=>{c.abilities.dexterity=16;c.checks.initiative.bonus=2;c.combat.conditions=[{id:'cond_11111111111111111111111111111111',key:'guidance',label:'Guía',level:null,addedAt:stamp}];});
  const roll=()=>s.root.querySelector<HTMLButtonElement>('[data-next-play="roll:initiative"]')!.click();
  expect(s.root.querySelector('[aria-label="Tirar iniciativa"]')!.textContent).toContain('+5');
  s.root.querySelector<HTMLButtonElement>('[data-next-play="mode:advantage"]')!.click();
  roll();
  await vi.waitFor(()=>expect(s.roll).toHaveBeenCalledWith(expect.objectContaining({characterId:id,purpose:'initiative',expressions:['1d20+5+1d4'],mode:'advantage',correlationId:expect.any(String)})));
  await vi.waitFor(()=>expect(s.root.querySelector('[data-next-play="mode:advantage"]')!.getAttribute('aria-pressed')).toBe('false'));
  expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')!.open).toBe(false);
  expect(document.activeElement).toBe(s.root.querySelector('[data-next-play="roll:initiative"]'));
  roll();await vi.waitFor(()=>expect(s.roll).toHaveBeenCalledTimes(2));
  expect(s.roll).toHaveBeenLastCalledWith(expect.objectContaining({mode:'normal'}));
  await vi.waitFor(()=>expect(s.root.querySelector('.next-interface')!.getAttribute('aria-busy')).toBe('false'));
  s.navigate('more');expect(s.root.querySelector('[data-next-workspace="initiative"]')).toBeNull();
  const native=await s.open('edit');
  expect(native.querySelector('option[value="initiative"],.initiative-panel')).toBeNull();await s.close();
});

it('uses armed inspiration for initiative and preserves a locked mode for subsequent rolls',async()=>{
  const s=await fixture(c=>{c.combat.inspiration=true;});
  const click=(action:string)=>s.root.querySelector<HTMLButtonElement>(`[data-next-play="${action}"]`)!.click();
  click('mode:disadvantage');click('lock:disadvantage');click('inspiration');click('roll:initiative');
  await vi.waitFor(async()=>expect((await s.current()).combat.inspiration).toBe(false));
  await vi.waitFor(()=>expect(s.root.querySelector('.next-interface')!.getAttribute('aria-busy')).toBe('false'));
  expect(s.roll).toHaveBeenCalledWith(expect.objectContaining({purpose:'initiative',mode:'normal'}));
  expect(s.root.querySelector('[data-next-play="mode:disadvantage"]')!.getAttribute('aria-pressed')).toBe('true');
  expect(s.root.querySelector('[data-next-play="lock:disadvantage"]')!.getAttribute('aria-pressed')).toBe('true');
  click('roll:initiative');await vi.waitFor(()=>expect(s.roll).toHaveBeenCalledTimes(2));
  expect(s.roll).toHaveBeenLastCalledWith(expect.objectContaining({mode:'disadvantage'}));
});

it('keeps modes and inspiration after a failed initiative submission and prevents repeated clicks while submitting',async()=>{
  const s=await fixture(c=>{c.combat.inspiration=true;});
  const click=(action:string)=>s.root.querySelector<HTMLButtonElement>(`[data-next-play="${action}"]`)!.click();
  s.roll.mockRejectedValueOnce(new Error('Bandeja no disponible'));
  click('mode:disadvantage');click('inspiration');click('roll:initiative');
  await vi.waitFor(()=>expect(s.root.textContent).toContain('Bandeja no disponible'));
  await vi.waitFor(()=>expect(s.root.querySelector('.next-interface')!.getAttribute('aria-busy')).toBe('false'));
  expect((await s.current()).combat.inspiration).toBe(true);
  expect(s.root.querySelector('[data-next-play="mode:disadvantage"]')!.getAttribute('aria-pressed')).toBe('true');
  expect(s.root.querySelector('[data-inspiration-state="armed"]')).toBeTruthy();
  let complete!:(result:{kind:'rolled';totals:number[];summary:string})=>void;
  s.roll.mockImplementationOnce(()=>new Promise(resolve=>{complete=resolve;}));
  click('roll:initiative');click('roll:initiative');
  await vi.waitFor(()=>expect(s.roll).toHaveBeenCalledTimes(2));
  expect(await s.view.savePendingChanges()).toBe(false);
  complete({kind:'rolled',totals:[14],summary:'14'});
  await vi.waitFor(()=>expect(s.root.querySelector('.next-interface')!.getAttribute('aria-busy')).toBe('false'));
  expect((await s.current()).combat.inspiration).toBe(false);
  expect(s.root.querySelector('[data-next-play="mode:disadvantage"]')!.getAttribute('aria-pressed')).toBe('false');
  expect(s.roll).toHaveBeenCalledTimes(2);
});

it('disables the initiative die at zero hit points while keeping healing accessible',async()=>{
  const s=await fixture(c=>{c.combat.hitPoints.current=0;});
  const initiative=s.root.querySelector<HTMLButtonElement>('[data-next-play="roll:initiative"]')!;
  expect(initiative.disabled).toBe(true);initiative.click();expect(s.roll).not.toHaveBeenCalled();
  expect(s.root.querySelector<HTMLButtonElement>('[data-next-workspace="hp"]')!.disabled).toBe(false);
});

it('keeps native initiative pending across navigation and saves its matching result to the original combatant',async()=>{
  let sequence=0;
  const dice=new TaleSpireDiceRoller({putDiceInTray:async()=>`initiative-${++sequence}`});
  const s=await fixture(()=>{},{diceRoller:dice,subscribeDiceResults:listener=>dice.subscribe(listener),subscribeDiceCancellations:listener=>dice.subscribeCancellations(listener)});
  const repository=new CombatSessionRepository(s.repository),combat=new EncounterApplication(repository);
  let state=(await repository.load())!,encounter=state.campaign.encounters[ACTIVE_COMBAT_ID]!;
  state=await combat.synchronizeTaleSpireInitiative({encounterId:encounter.id,expectedEncounterRevision:encounter.revision,expectedCampaignChecksum:state.checksum,
    queue:{items:[{id:'mini',name:'Lira real',kind:'creature'}],activeItemIndex:0,retainUnlisted:false}});
  encounter=state.campaign.encounters[ACTIVE_COMBAT_ID]!;
  await combat.associateCharacter({encounterId:encounter.id,combatantId:encounter.combatants[0]!.id,characterId:id,expectedEncounterRevision:encounter.revision,expectedCampaignChecksum:state.checksum});
  const roll=async()=>{
    s.root.querySelector<HTMLButtonElement>('[data-next-play="roll:initiative"]')!.click();
    await vi.waitFor(()=>expect(sequence).toBeGreaterThan(0));
    await vi.waitFor(()=>expect(s.root.querySelector('.next-interface')!.getAttribute('aria-busy')).toBe('false'));
  };
  await roll();expect(await s.view.savePendingChanges()).toBe(false);
  await dice.handleRollEvent({kind:'rollRemoved',payload:{rollId:'initiative-1'}});
  expect(await s.view.savePendingChanges()).toBe(true);
  await roll();expect(sequence).toBe(2);expect(await s.view.savePendingChanges()).toBe(false);
  const select=s.root.querySelector<HTMLSelectElement>('#character-title-select')!;
  select.value=otherId;select.dispatchEvent(new Event('change',{bubbles:true}));
  const result=(rollId:string,value:number)=>dice.handleRollEvent({kind:'rollResults',payload:{rollId,resultsGroups:[{result:{value}}]}});
  await result('unrelated',99);expect(await s.view.savePendingChanges()).toBe(false);
  const participant=async()=>(await s.repository.load())!.campaign.encounters[ACTIVE_COMBAT_ID]!.combatants.find(entry=>entry.kind==='player'&&entry.characterId===id)!;
  expect((await participant()).initiative).toBeNull();
  await result('initiative-2',17);
  expect(await s.view.savePendingChanges()).toBe(true);
  expect((await participant()).initiative).toBe(17);
  await result('initiative-2',99);expect((await participant()).initiative).toBe(17);
  expect(s.root.querySelector<HTMLSelectElement>('#character-title-select')!.value).toBe(otherId);
  expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')!.open).toBe(false);
});

it('recovers wizard slots with the native class panel and shows the real progression',async()=>{
  const wizard=await createGuidedWizard(id,'build_11111111111111111111111111111111',phbWizardCreation(),stamp);
  wizard.name='Lira maga';
  wizard.spellcasting.slots['1']!.used=1;
  const s=await fixture(c=>{Object.assign(c,wizard);});const recovery=Object.entries(wizard.spellcasting.wizard!.resourceIds).find(([key])=>key==='arcane-recovery')![1];
  const native=await s.open('resource:'+recovery);
  expect(native.querySelector('[data-wizard-panel]')).toBeTruthy();
  expect(native.querySelector('.nr-resource-heading h3')!.textContent).toBe('Recuperación arcana');
  expect(native.querySelector('.nr-slot-grid [data-wizard-field="recover-1"]')).toBeTruthy();
  expect(document.querySelector('[data-next-inline-workspace]')?.closest('.ns-resource')).toBeTruthy();
  expect(native.querySelector('[data-character-panel-tab],.np-management,.np-rest')).toBeNull();
  expect(native.querySelector('[data-wizard-action="prepare"]')!.closest('[hidden]')).toBeTruthy();
  native.querySelector<HTMLInputElement>('[data-wizard-field="recover-1"]')!.value='1';
  native.querySelector<HTMLButtonElement>('[data-wizard-action="arcane-recovery"]')!.click();
  await vi.waitFor(async()=>expect((await s.current()).spellcasting.slots['1']!.used).toBe(0));
  expect(native.querySelector('.nr-count')!.textContent).toBe('0/1');
  expect(native.querySelector<HTMLButtonElement>('[data-wizard-action="arcane-recovery"]')!.disabled).toBe(true);
  expect(native.querySelector('.nr-resource-panel')!.textContent).toContain('No hay espacios gastados que recuperar');
  expect((await s.current()).traits.flatMap(group=>group.traits).find(trait=>trait.name==='Recuperación arcana')!.uses.used).toBe(1);
  await s.close();s.navigate('more');s.root.querySelector<HTMLButtonElement>('[data-next-workspace="progression"]')!.click();
  await vi.waitFor(()=>expect(s.root.querySelector('[data-ng-level="1"]')).toBeTruthy());
  expect(s.root.querySelector('.sheet-hero')).toBeNull();expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')!.open).toBe(false);
});

it('creates another real character without leaving Nueva',async()=>{
  const s=await fixture();const native=await s.open('edit');
  native.querySelector<HTMLInputElement>('#new-character-name')!.value='Nueva compañera';
  native.querySelector<HTMLButtonElement>('#create-character')!.click();
  await vi.waitFor(async()=>expect(Object.values((await s.repository.load())!.campaign.characters).some(c=>c.name==='Nueva compañera')).toBe(true));
  expect(native.querySelector('[data-next-character-panel]')).toBeTruthy();
  await s.close();expect(s.root.textContent).toContain('Nueva compañera');
});

it('uses an ordinary trait directly without opening a trait browser or modifying another resource',async()=>{
  const traitId='trt_11111111111111111111111111111111';
  const s=await fixture(c=>{c.traits=[{id:'trg_11111111111111111111111111111111',order:0,title:'Propios',collapsed:false,traits:[{id:traitId,order:0,name:'Reserva propia',description:'',collapsed:false,adjustment:null,effect:{active:false,description:''},uses:{used:0,maximum:1,reset:'short-rest'}}]}];});
  s.root.querySelector<HTMLButtonElement>(`[data-next-workspace="resource:${traitId}"]`)!.click();
  await vi.waitFor(async()=>expect((await s.current()).traits[0]!.traits[0]!.uses.used).toBe(1));
  await vi.waitFor(()=>expect(s.root.querySelector('.ns-resource')!.getAttribute('data-resource-state')).toBe('exhausted'));
  expect(s.root.querySelector('.ns-resource [role="meter"]')!.getAttribute('aria-valuenow')).toBe('0');
  expect(s.root.querySelector('.ns-resource')!.textContent).toContain('Descanso corto o largo');
  await vi.waitFor(()=>expect(s.root.querySelector('.next-interface')!.getAttribute('aria-busy')).toBe('false'));
  expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')!.open).toBe(false);
  expect(s.root.querySelector<HTMLButtonElement>(`[data-next-workspace="resource:${traitId}"]`)!.disabled).toBe(true);
});

it('opens Channel Divinity at its actual choices and spends the shared cleric resource',async()=>{
  const initial=await createGuidedCleric(id,'build_11111111111111111111111111111111',clericCreation(),stamp);
  const cleric=await advanceGuidedCleric(initial,clericChoice(initial),stamp);
  cleric.name='Lira clériga';
  // Channel Divinity starts at level two.
  const s=await fixture(c=>Object.assign(c,cleric));
  const channel=cleric.spellcasting.cleric!.resourceIds.channel;
  if (!channel) throw new Error('Fixture requires a cleric with Channel Divinity.');
  const native=await s.open('resource:'+channel);
  expect(native.querySelector('[data-character-panel-tab],.trait-play-card,.np-rest')).toBeNull();
  const turn=native.querySelector<HTMLButtonElement>('[data-cleric-channel="turn-undead"]')!;
  expect(turn.closest('details')!.open).toBe(true);
  turn.click();
  await vi.waitFor(async()=>expect((await s.current()).traits.flatMap(group=>group.traits).find(trait=>trait.id===channel)!.uses.used).toBe(1));
  await s.close();
});

it('executes a class resource with no choices from the sheet and awaits the full class command',async()=>{
  let wizard=await createGuidedWizard(id,'build_11111111111111111111111111111111',phbWizardCreation(),stamp);
  while(wizard.identity.level<6) wizard=await advanceGuidedWizard(wizard,completeWizardChoice(wizard,'conjuration'),stamp);
  wizard.name='Lira maga';
  const traitId=wizard.spellcasting.wizard!.resourceIds['benign-transposition']!;
  const s=await fixture(c=>Object.assign(c,wizard));
  const original=s.application.wizardAction.bind(s.application);let release!:()=>void;
  const blocked=new Promise<void>(done=>{release=done;});
  const dispatch=vi.spyOn(s.application,'wizardAction').mockImplementationOnce(async command=>{await blocked;return original(command);});
  s.root.querySelector<HTMLButtonElement>(`[data-next-workspace="resource:${traitId}"]`)!.click();
  await vi.waitFor(()=>expect(dispatch).toHaveBeenCalledTimes(1));
  expect(s.root.querySelector('.next-interface')!.getAttribute('aria-busy')).toBe('true');
  expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')!.open).toBe(false);
  release();
  await vi.waitFor(()=>expect(s.root.querySelector('.next-interface')!.getAttribute('aria-busy')).toBe('false'));
  expect((await s.current()).traits.flatMap(group=>group.traits).find(trait=>trait.id===traitId)!.uses.used).toBe(1);
  expect(s.root.querySelector<HTMLButtonElement>(`[data-next-workspace="resource:${traitId}"]`)!.disabled).toBe(true);
  expect(s.root.textContent).toContain('Transposición benigna');
});

it('keeps each list preference through character changes and a fresh Nueva instance without campaign writes',async()=>{
  const preferences=browserSymbiotePreferences();
  const s=await fixture(()=>{},{listPreferences:preferences});s.navigate('actions');
  const query=s.root.querySelector<HTMLInputElement>('[data-next-action-query]')!;
  query.value='Bastón';query.dispatchEvent(new Event('input',{bubbles:true}));
  s.root.querySelector<HTMLButtonElement>('[data-next-list="actions"][data-filter-command="toggle"]')!.click();
  s.root.querySelector<HTMLButtonElement>('[data-next-list="actions"][data-filter-command="edit"][data-filter-id="category"]')!.click();
  s.root.querySelector<HTMLButtonElement>('[data-next-list="actions"][data-filter-command="direction"][data-filter-id="category"]')!.click();
  s.root.querySelector<HTMLButtonElement>('[data-next-list="actions"][data-filter-command="down"][data-filter-id="category"]')!.click();
  const checkbox=s.root.querySelector<HTMLInputElement>('[data-next-list="actions"][data-filter-command="check-all"][data-filter-id="category"]')!;
  checkbox.checked=false;checkbox.dispatchEvent(new Event('change',{bubbles:true}));
  s.navigate('spells');const spellQuery=s.root.querySelector<HTMLInputElement>('[data-next-spell-query]')!;
  spellQuery.value='Velo';spellQuery.dispatchEvent(new Event('input',{bubbles:true}));
  s.navigate('equipment');const equipmentQuery=s.root.querySelector<HTMLInputElement>('[data-next-equipment-query]')!;
  equipmentQuery.value='Mochila';equipmentQuery.dispatchEvent(new Event('input',{bubbles:true}));
  s.navigate('sheet');const characters=s.root.querySelector<HTMLSelectElement>('#character-title-select')!;
  characters.value=otherId;characters.dispatchEvent(new Event('change',{bubbles:true}));
  s.navigate('actions');expect(s.root.querySelector<HTMLInputElement>('[data-next-action-query]')!.value).toBe('Bastón');
  expect(s.root.querySelector('.nf-panel')!.hasAttribute('hidden')).toBe(false);
  await s.view.savePendingChanges();s.view.stop();await preferences.flush();
  const restored=browserSymbiotePreferences();
  const restarted=createPlayer(s.root,s.application,{...s.runtime,listPreferences:restored});views.push(restarted);await restarted.start();
  s.navigate('equipment');expect(s.root.querySelector<HTMLInputElement>('[data-next-equipment-query]')!.value).toBe('Mochila');
  s.navigate('spells');expect(s.root.querySelector<HTMLInputElement>('[data-next-spell-query]')!.value).toBe('Velo');
  s.navigate('actions');expect(s.root.querySelector<HTMLInputElement>('[data-next-action-query]')!.value).toBe('Bastón');
  const chip=s.root.querySelector<HTMLButtonElement>('[data-next-list="actions"][data-filter-command="edit"][data-filter-id="category"]')!;
  expect(chip.textContent).toContain('Ninguno');
  expect(s.root.querySelectorAll('#filters-actions [data-filter-row]')[1]!.getAttribute('data-filter-row')).toBe('category');
  chip.click();expect(s.root.querySelector<HTMLInputElement>('[data-next-list="actions"][data-filter-command="check-all"][data-filter-id="category"]')!.checked).toBe(false);
  expect(s.root.querySelector<HTMLButtonElement>('[data-next-list="actions"][data-filter-command="direction"][data-filter-id="category"]')!.textContent).toContain('Descendente');
  expect((await s.repository.load())!.checksum).toBe(s.snapshot.checksum);
});


it('keeps catalog rules read-only in the equipment editor, validates drafts and preserves a remote conflict',async()=>{
 const listeners:Parameters<NonNullable<BrowserAppRuntime['subscribeCampaignChanges']>>[0][]=[];
 const s=await fixture(c=>{c.inventory[0]!.catalog={contentKey:'ref-item',origin:'gm',revision:1,tags:[]};},{subscribeCampaignChanges:l=>{listeners.push(l);return()=>{};}});s.navigate('equipment');const native=await s.open('inventory:'+itemId);
 expect(native.querySelector('[name="name"],[name="damage"],[data-inventory-field]')).toBeNull();
 const group=native.querySelector<HTMLInputElement>('[name="group"]')!;group.value='Mi borrador';group.dispatchEvent(new Event('input',{bubbles:true}));
 const remote=await s.application.editCharacter({characterId:id,expectedCharacterRevision:0,expectedCampaignChecksum:s.snapshot.checksum,patch:{name:'Otro cliente'}});listeners.forEach(l=>l(remote));
 await vi.waitFor(()=>expect(native.querySelector('[data-ie-status]')!.textContent).toContain('otro cliente'));
 expect(native.querySelector('[name="group"]')).toBe(group);expect(group.value).toBe('Mi borrador');
 document.querySelector<HTMLButtonElement>('[data-next-close-workspace]')!.click();await Promise.resolve();expect(document.querySelector<HTMLDialogElement>('.next-workspace-dialog')!.open).toBe(true);
 native.querySelector<HTMLButtonElement>('[data-ie-reload]')!.click();await vi.waitFor(()=>expect((native.querySelector('[name="group"]') as HTMLInputElement).value).toBe('backpack'));await s.close();
 expect((await s.current()).inventory[0]!.name).toBe('Bastón real');
});

it('creates a personal item in the new editor and retains invalid dice until corrected',async()=>{
 const s=await fixture();s.navigate('equipment');const native=await s.open('inventory');native.querySelector<HTMLButtonElement>('[data-ie-new]')!.click();await vi.waitFor(()=>expect(native.querySelector('[name="name"]')).toBeTruthy());
 const set=(name:string,value:string)=>{const input=native.querySelector<HTMLInputElement>(`[name="${name}"]`)!;input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));};
 set('name','Daga personal');set('damage','dados inválidos');native.querySelector('[data-ie-profile]')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
 await vi.waitFor(()=>expect(native.querySelector('[data-ie-status]')!.textContent).toContain('dados'));expect((await s.current()).inventory).toHaveLength(1);expect((native.querySelector('[name="name"]') as HTMLInputElement).value).toBe('Daga personal');
 set('damage','1d4');native.querySelector('[data-ie-profile]')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));await vi.waitFor(async()=>expect((await s.current()).inventory).toHaveLength(2));expect((await s.current()).inventory[1]!.weapon!.damageExpression).toBe('1d4');await s.close();
});

it('shares item capability resolution between Equipment and Actions and waits for native results before spending',async()=>{
 let result!:Parameters<NonNullable<BrowserAppRuntime['subscribeDiceResults']>>[0];const roll=vi.fn(async(_request:unknown)=>({kind:'submitted' as const,totals:[],summary:'En bandeja'}));
 const s=await fixture(c=>{const item=c.inventory[0]!;item.quantity=1;item.equipped=true;item.charges={current:2,maximum:2,reset:'dawn'};item.features=[{id:'beam',order:0,kind:'action',name:'Rayo del bastón',description:'Regla de la capacidad',active:false,toggleable:false,showInActions:true,chargeCost:1,uses:null,rolls:[{label:'Ataque',expression:'1d20',mode:'normal'},{label:'Daño',expression:'1d6',mode:'normal'}],bonuses:[]}];},{diceRoller:{roll},subscribeDiceResults:l=>{result=l;return()=>{};}});
 s.navigate('equipment');s.root.querySelector<HTMLButtonElement>('[data-next-item-operation="feature"]')!.click();await vi.waitFor(()=>expect(roll).toHaveBeenCalledTimes(1));expect((await s.current()).inventory[0]!.charges!.current).toBe(2);await vi.waitFor(()=>expect(s.root.querySelector('[data-next-item-status]')).toBeTruthy());
 expect(await s.view.savePendingChanges()).toBe(false);
 result({correlationId:(roll.mock.calls[0]![0] as {correlationId:string}).correlationId,total:15} as never);await vi.waitFor(()=>expect(s.root.querySelector('[data-next-item-operation="next"]')).toBeTruthy());s.navigate('actions');expect(s.root.textContent).toContain('Rayo del bastón');s.root.querySelector<HTMLButtonElement>('[data-next-item-operation="next"]')!.click();await vi.waitFor(()=>expect(roll).toHaveBeenCalledTimes(2));result({correlationId:(roll.mock.calls[1]![0] as {correlationId:string}).correlationId,total:4} as never);await vi.waitFor(async()=>expect((await s.current()).inventory[0]!.charges!.current).toBe(1));expect(await s.view.savePendingChanges()).toBe(true);
});

it('keeps an unidentified item censored in the new editor and reveals no source fields or hidden counters',async()=>{
 const s=await fixture(c=>{const item=c.inventory[0]!;item.name='Armadura secreta';item.identification={identified:false,name:'Alias viejo',appearance:'Grabados antiguos'};item.charges={current:2,maximum:5,reset:'dawn'};item.description='Poder oculto';});s.navigate('equipment');const native=await s.open('inventory:'+itemId);
 expect(native.querySelector('[data-next-equipment-editor]')!.textContent).toContain('A******* *******');expect(native.innerHTML).not.toMatch(/Armadura secreta|Alias viejo|Poder oculto|2\/5/);expect(native.querySelector('[name="name"],[name="damage"],[name="chargesCurrent"],[name="personalNotes"]')).toBeNull();
 expect(document.querySelector('dialog')!.querySelector('h2')!.textContent).not.toContain('Armadura secreta');await s.close();expect((await s.current()).inventory[0]!.name).toBe('Armadura secreta');
});


it('expands More below the section buttons without replacing the active search and collapses after selecting a section',async()=>{
  const s=await fixture();s.navigate('spells');
  const query=s.root.querySelector<HTMLInputElement>('[data-next-spell-query]')!;
  query.value='consulta';query.dispatchEvent(new Event('input',{bubbles:true}));query.focus();
  const content=s.root.querySelector('.next-content');
  s.navigate('more');
  expect(s.root.querySelector('[data-next-more]')!.getAttribute('aria-expanded')).toBe('true');
  expect(s.root.querySelector<HTMLElement>('[data-next-secondary]')!.hidden).toBe(false);
  expect(s.root.querySelector('.next-content')).toBe(content);expect(s.root.querySelector('[data-next-spell-query]')).toBe(query);
  expect(document.activeElement).toBe(query);
  s.root.querySelector<HTMLButtonElement>('[data-next-page="traits"]')!.click();
  expect(s.root.querySelector<HTMLElement>('[data-next-secondary]')!.hidden).toBe(true);
  expect(s.root.querySelector('.next-content .nt-traits')).toBeTruthy();expect(s.root.querySelector('[data-next-page-back]')).toBeNull();
  s.navigate('more');s.root.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
  expect(s.root.querySelector('[data-next-more]')!.getAttribute('aria-expanded')).toBe('false');
  s.navigate('spells');expect(s.root.querySelector<HTMLInputElement>('[data-next-spell-query]')!.value).toBe('consulta');
});

it('uses the main content region for every shared secondary page and keeps its unsaved fields while navigating',async()=>{
  const s=await fixture();
  for(const [code,tab] of [['extras','extras'],['interactions','interactions'],['lore','lore'],['edit','summary'],['edit-notes','notes']]){
    s.navigate('more');s.root.querySelector<HTMLButtonElement>(`[data-next-page="${code}"]`)!.click();
    await vi.waitFor(()=>expect(s.root.querySelector('[data-next-section-host]')?.firstElementChild?.shadowRoot?.querySelector('[data-active-sheet-tab]')).toBeTruthy(),{timeout:10000});
    const native=s.root.querySelector('[data-next-section-host]')!.firstElementChild!.shadowRoot!;
    expect(native.host.closest('.next-content')).toBeTruthy();
    expect(native.querySelector('[data-active-sheet-tab]')!.getAttribute('data-active-sheet-tab')).toBe(tab);
    expect(native.querySelector('[data-character-panel-tab],.np-management')).toBeNull();
    expect(document.querySelector('.next-workspace-dialog[open]')).toBeNull();
    expect(s.root.querySelector<HTMLElement>('[data-next-secondary]')!.hidden).toBe(true);
  }
  const native=s.root.querySelector('[data-next-section-host]')!.firstElementChild!.shadowRoot!;
  const title=native.querySelector<HTMLInputElement>('[data-note-group] [data-group-field="title"]')!;
  title.value='Borrador sin guardar';title.dispatchEvent(new Event('input',{bubbles:true}));
  s.navigate('equipment');s.navigate('more');const restored=await s.open('edit-notes');
  expect(restored).toBe(native);expect(restored.querySelector('[data-group-field="title"]')).toBe(title);expect(title.value).toBe('Borrador sin guardar');
  expect((await s.current()).notes).toHaveLength(0);
});


it('preserves a secondary-page draft during a campaign notification and refreshes clean cached pages',async()=>{
  const listeners:Parameters<NonNullable<BrowserAppRuntime['subscribeCampaignChanges']>>[0][]=[];
  const s=await fixture(()=>{},{subscribeCampaignChanges:listener=>{listeners.push(listener);return()=>{listeners.splice(listeners.indexOf(listener),1);};}});
  s.navigate('more');const native=await s.open('edit-notes');
  const title=native.querySelector<HTMLInputElement>('[data-note-group] [data-group-field="title"]')!;
  title.value='No perder este borrador';title.dispatchEvent(new Event('input',{bubbles:true}));
  let saved=(await s.repository.load())!;
  const changed=await s.application.applyCharacterResource({characterId:id,expectedCharacterRevision:saved.campaign.characters[id]!.revision,expectedCampaignChecksum:saved.checksum,action:{kind:'damage',amount:2}});
  listeners.slice().forEach(listener=>listener(changed.snapshot));
  await vi.waitFor(()=>expect(native.host.isConnected).toBe(true));
  expect(native.querySelector('[data-group-field="title"]')).toBe(title);expect(title.value).toBe('No perder este borrador');
  title.value='';title.dispatchEvent(new Event('input',{bubbles:true}));
  s.navigate('more');s.root.querySelector<HTMLButtonElement>('[data-next-page="edit"]')!.click();
  await vi.waitFor(()=>expect(s.root.querySelector('[data-next-section-host]')?.firstElementChild?.shadowRoot?.querySelector('#character-form')).toBeTruthy());
  const editor=s.root.querySelector('[data-next-section-host]')!.firstElementChild!.shadowRoot!;
  saved=(await s.repository.load())!;
  const renamed=await s.application.editCharacter({characterId:id,expectedCharacterRevision:saved.campaign.characters[id]!.revision,expectedCampaignChecksum:saved.checksum,patch:{name:'Lira actualizada'}});
  listeners.slice().forEach(listener=>listener(renamed));
  await vi.waitFor(()=>expect(editor.querySelector<HTMLInputElement>('[name="name"]')!.value).toBe('Lira actualizada'));
  const name=editor.querySelector<HTMLInputElement>('[name="name"]')!;name.value='Lira desde la sección';name.dispatchEvent(new Event('input',{bubbles:true}));
  editor.querySelector('#character-form')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
  await vi.waitFor(()=>expect(s.root.querySelector<HTMLSelectElement>('#character-title-select')!.selectedOptions[0]!.textContent).toContain('Lira desde la sección'));

});
