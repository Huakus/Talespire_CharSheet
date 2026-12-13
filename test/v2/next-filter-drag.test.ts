// @vitest-environment happy-dom
import {afterEach, expect, it, vi} from 'vitest';
import {ListFilterDrag} from '../../src/ui/next/next-filter-drag';
import {defaultListFilters, listFilterPanel, updateListFilters, textFacet} from '../../src/ui/next/next-list-filters';

const controllers:ListFilterDrag[]=[];
afterEach(()=>{for(const controller of controllers.splice(0))controller.stop();document.body.replaceChildren();vi.restoreAllMocks();});
function fixture(inShadow=false){
  const facets=['time','damage','school'].map(id=>({id,label:id,values:()=>textFacet('Prueba')})),filters=defaultListFilters(facets);
  filters.open=true;
  const root=document.createElement('div');if(inShadow){const host=document.createElement('div');document.body.append(host);host.attachShadow({mode:'open'}).append(root);}else document.body.append(root);
  const render=()=>{root.innerHTML=listFilterPanel('spells','conjuros',[],facets,filters)+listFilterPanel('actions','acciones',[],facets,{...filters,editing:null});};
  const chip=(id:string,scope='spells')=>root.querySelector<HTMLButtonElement>(`.nf-chip[data-next-list="${scope}"][data-filter-id="${id}"]`)!;
  const changed=vi.fn((scope:string,id:string)=>{render();chip(id,scope).focus();});
  const controller=new ListFilterDrag(root,scope=>scope==='spells'?filters:undefined,changed);controllers.push(controller);
  root.addEventListener('click',event=>{const button=(event.target as Element).closest<HTMLButtonElement>('[data-next-list="spells"][data-filter-command]');if(button){updateListFilters(filters,button.dataset.filterCommand!,button.dataset.filterId??'');render();}});
  render();
  return {root,filters,chip,changed,render,controller,order:()=>filters.criteria.map(row=>row.id)};
}
function dragEvent(target:HTMLElement,type:string,x=5){
  const event=new Event(type,{bubbles:true,cancelable:true});
  Object.assign(event,{clientX:x,clientY:5,dataTransfer:{setData:vi.fn(),effectAllowed:'',dropEffect:''}});target.dispatchEvent(event);return event;
}
function pointer(target:HTMLElement,type:string,x:number,y:number){
  const event=new Event(type,{bubbles:true,cancelable:true});
  Object.assign(event,{pointerType:'touch',pointerId:1,isPrimary:true,button:0,clientX:x,clientY:y});target.dispatchEvent(event);return event;
}

it('drags before or after another chip, commits only at drop, preserves values/directions and keeps the name criterion fixed',()=>{
  const s=fixture();s.filters.criteria[1]!.values=['prueba','otro'];s.filters.criteria[1]!.direction='desc';s.filters.editing='damage';s.render();
  const source=s.chip('damage'),target=s.chip('time');vi.spyOn(target,'getBoundingClientRect').mockReturnValue(new DOMRect(0,0,100,26));
  dragEvent(source,'dragstart');const over=dragEvent(target,'dragover');
  expect(over.defaultPrevented).toBe(true);expect(target.dataset.filterDrop).toBe('before');expect(s.order()).toEqual(['time','damage','school']);
  dragEvent(target,'drop');
  expect(s.order()).toEqual(['damage','time','school']);expect(s.filters.criteria[0]).toMatchObject({values:['prueba','otro'],direction:'desc'});
  expect(s.filters.editing).toBeNull();expect(s.changed).toHaveBeenCalledOnce();expect(document.activeElement).toBe(s.chip('damage'));
  expect(s.root.querySelector('.nf-fixed')!.textContent).toBe('Nombre A–Z');expect(s.root.querySelector('.nf-fixed [draggable]')).toBeNull();
  vi.spyOn(s.chip('school'),'getBoundingClientRect').mockReturnValue(new DOMRect(0,0,100,26));
  dragEvent(s.chip('damage'),'dragstart');dragEvent(s.chip('school'),'drop',95);
  expect(s.order()).toEqual(['time','school','damage']);
});

it('rejects drops across lists and external drags, and cancels on Escape or loss of the rendered source',()=>{
  const s=fixture();dragEvent(s.chip('time'),'dragstart');dragEvent(s.chip('school','actions'),'drop');
  expect(s.order()).toEqual(['time','damage','school']);expect(s.changed).not.toHaveBeenCalled();
  dragEvent(s.chip('school'),'drop');expect(s.changed).not.toHaveBeenCalled();
  dragEvent(s.chip('time'),'dragstart');dragEvent(s.chip('school'),'dragover');
  s.chip('time').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));
  dragEvent(s.chip('school'),'drop');expect(s.changed).not.toHaveBeenCalled();
  dragEvent(s.chip('time'),'dragstart');s.render();dragEvent(s.chip('school'),'drop');expect(s.changed).not.toHaveBeenCalled();
});

it('supports touch dragging across wrapped rows and suppresses the click produced by the completed gesture',()=>{
  const s=fixture();vi.spyOn(document,'elementFromPoint').mockImplementation(()=>s.chip('time'));
  vi.spyOn(s.chip('time'),'getBoundingClientRect').mockReturnValue(new DOMRect(0,0,100,26));
  pointer(s.chip('school'),'pointerdown',50,70);
  pointer(s.chip('school'),'pointermove',5,5);expect(s.order()).toEqual(['time','damage','school']);
  pointer(s.chip('school'),'pointerup',5,5);
  expect(s.order()).toEqual(['school','time','damage']);expect(s.changed).toHaveBeenCalledOnce();
  s.chip('school').click();expect(s.filters.editing).toBeNull();
});

it('distinguishes tapping from touch dragging, cancels a gesture, and dismisses the editor on outside click',()=>{
  const s=fixture();pointer(s.chip('damage'),'pointerdown',5,5);pointer(s.chip('damage'),'pointerup',5,5);s.chip('damage').click();
  expect(s.filters.editing).toBe('damage');
  document.body.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  expect(s.filters.editing).toBeNull();expect(s.root.querySelector<HTMLElement>('.nf-editor:not([hidden])')).toBeNull();
  pointer(s.chip('damage'),'pointerdown',5,5);pointer(s.chip('damage'),'pointercancel',50,50);
  expect(s.changed).not.toHaveBeenCalled();expect(s.order()).toEqual(['time','damage','school']);
});

it('reorders by keyboard, respects the ends and removes gesture listeners on stop',()=>{
  const s=fixture();
  const key=(id:string,key:string)=>s.chip(id).dispatchEvent(new KeyboardEvent('keydown',{key,altKey:true,bubbles:true,cancelable:true}));
  key('damage','ArrowLeft');expect(s.order()).toEqual(['damage','time','school']);expect(document.activeElement).toBe(s.chip('damage'));
  key('damage','ArrowLeft');expect(s.changed).toHaveBeenCalledOnce();
  key('time','ArrowDown');expect(s.order()).toEqual(['damage','school','time']);
  s.controller.stop();key('damage','ArrowRight');expect(s.order()).toEqual(['damage','school','time']);
});
it('keeps shadow-hosted editors open on internal clicks and hit-tests touch drags inside the shadow',()=>{
 const s=fixture(true),shadow=s.root.getRootNode() as ShadowRoot;s.chip('damage').dispatchEvent(new MouseEvent('click',{bubbles:true,composed:true}));expect(s.filters.editing).toBe('damage');s.root.querySelector('.nf-editor:not([hidden]) strong')!.dispatchEvent(new MouseEvent('click',{bubbles:true,composed:true}));expect(s.filters.editing).toBe('damage');
 const point=vi.fn(()=>s.chip('time'));Object.defineProperty(shadow,'elementFromPoint',{value:point,configurable:true});vi.spyOn(document,'elementFromPoint').mockReturnValue(shadow.host);vi.spyOn(s.chip('time'),'getBoundingClientRect').mockReturnValue(new DOMRect(0,0,100,26));pointer(s.chip('school'),'pointerdown',50,70);pointer(s.chip('school'),'pointermove',5,5);pointer(s.chip('school'),'pointerup',5,5);expect(point).toHaveBeenCalled();expect(s.order()).toEqual(['school','time','damage']);
});
