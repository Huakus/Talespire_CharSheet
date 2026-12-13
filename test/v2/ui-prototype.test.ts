import { readFileSync } from "node:fs";
import { Window, type HTMLButtonElement, type HTMLDetailsElement, type HTMLTextAreaElement, type HTMLFormElement, type HTMLOptionElement, type HTMLInputElement, type HTMLSelectElement, type HTMLElement } from "happy-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const html = readFileSync("docs/v2/ui-redesign/compact-icon-sheet.html", "utf8");
let browser: Window;
const network = vi.fn(() => { throw new Error("The local prototype must work offline"); });

function openPrototype(setup = '') {
  const window = new Window({ url: "file:///review/compact-icon-sheet.html" });
  Object.assign(window, { structuredClone, fetch: network });
  window.document.body.innerHTML = html;
  window.eval(window.document.querySelector("script")!.textContent!.replace('restore(window.openai?.widgetState);render();', setup + ';restore(window.openai?.widgetState);render();'));
  return window;
}
beforeEach(() => { browser = openPrototype(); });
afterEach(async () => { await browser.happyDOM.abort(); vi.restoreAllMocks(); network.mockClear(); });

it('previews Monsters as an independent GM section with offline stat blocks and catalog editing',()=>{
  change('#ic-review-role','gm');click('route:monsters');expect(browser.document.querySelector('[data-action="route:monsters"]')!.getAttribute('aria-current')).toBe('page');
  expect(browser.document.querySelector('.ic-main')!.textContent).toContain('Guardián del puente');expect(browser.document.querySelector('[data-action="content-kind:monster"]')).toBeNull();
  click('monster-tab:monster-1:actions');expect(browser.document.querySelector('.ic-main')!.textContent).toContain('SAB 12');expect(browser.document.querySelector('[data-damage-tone="piercing"]')).toBeTruthy();
  click('monster-roll:monster-1');expect(browser.document.querySelector('.ic-toast')!.textContent).toContain('sintético');click('open-entity:monster-1');expect(browser.document.querySelector<HTMLInputElement>('.ic-dialog [name="name"]')!.value).toBe('Guardián del puente');click('close');click('route:content');expect(browser.document.querySelector('[data-action="content-kind:monster"]')).toBeNull();expectLocalDrawings();expect(network).not.toHaveBeenCalled();
});
it('previews the player-style monster criteria, multi-selection and priorities offline',()=>{
 change('#ic-review-role','gm');click('route:monsters');browser.document.querySelector<HTMLButtonElement>('[data-next-list="monsters"][data-filter-command="toggle"]')!.click();browser.document.querySelector<HTMLButtonElement>('.nf-chip[data-filter-id="type"]')!.click();const input=browser.document.querySelector<HTMLInputElement>('[data-filter-id="type"][data-filter-command="check-all"]')!;input.checked=false;input.dispatchEvent(new browser.Event('change',{bubbles:true}));expect(browser.document.querySelectorAll('.demo-monster-card')).toHaveLength(0);
 const plant=browser.document.querySelector<HTMLInputElement>('[data-filter-id="type"][value="planta"]')!;plant.checked=true;plant.dispatchEvent(new browser.Event('change',{bubbles:true}));expect(browser.document.querySelectorAll('.demo-monster-card')).toHaveLength(1);expect(browser.document.querySelector('.demo-monster-card')!.textContent).toContain('Enredadera');const hp=browser.document.querySelector<HTMLButtonElement>('.nf-chip[data-filter-id="hp"]')!;hp.dispatchEvent(new browser.KeyboardEvent('keydown',{key:'ArrowLeft',altKey:true,bubbles:true}));expect([...browser.document.querySelectorAll<HTMLElement>('.nf-chip')].map(n=>n.dataset.filterId)).toEqual(['type','hp','ac']);expectLocalDrawings();expect(network).not.toHaveBeenCalled();
});

it('previews inline GM actor tabs and initiative without moving the native turn or order',()=>{
  change('#ic-review-role','gm');const before=[...browser.document.querySelectorAll('[data-demo-combatant]')].map(n=>n.getAttribute('data-demo-combatant')),turn=browser.document.querySelector('.ic-gm-turn')!.textContent;
  click('select-actor:guardian');click('gm-combat-tab:guardian:checks');expect(browser.document.querySelector('[data-demo-combat-tab="checks"]')).toBeTruthy();expect(browser.document.querySelector('[data-action="gm-check:guardian:0"]')!.getAttribute('aria-label')).toBe('Prueba de Fuerza');
  click('gm-initiative:guardian');expect(browser.document.querySelector('[data-action="gm-initiative:guardian"]')!.textContent).toBe('14');expect(browser.document.querySelector('.ic-gm-turn')!.textContent).toBe(turn);expect([...browser.document.querySelectorAll('[data-demo-combatant]')].map(n=>n.getAttribute('data-demo-combatant'))).toEqual(before);expectLocalDrawings();expect(network).not.toHaveBeenCalled();
});
it('previews GM actions with save and damage indicators and keeps each actor section independent',()=>{
  change('#ic-review-role','gm');click('select-actor:guardian');click('gm-combat-tab:guardian:actions');const action=browser.document.querySelector('[data-demo-combat-tab="actions"]')!;expect(action.textContent).toContain('SAB 12');expect(action.querySelector('[data-damage-tone="piercing"]')).toBeTruthy();
  click('select-actor:delerion');expect(browser.document.querySelector('[data-demo-combat-tab="state"]')).toBeTruthy();click('select-actor:guardian');expect(browser.document.querySelector('[data-demo-combat-tab="actions"]')).toBeTruthy();expect(network).not.toHaveBeenCalled();
});

it('previews a combined purchase and sale with commission on the difference, offline',async()=>{
  await browser.happyDOM.abort();browser=openPrototype("char().copper=10000;char().inventory=[{id:'sale-rope',name:'Cuerda',price:500,quantity:2,identified:true,equipped:false,kind:'equipment',description:'Cuerda de ejemplo'}];window.reviewCharacter=char();window.reviewMerchant=data.merchant");
  click('route:more');click('route:commerce');expect(browser.document.querySelector('.ic-commerce')).toBeTruthy();click('cart-add:merchant-potion');click('merchant-mode:sell');click('cart-add:sale-rope');click('open-cart');
  expect(browser.document.querySelector('.ic-dialog')!.textContent).toContain('Comprás');expect(browser.document.querySelector('.ic-dialog')!.textContent).toContain('Vendés');click('trade');
  expect(browser.eval('window.reviewCharacter.copper')).toBe(10000);expect(browser.eval("window.reviewMerchant.stock.find(i=>i.id==='merchant-potion').quantity")).toBe(2);expect(browser.eval("window.reviewCharacter.inventory.some(i=>i.name==='Poción de ejemplo')")).toBe(true);expectLocalDrawings();expect(network).not.toHaveBeenCalled();
});

it('previews insufficient funds and retains merchant quantities and filters across modes',async()=>{
  await browser.happyDOM.abort();browser=openPrototype('char().copper=0');click('route:more');click('route:commerce');click('cart-add:merchant-potion');click('open-cart');
  expect(browser.document.querySelector('.ic-dialog')!.textContent).toContain('Fondos insuficientes');expect(browser.document.querySelector<HTMLButtonElement>('[data-action="trade"]')!.disabled).toBe(true);click('close');
  const input=browser.document.querySelector<HTMLInputElement>('[data-demo-merchant-query]')!;input.value='Poción';input.dispatchEvent(new browser.Event('input',{bubbles:true}));click('merchant-mode:sell');click('merchant-mode:buy');expect(browser.document.querySelector<HTMLInputElement>('[data-demo-merchant-query]')!.value).toBe('Poción');click('open-cart');expect(browser.document.querySelector('.ic-dialog')!.textContent).toContain('Poción de ejemplo ×1');expect(network).not.toHaveBeenCalled();
});

it('previews creating and naming a pet, editing scores and traits, and deploying it into combat offline',()=>{
  click('route:more');click('route:pets');click('pet-new');
  const form=browser.document.querySelector<HTMLFormElement>('[data-form="pet-profile"]')!;
  form.querySelector<HTMLInputElement>('[name="petName"]')!.value='Niebla';form.querySelector<HTMLInputElement>('[name="petAbility0"]')!.value='18';form.querySelector<HTMLTextAreaElement>('[name="petTraits"]')!.value='Lealtad: Rasgo adquirido.';
  form.dispatchEvent(new browser.Event('submit',{bubbles:true,cancelable:true}));expect(browser.document.querySelector('.ic-main')!.textContent).toContain('Niebla');
  const id=browser.document.querySelector<HTMLSelectElement>('[data-demo-pet-select]')!.value;
  click('pet-tab:'+id+':traits');expect(browser.document.querySelector('.ic-main')!.textContent).toContain('Lealtad');click('pet-tab:'+id+':sheet');
  expect(browser.document.querySelector(`[data-action="pet-check:${id}:0"]`)!.textContent).toBe('+4');
  expect(browser.document.querySelector(`[data-action="pet-save:${id}:0"]`)!.getAttribute('aria-label')).toContain('Salvación de Fuerza');
  const deploy=browser.document.querySelector<HTMLButtonElement>('[data-action^="pet-combat:"]')!;deploy.click();expect(browser.document.querySelector('.ic-main')!.textContent).toContain('En combate');
  browser.document.querySelector<HTMLButtonElement>('[data-action^="pet-initiative:"]')!.click();change('#ic-review-role','gm');expect(browser.document.querySelector('.ic-main')!.textContent).toContain('Niebla');expectLocalDrawings();expect(network).not.toHaveBeenCalled();
});

it('keeps a living synthetic pet usable when its owner is unconscious',async()=>{
  await browser.happyDOM.abort();browser=openPrototype("char().hp=0;char().pets=[{id:'pet-test',name:'Niebla',source:'Lobo de ejemplo',hp:11,max:11,ac:13,scores:[12,15,12,3,12,6],traits:'Lealtad'}]");
  click('route:more');click('route:pets');click('pet-tab:pet-test:actions');expect(browser.document.querySelector<HTMLButtonElement>('[data-action="pet-roll:pet-test"]')!.disabled).toBe(false);click('pet-damage:pet-test');expect(browser.document.querySelector('.ic-main')!.textContent).toContain('8/11 PG');click('pet-heal:pet-test');expect(browser.document.querySelector('.ic-main')!.textContent).toContain('11/11 PG');expect(network).not.toHaveBeenCalled();
});

it('previews collapsed summary traits, native resource use, recovery and an editor that preserves invalid drafts',()=>{
  const menu=browser.document.querySelector<HTMLDetailsElement>('[data-demo-summary-traits]')!;expect(menu.open).toBe(false);menu.open=true;menu.dispatchEvent(new browser.Event('toggle'));
  click('route:traits');expect(browser.document.querySelector('.ic-dialog')).toBeNull();
  const use=browser.document.querySelector<HTMLButtonElement>('[data-action^="use-trait:"]')!,key=use.dataset.action!.split(':')[1]!;use.click();
  const recover=browser.document.querySelector<HTMLButtonElement>(`[data-action="recover-trait:${key}"]`)!;expect(recover.disabled).toBe(false);recover.click();
  click('open-trait-editor');click('editor-select-trait:new');
  const write=(name:string,value:string)=>{const input=browser.document.querySelector<HTMLInputElement>(`.ic-dialog [name="${name}"]`)!;input.value=value;input.dispatchEvent(new browser.Event('input',{bubbles:true}));};
  write('traitName','Recurso del amanecer');write('traitMax','1');write('traitUsed','2');
  const save=()=>browser.document.querySelector('form[data-form="trait-profile"]')!.dispatchEvent(new browser.Event('submit',{bubbles:true,cancelable:true}));save();
  expect(browser.document.querySelector('[role="alert"]')!.textContent).toContain('no pueden superar');expect(browser.document.querySelector<HTMLInputElement>('[name="traitName"]')!.value).toBe('Recurso del amanecer');
  write('traitUsed','0');save();click('close');expect(browser.document.querySelector('.ic-main')!.textContent).toContain('Recurso del amanecer');
  click('route:summary');expect(browser.document.querySelector<HTMLDetailsElement>('[data-demo-summary-traits]')!.open).toBe(true);expectLocalDrawings();expect(network).not.toHaveBeenCalled();
});

it('previews progression levels, filtering, jumping and disclosure without opening a legacy panel',()=>{
  click('route:progression');expect(browser.document.querySelector('.ic-dialog')).toBeNull();expect(browser.document.querySelector('[data-demo-progress-level]')).toBeTruthy();
  const search=browser.document.querySelector<HTMLInputElement>('[data-demo-progress-search]')!;search.value='ninguna coincidencia';search.dispatchEvent(new browser.Event('input',{bubbles:true}));expect(browser.document.querySelector<HTMLElement>('[data-demo-progress-empty]')!.hidden).toBe(false);
  change('[data-demo-progress-jump]','1');expect(browser.document.querySelector<HTMLDetailsElement>('[data-demo-progress-level="1"]')!.open).toBe(true);
  click('progress-collapse');expect(browser.document.querySelector('[data-demo-progress-level][open]')).toBeNull();click('progress-expand');expect(browser.document.querySelector('[data-demo-progress-level][open]')).toBeTruthy();expectLocalDrawings();expect(network).not.toHaveBeenCalled();
});

it('reviews role defaults and independent local interface choices without changing the running app',()=>{
  const menu=()=>browser.document.querySelector('.ic-interface-menu')!;
  expect(menu().textContent).toContain('jugador: Nueva');change('[name="interface"]','classic');click('apply-interface');expect(menu().querySelector('summary')!.textContent).toBe('Interfaz: Tradicional');
  change('#ic-review-role','gm');expect(menu().textContent).toContain('GM: Nueva');expect(menu().querySelector('summary')!.textContent).toBe('Interfaz: Nueva');change('[name="interface"]','classic');click('apply-interface');expect(menu().querySelector('summary')!.textContent).toBe('Interfaz: Tradicional');change('[name="interface"]','default');click('apply-interface');expect(menu().querySelector('summary')!.textContent).toBe('Interfaz: Nueva');
  change('#ic-review-role','player');expect(menu().querySelector('summary')!.textContent).toBe('Interfaz: Tradicional');change('[name="interface"]','default');click('apply-interface');expect(menu().querySelector('summary')!.textContent).toBe('Interfaz: Nueva');expect(network).not.toHaveBeenCalled();
});

it('keeps campaign notes shared across characters and preserves a draft after another player edits',()=>{
  click('route:notes');expect(browser.document.querySelector('.ic-sheet')!.textContent).toContain('Notas de campaña');click('open-note:new');
  const write=(name:string,value:string)=>{const field=browser.document.querySelector<HTMLInputElement>(`.ic-dialog [name="${name}"]`)!;field.value=value;field.dispatchEvent(new browser.Event('change',{bubbles:true}));};
  write('name','Pistas compartidas');write('body','Texto de la sesión');browser.document.querySelector('form[data-form="note"]')!.dispatchEvent(new browser.Event('submit',{bubbles:true,cancelable:true}));
  change('[name="character"]','mira');expect(browser.document.querySelector('.ic-list')!.textContent).toContain('Pistas compartidas');
  const edit=browser.document.querySelector<HTMLButtonElement>('[data-action^="open-note:shared-note"]')!;edit.click();write('body','Mi borrador');click('demo-note-remote');
  browser.document.querySelector('form[data-form="note"]')!.dispatchEvent(new browser.Event('submit',{bubbles:true,cancelable:true}));
  expect(browser.document.querySelector<HTMLTextAreaElement>('.ic-dialog [name="body"]')!.value).toBe('Mi borrador');expect(browser.document.querySelector('.ic-dialog')!.textContent).toContain('Otra persona');
  click('reload-shared-note');expect(browser.document.querySelector<HTMLTextAreaElement>('.ic-dialog [name="body"]')!.value).toBe('Versión de otro jugador');expect(network).not.toHaveBeenCalled();
});

it('previews actions with attack, matching result, damage or a miss cross, and a repeated action',()=>{
  click('route:actions');
  expect(browser.document.querySelector('[data-action="demo-action-damage:attack"]')).toBeNull();
  click('demo-action-attack:attack');
  expect(browser.document.querySelector('[data-action="demo-action-damage:attack"]')).toBeNull();
  click('demo-action-result:attack');
  expect(browser.document.querySelector('[data-action="demo-action-cancel:attack"]')).toBeTruthy();
  click('demo-action-cancel:attack');
  expect(browser.document.querySelector('[data-action="demo-action-attack:attack"]')).toBeTruthy();
  click('demo-action-attack:attack');click('demo-action-result:attack');click('demo-action-damage:attack');
  expect(browser.document.querySelector('[data-action="demo-action-attack:attack"]')).toBeNull();
  click('demo-action-result:attack');expect(browser.document.querySelector('[data-action="demo-action-attack:attack"]')).toBeTruthy();
  expect(network).not.toHaveBeenCalled();
});

it('previews a personal action editor and keeps source rules read-only and changes character-local',()=>{
  click('route:actions');click('open-action-editor');
  const form=browser.document.querySelector<HTMLFormElement>('[data-form="action-profile"]')!;
  form.querySelector<HTMLInputElement>('[name="actionName"]')!.value='Golpe propio de revisión';
  form.querySelector<HTMLInputElement>('[name="actionDamage"]')!.value='2d6';
  form.dispatchEvent(new browser.Event('submit',{bubbles:true,cancelable:true}));
  click('editor-select-action:item');
  expect(browser.document.querySelector('.ae-editor textarea,.ae-editor [name="actionDamage"],.ae-editor [name="actionName"]')).toBeNull();
  click('close');expect(browser.document.querySelector('.na-list')!.textContent).toContain('Golpe propio de revisión');
  click('route:summary');change('[name="character"]','mira');click('route:actions');
  expect(browser.document.querySelector('.na-list')!.textContent).not.toContain('Golpe propio de revisión');
  expectLocalDrawings();expect(network).not.toHaveBeenCalled();
});

it('previews found-spell copying, material cost and scroll checks offline',async()=>{
  await browser.happyDOM.abort();browser=openPrototype('char().copper=10000;window.reviewCharacter=char()');
  click('route:spells');click('open-learn-spells');
  expect(browser.document.querySelector('.ic-dialog')!.textContent).toContain('50 po · 2 horas');
  change('[name="copySource"]','scroll');
  expect(browser.document.querySelector<HTMLButtonElement>('[data-action="copy-found-spell"]')!.disabled).toBe(true);
  const check=browser.document.querySelector<HTMLInputElement>('[name="scrollCheck"]')!;check.checked=true;check.dispatchEvent(new browser.Event('change',{bubbles:true}));
  click('copy-found-spell');
  const c=(browser as unknown as {reviewCharacter:{copper:number;spells:{id:string;prepared:boolean}[]}}).reviewCharacter;
  expect(c.copper).toBe(5000);expect(c.spells.find(s=>s.id==='found-alarm')!.prepared).toBe(false);
  expect(browser.document.querySelector('[data-action="copy-found-spell"]')).toBeNull();
  click('close');expect(browser.document.querySelector('.na-list')!.textContent).toContain('Alarma');
  expectLocalDrawings();expect(network).not.toHaveBeenCalled();
});

it('previews a character-only spell editor with slot and membership changes but no editable spell rules',()=>{
  click('route:spells');click('open-spell-editor');
  expect(browser.document.querySelector('.se-editor')).toBeTruthy();
  expect(browser.document.querySelector('.se-editor textarea,.se-editor [name="description"],.se-editor [name="damage"]')).toBeNull();
  const form=browser.document.querySelector<HTMLFormElement>('[data-form="spell-profile"]')!;
  form.querySelector<HTMLInputElement>('[name="spellAttackBonus"]')!.value='2';
  form.querySelector<HTMLInputElement>('[name="slotMax1"]')!.value='5';
  form.querySelector<HTMLInputElement>('[name="slotUsed1"]')!.value='1';
  form.dispatchEvent(new browser.Event('submit',{bubbles:true,cancelable:true}));
  expect(browser.document.querySelector<HTMLInputElement>('[name="slotMax1"]')!.value).toBe('5');
  click('editor-add-spell');expect(browser.document.querySelector('.se-editor')!.textContent).toContain('Conjuro del alba');
  click('editor-remove-spell:editor-dawn');
  expect(browser.document.querySelector('[data-action="editor-remove-spell:editor-dawn"]')).toBeNull();
  click('close');expect(browser.document.querySelector('[aria-label="Espacios de nivel 1"]')!.getAttribute('aria-valuenow')).toBe('4');
  expectLocalDrawings();expect(network).not.toHaveBeenCalled();
});

it('previews attack, damage and the miss cross with cost delayed until a synthetic result',async()=>{
  await browser.happyDOM.abort();browser=openPrototype("char().spells.find(s=>s.id==='firebolt').level=1");
  click('route:spells');
  const remaining=()=>browser.document.querySelector('[aria-label="Espacios de nivel 1"]')!.getAttribute('aria-valuenow');
  expect(browser.document.querySelector('[data-action="cast-spell:firebolt"]')).toBeNull();
  click('spell-attack:firebolt');expect(remaining()).toBe('3');
  expect(browser.document.querySelector('[data-action="spell-damage:firebolt"]')).toBeNull();
  click('spell-result:firebolt');expect(remaining()).toBe('3');
  expect(browser.document.querySelector('[data-action="spell-cancel:firebolt"]')).toBeTruthy();
  click('spell-cancel:firebolt');expect(remaining()).toBe('2');
  click('spell-attack:firebolt');click('spell-result:firebolt');click('spell-damage:firebolt');expect(remaining()).toBe('2');
  click('spell-result:firebolt');expect(remaining()).toBe('1');expect(network).not.toHaveBeenCalled();
});

it('keeps synthetic filter choices across characters and restores them offline after reopening',async()=>{
  click('route:spells');checkReviewValues('spells','level',['0','3']);
  reviewFilterCommand('spells','direction','level');
  click('route:summary');change('[name="character"]','mira');click('route:spells');
  const chip=()=>browser.document.querySelector<HTMLButtonElement>('.nf-chip[data-next-list="spells"][data-filter-id="level"]')!;
  expect(chip().textContent).toContain('2 opciones');
  const key='talespire:prototype:filters:spells',saved=browser.localStorage.getItem(key)!;
  expect(saved).toBeTruthy();await browser.happyDOM.abort();
  browser=openPrototype(`localStorage.setItem(${JSON.stringify(key)},${JSON.stringify(saved)})`);
  click('route:spells');expect(chip().textContent).toContain('2 opciones');
  chip().click();expect(browser.document.querySelector<HTMLButtonElement>('[data-next-list="spells"][data-filter-command="direction"][data-filter-id="level"]')!.textContent).toContain('Descendente');
  expect(network).not.toHaveBeenCalled();
});

it('prepares rest choices and staged synthetic dice before applying to only the selected character',async()=>{
  await browser.happyDOM.abort();
  browser=openPrototype('char().hp=40;char().hitDice.remaining=2;');
  click('open-rest');
  const maximum=Number(browser.document.querySelector('.nr-context strong')!.textContent!.split('/')[1]);
  expect(browser.document.querySelectorAll('.nr-rest-choice')).toHaveLength(2);
  expect(browser.document.querySelector('.nr-hit-dice,[data-rest-character]')).toBeNull();
  click('choose-rest:short');click('rest-roll');
  expect(browser.document.querySelector<HTMLButtonElement>('[data-action="rest:short"]')!.disabled).toBe(true);
  expect(browser.document.querySelector('.nr-context')!.textContent).toContain('40/');
  click('rest-result');
  expect(browser.document.querySelector('.nr-context')!.textContent).toContain('40/');
  expect(browser.document.querySelectorAll('.nr-rolls li')).toHaveLength(1);
  click('rest:short');
  expect(browser.document.querySelector('.nr-context')!.textContent).toContain('46/');
  click('rest-back');click('choose-rest:long');
  expect(browser.document.querySelector('.nr-context')!.textContent).toContain('46/');
  expect(browser.document.querySelector('.nr-hit-dice')).toBeNull();
  click('rest:long');
  expect(browser.document.querySelector('.nr-context strong')!.textContent).toBe(`${maximum}/${maximum}`);
  expect(network).not.toHaveBeenCalled();
});

it('keeps recovery fields and resource status together, retains focus and prevents a second use',()=>{
  click('use-resource');
  expect(browser.document.querySelector('.nr-resource-panel .nr-count')!.textContent).toBe('1/1');
  const field=browser.document.querySelector<HTMLInputElement>('[name="slot-1"]')!;
  field.value='1';field.dispatchEvent(new browser.Event('change',{bubbles:true}));
  expect(browser.document.activeElement).toBe(browser.document.querySelector('[name="slot-1"]'));
  const form=browser.document.querySelector<HTMLFormElement>('form[data-form="arcane"]')!;
  expect(form.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled).toBe(false);
  form.dispatchEvent(new browser.Event('submit',{bubbles:true,cancelable:true}));
  expect(browser.document.querySelector('.nr-resource-panel .nr-count')!.textContent).toBe('0/1');
  expect(browser.document.querySelector<HTMLButtonElement>('form[data-form="arcane"] button[type="submit"]')!.disabled).toBe(true);
  expect(browser.document.querySelector('.nr-resource-panel')!.textContent).toContain('Agotado');
  expect(network).not.toHaveBeenCalled();
});

function checkReviewValues(scope:string,id:string,values:string[]|null) {
  const toggle=browser.document.querySelector<HTMLButtonElement>(`[data-next-list="${scope}"][data-filter-command="toggle"]`)!;
  if(toggle.getAttribute('aria-expanded')==='false')toggle.click();
  const chip=browser.document.querySelector<HTMLButtonElement>(`.nf-chip[data-next-list="${scope}"][data-filter-id="${id}"]`)!;
  if(chip.getAttribute('aria-expanded')!=='true')chip.click();
  const all=()=>browser.document.querySelector<HTMLInputElement>(`input[data-next-list="${scope}"][data-filter-id="${id}"][data-filter-command="check-all"]`)!;
  if(!all().checked||all().indeterminate)all().click();
  if(values===null)return;
  all().click();
  for(const value of values)browser.document.querySelector<HTMLInputElement>(`input[data-next-list="${scope}"][data-filter-id="${id}"][data-filter-command="check"][value="${value}"]`)!.click();
}
function selectReviewFacet(scope:string,id:string,value:string){checkReviewValues(scope,id,value==='all'?null:[value]);}
function reviewFilterCommand(scope:string,command:string,id='') {
  if(id&&['up','down','direction'].includes(command)){const chip=browser.document.querySelector<HTMLButtonElement>(`.nf-chip[data-next-list="${scope}"][data-filter-id="${id}"]`)!;if(chip.getAttribute('aria-expanded')!=='true')chip.click();}
  const button=browser.document.querySelector<HTMLButtonElement>(`button[data-next-list="${scope}"][data-filter-command="${command}"][data-filter-id="${id}"]`)!;
  expect(button.disabled).toBe(false);button.click();
}

it('previews multiple checked options and Todos with partial selection, empty results and retained menu scroll offline',()=>{
  click('route:spells');checkReviewValues('spells','level',['0','3']);
  const all=()=>browser.document.querySelector<HTMLInputElement>('input[data-next-list="spells"][data-filter-id="level"][data-filter-command="check-all"]')!;
  const names=()=>[...browser.document.querySelectorAll('.nc-card .na-name strong')].map(node=>node.textContent).sort();
  expect(names()).toEqual(['Bola de fuego','Descarga de fuego','Luz']);expect(all().checked).toBe(false);expect(all().indeterminate).toBe(true);
  const editor=browser.document.querySelector<HTMLElement>('#filters-spells .nf-editor:not([hidden])')!;editor.scrollTop=60;
  browser.document.querySelector<HTMLInputElement>('input[data-next-list="spells"][data-filter-id="level"][value="1"]')!.click();
  expect(names()).toHaveLength(5);expect(all().checked).toBe(true);expect(all().indeterminate).toBe(false);
  expect(browser.document.querySelector<HTMLElement>('#filters-spells .nf-editor:not([hidden])')!.scrollTop).toBe(60);
  all().click();expect(names()).toEqual([]);all().click();expect(names()).toHaveLength(5);
  expect(browser.document.querySelector('select[data-next-list]')).toBeNull();
  click('route:inventory');checkReviewValues('equipment','kind',['weapon','magic']);
  expect(browser.document.querySelectorAll('.ne-card')).toHaveLength(2);
  expectLocalDrawings();expect(network).not.toHaveBeenCalled();
});
function click(action: string) {
  const button = [...browser.document.querySelectorAll<HTMLButtonElement>("button[data-action]")]
    .find(b => b.getAttribute("data-action") === action)!;
  expect(button, action).toBeDefined();
  button.click();
}
function change(selector: string, value: string) {
  const select = browser.document.querySelector<HTMLSelectElement>("select" + selector)!;
  select.value = value;
  select.dispatchEvent(new browser.Event("change", { bubbles: true }));
}
function expectLocalDrawings() {
  const icons = [...browser.document.querySelectorAll(".ic-sheet svg[data-icon] use")];
  expect(icons.length).toBeGreaterThan(0);
  for (const use of icons) {
    const reference = use.getAttribute("href")!;
    expect(reference.startsWith("#ts-icon-")).toBe(true);
    const symbol = browser.document.getElementById(reference.slice(1));
    expect(symbol?.querySelector("path,line,circle,rect,polyline,polygon,ellipse"), reference).toBeTruthy();
  }
  expect(browser.document.querySelector("i[data-lucide]")).toBeNull();
}

it('keeps identity and its chosen color in the common header while navigating, with synthetic undo', () => {
  const form=browser.document.querySelector<HTMLFormElement>('[data-form="character-color"]')!;
  form.querySelector<HTMLInputElement>('input')!.value='#6f96c4';
  form.dispatchEvent(new browser.Event('submit',{bubbles:true,cancelable:true}));
  const chosen=browser.document.querySelector<HTMLSelectElement>('[name="character"]')!.value;
  for(const route of ['inventory','spells','actions','more','notes','summary']) {
    click('route:'+route);
    expect(browser.document.querySelectorAll('[name="character"]')).toHaveLength(1);
    expect(browser.document.querySelector('.ic-common-header .ic-dashboard')).toBeNull();
    expect(browser.document.querySelectorAll('.ic-main .ic-dashboard')).toHaveLength(route==='summary'?1:0);
    expect(browser.document.querySelector('.ic-common-header [name="character"]')).toBeTruthy();
    expect(browser.document.querySelector<HTMLInputElement>('[name="characterColor"]')!.value).toBe('#6f96c4');
  }
  expect([...browser.document.querySelectorAll('.ic-identity-fields dt')].map(node=>node.textContent)).toEqual(['Raza','Clase','Trasfondo','Alineación']);
  expect(browser.document.querySelector('.ic-context h3, .ic-identity .ic-meta')).toBeNull();
  expect(browser.document.querySelector('.ic-main .ic-dashboard .ic-context .ic-identity-fields')).toBeTruthy();
  const other=[...browser.document.querySelectorAll<HTMLOptionElement>('[name="character"] option')].find(option=>option.value!==chosen)!.value;
  change('[name="character"]',other);
  expect(browser.document.querySelector<HTMLInputElement>('[name="characterColor"]')!.value).not.toBe('#6f96c4');
  change('[name="character"]',chosen);
  click('undo');
  expect(browser.document.querySelector<HTMLInputElement>('[name="characterColor"]')!.value).not.toBe('#6f96c4');
  expect(network).not.toHaveBeenCalled();
});

it('changes the HP fraction and card color together while temporary HP stay separate', () => {
  const card=()=>browser.document.querySelector<HTMLElement>('.ic-vital-pg')!;
  const meter=()=>browser.document.querySelector<HTMLElement>('.ic-hp-meter')!;
  expect(meter().getAttribute('aria-valuenow')).toBe('100');
  const full=card().style.getPropertyValue('--ic-health');
  click('open-hp');browser.document.querySelector<HTMLInputElement>('[name="amount"]')!.value='31';
  browser.document.querySelector<HTMLButtonElement>('[data-hp-operation="damage"]')!.click();
  expect(meter().getAttribute('aria-valuenow')).toBe('50');
  expect(card().style.getPropertyValue('--ic-health')).not.toBe(full);
  click('open-hp');browser.document.querySelector<HTMLInputElement>('[name="amount"]')!.value='50';
  browser.document.querySelector<HTMLButtonElement>('[data-hp-operation="temp"]')!.click();
  expect(meter().getAttribute('aria-valuenow')).toBe('50');
});

describe("standalone redesign prototype", () => {
  it('rolls initiative from the header with shared inspiration and temporary or locked modes, without navigating',()=>{
    const random=vi.spyOn(browser.Math,'random').mockReturnValue(0.5);
    expect(browser.document.querySelector('[aria-label="Tirar iniciativa"]')!.tagName).toBe('BUTTON');
    click('roll-mode:advantage');click('roll-initiative');
    expect(random).toHaveBeenCalledTimes(2);
    expect(browser.document.querySelector('[data-action="roll-mode:advantage"]')!.getAttribute('aria-pressed')).toBe('false');
    click('show-history');expect(browser.document.querySelector('.ic-dialog')!.textContent).toContain('Iniciativa');click('close');
    click('inspiration');click('inspiration');click('roll-mode:disadvantage');
    browser.document.querySelector<HTMLButtonElement>('[data-roll-mode="disadvantage"] [data-action="roll-lock"]')!.click();click('roll-initiative');
    expect(random).toHaveBeenCalledTimes(3);
    expect(browser.document.querySelector('.ic-inspiration')!.getAttribute('data-inspiration-state')).toBe('inactive');
    expect(browser.document.querySelector('[data-action="roll-mode:disadvantage"]')!.getAttribute('aria-pressed')).toBe('true');
    click('roll-initiative');expect(random).toHaveBeenCalledTimes(5);
    expect(browser.document.querySelector('.ic-skills')).toBeTruthy();
    expect(browser.document.querySelector('.ic-dialog')).toBeNull();
    expect(network).not.toHaveBeenCalled();
  });

  it('previews XP, the three inspiration states and a locked next-roll mode in the same canonical sheet', () => {
    expect(browser.document.querySelector('.ic-skills')!.parentElement!.textContent).not.toContain('Modificador');
    const form=browser.document.querySelector('form[data-form="experience"]')!;
    form.querySelector<HTMLInputElement>('input')!.value='15000';
    form.dispatchEvent(new browser.Event('submit',{bubbles:true,cancelable:true}));
    expect(browser.document.querySelector('.ic-xp-ready')!.textContent).toContain('85000 PX');
    expect(browser.document.querySelector('.ic-xp-ready [data-action="open-level"]')).toBeTruthy();
    click('inspiration');expect(browser.document.querySelector('.ic-inspiration')!.textContent).toBe('InspiraciónDisponible');
    expect(browser.document.querySelector('.ic-inspiration')!.classList.contains('ic-inspired')).toBe(true);
    click('inspiration');expect(browser.document.querySelector('.ic-inspiration')!.getAttribute('data-inspiration-state')).toBe('armed');
    expect(browser.document.querySelector('.ic-inspiration')!.textContent).toBe('InspiraciónEn uso');
    const random=vi.spyOn(browser.Math,'random').mockReturnValue(0.5);
    click('roll:history');expect(random).toHaveBeenCalledTimes(2);
    expect(browser.document.querySelector('.ic-inspiration')!.textContent).toBe('InspiraciónInactiva');
    click('roll-mode:advantage');click('roll-lock');click('roll:history');click('roll:history');
    expect(random).toHaveBeenCalledTimes(6);
    expect(browser.document.querySelector('[data-action="roll-lock"]')!.getAttribute('aria-pressed')).toBe('true');
  });

  it('previews zero-HP restrictions, healing and one HP on the third death success', () => {
    click('open-hp');browser.document.querySelector<HTMLInputElement>('input[name="amount"]')!.value='999';
    browser.document.querySelector<HTMLButtonElement>('[data-hp-operation="damage"]')!.click();
    expect(browser.document.querySelector<HTMLButtonElement>('[data-action="roll:history"]')!.disabled).toBe(true);
    expect(browser.document.querySelector('.ic-death p')).toBeNull();
    expect(browser.document.querySelectorAll('.ic-death-mark')).toHaveLength(6);
    expect(browser.document.querySelector('.ic-death-rail')!.firstElementChild!.classList.contains('failures')).toBe(true);
    expect(browser.document.querySelector('.ic-death-rail')!.lastElementChild!.classList.contains('successes')).toBe(true);
    const failure=browser.document.querySelector<HTMLButtonElement>('[data-action="death:failure"]')!;
    expect(failure.getAttribute('aria-label')).toBe('Registrar fallo');
    failure.focus();
    expect(browser.document.getElementById('ic-local-tooltip')!.textContent).toContain('hacia la muerte');
    click('death:failure');
    expect(browser.document.querySelector('.ic-death-path.failures .achieved')!.getAttribute('data-step')).toBe('1');
    expectLocalDrawings();
    click('death:reset');
    expect(browser.document.querySelector('.ic-death .achieved')).toBeNull();
    click('death:success');click('death:success');
    expect(browser.document.querySelectorAll('.ic-death-path.successes .achieved')).toHaveLength(2);
    expect(browser.document.querySelector('.ic-death-meter')!.getAttribute('aria-label')).toBe('2 éxitos y 0 fallos');
    click('death:success');
    expect(browser.document.querySelector('.ic-vital-value')!.textContent).toBe('1 / 62');
    expect(browser.document.querySelector('[data-action="death:success"]')).toBeNull();
  });

  it("explains numeric properties and recalculates skill, save, passive and roll together after an edit", () => {
    const skill = () => browser.document.querySelector<HTMLButtonElement>('[data-action="roll:investigation"]')!;
    const passive = () => browser.document.querySelector<HTMLElement>('[data-passive="investigation"]')!;
    expect(skill().textContent).toBe('+7');
    expect(skill().getAttribute('data-tooltip')).toBe('Investigación\n+3 Inteligencia (puntaje 16)\n+4 Competencia · nivel 10');
    expect(passive().querySelector('strong')!.textContent).toBe('17');
    expect(passive().getAttribute('data-tooltip')).toBe('Investigación pasiva\n10 Base\n+3 Inteligencia (puntaje 16)\n+4 Competencia · nivel 10');
    const speed = browser.document.querySelector<HTMLElement>('.ic-vital[aria-label^="Velocidad"]')!;
    speed.focus();
    expect(browser.document.getElementById('ic-local-tooltip')!.textContent).toContain('30 pies Base registrada en ficha');
    expect(speed.dataset.tooltip).toContain('Origen de la velocidad base sin detallar');
    const armor = browser.document.querySelector('[data-action="open-armor"]')!;
    expect(armor.getAttribute('data-tooltip')).toContain('Armadura, escudo y otros aportes sin detallar');
    expect(browser.document.querySelector('.ic-resource-count')!.getAttribute('data-tooltip')).toContain('1 Máximo registrado\n+0 Usos consumidos');
    click('open-character-edit');
    browser.document.querySelector<HTMLInputElement>('input[name="int"]')!.value = '18';
    browser.document.querySelector<HTMLButtonElement>('form[data-form="character-edit"] button[type="submit"]')!.click();
    expect(skill().textContent).toBe('+8');
    expect(skill().dataset.tooltip).toContain('+4 Inteligencia (puntaje 18)');
    expect(passive().querySelector('strong')!.textContent).toBe('18');
    expect(browser.document.querySelector('[data-action="roll-save:int"]')!.textContent).toBe('+8');
    vi.spyOn(browser.Math, 'random').mockReturnValue(0.5);
    skill().click();
    expect(browser.document.querySelector('.ic-toast')).toBeNull();
    click('show-history');
    expect(browser.document.querySelector('[role="dialog"]')!.textContent).toContain('Investigación · d20 11 · 11 +8 = 19');
    click('close');
    change('[name="character"]', 'mira');
    expect(skill().textContent).toBe('+6');
    expect(skill().dataset.tooltip).toContain('+3 Competencia · nivel 5');
  });

  it("names positive and negative sources, expertise and passive-only effects without changing state on focus", async () => {
    await browser.happyDOM.abort();
    browser = openPrototype(`
      data.characters.delerion.skillTraining.investigation=2;
      data.characters.delerion.numberBonuses={
        'skill:investigation':[{value:1,label:'Objeto de ejemplo'},{value:-2,label:'Penalización de ejemplo'}],
        'save:int':[{value:1,label:'Rasgo de ejemplo'}],
        'speed':[{value:10,label:'Botas de ejemplo',unit:' pies'}],
        'passive:investigation':[{value:5,label:'Rasgo de atención'}]
      };
    `);
    const random = vi.spyOn(browser.Math, 'random').mockReturnValue(0.5);
    const investigation = browser.document.querySelector<HTMLButtonElement>('[data-action="roll:investigation"]')!;
    expect(investigation.textContent).toBe('+10');
    investigation.focus();
    const tooltip = browser.document.getElementById('ic-local-tooltip')!;
    expect(tooltip.textContent).toBe('Investigación\n+3 Inteligencia (puntaje 16)\n+8 Pericia (2 × competencia) · nivel 10\n+1 Objeto de ejemplo\n-2 Penalización de ejemplo');
    expect(browser.document.querySelector('[data-passive="investigation"] strong')!.textContent).toBe('25');
    expect(browser.document.querySelector('[data-passive="investigation"]')!.getAttribute('data-tooltip')).toContain('+5 Rasgo de atención');
    expect(browser.document.querySelector('[data-action="roll-save:int"]')!.textContent).toBe('+8');
    expect(browser.document.querySelector('[data-action="roll-save:int"]')!.getAttribute('data-tooltip')).toContain('+1 Rasgo de ejemplo');
    expect(browser.document.querySelector('.ic-vital[aria-label="Velocidad: 40 pies"]')!.textContent).toContain('40 pies');
    expect(browser.document.querySelector('.ic-vital[aria-label="Velocidad: 40 pies"]')!.getAttribute('data-tooltip')).toContain('+10 pies Botas de ejemplo');
    expect(random).not.toHaveBeenCalled();
    expect(browser.document.querySelector<HTMLButtonElement>('[data-action="undo"]')!.disabled).toBe(true);
    investigation.click(); click('show-history');
    expect(browser.document.querySelector('[role="dialog"]')!.textContent).toContain('Investigación · d20 11 · 11 +10 = 21');
    expect(network).not.toHaveBeenCalled();
  });

  it("applies HP operations from three icon buttons beside the amount and cancels without changes", () => {
    const hp = () => browser.document.querySelector('.ic-vital[data-action="open-hp"] .ic-vital-value')!.textContent;
    const amount = (value: string) => {
      const input = browser.document.querySelector<HTMLInputElement>('form[data-form="hp"] input[name="amount"]')!;
      input.value = value;
      input.dispatchEvent(new browser.Event('input', { bubbles: true }));
      return input;
    };
    const apply = (operation: string) => browser.document.querySelector<HTMLButtonElement>(`[data-hp-operation="${operation}"]`)!.click();
    click('open-hp');
    const form = browser.document.querySelector('form[data-form="hp"]')!;
    expect(form.querySelector('select')).toBeNull();
    const buttons = [...form.querySelectorAll('button')];
    expect(buttons).toHaveLength(4);
    expect(buttons.map(b => b.getAttribute('data-tooltip'))).toEqual(['Curar', 'Dañar', 'Puntos de golpe temporales', 'Cancelar']);
    for (const button of buttons) {
      expect(button.textContent).toBe('');
      expect(button.getAttribute('aria-label')).toBe(button.getAttribute('data-tooltip'));
    }
    expectLocalDrawings();
    const input = amount('9');
    const enter = new browser.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    input.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(true);
    apply('damage');
    expect(hp()).toBe('53 / 62');
    click('open-hp'); amount('4'); apply('temp');
    expect(hp()).toBe('53 / 62+4 temporales');
    click('open-hp'); amount('6'); apply('damage');
    expect(hp()).toBe('51 / 62');
    click('open-hp'); amount('99'); apply('heal');
    expect(hp()).toBe('62 / 62');
    click('open-hp'); amount('12'); click('close');
    expect(browser.document.querySelector('[role="dialog"]')).toBeNull();
    expect(hp()).toBe('62 / 62');
    click('undo');
    expect(hp()).toBe('51 / 62'); // Cancel must not add an undo entry.
  });

  it("uses the same direct HP controls for the selected GM combatant", () => {
    change('#ic-review-role', 'gm');
    click('select-actor:guardian'); click('open-actor-hp');
    const input = browser.document.querySelector<HTMLInputElement>('input[name="amount"]')!;
    input.value = '8';
    browser.document.querySelector<HTMLButtonElement>('[data-hp-operation="damage"]')!.click();
    expect(browser.document.querySelector('.ic-entry-selected .ic-read')!.textContent).toBe('PG 20/40');
    click('open-actor-hp');
    browser.document.querySelector<HTMLInputElement>('input[name="amount"]')!.value = '1';
    browser.document.querySelector<HTMLButtonElement>('[data-hp-operation="heal"]')!.click();
    expect(browser.document.querySelector('[role="dialog"]')).toBeNull();
    expect(browser.document.querySelector('.ic-entry-selected .ic-read')!.textContent).toBe('PG 21/40');
    change('#ic-review-role', 'player');
    expect(browser.document.querySelector('.ic-vital-value')!.textContent).toBe('62 / 62');
  });

  it("includes actual heart, shield and skill drawings without a viewer, CDN or network", () => {
    expect("lucide" in browser).toBe(false);
    expect("openai" in browser).toBe(false);
    expect(browser.document.querySelectorAll(".ic-ability")).toHaveLength(6);
    expect(browser.document.querySelectorAll(".ic-skill")).toHaveLength(18);
    expect(browser.document.querySelector('.ic-vital use[href="#ts-icon-heart"]')).toBeTruthy();
    expect(browser.document.querySelector('.ic-vital use[href="#ts-icon-shirt"]')).toBeTruthy();
    expectLocalDrawings();
    expect(network).not.toHaveBeenCalled();
    expect(browser.document.querySelector('script[src],link[href],img[src],iframe')).toBeNull();
  });

  it("keeps local drawings after player and GM navigation replaces the content", () => {
    for (const route of ["actions", "spells", "inventory", "summary"]) {
      click("route:" + route); expectLocalDrawings();
    }
    for (const route of ["traits", "progression", "notes", "extras", "lore", "commerce", "settings"]) {
      click("route:more"); click("route:" + route); expectLocalDrawings();
    }
    change("#ic-review-role", "gm");
    for (const route of ["encounter", "roster", "content", "lore"]) {
      click("route:" + route); expectLocalDrawings();
    }
    expect(browser.document.querySelector('nav[aria-label="Navegación principal"] [data-action="route:more"]')).toBeNull();
    expect(network).not.toHaveBeenCalled();
  });

  it("shows a local tooltip on keyboard focus, links its accessible description and closes with Escape", () => {
    const hp = browser.document.querySelector<HTMLButtonElement>('.ic-vital[data-action="open-hp"]')!;
    const before = hp.textContent;
    const tooltip = browser.document.querySelector<HTMLElement>("#ic-local-tooltip")!;
    hp.focus();
    expect(tooltip.hidden).toBe(false);
    expect(tooltip.textContent).toContain("Puntos de golpe");
    expect(hp.getAttribute("aria-describedby")).toBe(tooltip.id);
    hp.dispatchEvent(new browser.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(tooltip.hidden).toBe(true);
    expect(hp.hasAttribute("aria-describedby")).toBe(false);
    expect(browser.document.activeElement).toBe(hp);
    expect(hp.textContent).toBe(before);
    expect(browser.document.querySelector('[role="dialog"]')).toBeNull();
    const skill = browser.document.querySelector('[data-action="roll:history"]')!;
    skill.dispatchEvent(new browser.Event("pointerover", { bubbles: true }));
    expect(tooltip.hidden).toBe(false);
    expect(tooltip.textContent).toBe("Historia\n+3 Inteligencia (puntaje 16)");
    browser.document.querySelector<HTMLButtonElement>('.ic-ability[data-ability="str"]')!.focus();
    expect(tooltip.textContent).toContain("Fuerza · puntaje 10");
    expect(tooltip.textContent).toContain("(10 − 10) ÷ 2, redondeado hacia abajo");
    expect(browser.document.querySelector('[role="dialog"]')).toBeNull();
    click("route:actions");
    expect(tooltip.hidden).toBe(true);
  });

  it("exposes local review controls without the conversation's controls helper", () => {
    expect("Tweak" in browser).toBe(false);
    change("#ic-review-width", "320");
    expect(browser.document.querySelector(".ic-sheet")!.getAttribute("style")).toContain("320px");
    change("#ic-review-icons", "hide");
    expect(browser.document.querySelector(".ic-sheet")!.getAttribute("data-glyphs")).toBe("false");
    change("#ic-review-icons", "show");
    expect(browser.document.querySelector(".ic-sheet")!.getAttribute("data-glyphs")).toBe("true");
    expectLocalDrawings();
  });

  it('previews action categories, numeric tooltips and resource costs without giving non-attacks attack or damage controls', () => {
    click('route:actions');
    expect(browser.document.querySelector('.na-heading')!.textContent).toContain('Ejemplo');
    expect(browser.document.querySelectorAll('.na-card')).toHaveLength(5);
    expect(browser.document.querySelector('.na-damage-type[data-damage-tone="bludgeoning"]')!.textContent).toBe('Contundente');
    expect(browser.document.querySelector('.na-damage-type[data-damage-tone="piercing"]')!.textContent).toBe('Perforante');
    expectLocalDrawings();
    selectReviewFacet('actions','category','attack');
    expect(browser.document.querySelectorAll('.na-card')).toHaveLength(2);
    expect(browser.document.querySelector('.na-action-card > .na-card-meta .na-demo-controls')).toBeTruthy();
    const attack=browser.document.querySelector<HTMLElement>('.na-fact.na-attack')!;
    attack.focus();
    expect(browser.document.getElementById('ic-local-tooltip')!.textContent).toBe('Ataque de ejemplo: 1d20+7');
    expect(browser.document.querySelector('[data-action="demo-action-attack:attack"]')!.getAttribute('aria-label')).toBe('Tirar ataque de Ataque de bastón');
    selectReviewFacet('actions','category','reaction');
    expect(browser.document.querySelectorAll('.na-card')).toHaveLength(1);
    expect(browser.document.querySelector('.na-card')!.textContent).toContain('Reacción defensiva');
    expect(browser.document.querySelector('[data-action^="roll-action:"], [data-action^="roll-damage:"]')).toBeNull();
    selectReviewFacet('actions','category','bonus-action');
    expect(browser.document.querySelector('.na-card')!.textContent).toContain('Paso fugaz');
    selectReviewFacet('actions','category','other');
    const charge=()=>browser.document.querySelector<HTMLElement>('.na-fact')!.textContent;
    expect(charge()).toBe('2/3');
    click('route:inventory');click('use-item:ring');click('demo-item-result:ring');click('demo-item-cancel:ring');click('route:actions');expect(charge()).toBe('1/3');
    click('undo'); expect(charge()).toBe('2/3');
    expect(network).not.toHaveBeenCalled();
  });

  it('previews compact spells, preparation, ritual casting and spell slots with offline icons and local filters', () => {
    click('route:spells');
    expect(browser.document.querySelectorAll('.nc-card')).toHaveLength(5);
    expectLocalDrawings();
    const remaining=()=>browser.document.querySelector('[aria-label="Espacios de nivel 1"]')!.getAttribute('aria-valuenow');
    expect(remaining()).toBe('3');
    selectReviewFacet('spells','level','3');
    expect(browser.document.querySelectorAll('.nc-card')).toHaveLength(1);
    expect(browser.document.querySelector('.nc-card')!.getAttribute('data-spell-school')).toBe('evocation');
    expect(browser.document.querySelector('.nc-card .na-name small')!.textContent).toBe('N3');
    const school=browser.document.querySelector<HTMLButtonElement>('.nc-school')!;
    expect(school.getAttribute('aria-label')).toBe('Escuela: Evocación');
    school.focus();
    expect(browser.document.getElementById('ic-local-tooltip')!.textContent).toBe('Escuela: Evocación');
    school.dispatchEvent(new browser.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
    expect(browser.document.querySelector<HTMLElement>('#ic-local-tooltip')!.hidden).toBe(true);
    expect(browser.document.querySelector('.na-fact.na-attack')!.textContent).toBe('DES 15');
    expect(browser.document.querySelector('.na-fact.na-attack use')!.getAttribute('href')).toBe('#ts-icon-shield-check');
    expect(browser.document.querySelector('.na-fact.na-attack')!.getAttribute('data-tooltip')).toContain('Salvación de Destreza');
    expect(browser.document.querySelector('.na-fact.na-damage')!.textContent).toBe('8d6');
    expect(browser.document.querySelector('.na-damage-type[data-damage-tone="fire"]')!.textContent).toBe('Fuego');
    expect(browser.document.querySelector('[data-action="cast-spell:fireball"]')).toBeNull();
    click('spell-damage:fireball');
    expect(browser.document.querySelector('form[data-form="cast"]')).toBeNull();
    expect(browser.document.querySelector('[data-action="spell-result:fireball"]')).toBeTruthy();
    click('spell-result:fireball');
    expect(browser.document.querySelector('[data-action="spell-result:fireball"]')).toBeNull();
    selectReviewFacet('spells','level','all');selectReviewFacet('spells','preparation','unprepared');
    expect(browser.document.querySelectorAll('.nc-card')).toHaveLength(1);
    const ritual=browser.document.querySelector<HTMLElement>('.nc-tag.ritual')!;ritual.focus();
    expect(browser.document.getElementById('ic-local-tooltip')!.textContent).toBe('Admite ritual');
    expect(browser.document.querySelector('.nc-card [data-action^="prepare:"]')).toBeNull();
    click('open-preparation');browser.document.querySelector<HTMLInputElement>('[name="prepared-detect"]')!.checked=true;
    browser.document.querySelector('form[data-form="preparation"]')!.dispatchEvent(new browser.Event('submit',{bubbles:true,cancelable:true}));
    expect(browser.document.querySelector('.nc-card')).toBeNull();
    click('spell-reset');
    click('cast-spell:shield');
    expect(browser.document.querySelector('form[data-form="cast"]')).toBeNull();
    expect(remaining()).toBe('2');
    browser.document.querySelector<HTMLSelectElement>('[data-demo-spell-slot="detect"]')!.value='ritual';
    click('cast-spell:detect');
    expect(remaining()).toBe('2');
    const input=browser.document.querySelector<HTMLInputElement>('[data-search]')!;
    input.value='inexistente';input.dispatchEvent(new browser.Event('input',{bubbles:true}));
    expect(browser.document.querySelector('.nc-card')).toBeNull();
    click('spell-reset');expect(browser.document.querySelectorAll('.nc-card')).toHaveLength(5);
    expect(network).not.toHaveBeenCalled();
  });

  it('previews folded filters and sortable priorities offline with an independent panel for each list', () => {
    click('route:spells');
    const names=()=>[...browser.document.querySelectorAll('.nc-card .na-name strong')].map(node=>node.textContent);
    expect(browser.document.querySelector<HTMLElement>('#filters-spells')!.hidden).toBe(true);
    reviewFilterCommand('spells','toggle');
    const source=browser.document.querySelector<HTMLElement>('.nf-chip[data-next-list="spells"][data-filter-id="level"]')!;
    const target=browser.document.querySelector<HTMLElement>('.nf-chip[data-next-list="spells"][data-filter-id="castingTime"]')!;
    vi.spyOn(target,'getBoundingClientRect').mockReturnValue(new browser.DOMRect(0,0,100,26));
    for(const [type,element] of [['dragstart',source],['dragover',target],['drop',target]] as const){const event=new browser.Event(type,{bubbles:true,cancelable:true});Object.assign(event,{clientX:95,clientY:5});element.dispatchEvent(event);}
    expect(names()).toEqual(['Luz','Descarga de fuego','Detectar magia','Bola de fuego','Escudo']);
    reviewFilterCommand('spells','up','damage');reviewFilterCommand('spells','up','damage');
    reviewFilterCommand('spells','direction','damage');
    expect(names()).toEqual(['Descarga de fuego','Bola de fuego','Luz','Detectar magia','Escudo']);
    selectReviewFacet('spells','damage','true');selectReviewFacet('spells','concentration','false');
    expect(names()).toEqual(['Descarga de fuego','Bola de fuego']);
    expect(browser.document.querySelector('.nc-card .na-damage svg')!.getAttribute('data-icon')).toBe('swords');
    reviewFilterCommand('spells','edit','damage');
    const value=browser.document.querySelector<HTMLElement>('input[data-next-list="spells"][data-filter-id="damage"][data-filter-command="check-all"]')!;
    value.focus();value.dispatchEvent(new browser.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
    expect(browser.document.querySelector<HTMLElement>('#filters-spells')!.hidden).toBe(false);
    expect(browser.document.activeElement?.getAttribute('data-filter-id')).toBe('damage');
    browser.document.activeElement!.dispatchEvent(new browser.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
    expect(browser.document.querySelector<HTMLElement>('#filters-spells')!.hidden).toBe(true);
    expect(browser.document.activeElement?.getAttribute('data-filter-command')).toBe('toggle');
    click('route:inventory');expect(browser.document.querySelector<HTMLElement>('#filters-equipment')!.hidden).toBe(true);
    reviewFilterCommand('equipment','toggle');reviewFilterCommand('equipment','down','kind');
    click('route:actions');expect(browser.document.querySelector<HTMLElement>('#filters-actions')!.hidden).toBe(true);
    click('route:spells');expect(names()).toEqual(['Descarga de fuego','Bola de fuego']);
    expectLocalDrawings();expect(network).not.toHaveBeenCalled();
  });

  it('shows equip and attunement controls inside the synthetic inventory editor',()=>{
    click('route:inventory');click('manage-item:ring');
    const editor=()=>browser.document.querySelector('.ic-dialog .ie-equipment')!;
    const use=(action:string)=>editor().querySelector<HTMLButtonElement>(`[data-action="${action}:ring"]`)!.click();
    expect(editor().textContent).toContain('1/3');use('attune');expect(editor().textContent).toContain('0/3');
    use('equip');expect(editor().querySelector<HTMLButtonElement>('[data-action="attune:ring"]')!.disabled).toBe(true);
    use('equip');use('attune');expect(editor().textContent).toContain('Sintonizado');expect(editor().textContent).toContain('1/3');
    expectLocalDrawings();expect(network).not.toHaveBeenCalled();
  });

  it('hides potion recipients behind Dar a and waits for a synthetic result before healing another character',async()=>{
    await browser.happyDOM.abort();browser=openPrototype('char().hp=40;data.characters.mira.hp=5;');
    click('route:inventory');let give=browser.document.querySelector<HTMLDetailsElement>('.ne-give')!;
    expect(give.open).toBe(false);expect(give.querySelector('summary')!.textContent).toContain('Dar a');
    give.open=true;const target=give.querySelector<HTMLSelectElement>('select')!;target.value='mira';target.dispatchEvent(new browser.Event('change',{bubbles:true}));
    click('give-item:potion');expect(browser.document.querySelector('[data-action="demo-item-result:potion"]')).toBeTruthy();
    click('demo-item-result:potion');expect(browser.document.querySelector('[data-equipment-kind="consumable"] .ne-quantity')!.textContent).toBe('×1');
    click('route:summary');expect(browser.document.querySelector('.ic-vital-pg')!.textContent).toContain('40');
    change('[name="character"]','mira');expect(browser.document.querySelector('.ic-vital-pg')!.textContent).toContain('10');
    expectLocalDrawings();expect(network).not.toHaveBeenCalled();
  });

  it('previews compact equipment, public filters, equip/attune states, charge use and transfers with offline help', () => {
    click('route:inventory');
    expect(browser.document.querySelectorAll('.ne-card')).toHaveLength(4);
    expectLocalDrawings();
    const unknown=browser.document.querySelector('[data-equipment-kind="unknown"]')!;
    expect(unknown.textContent).toContain('A****** *** *******');
    expect(unknown.innerHTML).not.toMatch(/Amuleto del susurro|Identidad y capacidades|ne-charges|use-item:unknown/);
    expect(browser.document.querySelector('input[data-next-list="equipment"][data-filter-id="kind"][value="magic"]')!.closest('label')!.textContent).toBe('Mágico 1 (1)');
    selectReviewFacet('equipment','kind','magic');
    expect(browser.document.querySelectorAll('.ne-card')).toHaveLength(1);
    expect(browser.document.querySelector('.ne-tag.attuned')).toBeTruthy();
    click('attune:ring');expect(browser.document.querySelector('.ne-tag.pending')).toBeTruthy();
    click('undo');expect(browser.document.querySelector('.ne-tag.attuned')).toBeTruthy();
    click('equip:ring');expect(browser.document.querySelector('.ne-tag.equipped')).toBeNull();
    click('undo');expect(browser.document.querySelector('.ne-tag.equipped')).toBeTruthy();
    click('use-item:ring');expect(browser.document.querySelector('[role="progressbar"]')!.getAttribute('aria-valuenow')).toBe('2');click('demo-item-result:ring');click('demo-item-damage:ring');click('demo-item-result:ring');expect(browser.document.querySelector('[role="progressbar"]')!.getAttribute('aria-valuenow')).toBe('1');
    click('undo');expect(browser.document.querySelector('[role="progressbar"]')!.getAttribute('aria-valuenow')).toBe('2');
    const transfer=browser.document.querySelector<HTMLElement>('[data-action="open-transfer:ring"]')!;transfer.focus();
    expect(browser.document.getElementById('ic-local-tooltip')!.textContent).toBe('Transferir Anillo de los ecos');
    click('open-transfer:ring');expect(browser.document.querySelector('[data-form="transfer"]')).toBeTruthy();
    click('close');
    selectReviewFacet('equipment','kind','armor');expect(browser.document.querySelector('.ne-card')).toBeNull();
    click('inventory-reset');expect(browser.document.querySelectorAll('.ne-card')).toHaveLength(4);
    const input=browser.document.querySelector<HTMLInputElement>('[data-search]')!;input.value='Amuleto del susurro';input.dispatchEvent(new browser.Event('input',{bubbles:true}));
    expect(browser.document.querySelector('.ne-card')).toBeNull();
    click('inventory-reset');click('open-currency');expect(browser.document.querySelector('[data-form="currency"]')).toBeTruthy();
    expect(network).not.toHaveBeenCalled();
  });

  it("rolls once immediately from an icon button, without opening a secondary panel", () => {
    const random = vi.spyOn(browser.Math, "random").mockReturnValue(0.5);
    expect([...browser.document.querySelectorAll('.ic-skill')].map(button => button.getAttribute('data-action'))).toEqual([
      'roll:athletics', 'roll:acrobatics', 'roll:sleight', 'roll:stealth',
      'roll:arcana', 'roll:history', 'roll:investigation', 'roll:nature', 'roll:religion',
      'roll:medicine', 'roll:perception', 'roll:insight', 'roll:survival', 'roll:animals',
      'roll:deception', 'roll:performance', 'roll:intimidation', 'roll:persuasion',
    ]);
    for (const button of browser.document.querySelectorAll('.ic-ability,.ic-skill')) {
      expect(button.textContent).toMatch(/^[+-]\d+$/);
      expect(button.querySelector('svg use')).toBeTruthy();
      expect(button.getAttribute('data-tooltip')).toBeTruthy();
    }
    const history = browser.document.querySelector<HTMLButtonElement>('.ic-skill[data-action="roll:history"]')!;
    expect(history.textContent).toBe("+3");
    expect(history.getAttribute("aria-label")).toContain("Historia");
    history.focus();
    history.dispatchEvent(new browser.Event("pointerover", { bubbles: true }));
    expect(random).not.toHaveBeenCalled();
    history.click();
    expect(random).toHaveBeenCalledTimes(1);
    expect(browser.document.querySelector('.ic-toast')).toBeNull();
    expect(browser.document.querySelector('.ic-main .ic-detail,[role="dialog"]')).toBeNull();
    expect(browser.document.querySelectorAll('.ic-skills')).toHaveLength(1);
    expect(browser.document.querySelector('.ic-skill-group,.ic-skills h4')).toBeNull();
    const dexterity = browser.document.querySelector<HTMLButtonElement>('.ic-ability[data-action="roll-ability:dex"]')!;
    expect(dexterity.textContent).toBe("+2");
    dexterity.click();
    expect(random).toHaveBeenCalledTimes(2);
    expect(browser.document.querySelector('.ic-toast')).toBeNull();
    expect(browser.document.querySelector('.ic-main .ic-detail,[role="dialog"]')).toBeNull();
    click('show-history');
    const historyText=browser.document.querySelector('[role="dialog"]')!.textContent;
    expect(historyText).toContain("Historia · d20 11 · 11 +3 = 14");
    expect(historyText).toContain("Destreza · d20 11 · 11 +2 = 13");
    expect(network).not.toHaveBeenCalled();
  });

  it("keeps each saving throw directly below its ability and uses its own modifier", () => {
    const pairs = [...browser.document.querySelectorAll('.ic-attribute-pair')];
    expect(pairs).toHaveLength(6);
    expect(pairs.map(pair => pair.getAttribute('data-ability'))).toEqual(['str','dex','con','int','wis','cha']);
    for (const pair of pairs) {
      const ability = pair.querySelector('.ic-ability')!;
      const save = pair.querySelector('.ic-save')!;
      expect(ability.nextElementSibling).toBe(save);
      expect(save.getAttribute('data-ability')).toBe(ability.getAttribute('data-ability'));
      expect(save.querySelector('use')!.getAttribute('href')).toBe('#ts-icon-shield-check');
    }
    const intelligence = browser.document.querySelector('.ic-ability[data-ability="int"]')!;
    const save = browser.document.querySelector<HTMLButtonElement>('.ic-save[data-ability="int"]')!;
    expect(intelligence.textContent).toBe('+3');
    expect(save.textContent).toBe('+7');
    expect(save.getAttribute('data-tooltip')).toBe('Salvación de Inteligencia\n+3 Inteligencia (puntaje 16)\n+4 Competencia · nivel 10');
    const random = vi.spyOn(browser.Math, 'random').mockReturnValue(0.5);
    save.focus();
    expect(random).not.toHaveBeenCalled();
    save.click();
    expect(random).toHaveBeenCalledTimes(1);
    expect(browser.document.querySelector('.ic-toast')).toBeNull();
    expect(browser.document.querySelector('.ic-main [role="dialog"]')).toBeNull();
    expect([...browser.document.querySelectorAll('summary')].some(s => s.textContent?.includes('Salvaciones'))).toBe(false);
    click('show-history');
    expect(browser.document.querySelector('[role="dialog"]')!.textContent).toContain('Salvación de Inteligencia · d20 11 · 11 +7 = 18');
  });

  it("fills skills down each column and recalculates rows for width and label changes", () => {
    const grid = () => browser.document.querySelector<HTMLElement>('.ic-skills')!;
    const sequence = () => [...grid().querySelectorAll('.ic-skill')].map(s => s.getAttribute('data-action'));
    const initialOrder = sequence();
    expect(browser.getComputedStyle(grid()).gridAutoFlow).toBe('column');
    expect(grid().style.getPropertyValue('--ic-skill-columns')).toBe('6');
    expect(grid().style.getPropertyValue('--ic-skill-rows')).toBe('3');
    change('#ic-review-width', '320');
    expect(grid().style.getPropertyValue('--ic-skill-columns')).toBe('4');
    expect(grid().style.getPropertyValue('--ic-skill-rows')).toBe('5');
    expect(sequence()).toEqual(initialOrder);
    click('route:more'); click('route:settings'); change('[name="labels"]','full'); click('route:summary');
    expect(grid().style.getPropertyValue('--ic-skill-columns')).toBe('1');
    expect(grid().style.getPropertyValue('--ic-skill-rows')).toBe('18');
    expect(sequence()).toEqual(initialOrder);
  });

  it("fills a single condition grid by column with good conditions first and a stable active summary", () => {
    const section = () => browser.document.querySelector<HTMLElement>('.ic-conditions')!;
    const toggle = () => section().querySelector<HTMLButtonElement>('.ic-conditions-toggle')!;
    const choices = () => section().querySelector<HTMLElement>('[aria-label="Seleccionar condiciones"]')!;
    const active = () => section().querySelector<HTMLElement>('[data-active-conditions]')!;
    const selected = () => [...active().querySelectorAll('[data-condition-active]')];
    const groupNames = (kind: string) => [...choices().querySelectorAll(`button[data-condition-kind="${kind}"]`)].map(button=>button.getAttribute('data-tooltip'));
    expect(toggle().getAttribute('aria-expanded')).toBe('false');
    expect(choices().hidden).toBe(true);
    expect(active().hidden).toBe(false);
    expect(selected()).toHaveLength(0);
    expect(section().querySelector('.ic-condition-header')!.nextElementSibling).toBe(active());
    expect(groupNames('good')).toEqual(['Acelerar','Bendición','Concentración','Furia','Guía','Heroísmo','Invisible','Santuario']);
    expect(groupNames('bad')).toEqual(['Agarrado','Agotamiento','Apresado','Asustado','Aturdido','Cegado','Derribado','Ensordecido','Envenenado','Hechizado','Incapacitado','Inconsciente','Maleficio','Paralizado','Perdición','Petrificado','Ralentizado','Recargando']);
    expect(section().querySelector('.ic-condition-group,.ic-condition-label')).toBeNull();
    expect([...choices().children].every(child=>child.tagName==='BUTTON')).toBe(true);
    expect([...choices().querySelectorAll('button')].map(button=>button.getAttribute('data-condition-kind'))).toEqual([...Array(8).fill('good'),...Array(18).fill('bad')]);
    expect(browser.getComputedStyle(choices()).gridAutoFlow).toBe('column');
    expect(browser.getComputedStyle(active()).gridAutoFlow).toBe('column');
    expect(choices().children).toHaveLength(26);
    expect(choices().style.getPropertyValue('--ic-condition-columns')).toBe('13');
    expect(choices().style.getPropertyValue('--ic-condition-rows')).toBe('2');
    toggle().click();
    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    expect(choices().hidden).toBe(false);
    for (const button of choices().querySelectorAll('button')) {
      expect(button.textContent).toBe('');
      expect(button.querySelector('svg use')).toBeTruthy();
      expect(button.getAttribute('data-tooltip')).toBe(button.getAttribute('aria-label'));
    }
    const random = vi.spyOn(browser.Math, 'random');
    click('condition:Envenenado');
    click('condition:Derribado');
    click('condition:Bendición');
    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    expect(choices().querySelector('[data-action="condition:Envenenado"]')).toBeNull();
    expect(choices().querySelector('[data-action="condition:Derribado"]')).toBeNull();
    expect(choices().querySelector('[data-action="condition:Bendición"]')).toBeNull();
    expect(choices().querySelectorAll('button')).toHaveLength(23);
    expect(selected().map(button=>button.getAttribute('data-tooltip'))).toEqual(['Bendición','Derribado','Envenenado']);
    expect(selected().every(button=>button.getAttribute('aria-pressed')==='true'&&button.classList.contains('ic-condition-active'))).toBe(true);
    expect(active().style.getPropertyValue('--ic-condition-rows')).toBe('1');
    const summaryOrder=selected().map(button=>button.getAttribute('data-tooltip'));
    change('#ic-review-width','320');
    expect(choices().style.getPropertyValue('--ic-condition-columns')).toBe('7');
    expect(choices().style.getPropertyValue('--ic-condition-rows')).toBe('4');
    expect(selected().map(button=>button.getAttribute('data-tooltip'))).toEqual(summaryOrder);
    expect(browser.document.querySelector('[role="dialog"]')).toBeNull();
    toggle().focus();
    const summaryBeforeCollapse=active().innerHTML;
    toggle().click();
    expect(choices().hidden).toBe(true);
    expect(active().hidden).toBe(false);
    expect(active().innerHTML).toBe(summaryBeforeCollapse);
    toggle().click();
    expect(active().innerHTML).toBe(summaryBeforeCollapse);
    toggle().click();
    const poisoned = active().querySelector<HTMLButtonElement>('[data-condition-active="Envenenado"]')!;
    poisoned.focus();
    expect(browser.document.getElementById('ic-local-tooltip')!.textContent).toBe('Envenenado');
    poisoned.click();
    expect(selected().map(button=>button.getAttribute('data-tooltip'))).toEqual(['Bendición','Derribado']);
    expect(choices().querySelector('[data-action="condition:Envenenado"]')).toBeTruthy();
    expect(browser.document.activeElement).toBe(toggle());
    click('undo');
    expect(selected()).toHaveLength(3);
    click('redo');
    expect(selected()).toHaveLength(2);
    expect(random).not.toHaveBeenCalled();
    change('[name="character"]','varka');
    expect(selected()).toHaveLength(0);
    expect(toggle().getAttribute('aria-expanded')).toBe('false');
    change('[name="character"]','delerion');
    expect(selected()).toHaveLength(2);
    click('route:spells'); click('cast-spell:detect');
    click('route:summary');
    expect(active().querySelector('[data-condition-active="Concentración"]')).toBeTruthy();
    expect(toggle().getAttribute('aria-expanded')).toBe('false');
  });

  it("reuses the collapsible conditions for companions and combatants without changing a different sheet", () => {
    click('route:more'); click('route:extras');
    browser.document.querySelector<HTMLButtonElement>('.ic-conditions-toggle')!.click();
    click('condition:Envenenado');
    expect(browser.document.querySelector('[data-action="condition:Envenenado"]')!.getAttribute('aria-pressed')).toBe('true');
    click('route:summary');
    expect(browser.document.querySelectorAll('[data-condition-active]')).toHaveLength(0);
    change('#ic-review-role','gm');
    click('select-actor:guardian');
    browser.document.querySelector<HTMLButtonElement>('.ic-conditions-toggle')!.click();
    click('condition:Derribado');
    browser.document.querySelector<HTMLButtonElement>('.ic-conditions-toggle')!.click();
    expect(browser.document.querySelector('[data-condition-active="Derribado"]')).toBeTruthy();
    click('select-actor:delerion');
    expect(browser.document.querySelectorAll('[data-condition-active]')).toHaveLength(0);
    click('select-actor:unbound');
    browser.document.querySelector<HTMLButtonElement>('.ic-conditions-toggle')!.click();
    expect([...browser.document.querySelectorAll<HTMLButtonElement>('.ic-condition-icon[data-action]')].every(button=>button.disabled)).toBe(true);
    change('#ic-review-role','player');
    browser.document.querySelector<HTMLButtonElement>('.ic-conditions-toggle')!.click();
    click('condition:Guía');
    change('#ic-review-state','readonly');
    expect([...browser.document.querySelectorAll<HTMLButtonElement>('.ic-condition-icon[data-action]')].every(button=>button.disabled)).toBe(true);
    const active = browser.document.querySelector<HTMLButtonElement>('[data-condition-active="Guía"]')!;
    expect(active.getAttribute('aria-disabled')).toBe('true');
    active.focus();
    expect(browser.document.getElementById('ic-local-tooltip')!.textContent).toBe('Guía');
    active.click();
    expect(browser.document.querySelector('[data-condition-active="Guía"]')).toBeTruthy();
  });
});

it('previews the dedicated inventory editor with censored names and character-local personal items',()=>{
 click('route:inventory');click('open-equipment-editor');expect(browser.document.querySelector('.ie-editor [name="itemName"]')).toBeNull();
 click('editor-select-item:unknown');expect(browser.document.querySelector('.ie-editor')!.innerHTML).not.toContain('Amuleto del susurro');
 click('editor-new-item');const form=browser.document.querySelector<HTMLFormElement>('[data-form="equipment-profile"]')!;form.querySelector<HTMLInputElement>('[name="itemName"]')!.value='Recuerdo propio';form.dispatchEvent(new browser.Event('submit',{bubbles:true,cancelable:true}));click('close');expect(browser.document.querySelector('.ne-equipment')!.textContent).toContain('Recuerdo propio');
 click('route:summary');change('[name="character"]','mira');click('route:inventory');expect(browser.document.querySelector('.ne-equipment')!.textContent).not.toContain('Recuerdo propio');expect(network).not.toHaveBeenCalled();
});


it('expands the section menu in place and collapses it when choosing a secondary page',()=>{
  click('route:spells');const content=browser.document.querySelector('.ic-main');
  click('route:more');expect(browser.document.querySelector('.ic-main')).toBe(content);
  expect(browser.document.querySelector<HTMLElement>('#demo-secondary-sections')!.hidden).toBe(false);
  click('route:traits');expect(browser.document.querySelector<HTMLElement>('#demo-secondary-sections')!.hidden).toBe(true);
  expect(browser.document.querySelector('[data-action="route:more"]')!.getAttribute('aria-expanded')).toBe('false');
  expect(browser.document.querySelector('.ic-main [data-action="route:more"]')).toBeNull();
  click('route:more');click('route:character-notes');const note=browser.document.querySelector<HTMLTextAreaElement>('form[data-form="character-notes"] textarea')!;
  note.value='Borrador personal';note.dispatchEvent(new browser.Event('input',{bubbles:true}));
  click('route:inventory');click('route:more');click('route:character-notes');expect(browser.document.querySelector<HTMLTextAreaElement>('form[data-form="character-notes"] textarea')!.value).toBe('Borrador personal');expect(network).not.toHaveBeenCalled();
});


it('previews the GM content catalogs with common filters, inline rules and persistent favorites offline',async()=>{
  await browser.happyDOM.abort();browser=openPrototype("data.catalog.spell.push({id:'gm-cantrip',name:'Truco GM',level:0,description:'Regla sintética'})");
  change('#ic-review-role','gm');click('route:content');expect(browser.document.querySelector('.ic-dialog')).toBeNull();
  checkReviewValues('gm-spell','level',['0']);expect(browser.document.querySelectorAll('[data-demo-catalog-card]')).toHaveLength(1);
  click('catalog-favorite:gm-cantrip');expect(browser.document.querySelector('[data-action="catalog-favorite:gm-cantrip"]')!.getAttribute('aria-pressed')).toBe('true');
  click('content-kind:equipment');expect(browser.document.querySelector('[data-next-list="gm-equipment"]')).toBeTruthy();
  click('content-kind:shop');expect(browser.document.querySelector('[data-next-list="gm-shop"]')).toBeTruthy();click('content-kind:spell');expect(browser.document.querySelectorAll('[data-demo-catalog-card]')).toHaveLength(1);expectLocalDrawings();expect(network).not.toHaveBeenCalled();
});

it('keeps GM catalog editing in the page and protects its draft when changing content types',()=>{
  change('#ic-review-role','gm');click('route:content');click('open-entity:spell-1');
  expect(browser.document.querySelector('.ic-dialog')).toBeNull();expect(browser.document.querySelector('.ic-main .ic-content-editor')).toBeTruthy();
  const name=browser.document.querySelector<HTMLInputElement>('.ic-content-editor [name="name"]')!;name.value='Conjuro conservado';name.dispatchEvent(new browser.Event('input',{bubbles:true}));
  click('content-kind:equipment');expect(browser.document.querySelector('.ic-content-editor [role="alert"]')!.textContent).toContain('borrador');expect(browser.document.querySelector<HTMLInputElement>('.ic-content-editor [name="name"]')!.value).toBe('Conjuro conservado');
  browser.document.querySelector('form[data-form="entity"]')!.dispatchEvent(new browser.Event('submit',{bubbles:true,cancelable:true}));expect(browser.document.querySelector('.ic-content-editor')).toBeNull();expect(browser.document.querySelector('.ic-main')!.textContent).toContain('Conjuro conservado');expect(network).not.toHaveBeenCalled();
});


it('keeps GM navigation above character identity and removes the retired tools completely',()=>{
 change('#ic-review-role','gm');click('route:roster');
 const nav=browser.document.querySelector('nav[aria-label="Navegación principal"]')!,header=browser.document.querySelector('.ic-common-header')!;
 expect(nav.compareDocumentPosition(header)&browser.Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();expect(nav.querySelector('[data-action="route:more"]')).toBeNull();
 for(const action of ['route:tools','tool-roll','tool-npc','check:0'])expect(browser.document.querySelector(`[data-action="${action}"]`)).toBeNull();
 click('route:content');const card=browser.document.querySelector('[data-demo-catalog-card]')!;
 expect(card.querySelector('.na-summary .na-glyph svg')).toBeTruthy();expect(card.querySelector('.na-card-meta .na-facts')).toBeTruthy();expect(card.querySelector('.na-game-controls button.ns-operation')).toBeTruthy();expectLocalDrawings();expect(network).not.toHaveBeenCalled();
});

it('opens the GM character sheet directly using the name selector and hides it in combat',()=>{
 change('#ic-review-role','gm');expect(browser.document.querySelector('[name="character"]')).toBeNull();
 click('route:roster');expect(browser.document.querySelector('.ic-dashboard')).toBeTruthy();
 expect(browser.document.querySelector('[data-action^="open-actor-sheet:"]')).toBeNull();
 change('[name="character"]','varka');expect(browser.document.querySelector<HTMLSelectElement>('[name="character"]')!.value).toBe('varka');
 expect(browser.document.querySelector('nav[aria-label="Secciones del personaje"]')).toBeTruthy();
 click('route:spells');expect(browser.document.querySelector('[data-action="route:roster"]')!.getAttribute('aria-current')).toBe('page');
 click('route:encounter');expect(browser.document.querySelector('[name="character"]')).toBeNull();
});

it('keeps GM combat read-only for characters with direct actions and one expanded participant',async()=>{
 await browser.happyDOM.abort();browser=openPrototype("data.characters.delerion.conditions=['Ensordecido'];window.reviewData=data");
 change('#ic-review-role','gm');
 const player=()=>browser.document.querySelector<HTMLDetailsElement>('[data-demo-combatant="delerion"]')!;
 expect(player().open).toBe(true);expect(player().querySelector('.ic-conditions-toggle')).toBeNull();
 const condition=player().querySelector('[data-condition-active="Ensordecido"]')!;expect(condition.tagName).toBe('SPAN');expect(condition.hasAttribute('data-action')).toBe(false);
 expect(player().textContent).not.toContain('Defensas');expect(player().querySelector('[data-action="gm-combat-tab:delerion:manage"]')).toBeNull();
 expect(player().querySelector('.ic-gm-actor-actions [data-action="open-actor-sheet:delerion"]')).toBeTruthy();
 click('select-actor:guardian');expect(player().open).toBe(false);expect(browser.document.querySelectorAll('.ic-gm-actor[open]')).toHaveLength(1);
 const monster=browser.document.querySelector<HTMLDetailsElement>('[data-demo-combatant="guardian"]')!;expect(monster.open).toBe(true);
 expect(monster.querySelector('.ic-gm-actor-actions [data-action="open-association"]')).toBeTruthy();expect(monster.querySelector('.ic-gm-actor-actions [data-action="open-monster-edit"]')).toBeTruthy();
 expect(monster.textContent).not.toContain('Defensas');click('select-actor:guardian');expect(browser.document.querySelectorAll('.ic-gm-actor[open]')).toHaveLength(0);
 player().querySelector<HTMLElement>('summary')!.click();expect(player().open).toBe(true);click('open-actor-sheet:delerion');
 expect(browser.document.querySelector<HTMLSelectElement>('[name="character"]')!.value).toBe('delerion');expect(browser.document.querySelector('.ic-dashboard')).toBeTruthy();
 expect(browser.eval('window.reviewData.characters.delerion.conditions')).toEqual(['Ensordecido']);expect(network).not.toHaveBeenCalled();
});

it('clears old condition notices when changing sections while retaining the message history',()=>{
 browser.document.querySelector<HTMLButtonElement>('.ic-conditions-toggle')!.click();click('condition:Ensordecido');
 expect(browser.document.querySelector('.ic-toast')!.textContent).toBe('Ensordecido activada');
 change('#ic-review-role','gm');expect(browser.document.querySelector('.ic-toast')).toBeNull();
 click('show-history');expect(browser.document.querySelector('[role="dialog"]')!.textContent).toContain('Ensordecido activada');
 expect(network).not.toHaveBeenCalled();
});
