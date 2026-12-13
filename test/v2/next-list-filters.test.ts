// @vitest-environment happy-dom
import {expect, it, vi} from 'vitest';
import {booleanFacet, setListFilterSelection, defaultListFilters, filterAndSort, listFilterPanel, textFacet, timeFacet, updateListFilters, type ListFacet} from '../../src/ui/next/next-list-filters';

it('does no facet work for closed panels and builds only the open criterion options',()=>{
  const entries=Array.from({length:400},(_,i)=>({name:`Conjuro ${i}`}));
  const first=vi.fn(entry=>textFacet(entry.name)),second=vi.fn(()=>textFacet('Otro'));
  const facets:ListFacet<typeof entries[number]>[]=[{id:'first',label:'Primero',values:first},{id:'second',label:'Segundo',values:second}];
  const filters=defaultListFilters(facets);
  expect(listFilterPanel('spells','conjuros',entries,facets,filters)).not.toContain('type="checkbox"');
  expect(first).not.toHaveBeenCalled();expect(second).not.toHaveBeenCalled();
  filters.open=true;
  expect(listFilterPanel('spells','conjuros',entries,facets,filters)).not.toContain('type="checkbox"');
  expect(first).not.toHaveBeenCalled();expect(second).not.toHaveBeenCalled();
  filters.editing='first';
  const html=listFilterPanel('spells','conjuros',entries,facets,filters);
  expect(html).toContain('filter-editor-spells-first');expect(html).not.toContain('id="filter-editor-spells-second"');
  expect(first).toHaveBeenCalledTimes(400);expect(second).not.toHaveBeenCalled();
});

it('skips excluded entries and unused sort ties, memoizing needed facets for selection and sorting',()=>{
  const entries=Array.from({length:400},(_,i)=>({name:`Conjuro ${i}`,level:i}));
  const first=vi.fn(entry=>[{key:String(entry.level),label:String(entry.level),rank:entry.level}]),expensive=vi.fn(()=>textFacet('Estado'));
  const facets:ListFacet<typeof entries[number]>[]=[{id:'level',label:'Nivel',values:first},{id:'expensive',label:'Estado',values:expensive}];
  const filters=defaultListFilters(facets),search=vi.fn(entry=>entry.name);
  expect(filterAndSort(entries,facets,filters,search)).toEqual(entries);
  expect(search).not.toHaveBeenCalled();expect(expensive).not.toHaveBeenCalled();expect(first).toHaveBeenCalledTimes(400);
  first.mockClear();filters.query='ausente';
  expect(filterAndSort(entries,facets,filters,search)).toEqual([]);expect(first).not.toHaveBeenCalled();
  filters.query='';filters.criteria[0]!.values=['1','2'];
  expect(filterAndSort(entries,facets,filters,search)).toEqual(entries.slice(1,3));
  expect(first).toHaveBeenCalledTimes(400);expect(expensive).not.toHaveBeenCalled();
});

it('unions checked options, intersects different criteria and excludes everything when no option is checked',()=>{
  const entries=[{name:'A',kind:'Arma',equipped:true},{name:'B',kind:'Mágico',equipped:false},{name:'C',kind:'Consumible',equipped:true}];
  const facets:ListFacet<typeof entries[number]>[]=[{id:'kind',label:'Tipo',values:e=>textFacet(e.kind)},{id:'equipped',label:'Equipado',values:e=>booleanFacet(e.equipped)}];
  const filters=defaultListFilters(facets),keys=['arma','magico','consumible'];
  const names=()=>filterAndSort(entries,facets,filters,e=>e.name).map(e=>e.name);
  setListFilterSelection(filters,'kind','arma',false,keys);expect(names()).toEqual(['C','B']); // starting from Todos leaves the other options checked
  setListFilterSelection(filters,'kind',null,false,keys);expect(names()).toEqual([]);
  setListFilterSelection(filters,'kind','arma',true,keys);setListFilterSelection(filters,'kind','magico',true,keys);
  expect(names()).toEqual(['A','B']);
  setListFilterSelection(filters,'equipped',null,false,['true','false']);setListFilterSelection(filters,'equipped','true',true,['true','false']);
  expect(names()).toEqual(['A']);
  setListFilterSelection(filters,'kind',null,true,keys);expect(names()).toEqual(['A','C']);
  updateListFilters(filters,'clear','');expect(names()).toHaveLength(3);
});

it('keeps explicit multiple selections during new options and lets Todos include future options without duplicating multi-valued entries',()=>{
  const entries=[{name:'A',tags:['Arma','Mágico']},{name:'B',tags:['Consumible']}];
  const facets:ListFacet<typeof entries[number]>[]=[{id:'tags',label:'Propiedades',values:e=>e.tags.flatMap(textFacet)}],filters=defaultListFilters(facets),keys=['arma','magico','consumible'];
  setListFilterSelection(filters,'tags',null,false,keys);setListFilterSelection(filters,'tags','arma',true,keys);setListFilterSelection(filters,'tags','magico',true,keys);
  entries.push({name:'C',tags:['Nuevo']});
  expect(filterAndSort(entries,facets,filters,e=>e.name).map(e=>e.name)).toEqual(['A']);
  setListFilterSelection(filters,'tags',null,true,[...keys,'nuevo']);
  expect(filterAndSort(entries,facets,filters,e=>e.name)).toHaveLength(3);
  const currentKeys=[...keys,'nuevo'];setListFilterSelection(filters,'tags',null,false,currentKeys);
  for(const key of currentKeys)setListFilterSelection(filters,'tags',key,true,currentKeys);
  expect(filters.criteria[0]!.values).toBeNull(); // checking each option has the same result as Todos
  entries.push({name:'D',tags:['Posterior']});
  expect(filterAndSort(entries,facets,filters,e=>e.name)).toHaveLength(4);
});

it('orders by displayed priority, reverses individual criteria and always breaks ties by Spanish name ascending', () => {
  const entries = [
    {name:'Zeta', time:'Reacción', damage:false},
    {name:'Ámbar', time:'Reacción', damage:true},
    {name:'Beta', time:'Acción', damage:true},
    {name:'Alba', time:'Acción', damage:true},
  ];
  const facets: ListFacet<typeof entries[number]>[] = [
    {id:'time',label:'Tiempo',values:entry=>timeFacet(entry.time)},
    {id:'damage',label:'Daño',values:entry=>booleanFacet(entry.damage)},
  ];
  const filters=defaultListFilters(facets), before=JSON.stringify(entries);
  const names=()=>filterAndSort(entries,facets,filters,entry=>entry.name).map(entry=>entry.name);
  expect(names()).toEqual(['Alba','Beta','Zeta','Ámbar']);
  updateListFilters(filters,'up','damage');
  expect(names()).toEqual(['Zeta','Alba','Beta','Ámbar']);
  updateListFilters(filters,'direction','time');
  expect(names()).toEqual(['Zeta','Ámbar','Alba','Beta']);
  updateListFilters(filters,'direction','damage');
  expect(names()).toEqual(['Ámbar','Alba','Beta','Zeta']);
  setListFilterSelection(filters,'damage',null,false,['true','false']);setListFilterSelection(filters,'damage','true',true,['true','false']);
  filters.query='al';
  expect(names()).toEqual(['Alba']);
  updateListFilters(filters,'clear','');
  expect(names()).toEqual(['Ámbar','Alba','Beta','Zeta']); // clear keeps chosen priorities/directions
  expect(JSON.stringify(entries)).toBe(before);
});

it('compares time units numerically, handles accented search and keeps absent data last in both directions', () => {
  const entries=[{name:'Vacío',duration:''},{name:'Éter',duration:'2 horas'},{name:'Luz',duration:'10 minutos'},{name:'Aura',duration:'Instantánea'}];
  const facets:ListFacet<typeof entries[number]>[]=[{id:'duration',label:'Duración',values:entry=>timeFacet(entry.duration)}];
  const filters=defaultListFilters(facets),names=()=>filterAndSort(entries,facets,filters,entry=>entry.name).map(entry=>entry.name);
  expect(names()).toEqual(['Aura','Luz','Éter','Vacío']);
  updateListFilters(filters,'direction','duration');
  expect(names()).toEqual(['Éter','Luz','Aura','Vacío']);
  filters.query='eter';expect(names()).toEqual(['Éter']);
});

it('combines criteria with AND and matches any registered value of a multi-valued facet without duplicating entries', () => {
  const entries=[{name:'Lanza',tags:['Arma','Mágico'],equipped:true},{name:'Bastón',tags:['Arma'],equipped:false}];
  const facets:ListFacet<typeof entries[number]>[]=[{id:'tags',label:'Propiedad',values:entry=>entry.tags.flatMap(textFacet)},{id:'equipped',label:'Equipado',values:entry=>booleanFacet(entry.equipped)}];
  const filters=defaultListFilters(facets);
  setListFilterSelection(filters,'tags',null,false,['arma','magico']);setListFilterSelection(filters,'tags','magico',true,['arma','magico']);setListFilterSelection(filters,'equipped',null,false,['true','false']);setListFilterSelection(filters,'equipped','true',true,['true','false']);
  expect(filterAndSort(entries,facets,filters,entry=>entry.name).map(entry=>entry.name)).toEqual(['Lanza']);
  setListFilterSelection(filters,'equipped','true',false,['true','false']);setListFilterSelection(filters,'equipped','false',true,['true','false']);
  expect(filterAndSort(entries,facets,filters,entry=>entry.name)).toEqual([]);
});


it('shows contextual counts ignoring its own selection, while preserving unfiltered totals and zero-result choices',()=>{
  const entries=Array.from({length:12},(_,i)=>({name:`Entrada ${i}`,kind:i<5?'Primero':'Segundo',allowed:i<5,description:i===0?'Ámbar':'Otro'}));
  const facets:ListFacet<typeof entries[number]>[]=[
    {id:'kind',label:'Tipo',values:e=>textFacet(e.kind)},
    {id:'allowed',label:'Disponible',values:e=>booleanFacet(e.allowed)},
  ];
  const filters=defaultListFilters(facets);filters.open=true;filters.editing='kind';
  filters.criteria[0]!.values=['segundo'];filters.criteria[1]!.values=['true'];
  const root=document.createElement('div');
  const render=()=>{root.innerHTML=listFilterPanel('test','entradas',entries,facets,filters,false,true,e=>e.name+' '+e.description);};
  const option=(key:string)=>root.querySelector<HTMLInputElement>(`input[value="${key}"]`)!.closest('label')!;
  render();
  expect(filterAndSort(entries,facets,filters,e=>e.name)).toEqual([]);
  expect(option('primero').textContent).toBe('Primero 5 (5)');
  expect(option('segundo').textContent).toBe('Segundo 0 (7)');
  expect(option('').textContent).toBe('Todos 5 (12)');
  expect(option('segundo').querySelector('input')!.disabled).toBe(false);
  filters.criteria[0]!.values=[];render();
  expect(option('primero').textContent).toBe('Primero 5 (5)'); // self-exclusion also ignores Ninguno
  filters.query='ambar';render();
  expect(option('primero').textContent).toBe('Primero 1 (5)');
  expect(option('segundo').textContent).toBe('Segundo 0 (7)');
  filters.criteria[1]!.values=[];render();
  expect(option('primero').textContent).toBe('Primero 0 (5)');
  expect(option('').textContent).toBe('Todos 0 (12)');
});

it('counts multi-valued entries once per option and for Todos, including missing, declared and stale values',()=>{
  const entries=[{name:'A',tags:['Arma','Arma','Mágico'],allowed:true},{name:'B',tags:[],allowed:true},{name:'C',tags:['Arma'],allowed:false}];
  const facets:ListFacet<typeof entries[number]>[]=[
    {id:'tags',label:'Propiedades',options:[{key:'declarado',label:'Declarado'}],values:e=>e.tags.flatMap(textFacet)},
    {id:'allowed',label:'Disponible',values:e=>booleanFacet(e.allowed)},
  ];
  const filters=defaultListFilters(facets);filters.open=true;filters.editing='tags';
  filters.criteria[0]!.values=['desaparecido'];filters.criteria[1]!.values=['true'];
  const root=document.createElement('div');root.innerHTML=listFilterPanel('test','entradas',entries,facets,filters);
  const option=(key:string)=>root.querySelector<HTMLInputElement>(`input[value="${key}"]`)!.closest('label')!.textContent;
  expect(option('arma')).toBe('Arma 1 (2)');expect(option('magico')).toBe('Mágico 1 (1)');
  expect(option('__unknown')).toBe('Sin registrar 1 (1)');expect(option('')).toBe('Todos 2 (3)');
  expect(option('declarado')).toBe('Declarado 0 (0)');expect(option('desaparecido')).toBe('Valor seleccionado 0 (0)');
});

it('shares count reads and evaluates only active other criteria, without sorting or searching when unnecessary',()=>{
  const entries=Array.from({length:400},(_,i)=>({name:`Entrada ${i}`,kind:i%2?'Uno':'Otro',allowed:true}));
  const kind=vi.fn(e=>textFacet(e.kind)),allowed=vi.fn(e=>booleanFacet(e.allowed)),unused=vi.fn(()=>textFacet('Costoso')),search=vi.fn(e=>e.name);
  const facets:ListFacet<typeof entries[number]>[]=[{id:'kind',label:'Tipo',values:kind},{id:'allowed',label:'Disponible',values:allowed},{id:'unused',label:'Inactivo',values:unused}];
  const filters=defaultListFilters(facets);filters.open=true;filters.editing='kind';filters.criteria[1]!.values=['true'];
  listFilterPanel('test','entradas',entries,facets,filters,false,true,search);
  expect(kind).toHaveBeenCalledTimes(400);expect(allowed).toHaveBeenCalledTimes(400);
  expect(unused).not.toHaveBeenCalled();expect(search).not.toHaveBeenCalled();
});
