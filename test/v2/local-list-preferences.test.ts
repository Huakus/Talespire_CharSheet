import { expect, it, vi } from 'vitest';
import {SymbiotePreferences} from '../../src/ui/symbiote-preferences';
import {rememberListPreferences,restoreListPreferences} from '../../src/ui/next/next-filter-preferences';
import {defaultListFilters} from '../../src/ui/next/next-list-filters';

function storage(){
  const values=new Map<string,string>();
  return {getItem:(key:string)=>values.get(key)??null,setItem:vi.fn((key:string,value:string)=>{values.set(key,value);}),removeItem:(key:string)=>{values.delete(key);}};
}

it('restores lists from the existing local backup across sessions, roles and campaigns',async()=>{
  const local=storage(),preferences=new SymbiotePreferences(local);
  const defaults=()=>defaultListFilters([{id:'level'},{id:'school'}]);
  const selected={open:true,query:'escudo',criteria:[{id:'school',direction:'desc' as const,values:['abjuracion','evocacion']},{id:'level',direction:'asc' as const,values:[]}]};
  for(const scope of ['actions','spells','equipment','traits'])rememberListPreferences(preferences,`next:lists:player:campaign-a:${scope}`,selected);
  await preferences.flush();
  const restarted=new SymbiotePreferences(local);
  for(const scope of ['actions','spells','equipment','traits']){
    expect(restoreListPreferences(restarted,`next:lists:player:campaign-a:${scope}`,defaults())).toEqual(selected);
    expect(restoreListPreferences(restarted,`next:lists:player:campaign-b:${scope}`,defaults())).toEqual(defaults());
    expect(restoreListPreferences(restarted,`next:lists:gm:campaign-a:${scope}`,defaults())).toEqual(defaults());
  }
  const writes=local.setItem.mock.calls.length;
  rememberListPreferences(preferences,'next:lists:player:campaign-a:spells',selected);await preferences.flush();
  expect(local.setItem).toHaveBeenCalledTimes(writes);
});

it('persists the latest values of several lists without a native write queue',async()=>{
  const local=storage(),preferences=new SymbiotePreferences(local);
  preferences.set('next:lists:player:campaign:actions','first');
  preferences.set('next:lists:player:campaign:actions','last');
  preferences.set('next:lists:player:campaign:spells','other list');
  await preferences.flush();
  const reopened=new SymbiotePreferences(local);
  expect(reopened.get('next:lists:player:campaign:actions')).toBe('last');
  expect(reopened.get('next:lists:player:campaign:spells')).toBe('other list');
});

it('does not block filters if local preference storage is unavailable',async()=>{
  const preferences=new SymbiotePreferences({getItem:()=>{throw Error('unavailable');},setItem:()=>{throw Error('full');},removeItem:()=>{throw Error('unavailable');}});
  expect(()=>preferences.set('next:lists:player:campaign:spells','local choice')).not.toThrow();
  await expect(preferences.flush()).resolves.toBeUndefined();
  expect(preferences.get('next:lists:player:campaign:spells')).toBeNull();
});
