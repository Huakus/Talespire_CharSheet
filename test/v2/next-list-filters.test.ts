import {expect, it} from 'vitest';
import {booleanFacet, setListFilterSelection, defaultListFilters, filterAndSort, textFacet, timeFacet, updateListFilters, type ListFacet} from '../../src/ui/next/next-list-filters';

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
