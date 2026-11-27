import {expect,it} from 'vitest';
import {SymbiotePreferences} from '../../src/ui/symbiote-preferences';
import {restoreListPreferences,rememberListPreferences} from '../../src/ui/next/next-filter-preferences';
import {defaultListFilters} from '../../src/ui/next/next-list-filters';

it('isolates clients and campaigns and normalizes obsolete, repeated or invalid saved criteria',()=>{
  const entries=new Map<string,string>();
  const preferences=new SymbiotePreferences({getItem:key=>entries.get(key)??null,setItem:(key,value)=>{entries.set(key,value);},removeItem:key=>{entries.delete(key);}});
  const defaults=()=>defaultListFilters([{id:'level'},{id:'school'},{id:'new'}]);
  preferences.set('campaign-a',JSON.stringify({open:true,query:'escudo',editing:'school',criteria:[{id:'school',direction:'desc',values:['abjuration','abjuration']},{id:'school',direction:'asc',values:[]},{id:'removed',direction:'asc',values:null},{id:'level',direction:'invalid',values:null}]}));
  const restored=restoreListPreferences(preferences,'campaign-a',defaults());
  expect(restored).toEqual({open:true,query:'escudo',criteria:[{id:'school',direction:'desc',values:['abjuration']},{id:'level',direction:'asc',values:null},{id:'new',direction:'asc',values:null}]});
  rememberListPreferences(preferences,'campaign-a',restored);
  expect(restoreListPreferences(preferences,'campaign-b',defaults())).toEqual(defaults());
  expect(restoreListPreferences(new SymbiotePreferences(null),'campaign-a',defaults())).toEqual(defaults());
  preferences.set('campaign-a','{');expect(restoreListPreferences(preferences,'campaign-a',defaults())).toEqual(defaults());
});

it('keeps empty selections and tolerates unavailable preference storage',()=>{
  const storage=new SymbiotePreferences({getItem:()=>{throw Error('unavailable');},setItem:()=>{throw Error('full');},removeItem:()=>{}});
  const filters=defaultListFilters([{id:'level'}]);filters.criteria[0]!.values=[];
  expect(()=>rememberListPreferences(storage,'campaign',filters)).not.toThrow();
  expect(restoreListPreferences(storage,'campaign',filters).criteria[0]!.values).toEqual([]);
});
