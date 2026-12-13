// @vitest-environment happy-dom
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {mountInterfaceShell} from '../../src/ui/interface-shell';
import {preferredInterface,saveInterfacePreference,startupInterface,type InterfaceRole} from '../../src/ui/interface-preference';
import {SymbiotePreferences} from '../../src/ui/symbiote-preferences';
import {hasUnsavedFormFields} from '../../src/ui/interface-switch-guard';
const prefix='talespire-charsheet:v2:preference:interface-version';
beforeEach(()=>{document.body.replaceChildren();localStorage.clear();window.history.replaceState(null,'','/');});
afterEach(()=>{vi.restoreAllMocks();document.body.replaceChildren();localStorage.clear();});
function shell(role:InterfaceRole='gm',current:'classic'|'next'='classic',preferences=new SymbiotePreferences(localStorage),beforeChange=vi.fn(async()=>true)){
 const root=document.createElement('main');document.body.append(root);const navigate=vi.fn();
 const mounted=mountInterfaceShell(root,{role,current,preferences,navigate,beforeChange});
 const select=document.querySelector<HTMLSelectElement>('.interface-shell select')!;
 const choose=(value:string)=>{select.value=value;select.dispatchEvent(new Event('change'));};
 const apply=()=>document.querySelector<HTMLButtonElement>('[data-interface-apply]')!.click();
 return {root,navigate,beforeChange,select,choose,apply,...mounted};
}
describe('role-specific interface selection',()=>{
 it('defaults both roles to Nueva, with independent overrides and reset',()=>{
  const p=new SymbiotePreferences(localStorage);expect(preferredInterface(p,'gm')).toBe('next');expect(preferredInterface(p,'player')).toBe('next');
  saveInterfacePreference(p,'classic','gm');saveInterfacePreference(p,'classic','player');expect(preferredInterface(p,'gm')).toBe('classic');expect(preferredInterface(p,'player')).toBe('classic');
  saveInterfacePreference(p,'default','player');expect(preferredInterface(p,'player')).toBe('next');expect(preferredInterface(p,'gm')).toBe('classic');
  saveInterfacePreference(p,'default','gm');expect(preferredInterface(p,'gm')).toBe('next');expect(startupInterface(p,'?ui=classic','gm')).toBe('classic');
 });
 it('preserves legacy explicit choices but lets each role return to its own default',()=>{
  const p=new SymbiotePreferences(localStorage);localStorage.setItem(prefix,'classic');expect(preferredInterface(p,'player')).toBe('classic');
  saveInterfacePreference(p,'default','player');expect(preferredInterface(p,'player')).toBe('next');expect(preferredInterface(p,'gm')).toBe('classic');
  localStorage.setItem(prefix+':gm','unknown');expect(preferredInterface(p,'gm')).toBe('next');expect(startupInterface(p,'?ui=classic','player')).toBe('classic');
 });
 it('prepares a choice without touching the editor, then saves and applies it on request',async()=>{
  localStorage.setItem('campaign-test','keep');const s=shell();s.root.innerHTML='<input value="Borrador">';s.choose('next');
  expect(localStorage.getItem(prefix+':gm')).toBeNull();expect(s.navigate).not.toHaveBeenCalled();s.apply();
  await vi.waitFor(()=>expect(s.navigate).toHaveBeenCalledOnce());expect(s.beforeChange).toHaveBeenCalledOnce();expect(localStorage.getItem(prefix+':gm')).toBe('next');
  expect(localStorage.getItem('campaign-test')).toBe('keep');expect(s.root.querySelector('input')!.value).toBe('Borrador');
 });
 it('blocks applying and recovery while game operations or drafts remain, retaining the selection',async()=>{
  const guard=vi.fn(async()=>false),s=shell('player','next',new SymbiotePreferences(localStorage),guard);s.choose('classic');s.apply();
  await vi.waitFor(()=>expect(guard).toHaveBeenCalledOnce());expect(s.navigate).not.toHaveBeenCalled();expect(s.select.value).toBe('classic');expect(localStorage.getItem(prefix+':player')).toBeNull();
  document.querySelector<HTMLButtonElement>('[data-interface-recovery]')!.click();await vi.waitFor(()=>expect(guard).toHaveBeenCalledTimes(2));expect(s.navigate).not.toHaveBeenCalled();
  guard.mockResolvedValue(true);s.apply();await vi.waitFor(()=>expect(s.navigate).toHaveBeenCalledOnce());
 });
 it('waits for the guard and storage flush and prevents duplicate apply clicks',async()=>{
  const p=new SymbiotePreferences(localStorage);let release!:()=>void;vi.spyOn(p,'flush').mockImplementation(()=>new Promise<void>(done=>release=done));
  const s=shell('gm','classic',p);s.choose('next');s.apply();s.apply();await vi.waitFor(()=>expect(p.flush).toHaveBeenCalledOnce());expect(s.navigate).not.toHaveBeenCalled();release();await vi.waitFor(()=>expect(s.navigate).toHaveBeenCalledOnce());
 });
 it('reports blocked storage and permits emergency recovery after failed startup',async()=>{
  const s=shell('player','next',new SymbiotePreferences(null));s.choose('classic');s.apply();await vi.waitFor(()=>expect(document.querySelector('[role=status]')!.textContent).toContain('No se pudo recordar'));expect(s.navigate).not.toHaveBeenCalled();
  s.showRecovery();document.querySelector<HTMLButtonElement>('[data-interface-recovery]')!.click();await vi.waitFor(()=>expect(s.navigate).toHaveBeenCalledOnce());expect(new URL(s.navigate.mock.calls[0]![0]).searchParams.get('ui')).toBe('classic');
 });
 it('clears recovery overrides when applying a choice and keeps unrelated URL data',async()=>{
  window.history.replaceState(null,'','/v2.html?ui=classic&other=keep#anchor');const s=shell('player');s.choose('default');s.apply();await vi.waitFor(()=>expect(s.navigate).toHaveBeenCalledOnce());
  const url=new URL(s.navigate.mock.calls[0]![0]);expect(url.searchParams.has('ui')).toBe(false);expect(url.searchParams.get('other')).toBe('keep');expect(url.hash).toBe('#anchor');
 });
 it('updates the selector when the role is resolved and disables apply until ready',()=>{
  const s=shell();expect(s.select.options[0]!.textContent).toContain('GM: Nueva');s.setReady(false);s.setContext('player','next');expect(document.querySelector('.interface-shell summary')!.textContent).toBe('Interfaz: Nueva');expect(s.select.options[0]!.textContent).toContain('jugador: Nueva');
  s.apply();expect(s.beforeChange).not.toHaveBeenCalled();s.setReady(true);expect(document.querySelector<HTMLButtonElement>('[data-interface-apply]')!.disabled).toBe(false);
 });
 it('recognizes unsaved legacy form controls, including multi-selects, without treating filters as drafts',()=>{
  const root=document.createElement('div');root.innerHTML='<form><input value="Original"><textarea>Texto</textarea><select multiple><option>A</option></select><input type="search" value=""></form>';
  expect(hasUnsavedFormFields(root)).toBe(false);root.querySelector<HTMLInputElement>('[type=search]')!.value='filter';expect(hasUnsavedFormFields(root)).toBe(false);
  root.querySelector('textarea')!.value='Editado';expect(hasUnsavedFormFields(root)).toBe(true);root.querySelector('textarea')!.value='Texto';root.querySelector('option')!.selected=true;expect(hasUnsavedFormFields(root)).toBe(true);
 });
});
