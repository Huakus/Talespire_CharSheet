import {unidentifiedItemName} from '../../src/domain/equipment/equipment-identification';
// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextApp } from "../../src/ui/next/next-app";
import { mountChatGPTConnection } from "../../src/ui/chatgpt-connection";
import type { CampaignSnapshot } from "../../src/application/ports/campaign-repository";
import { CampaignApplication } from "../../src/application/campaign/campaign-application";
import { InMemoryCampaignRepository } from "../../src/infrastructure/persistence/in-memory-campaign-repository";
import { createCharacter } from "../../src/domain/character/create-character";
import { CampaignV2Schema } from "../../src/domain/character/character-v2";
import { normalizeEquipmentDefinition } from "../../src/domain/equipment/equipment-catalog";
import { EncounterSchema } from "../../src/domain/encounter/encounter-model";
import type { CharacterActionV2 } from "../../src/domain/character/character-action-model";
import { normalizeSpellDefinition } from "../../src/domain/spells/spell-catalog";
import { characterSpells, defaultSpellFilters } from "../../src/ui/next/next-spells";

const characterId = "chr_11111111111111111111111111111111";
const campaignId = "cmp_22222222222222222222222222222222";
const stamp = "2026-11-03T12:00:00.000Z";
const apps: NextApp[] = [];
beforeEach(() => { document.body.replaceChildren(); localStorage.clear(); });
afterEach(() => { for (const app of apps.splice(0)) app.stop(); document.body.replaceChildren(); localStorage.clear(); });

it.each([
  ['strength','FUE'], ['dexterity','DES'], ['constitution','CON'],
  ['intelligence','INT'], ['wisdom','SAB'], ['charisma','CAR'],
])('identifies the target saving throw for %s before its DC', (ability, short) => {
  const character=createCharacter(characterId,'Conjurador',stamp);
  character.abilities.intelligence=16;character.spellcasting.ability='intelligence';
  character.spellcasting.spells=[{
    id:'spl_11111111111111111111111111111111',order:0,name:'Efecto con salvación',level:1,prepared:true,casting:null,
    definition:normalizeSpellDefinition({name:'Efecto con salvación',level:1,attackType:'save',saveAbility:ability}),
    effect:{active:false,description:''},
  }];
  const root=document.createElement('div');
  root.innerHTML=characterSpells(character,defaultSpellFilters());
  const indicator=root.querySelector('.na-fact.na-attack')!;
  expect(indicator.textContent).toBe(`${short} 13`);
  expect(indicator.firstElementChild?.getAttribute('data-next-icon')).toBe('shield-check');
  expect(indicator.getAttribute('aria-label')).toContain('CD 13');
  expect(indicator.getAttribute('data-next-tip')).toContain('Salvación de ');
});

function checkFacetValues(root:HTMLElement,scope:string,id:string,values:string[]|null) {
  const toggle=root.querySelector<HTMLButtonElement>(`[data-next-list="${scope}"][data-filter-command="toggle"]`)!;
  if(toggle.getAttribute('aria-expanded')==='false')toggle.click();
  const chip=root.querySelector<HTMLButtonElement>(`.nf-chip[data-next-list="${scope}"][data-filter-id="${id}"]`)!;
  if(chip.getAttribute('aria-expanded')!=='true')chip.click();
  const all=()=>root.querySelector<HTMLInputElement>(`input[data-next-list="${scope}"][data-filter-id="${id}"][data-filter-command="check-all"]`)!;
  if(!all().checked||all().indeterminate)all().click();
  if(values===null)return;
  all().click();
  for(const value of values){
    const input=root.querySelector<HTMLInputElement>(`input[data-next-list="${scope}"][data-filter-id="${id}"][data-filter-command="check"][value="${value}"]`)!;
    expect(input,`${scope}:${id}:${value}`).toBeTruthy();input.click();
  }
}
function selectFacet(root:HTMLElement,scope:string,id:string,value:string){checkFacetValues(root,scope,id,value==='all'?null:[value]);}
const facetInput=(root:HTMLElement,scope:string,id:string,value:string)=>root.querySelector<HTMLInputElement>(`input[data-next-list="${scope}"][data-filter-id="${id}"][data-filter-command="${value==='all'?'check-all':'check'}"]${value==='all'?'':`[value="${value}"]`}`)!;
const facetOption=(root:HTMLElement,scope:string,id:string,value:string)=>{
  const toggle=root.querySelector<HTMLButtonElement>(`[data-next-list="${scope}"][data-filter-command="toggle"]`)!;
  if(toggle.getAttribute('aria-expanded')==='false')toggle.click();
  const chip=root.querySelector<HTMLButtonElement>(`.nf-chip[data-next-list="${scope}"][data-filter-id="${id}"]`)!;
  if(chip.getAttribute('aria-expanded')!=='true')chip.click();
  return facetInput(root,scope,id,value).closest('label')!;
};
function filterCommand(root:HTMLElement, scope:string, command:string, id='') {
  if(id&&['up','down','direction'].includes(command)){const chip=root.querySelector<HTMLButtonElement>(`.nf-chip[data-next-list="${scope}"][data-filter-id="${id}"]`)!;if(chip.getAttribute('aria-expanded')!=='true')chip.click();}
  const button=root.querySelector<HTMLButtonElement>(`button[data-next-list="${scope}"][data-filter-command="${command}"][data-filter-id="${id}"]`)!;
  expect(button.disabled).toBe(false);button.click();
}

function dragCriterion(root:HTMLElement,scope:string,id:string,targetId:string,after=false) {
  const source=root.querySelector<HTMLElement>(`.nf-chip[data-next-list="${scope}"][data-filter-id="${id}"]`)!;
  const target=root.querySelector<HTMLElement>(`.nf-chip[data-next-list="${scope}"][data-filter-id="${targetId}"]`)!;
  vi.spyOn(target,'getBoundingClientRect').mockReturnValue(new DOMRect(0,0,100,26));
  for(const [type,element] of [['dragstart',source],['dragover',target],['drop',target]] as const){const event=new Event(type,{bubbles:true,cancelable:true});Object.assign(event,{clientX:after?95:5,clientY:5});element.dispatchEvent(event);}
}

async function fixture() {
  const character = createCharacter(characterId, "<Lira>", stamp);
  character.spellcasting.spells = [{ id: "spl_55555555555555555555555555555555", order: 0,
    name: "Truco de prueba", level: 0, prepared: false, definition: null, casting: null, effect: { active: false, description: "" } }];
  character.inventory = [{ ...normalizeEquipmentDefinition({ name: "Nombre secreto", description: "Poder secreto" }),
    id: "inv_33333333333333333333333333333333", order: 0, group: "backpack", equipped: false,
    identification: { identified: false, name: "Piedra opaca", appearance: "Una piedra sin brillo" } }];
  const repository = new InMemoryCampaignRepository();
  const snapshot = await repository.save(CampaignV2Schema.parse({ schemaVersion: 2, id: campaignId, revision: 0,
    characters: { [characterId]: character }, metadata: { createdAt: stamp, updatedAt: stamp } }), { kind: "empty" });
  const save = vi.spyOn(repository, "save");
  const root = document.createElement("div");
  document.body.append(root);
  return { root, repository, snapshot, save, application: new CampaignApplication(repository) };
}

describe("read-only next interface", () => {
  it.each(['player','gm'] as const)('lets a %s create shared campaign notes without a character',async role=>{
    const {root,snapshot,save}=await fixture();snapshot.campaign.characters={};save.mockClear();
    const notes:{id:string;campaignId:string;title:string;content:string;revision:number;createdAt:string;updatedAt:string}[]=[];
    const write=vi.fn(async(id:string,draft:{title:string;content:string})=>{const note={...draft,id,campaignId:'11111111-1111-4111-8111-111111111111',revision:1,createdAt:stamp,updatedAt:stamp};notes.push(note);return note;});
    const app=new NextApp(root,{role,loadCampaign:async()=>snapshot,playerNotes:{list:async()=>({notes,hasMore:false}),get:async id=>notes.find(n=>n.id===id)??null,save:write}});apps.push(app);await app.start();
    root.querySelector<HTMLButtonElement>('[data-next-section="notes"]')!.click();await vi.waitFor(()=>expect(root.querySelector('[data-cpn-new]')).toBeTruthy());
    root.querySelector<HTMLButtonElement>('[data-cpn-new]')!.click();await vi.waitFor(()=>expect(root.querySelector('[data-cpn-form]')).toBeTruthy());
    for(const [name,value] of [['title','Diario compartido'],['content','Acuerdos de la sesión']]){const field=root.querySelector<HTMLInputElement>(`[name="${name}"]`)!;field.value=value!;field.dispatchEvent(new Event('input',{bubbles:true}));}
    root.querySelector('form')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));await vi.waitFor(()=>expect(write).toHaveBeenCalledTimes(1));
    expect(notes[0]!.title).toBe('Diario compartido');expect(save).not.toHaveBeenCalled();
  });
  it.each(['spells','actions','equipment'] as const)('combines multiple checked %s options, handles Todos/none and preserves checks, focus and menu scroll on receipt',async scope=>{
    const {root,snapshot,save}=await fixture(),c=snapshot.campaign.characters[characterId]!;
    const spell=c.spellcasting.spells[0]!;
    c.spellcasting.spells=[0,1,2].map((level,index)=>({...spell,id:`spl_${String(index+6).repeat(32)}`,name:['A','B','C'][index]!,level}));
    c.actions=['Acción','Reacción','Adicional'].map((activation,index)=>({id:`act_${String(index+6).repeat(32)}`,order:index,name:['A','B','C'][index]!,activation,categories:index===0?['attack','action']:index===1?['reaction']:['bonus-action'],reach:'',ability:null,proficient:false,attackBonus:0,damageExpression:'',damageBonus:0,damageType:'',weaponType:'',properties:'',description:'',inventoryItemId:null,rollMode:'normal'}));
    c.inventory=['weapon','armor','potion'].map((category,index)=>({...normalizeEquipmentDefinition({name:['A','B','C'][index]!,category}),id:`inv_${String(index+6).repeat(32)}`,order:index,group:'backpack',equipped:false}));
    const before=JSON.stringify(snapshot);let receive!:(snapshot?:CampaignSnapshot)=>void;
    const app=new NextApp(root,{role:'player',loadCampaign:async()=>snapshot,subscribeChanges:listener=>{receive=listener;return()=>{};}});apps.push(app);await app.start();
    root.querySelector<HTMLButtonElement>(`[data-next-section="${scope==='equipment'?'equipment':'turn'}"]`)!.click();
    const id=scope==='spells'?'level':scope==='actions'?'activation':'kind';
    const keys=scope==='spells'?['0','1','2']:scope==='actions'?['accion','reaccion','adicional']:['weapon','armor','consumable'];
    const card=scope==='spells'?'.nc-card':scope==='actions'?'.na-action-card':'.ne-card';
    const names=()=>[...root.querySelectorAll(`${card} .na-name strong`)].map(node=>node.textContent).sort();
    checkFacetValues(root,scope,id,keys.slice(0,2));
    expect(names()).toEqual(['A','B']);
    expect(facetInput(root,scope,id,'all').checked).toBe(false);expect(facetInput(root,scope,id,'all').indeterminate).toBe(true);
    expect(facetInput(root,scope,id,'all').getAttribute('aria-checked')).toBe('mixed');
    expect(root.querySelector(`.nf-chip[data-next-list="${scope}"][data-filter-id="${id}"] .nf-chip-value`)!.textContent).toBe('2 opciones');
    facetInput(root,scope,id,'all').click();expect(names()).toEqual(['A','B','C']);
    for(const input of root.querySelectorAll<HTMLInputElement>(`#filters-${scope} input[data-filter-id="${id}"][data-filter-command="check"]`))expect(input.checked).toBe(true);
    expect(facetInput(root,scope,id,'all').indeterminate).toBe(false);
    facetInput(root,scope,id,'all').click();expect(names()).toEqual([]);
    expect(root.querySelector(`.nf-chip[data-next-list="${scope}"][data-filter-id="${id}"] .nf-chip-value`)!.textContent).toBe('Ninguno');
    facetInput(root,scope,id,keys[0]!).click();facetInput(root,scope,id,keys[1]!).click();
    const editor=root.querySelector<HTMLElement>(`#filters-${scope} .nf-editor:not([hidden])`)!;editor.scrollTop=80;
    facetInput(root,scope,id,keys[2]!).click();
    expect(root.querySelector<HTMLElement>(`#filters-${scope} .nf-editor:not([hidden])`)!.scrollTop).toBe(80);
    facetInput(root,scope,id,keys[2]!).click();
    const updated=structuredClone(snapshot),next=updated.campaign.characters[characterId]!;
    if(scope==='spells')next.spellcasting.spells.push({...next.spellcasting.spells[2]!,id:`spl_${'9'.repeat(32)}`,name:'D',level:3});
    else if(scope==='actions')next.actions.push({...next.actions[2]!,id:`act_${'9'.repeat(32)}`,name:'D',activation:'1 minuto'});
    else next.inventory.push({...next.inventory[2]!,id:`inv_${'9'.repeat(32)}`,name:'D',category:'magic',consumable:false});
    receive(updated);
    expect(names()).toEqual(['A','B']);expect(facetInput(root,scope,id,keys[0]!).checked).toBe(true);expect(facetInput(root,scope,id,keys[1]!).checked).toBe(true);
    expect(document.activeElement).toBe(facetInput(root,scope,id,keys[2]!));
    expect(root.querySelector<HTMLElement>(`#filters-${scope} .nf-editor:not([hidden])`)!.scrollTop).toBe(80);
    facetInput(root,scope,id,'all').click();expect(names()).toEqual(['A','B','C','D']);
    expect(save).not.toHaveBeenCalled();expect(JSON.stringify(snapshot)).toBe(before);
  });

  it('shows compact chips with only one editor on click, dismisses outside and keeps selections when navigating',async()=>{
    const {root,snapshot,save}=await fixture(),character=snapshot.campaign.characters[characterId]!;
    character.inventory.push({...character.inventory[0]!,id:`inv_${'9'.repeat(32)}`,name:'Objeto identificado',identification:{identified:true,name:'',appearance:''}});
    const app=new NextApp(root,{role:'player',loadCampaign:async()=>snapshot});apps.push(app);await app.start();
    root.querySelector<HTMLButtonElement>('[data-next-section="equipment"]')!.click();filterCommand(root,'equipment','toggle');
    const panel=()=>root.querySelector<HTMLElement>('#filters-equipment')!;
    expect(panel().querySelectorAll('.nf-chip').length).toBeGreaterThan(1);
    expect(panel().querySelector('.nf-criteria select,.nf-criteria .nf-controls')).toBeNull();
    expect(panel().querySelector('.nf-editor:not([hidden])')).toBeNull();
    filterCommand(root,'equipment','edit','identified');
    expect(panel().querySelectorAll('.nf-editor:not([hidden])')).toHaveLength(1);
    expect(document.activeElement?.getAttribute('data-filter-id')).toBe('identified');
    selectFacet(root,'equipment','identified','false');
    expect(panel().querySelector('.nf-chip[data-filter-id="identified"] .nf-chip-value')!.textContent).toBe('Sin identificar');
    filterCommand(root,'equipment','edit','weight');
    expect(panel().querySelectorAll('.nf-editor:not([hidden])')).toHaveLength(1);
    expect(document.activeElement?.getAttribute('data-filter-id')).toBe('weight');
    document.body.click();expect(panel().querySelector('.nf-editor:not([hidden])')).toBeNull();
    filterCommand(root,'equipment','edit','identified');
    expect(panel().querySelector<HTMLInputElement>('input[data-filter-id="identified"][data-filter-command="check"][value="false"]')!.checked).toBe(true);
    root.querySelector<HTMLButtonElement>('[data-next-section="turn"]')!.click();
    expect(root.querySelector('.na-actions')).toBeTruthy();
    root.querySelector<HTMLButtonElement>('[data-next-section="equipment"]')!.click();
    expect(panel().querySelector('.nf-editor:not([hidden])')).toBeNull();
    filterCommand(root,'equipment','edit','identified');
    expect(panel().querySelector<HTMLInputElement>('input[data-filter-id="identified"][data-filter-command="check"][value="false"]')!.checked).toBe(true);
    expect(save).not.toHaveBeenCalled();
  });

  it('folds filters, applies combined spell facets and preserves priority, direction, focus and availability on live updates without writes', async () => {
    const {root,snapshot,save}=await fixture(),c=snapshot.campaign.characters[characterId]!;
    const base=c.spellcasting.spells[0]!;
    const definition=normalizeSpellDefinition({name:'Prueba',level:1,castingTime:'Acción',duration:'1 minuto',school:'Evocación',attackType:'attack',damageExpression:'1d6',damageType:'force'});
    c.spellcasting.spells=[
      {...base,name:'Zeta',level:1,prepared:true,definition:{...definition,castingTime:'Reacción',damageExpression:''}},
      {...base,id:'spl_66666666666666666666666666666666',name:'Ámbar',level:1,prepared:true,definition:{...definition,castingTime:'Reacción',concentration:true}},
      {...base,id:'spl_77777777777777777777777777777777',name:'Beta',level:1,prepared:true,definition},
      {...base,id:'spl_88888888888888888888888888888888',name:'Alba',level:1,prepared:true,definition},
      {...base,id:'spl_99999999999999999999999999999999',name:'Curación',level:1,definition:{...definition,damageType:'healing'}},
    ];
    c.spellcasting.slots['1']={maximum:1,used:0};
    const before=JSON.stringify(snapshot);let receive!:(snapshot?:CampaignSnapshot)=>void;
    const app=new NextApp(root,{role:'player',loadCampaign:async()=>snapshot,subscribeChanges:listener=>{receive=listener;return()=>{};}});
    apps.push(app);await app.start();root.querySelector<HTMLButtonElement>('[data-next-section="turn"]')!.click();
    expect(root.querySelector<HTMLElement>('#filters-spells')!.hidden).toBe(true);
    expect(root.querySelector('[data-next-list="spells"][data-filter-command="toggle"]')!.getAttribute('aria-expanded')).toBe('false');
    selectFacet(root,'spells','availability','true'); // excludes the unprepared healing spell
    const names=()=>[...root.querySelectorAll('.nc-card .na-name strong')].map(node=>node.textContent);
    expect(names()).toEqual(['Alba','Beta','Zeta','Ámbar']);
    dragCriterion(root,'spells','damage','castingTime');
    expect(names()).toEqual(['Zeta','Alba','Beta','Ámbar']);
    filterCommand(root,'spells','direction','castingTime');
    expect(names()).toEqual(['Zeta','Ámbar','Alba','Beta']);
    filterCommand(root,'spells','direction','damage');
    expect(names()).toEqual(['Ámbar','Alba','Beta','Zeta']);
    expect(root.querySelector('.nc-card .na-damage [data-next-icon="swords"]')).toBeTruthy();
    selectFacet(root,'spells','damage','true');selectFacet(root,'spells','concentration','false');
    selectFacet(root,'spells','requiresPreparation','true');
    expect(names()).toEqual(['Alba','Beta']);
    filterCommand(root,'spells','edit','availability');
    const selected=root.querySelector<HTMLInputElement>('input[data-next-list="spells"][data-filter-id="availability"][data-filter-command="check-all"]')!;selected.focus();
    const updated=structuredClone(snapshot);updated.campaign.characters[characterId]!.spellcasting.slots['1']!.used=1;
    receive(updated);
    expect(names()).toEqual([]);
    expect(root.querySelector<HTMLElement>('#filters-spells')!.hidden).toBe(false);
    expect(document.activeElement?.getAttribute('data-filter-id')).toBe('availability');
    expect(root.querySelector('#filters-spells .nf-criteria')!.children[1]!.getAttribute('data-filter-row')).toBe('damage');
    expect(root.querySelector('.nf-chip[data-next-list="spells"][data-filter-id="damage"]')!.getAttribute('aria-label')).toContain('descendente');
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
    expect(root.querySelector<HTMLElement>('#filters-spells')!.hidden).toBe(false);
    expect(document.activeElement?.getAttribute('data-filter-id')).toBe('availability');
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
    expect(root.querySelector<HTMLElement>('#filters-spells')!.hidden).toBe(true);
    expect(document.activeElement?.getAttribute('data-filter-command')).toBe('toggle');
    filterCommand(root,'spells','toggle');filterCommand(root,'spells','clear');
    expect(names()).toHaveLength(5);
    expect(save).not.toHaveBeenCalled();expect(JSON.stringify(snapshot)).toBe(before);
  });

  it('keeps action and equipment filter priorities independent across navigation and never exposes private facets', async () => {
    const {root,snapshot,save}=await fixture();
    const c=snapshot.campaign.characters[characterId]!,hidden=c.inventory[0]!;
    Object.assign(hidden,{category:'Categoría secreta',properties:['Propiedad secreta'],charges:{current:99,maximum:99,reset:'Secreto'},group:'Grupo secreto'});
    const before=JSON.stringify(snapshot),app=new NextApp(root,{role:'player',loadCampaign:async()=>snapshot});apps.push(app);await app.start();
    root.querySelector<HTMLButtonElement>('[data-next-section="turn"]')!.click();
    expect(root.querySelector<HTMLElement>('#filters-actions')!.hidden).toBe(true);
    filterCommand(root,'actions','toggle');filterCommand(root,'actions','down','category');
    filterCommand(root,'actions','direction','activation');
    root.querySelector<HTMLButtonElement>('[data-next-section="equipment"]')!.click();
    expect(root.querySelector<HTMLElement>('#filters-equipment')!.hidden).toBe(true);
    filterCommand(root,'equipment','toggle');filterCommand(root,'equipment','down','kind');
    expect(root.querySelector('#filters-equipment .nf-criteria')!.firstElementChild!.getAttribute('data-filter-row')).toBe('category');
    expect(root.querySelector('#filters-equipment')!.textContent).not.toMatch(/Categoría secreta|Propiedad secreta|Grupo secreto|99/);
    selectFacet(root,'equipment','identified','false');
    expect(root.querySelectorAll('.ne-card')).toHaveLength(1);
    root.querySelector<HTMLButtonElement>('[data-next-section="turn"]')!.click();
    expect(root.querySelector<HTMLElement>('#filters-actions')!.hidden).toBe(false);
    expect(root.querySelector('#filters-actions .nf-criteria')!.firstElementChild!.getAttribute('data-filter-row')).toBe('activation');
    expect(root.querySelector('.nf-chip[data-next-list="actions"][data-filter-id="activation"]')!.getAttribute('aria-label')).toContain('descendente');
    expect(save).not.toHaveBeenCalled();expect(JSON.stringify(snapshot)).toBe(before);
  });
  it('filters public equipment, shows carried weight and charges, and preserves live reading without campaign writes', async () => {
    const {root,snapshot,save}=await fixture();
    const c=snapshot.campaign.characters[characterId]!;
    c.abilities.strength=1;c.currency={copper:7,silver:2,electrum:0,gold:3,platinum:0};
    const hidden=c.inventory[0]!;
    Object.assign(hidden,{category:'magic',equipped:true,attuned:true,requiresAttunement:true,unitWeight:1,charges:{current:99,maximum:99,reset:'Secreto'},properties:['Propiedad secreta'],effect:{active:true,description:'Efecto secreto'}});
    const known={...hidden,identification:{identified:true,name:'',appearance:''},description:'Descripción pública',category:'weapon',equipped:true,attuned:false,requiresAttunement:false,charges:null,properties:[],effect:{active:false,description:''}};
    c.inventory.push(
      {...known,id:'inv_66666666666666666666666666666666',name:'<Bastón>',order:1,quantity:2,unitWeight:4},
      {...known,id:'inv_77777777777777777777777777777777',name:'Anillo de ecos',order:2,category:'magic',quantity:1,unitWeight:.1,requiresAttunement:true,charges:{current:1,maximum:3,reset:'Descanso largo'}},
      {...known,id:'inv_88888888888888888888888888888888',name:'Poción',order:3,category:'potion',quantity:2,unitWeight:.5,equipped:false,consumable:true},
      {...known,id:'inv_99999999999999999999999999999999',name:'Armadura',order:4,category:'armor',quantity:1,unitWeight:10,equipped:false},
      {...known,id:'inv_aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',name:'Objeto agotado',order:5,quantity:0,unitWeight:999},
    );
    const before=JSON.stringify(snapshot);
    let receive!:(snapshot?:CampaignSnapshot)=>void;
    const app=new NextApp(root,{role:'player',loadCampaign:async()=>snapshot,subscribeChanges:listener=>{receive=listener;return()=>{};}});
    apps.push(app);await app.start();root.querySelector<HTMLButtonElement>('[data-next-section="equipment"]')!.click();
    const section=()=>root.querySelector<HTMLElement>('.ne-equipment')!;
    const choose=(kind:string)=>selectFacet(root,'equipment','kind',kind);
    const search=(value:string)=>{const input=section().querySelector<HTMLInputElement>('[data-next-equipment-query]')!;input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));};
    expect(section().querySelectorAll('.ne-card')).toHaveLength(5);
    expect(section().innerHTML).not.toMatch(/Nombre secreto|Poder secreto|Propiedad secreta|Efecto secreto|Objeto agotado/);
    const unknown=section().querySelector('[data-equipment-kind="unknown"]')!;
    expect(unknown.textContent).toContain(unidentifiedItemName('Nombre secreto'));
    expect(unknown.querySelector('.ne-charges,.ne-tag.equipped,.ne-tag.attuned')).toBeNull();
    expect(facetOption(root,'equipment','kind','magic').textContent).toBe('Mágico 1 (1)');
    expect(facetOption(root,'equipment','equipped','true').textContent).toBe('Equipado 2 (2)');
    const meter=section().querySelector('[role="meter"]')!;
    expect(meter.getAttribute('aria-valuetext')).toBe('20,1 de 15 lb · Sobrecarga');
    expect(meter.getAttribute('aria-valuenow')).toBe('15');
    expect(section().querySelector('.ne-weight.overloaded')).toBeTruthy();
    expect(section().querySelector('.ne-wallet [aria-label="Oro: 3"]')).toBeTruthy();
    choose('weapon');
    expect(section().querySelectorAll('.ne-card')).toHaveLength(1);
    expect(facetOption(root,'equipment','equipped','true').textContent).toBe('Equipado 1 (2)');
    expect(facetOption(root,'equipment','equipped','false').textContent).toBe('Guardado 0 (2)');
    expect(section().querySelector('.ne-quantity')!.textContent).toBe('×2');
    expect(section().querySelector('.ne-name-line strong')!.textContent).toBe('<Bastón>');
    expect(section().querySelector('bastón')).toBeNull();
    choose('magic');
    expect(section().querySelector('.ne-tag.pending')!.textContent).toBe('Sin sintonizar');
    expect(section().querySelector('[role="progressbar"]')!.getAttribute('aria-valuenow')).toBe('1');
    const details=section().querySelector<HTMLDetailsElement>('details')!;details.open=true;details.querySelector<HTMLElement>('summary')!.focus();
    const updated=structuredClone(snapshot),ring=updated.campaign.characters[characterId]!.inventory[2]!;
    ring.attuned=true;ring.charges!.current=0;ring.description='Regla recibida';
    receive(updated);
    expect(section().querySelector<HTMLDetailsElement>('details')!.open).toBe(true);
    expect(section().querySelector('.na-description')!.textContent).toContain('Regla recibida');
    expect(section().querySelector('.ne-tag.attuned')).toBeTruthy();
    expect(section().querySelector('.ne-charges.exhausted')).toBeTruthy();
    expect(document.activeElement).toBe(section().querySelector('summary'));
    search('anillo');
    const query=section().querySelector<HTMLInputElement>('[data-next-equipment-query]')!;query.setSelectionRange(3,3);receive(updated);
    expect(document.activeElement).toBe(section().querySelector('[data-next-equipment-query]'));
    expect(section().querySelector<HTMLInputElement>('[data-next-equipment-query]')!.selectionStart).toBe(3);
    search('Nombre secreto');expect(section().querySelectorAll('.ne-card')).toHaveLength(0);
    section().querySelector<HTMLButtonElement>('[data-next-equipment-reset]')!.click();
    search('pocion');expect(section().querySelector('.na-name')!.textContent).toContain('Poción');
    const empty=structuredClone(updated);empty.campaign.characters[characterId]!.inventory=[];receive(empty);
    expect(section().querySelectorAll('.ne-card')).toHaveLength(0);
    expect(section().querySelector('.na-empty')!.textContent).toBe('No hay objetos en el inventario.');
    expect(section().querySelector('[data-next-play],form')).toBeNull();
    expect(save).not.toHaveBeenCalled();expect(JSON.stringify(snapshot)).toBe(before);
  });

  it('shows projected spell facts and slots, filters locally and preserves reading state without revealing unidentified spells', async () => {
    const {root,snapshot,save}=await fixture();
    const c=snapshot.campaign.characters[characterId]!;
    c.identity.level=5;c.abilities.intelligence=16;c.spellcasting.ability='intelligence';
    const base=c.spellcasting.spells[0]!;
    const ray={...base,id:'spl_66666666666666666666666666666666',name:'<Rayo>',level:1,order:1,prepared:true,definition:normalizeSpellDefinition({name:'Rayo',level:1,school:'Evocación',castingTime:'Acción',range:'60 pies',duration:'Instantánea',attackType:'attack',damageExpression:'2d6',addAbilityModifier:true,damageType:'force',description:'Descripción del rayo',components:['V','S']})};
    c.spellcasting.spells.push(ray,
      {...base,id:'spl_77777777777777777777777777777777',name:'Visión arcana',level:3,definition:normalizeSpellDefinition({name:'Visión arcana',level:3,school:'Adivinación',concentration:true,ritual:true,description:'Regla de visión',attackType:'save',saveAbility:'dexterity'})},
      {...ray,id:'spl_88888888888888888888888888888888',name:'Curación',definition:normalizeSpellDefinition({name:'Curación',level:1,school:'Evocación',attackType:'none',damageExpression:'1d8',addAbilityModifier:true,damageType:'healing'})},
      {...base,id:'spl_99999999999999999999999999999999',name:'Conjuro mayor',level:9},
      {...ray,id:'spl_aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',name:'Conjuro secreto',casting:{source:`inventory:${c.inventory[0]!.id}:secret`,kind:'item',key:'secret',level:1,ability:'intelligence',traitId:null}},
    );
    c.spellcasting.slots['1']={maximum:4,used:1};c.spellcasting.slots['9']={maximum:1,used:1};
    const before=JSON.stringify(snapshot);
    let receive!:(snapshot?:CampaignSnapshot)=>void;
    const app=new NextApp(root,{role:'player',loadCampaign:async()=>snapshot,subscribeChanges:listener=>{receive=listener;return()=>{};}});
    apps.push(app);await app.start();root.querySelector<HTMLButtonElement>('[data-next-section="turn"]')!.click();
    const section=()=>root.querySelector<HTMLElement>('.nc-spells')!;
    const choose=(level:string)=>selectFacet(root,'spells','level',level);
    const preparation=(value:string)=>selectFacet(root,'spells','preparation',value);
    const search=(value:string)=>{const input=section().querySelector<HTMLInputElement>('[data-next-spell-query]')!;input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));};
    expect(section().querySelectorAll('.nc-card')).toHaveLength(5);
    expect(section().innerHTML).not.toContain('Conjuro secreto');
    expect(facetOption(root,'spells','level','1').textContent).toBe('Nivel 1 2 (2)');
    expect(facetOption(root,'spells','level','9')).toBeTruthy();
    expect(section().querySelector('[aria-label="Espacios de nivel 1"]')!.getAttribute('aria-valuenow')).toBe('3');
    expect(section().querySelector('.nc-pool.exhausted')!.textContent).toContain('0/1');
    choose('1');
    expect(section().querySelectorAll('.nc-card')).toHaveLength(2);
    const school=section().querySelector<HTMLButtonElement>('.nc-school')!;
    expect(section().querySelector('.na-name')!.textContent).not.toContain('Evocación');
    expect(school.getAttribute('aria-label')).toBe('Escuela: Evocación');
    school.focus();
    expect(root.querySelector('[role="tooltip"]')!.textContent).toBe('Escuela: Evocación');
    receive(snapshot);
    expect(document.activeElement).toBe(section().querySelector('.nc-school'));
    expect(section().querySelector('.na-attack')!.textContent).toBe('+6');
    expect(section().querySelector('.na-damage')!.textContent).toBe('2d6+3');
    expect(section().querySelector('.na-damage-type [data-damage-tone="force"]')!.textContent).toBe('Fuerza');
    expect(section().querySelector('.nc-healing')!.closest('.nc-card')!.querySelector('[data-damage-tone="healing"]')!.textContent).toBe('Curación');
    expect(section().querySelector('.nc-healing')!.textContent).toBe('1d8+3');
    expect(section().querySelector('.na-name strong')!.textContent).toBe('<Rayo>');
    expect(section().querySelector('rayo')).toBeNull();
    preparation('unprepared');
    expect(section().querySelectorAll('.nc-card')).toHaveLength(0);
    section().querySelector<HTMLButtonElement>('[data-next-spell-reset]')!.click();
    search('vision');
    expect(section().querySelectorAll('.nc-card')).toHaveLength(1);
    expect(section().querySelector('.na-attack')!.textContent).toBe('DES 14');
    expect(section().querySelector('.na-attack')!.getAttribute('data-next-tip')).toContain('Destreza');
    expect(section().querySelectorAll('.nc-tag.concentration,.nc-tag.ritual')).toHaveLength(2);
    const details=section().querySelector<HTMLDetailsElement>('details')!;details.open=true;details.querySelector<HTMLElement>('summary')!.focus();
    const updated=structuredClone(snapshot);updated.campaign.characters[characterId]!.spellcasting.spells[2]!.definition!.description='Visión actualizada';
    updated.campaign.characters[characterId]!.spellcasting.slots['1']!.used=4;
    receive(updated);
    expect(section().querySelector<HTMLDetailsElement>('details')!.open).toBe(true);
    expect(section().querySelector('.na-description')!.textContent).toContain('Visión actualizada');
    expect(document.activeElement).toBe(section().querySelector('summary'));
    const query=section().querySelector<HTMLInputElement>('[data-next-spell-query]')!;query.focus();query.setSelectionRange(2,2);receive(updated);
    expect(document.activeElement).toBe(section().querySelector('[data-next-spell-query]'));
    expect(section().querySelector<HTMLInputElement>('[data-next-spell-query]')!.selectionStart).toBe(2);
    expect(section().querySelectorAll('.nc-pool.exhausted')).toHaveLength(2);
    search('inexistente');expect(section().querySelector('.na-empty')!.textContent).toBe('Sin conjuros con estos filtros.');
    expect(section().querySelector('[data-next-play], [data-next-form]')).toBeNull();
    expect(save).not.toHaveBeenCalled();expect(JSON.stringify(snapshot)).toBe(before);
  });

  it('filters compact action facts locally, preserves live reading state and hides unidentified actions from cards and counts', async () => {
    const { root, snapshot, save } = await fixture();
    const c = snapshot.campaign.characters[characterId]!;
    c.identity.level = 5; c.abilities.strength = 16;
    const action: CharacterActionV2 = { id:'act_66666666666666666666666666666666',order:0,name:'<Bastón largo>',categories:['attack','action'],activation:'Acción',reach:'5 pies',ability:'strength',proficient:true,attackBonus:1,damageExpression:'1d6',damageBonus:3,damageType:'Contundente',weaponType:'Bastón',properties:'Versátil',description:'Regla completa\nSegunda línea',inventoryItemId:null,rollMode:'normal' };
    c.actions = [action,
      {...action,id:'act_77777777777777777777777777777777',order:1,name:'Reacción defensiva',categories:['reaction'],activation:'Reacción',reach:'',damageExpression:'',description:'Regla de reacción'},
      {...action,id:'act_88888888888888888888888888888888',order:2,name:'Paso fugaz',categories:['bonus-action'],activation:'Adicional',damageExpression:''},
      {...action,id:'act_99999999999999999999999999999999',order:3,name:'Ataque secreto',description:'Poder secreto',inventoryItemId:c.inventory[0]!.id},
    ];
    const before = JSON.stringify(snapshot);
    let receive!: (snapshot?: CampaignSnapshot) => void;
    const app = new NextApp(root,{role:'player',loadCampaign:async()=>snapshot,subscribeChanges:listener=>{receive=listener;return()=>{};}});
    apps.push(app); await app.start();
    root.querySelector<HTMLButtonElement>('[data-next-section="turn"]')!.click();
    const choose=(filter:string)=>selectFacet(root,'actions','category',filter);
    expect(root.querySelectorAll('[aria-label="Acciones"] .na-card')).toHaveLength(3);
    expect(root.querySelector('.na-action-card > .na-card-meta .na-facts')).toBeTruthy();
    expect(facetOption(root,'actions','category','all').textContent).toBe('Todos 3 (3)');
    expect(facetOption(root,'actions','category','attack').textContent).toBe('Ataques 1 (1)');
    expect(root.querySelector('.na-heading')!.textContent).toContain('Consulta');
    expect(root.querySelector('.na-card .na-name strong')!.textContent).toBe('<Bastón largo>');
    expect(root.querySelector('bastón')).toBeNull();
    expect(root.querySelector('.na-card .na-attack')!.textContent).toBe('+7');
    expect(root.querySelector('.na-card .na-damage')!.textContent).toBe('1d6+3');
    expect(root.querySelector('.na-card .na-damage-type [data-damage-tone="bludgeoning"]')!.textContent).toBe('Contundente');
    expect(root.querySelector('.na-actions')!.innerHTML).not.toMatch(/Ataque secreto|Poder secreto/);
    expect(root.querySelector('.na-actions [data-next-play]')).toBeNull();
    choose('reaction');
    expect(root.querySelectorAll('[aria-label="Acciones"] .na-card')).toHaveLength(1);
    expect(root.querySelector('.na-attack, .na-damage')).toBeNull();
    const detail=root.querySelector<HTMLDetailsElement>('.na-card details')!;
    detail.open=true; detail.querySelector<HTMLElement>('summary')!.focus();
    const updated=structuredClone(snapshot);
    updated.campaign.characters[characterId]!.actions[1]!.description='Reacción actualizada';
    receive(updated);
    expect(facetInput(root,'actions','category','reaction').checked).toBe(true);
    expect(root.querySelector<HTMLDetailsElement>('.na-card details')!.open).toBe(true);
    expect(root.querySelector('.na-description')!.textContent).toContain('Reacción actualizada');
    expect(document.activeElement).toBe(root.querySelector('.na-summary'));
    choose('other');
    expect(root.querySelector('.na-empty')!.textContent).toBe('Sin acciones de este tipo.');
    root.querySelector<HTMLButtonElement>('.na-list [data-next-action-reset]')!.click();
    expect(root.querySelectorAll('[aria-label="Acciones"] .na-card')).toHaveLength(3);
    choose('attack');
    root.querySelector<HTMLElement>('.na-fact.na-attack')!.focus();
    const stronger=structuredClone(updated); stronger.campaign.characters[characterId]!.abilities.strength=18;
    receive(stronger);
    expect(root.querySelector('.na-fact.na-attack')!.textContent).toBe('+8');
    expect(document.activeElement).toBe(root.querySelector('.na-fact.na-attack'));
    choose('attack');
    const removed=structuredClone(updated); removed.campaign.characters[characterId]!.actions=[];
    receive(removed);
    expect(root.querySelector('.na-empty')!.textContent).toBe('Sin acciones registradas.');
    expect(document.activeElement).toBe(facetInput(root,'actions','category','attack'));
    expect(save).not.toHaveBeenCalled();
    expect(JSON.stringify(snapshot)).toBe(before);
  });

  it.each(['player','gm'] as const)('shows character selection only in the appropriate %s sections and updates health and identity without writes', async role => {
    const {root,snapshot,save}=await fixture();
    const c=snapshot.campaign.characters[characterId]!;
    Object.assign(c.identity,{species:'Elfo',subrace:'Alto elfo',className:'Mago',subclass:'Evocación',background:'Erudito',alignment:'Neutral'});
    c.combat.hitPoints={current:20,maximum:40,temporary:10};
    let receive!: (snapshot?: CampaignSnapshot)=>void;
    const app=new NextApp(root,{role,loadCampaign:async()=>snapshot,subscribeChanges:listener=>{receive=listener;return()=>{};}});
    apps.push(app);await app.start();
    for(const section of role==='gm'?['combat','characters','content','notes']:['sheet','turn','equipment','more']) {
      root.querySelector<HTMLButtonElement>(`[data-next-section="${section}"]`)!.click();
      const characterHeader=role==='player'||section==='characters';
      expect(root.querySelectorAll('#character-title-select')).toHaveLength(characterHeader?1:0);
      expect(root.querySelector('header .ns-dashboard')).toBeNull();
      expect(root.querySelectorAll('.next-content .ns-dashboard')).toHaveLength(section==='sheet'||section==='characters'?1:0);
      if(characterHeader){expect(root.querySelector('header .ns-identity .ns-person-menu summary')!.getAttribute('aria-label')).toBe('Más opciones del personaje');expect(root.querySelector('header [aria-label^="Editar ficha"]')).toBeTruthy();}
      else expect(root.querySelector('header .ns-identity')).toBeNull();
    }
    root.querySelector<HTMLButtonElement>(`[data-next-section="${role==='gm'?'characters':'sheet'}"]`)!.click();
    expect([...root.querySelectorAll('.ns-identity-fields dt')].map(node=>node.textContent)).toEqual(['Raza','Subraza','Clase','Subclase','Trasfondo','Alineación']);
    expect(root.querySelector('.next-content .ns-context .ns-identity-fields')!.textContent).toContain('Alto elfo');
    expect(root.querySelector('.ns-context h3, .ns-identity > div:first-child .next-meta')).toBeNull();
    expect(root.querySelectorAll('.ns-identity-fields dt.ns-sr-only')).toHaveLength(6);
    const meter=()=>root.querySelector<HTMLElement>('.ns-hp-meter')!;
    expect(meter().getAttribute('aria-valuenow')).toBe('50');
    expect(root.querySelector<HTMLElement>('.ns-vital-pg')!.style.getPropertyValue('--ns-health')).toContain('60');
    for(const current of [40,0,-2,80]) {
      const updated=structuredClone(snapshot);updated.campaign.characters[characterId]!.combat.hitPoints.current=current;
      receive(updated);
      expect(Number(meter().getAttribute('aria-valuenow'))).toBe(Math.max(0,Math.min(100,current/40*100)));
    }
    const empty=structuredClone(snapshot);empty.campaign.characters[characterId]!.combat.hitPoints.maximum=0;receive(empty);
    expect(meter().getAttribute('aria-valuenow')).toBe('0');
    expect(root.querySelector<HTMLInputElement>('[name="color"]')!.disabled).toBe(true);
    expect(save).not.toHaveBeenCalled();
  });

  it("keeps navigation and condition expansion local while two readers receive the same campaign update", async () => {
    const { root, snapshot, save } = await fixture();
    const otherRoot = document.createElement('div'); document.body.append(otherRoot);
    const receivers: ((snapshot?: CampaignSnapshot) => void)[] = [];
    for (const [viewRoot, role] of [[root, 'player'], [otherRoot, 'gm']] as const) {
      const app = new NextApp(viewRoot, { role, loadCampaign: async () => snapshot, subscribeChanges: listener => { receivers.push(listener); return () => {}; } });
      apps.push(app); await app.start();
    }
    otherRoot.querySelector<HTMLButtonElement>('[data-next-section="characters"]')!.click();
    root.querySelector<HTMLButtonElement>('[data-next-conditions]')!.click();
    expect(root.querySelector('[data-next-conditions]')!.getAttribute('aria-expanded')).toBe('true');
    expect(otherRoot.querySelector('[data-next-conditions]')!.getAttribute('aria-expanded')).toBe('false');
    const updated = structuredClone(snapshot);
    updated.campaign.characters[characterId]!.combat.hitPoints.current = 0;
    for (const receive of receivers) receive(updated);
    for (const viewRoot of [root, otherRoot]) expect(viewRoot.querySelector('.ns-vital-value')!.textContent).toContain('0 / 1');
    expect(root.querySelector('[data-next-section="sheet"]')!.getAttribute('aria-pressed')).toBe('true');
    expect(otherRoot.querySelector('[data-next-section="characters"]')!.getAttribute('aria-pressed')).toBe('true');
    expect(save).not.toHaveBeenCalled();
  });

  it("shows the reviewed icon sheet and real origins without exposing game actions or changing the snapshot", async () => {
    const { root, snapshot, save } = await fixture();
    const c = snapshot.campaign.characters[characterId]!;
    c.identity.level = 10; c.abilities.intelligence = 16;
    c.checks.skills.investigation.proficiency = 1;
    c.checks.savingThrows.intelligence.proficiency = 1;
    c.combat.conditions = [{ id: 'con_44444444444444444444444444444444', key: 'bless', label: 'Bendición', level: null, addedAt: stamp }];
    c.combat.exhaustion = 2;
    const before = JSON.stringify(snapshot);
    const app = new NextApp(root, { role: 'player', loadCampaign: async () => snapshot });
    apps.push(app); await app.start();
    expect(root.querySelectorAll('.ns-ability')).toHaveLength(6);
    expect(root.querySelectorAll('.ns-save')).toHaveLength(6);
    expect(root.querySelectorAll('.ns-skill')).toHaveLength(18);
    for (const pair of root.querySelectorAll('.ns-attribute-pair')) expect(pair.querySelector('.ns-ability')!.nextElementSibling).toBe(pair.querySelector('.ns-save'));
    const keys = [...root.querySelectorAll<HTMLElement>('.ns-skill')].map(node => node.dataset.nextFocus);
    expect(keys).toEqual(['skill:athletics','skill:acrobatics','skill:sleightOfHand','skill:stealth','skill:arcana','skill:history','skill:investigation','skill:nature','skill:religion','skill:medicine','skill:perception','skill:insight','skill:survival','skill:animalHandling','skill:deception','skill:performance','skill:intimidation','skill:persuasion']);
    expect(root.querySelectorAll('svg path,svg circle,svg rect,svg polyline').length).toBeGreaterThan(25);
    const skill = root.querySelector<HTMLElement>('[data-next-focus="skill:investigation"]')!;
    expect(skill.textContent).toBe('+7');
    skill.focus();
    const tooltip = root.querySelector<HTMLElement>('[role="tooltip"]')!;
    expect(tooltip.hidden).toBe(false);
    expect(tooltip.textContent).toBe('Investigación\n+3 Inteligencia (puntaje 16)\n+4 Competencia · nivel 10');
    expect(skill.getAttribute('aria-describedby')).toBe(tooltip.id);
    skill.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(tooltip.hidden).toBe(true);
    expect(document.activeElement).toBe(skill);
    skill.click(); // Consultation cannot roll or write.
    expect(root.querySelector('[role="dialog"]')).toBeNull();
    expect(root.querySelector('[data-next-focus="passive:investigation"] strong')!.textContent).toBe('17');
    expect(root.querySelector('.ns-save[data-ability="intelligence"]')!.textContent).toBe('+7');
    const active = root.querySelector('.ns-condition-summary')!.innerHTML;
    expect(root.querySelectorAll('[data-next-active-condition]')).toHaveLength(2);
    root.querySelector<HTMLButtonElement>('[data-next-conditions]')!.click();
    expect(root.querySelector('.ns-condition-summary')!.innerHTML).toBe(active);
    expect(root.querySelectorAll('#next-condition-choices .ns-condition')).toHaveLength(24);
    root.querySelector<HTMLElement>('#next-condition-choices .ns-condition')!.click();
    expect(root.querySelector('.ns-condition-summary')!.innerHTML).toBe(active);
    const grid = root.querySelector<HTMLElement>('.ns-skills')!;
    Object.defineProperty(grid, 'clientWidth', { configurable: true, value: 260 });
    window.dispatchEvent(new Event('resize'));
    expect(grid.style.getPropertyValue('--ns-columns')).toBe('4');
    expect(grid.style.getPropertyValue('--ns-rows')).toBe('5');
    expect(root.querySelector('script[src],link[href],img[src],i[data-lucide]')).toBeNull();
    expect(JSON.stringify(snapshot)).toBe(before);
    expect(save).not.toHaveBeenCalled();
    app.stop();
    skill.focus();
    expect(root.querySelector('[role="tooltip"]')).toBeNull();
  });

  it("keeps condition expansion, statistic focus and updated explanations during remote refreshes", async () => {
    const { root, snapshot, save } = await fixture();
    let receive!: (snapshot?: CampaignSnapshot) => void;
    const app = new NextApp(root, { role: 'player', loadCampaign: async () => snapshot, subscribeChanges: listener => { receive = listener; return () => {}; } });
    apps.push(app); await app.start();
    root.querySelector<HTMLButtonElement>('[data-next-conditions]')!.click();
    root.querySelector<HTMLElement>('[data-next-focus="skill:investigation"]')!.focus();
    const updated = structuredClone(snapshot);
    updated.campaign.characters[characterId]!.abilities.intelligence = 18;
    receive(updated);
    expect(root.querySelector('[data-next-conditions]')!.getAttribute('aria-expanded')).toBe('true');
    expect((document.activeElement as HTMLElement).dataset.nextFocus).toBe('skill:investigation');
    expect(root.querySelectorAll('[role="tooltip"]')).toHaveLength(1);
    expect(root.querySelector('[role="tooltip"]')!.textContent).toContain('+4 Inteligencia (puntaje 18)');
    expect(root.querySelector('[data-next-focus="skill:investigation"]')!.textContent).toBe('+4');
    expect(save).not.toHaveBeenCalled();
  });

  it("loads and navigates real snapshots without writing and masks unidentified items", async () => {
    const { root, application, repository, snapshot, save } = await fixture();
    const app = new NextApp(root, { role: "player", loadCampaign: () => application.loadCampaign() });
    apps.push(app);
    await app.start();
    expect(root.textContent).toContain("<Lira>");
    expect(root.querySelector("lira")).toBeNull();
    expect(root.querySelectorAll(".ns-ability")).toHaveLength(6);
    root.querySelector<HTMLButtonElement>('[data-next-section="turn"]')!.click();
    expect(root.querySelector('[data-next-detail="spl_55555555555555555555555555555555"]')!.closest('article')!.textContent).toContain("No requiere preparación");
    root.querySelector<HTMLButtonElement>('[data-next-section="equipment"]')!.click();
    expect(root.textContent).toContain(unidentifiedItemName('Nombre secreto'));
    expect(root.innerHTML).not.toContain("Nombre secreto");
    expect(root.innerHTML).not.toContain("Poder secreto");
    for (const section of ["sheet", "more", "turn"]) root.querySelector<HTMLButtonElement>(`[data-next-section="${section}"]`)!.click();
    expect(save).not.toHaveBeenCalled();
    expect((await repository.load())!.checksum).toBe(snapshot.checksum);
    expect(await app.savePendingChanges()).toBe(true);
  });

  it("accepts remote changes, keeps the section and releases its subscription", async () => {
    const { root, application, snapshot, save } = await fixture();
    let receive: (snapshot?: CampaignSnapshot) => void = () => {};
    const unsubscribe = vi.fn();
    const app = new NextApp(root, { role: "player", loadCampaign: () => application.loadCampaign(),
      subscribeChanges: listener => { receive = listener; return unsubscribe; } });
    apps.push(app);
    await app.start();
    root.querySelector<HTMLButtonElement>('[data-next-section="equipment"]')!.click();
    root.querySelector<HTMLDetailsElement>(".next-content details")!.open = true;
    const updated = structuredClone(snapshot);
    updated.campaign.characters[characterId]!.combat.hitPoints.current = 7;
    receive(updated);
    expect(root.querySelector(".ns-dashboard")).toBeNull();
    expect(root.querySelector('[data-next-section="equipment"]')!.getAttribute("aria-pressed")).toBe("true");
    expect(root.querySelector<HTMLDetailsElement>(".next-content details")!.open).toBe(true);
    root.querySelector<HTMLButtonElement>('[data-next-section="sheet"]')!.click();
    expect(root.querySelector(".ns-vital-pg")!.textContent).toContain("7 / ");
    app.stop();
    const html = root.innerHTML;
    receive(snapshot);
    expect(root.innerHTML).toBe(html);
    expect(unsubscribe).toHaveBeenCalledOnce();
    expect(save).not.toHaveBeenCalled();
  });

  it("does not replace a newer pushed snapshot with a late initial load", async () => {
    const { root, snapshot } = await fixture();
    let resolveLoad!: (snapshot: CampaignSnapshot) => void;
    let receive!: (snapshot?: CampaignSnapshot) => void;
    const app = new NextApp(root, { role: "player", loadCampaign: () => new Promise(resolve => { resolveLoad = resolve; }),
      subscribeChanges: listener => { receive = listener; return () => {}; } });
    apps.push(app);
    const starting = app.start();
    const updated = structuredClone(snapshot);
    updated.campaign.characters[characterId]!.name = "Actualizado";
    receive(updated);
    resolveLoad(snapshot);
    await starting;
    expect(root.textContent).toContain("Actualizado");
    expect(root.textContent).not.toContain("<Lira>");
  });

  it("consults GM state without combat synchronization or writes", async () => {
    const { root, application, save } = await fixture();
    const app = new NextApp(root, { role: "gm", loadCampaign: () => application.loadCampaign() });
    apps.push(app);
    await app.start();
    expect(root.textContent).toContain("Combate guardado");
    expect(root.textContent).toContain("No controla ni sincroniza");
    root.querySelector<HTMLButtonElement>('[data-next-section="characters"]')!.click();
    expect(root.textContent).toContain("<Lira>");
    expect(save).not.toHaveBeenCalled();
  });

  it("shows an empty campaign and cleans up a failed initial load", async () => {
    const root = document.createElement("div");
    document.body.append(root);
    const app = new NextApp(root, { role: "player", loadCampaign: async () => null });
    apps.push(app);
    await app.start();
    expect(root.textContent).toContain("No hay campaña cargada");
    app.stop();
    const unsubscribe = vi.fn();
    const broken = new NextApp(root, { role: "player", loadCampaign: async () => { throw new Error("unavailable"); },
      subscribeChanges: () => unsubscribe });
    apps.push(broken);
    await expect(broken.start()).rejects.toThrow("unavailable");
    expect(unsubscribe).toHaveBeenCalledOnce();
  });

  it("refreshes only matching browser storage events and never starts subscriptions twice", async () => {
    const { root, snapshot } = await fixture();
    const load = vi.fn(async () => snapshot);
    const subscribe = vi.fn(() => () => {});
    const app = new NextApp(root, { role: "player", loadCampaign: load, subscribeChanges: subscribe, storageEventKey: "campaign-key" });
    apps.push(app);
    await app.start();
    await app.start();
    expect(subscribe).toHaveBeenCalledOnce();
    window.dispatchEvent(new StorageEvent("storage", { key: "interface-preference" }));
    expect(load).toHaveBeenCalledOnce();
    window.dispatchEvent(new StorageEvent("storage", { key: "campaign-key" }));
    await vi.waitFor(() => expect(load).toHaveBeenCalledTimes(2));
    app.stop();
    window.dispatchEvent(new StorageEvent("storage", { key: "campaign-key" }));
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("provides the selected character for GM queries and disconnects on stop", async () => {
    const { root, application } = await fixture();
    let read!: () => ReturnType<typeof createCharacter> | null;
    const disconnect = vi.fn();
    const app = new NextApp(root, { role: "player", loadCampaign: () => application.loadCampaign(),
      connectCharacterQueries: getter => { read = getter; return disconnect; } });
    apps.push(app);
    await app.start();
    expect(read()?.id).toBe(characterId);
    app.stop();
    expect(disconnect).toHaveBeenCalledOnce();
  });

  it("shows one saved GM encounter, preserves selection on updates and falls back after removal without writing", async () => {
    const { root, snapshot, save } = await fixture();
    const alphaId = "enc_aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
    const betaId = "enc_bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";
    const encounter = (id: string, name: string, combatantName: string) => EncounterSchema.parse({
      schemaVersion: 1, id, revision: 0, name, round: 1, activeCombatantId: "cbt_cccccccccccccccccccccccccccccccc",
      combatants: [{ kind: "custom", id: "cbt_cccccccccccccccccccccccccccccccc", name: combatantName,
        initiative: 12, order: 0, armorClass: 14, hitPoints: { current: 8, maximum: 10, temporary: 3 },
        conditions: [], visibleToPlayers: false }], metadata: { createdAt: stamp, updatedAt: stamp },
    });
    snapshot.campaign.encounters = { [alphaId]: encounter(alphaId, "Alfa", "Criatura alfa"), [betaId]: encounter(betaId, "Beta", "Criatura beta") };
    let receive!: (snapshot?: CampaignSnapshot) => void;
    const app = new NextApp(root, { role: "gm", loadCampaign: async () => snapshot,
      subscribeChanges: listener => { receive = listener; return () => {}; } });
    apps.push(app);
    await app.start();
    const list = () => root.querySelector<HTMLOListElement>(".next-combat-list")!;
    expect(list().textContent).toContain("Criatura alfa");
    expect(list().textContent).not.toContain("Criatura beta");
    const select = root.querySelector<HTMLSelectElement>("[data-next-encounter]")!;
    select.value = betaId;
    select.dispatchEvent(new Event("change", { bubbles: true }));
    expect(list().textContent).toContain("Criatura beta");
    expect(list().textContent).not.toContain("Criatura alfa");
    expect(list().querySelector(".next-current-combatant")!.textContent).toContain("Turno guardado");
    expect(list().textContent).toContain("+3 temporales");
    receive(structuredClone(snapshot));
    expect(root.querySelector<HTMLSelectElement>("[data-next-encounter]")!.value).toBe(betaId);
    const updated = structuredClone(snapshot);
    delete updated.campaign.encounters[betaId];
    receive(updated);
    expect(list().textContent).toContain("Criatura alfa");
    expect(root.querySelector("[data-next-encounter]")).toBeNull();
    expect(snapshot.campaign.encounters[betaId]).toBeDefined();
    expect(save).not.toHaveBeenCalled();
  });
});

it.each(["player","gm"] as const)("opens Oráculo from the appropriate navigation for %s and detaches it on return", async role=>{
  const {root,snapshot}=await fixture();
  const settings=document.createElement("aside");root.before(settings);
  const connection=mountChatGPTConnection(settings);
  connection.useOraclePage(true);
  const list=vi.fn().mockResolvedValue([]);
  connection.setOracleService({channel:vi.fn().mockResolvedValue({active:false,mine:false,name:null,waiting:false,incoming:null,incomingToken:null}),list,history:vi.fn().mockResolvedValue({entries:[],next:null}),ask:vi.fn(),reject:vi.fn(),claim:vi.fn(),finish:vi.fn(),release:vi.fn()});
  const mountOracle=vi.fn(connection.mountOracle);
  const app=new NextApp(root,{role,loadCampaign:async()=>snapshot,mountOracle,
    workspace:{open:vi.fn(),perform:vi.fn(),savePendingChanges:async()=>true,stop:vi.fn()}});
  apps.push(app);await app.start();
  const selector=role==="gm"?'[data-next-section="oracle"]':'[data-next-page="oracle"]';
  if(role==="player")root.querySelector<HTMLButtonElement>('[data-next-more]')!.click();
  const tab=root.querySelector<HTMLButtonElement>(selector)!;
  if(role==="player")expect(root.querySelector('[data-next-page="lore"]')?.nextElementSibling).toBe(tab);
  else expect(root.querySelector('[data-next-page="oracle"]')).toBeNull();
  expect(list).not.toHaveBeenCalled();
  tab.click();
  const panel=root.querySelector("[data-next-oracle-host] .oracle-page")!;
  expect(panel.textContent).toContain("Historial de consultas");
  expect(panel.querySelector("[data-channel-action=start]")?.textContent).toContain("Canalizar");
  expect(panel.querySelector(".chatgpt-campaign")).toBeNull();
  expect(panel.querySelector<HTMLDetailsElement>(".oracle-connect-compact")?.hidden).toBe(true);
  expect(panel.querySelector("[data-oracle-holder]")).toBeTruthy();
  expect(settings.querySelector(".chatgpt-oracle,.chatgpt-campaign")).toBeNull();
  await vi.waitFor(()=>expect(panel.querySelector("[data-shared-list]")?.textContent).toContain("Todavía no hay consultas"));
  expect(list).not.toHaveBeenCalled();
  expect(root.querySelector(selector)?.getAttribute("aria-pressed")).toBe("true");
  root.querySelector<HTMLButtonElement>(role==="gm"?'[data-next-section="combat"]':'[data-next-section="sheet"]')!.click();
  expect(root.contains(panel)).toBe(false);
  expect(mountOracle).toHaveBeenLastCalledWith(null);
});

it("allows a GM to open the Oráculo without any characters in the campaign",async()=>{
  const {root,snapshot}=await fixture();
  snapshot.campaign.characters={};
  const mountOracle=vi.fn((host:HTMLElement|null)=>{if(host)host.textContent="Mismo Oráculo";});
  const app=new NextApp(root,{role:"gm",loadCampaign:async()=>snapshot,mountOracle});
  apps.push(app);await app.start();
  root.querySelector<HTMLButtonElement>('[data-next-section="oracle"]')!.click();
  expect(root.querySelector('[data-next-oracle-host]')?.textContent).toBe("Mismo Oráculo");
});
