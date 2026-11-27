// @vitest-environment happy-dom
import {afterEach,expect,it,vi} from 'vitest';
import {CampaignPlayerNotesPanel} from '../../src/ui/campaign-player-notes';
import {PlayerNoteConflictError,type CampaignPlayerNotes,type CampaignPlayerNote,type PlayerNoteDraft} from '../../src/application/ports/campaign-player-notes';
import {BrowserApp} from '../../src/ui/browser-app';
import {CampaignApplication} from '../../src/application/campaign/campaign-application';
import {InMemoryCampaignRepository} from '../../src/infrastructure/persistence/in-memory-campaign-repository';
import {createTestCampaign,createTestCharacter} from '../fixtures/native-campaign';
import {hasUnsavedFormFields} from '../../src/ui/interface-switch-guard';

const campaignId='11111111-1111-4111-8111-111111111111',stamp='2026-11-27T03:00:00Z';
const panels:CampaignPlayerNotesPanel[]=[];
afterEach(()=>{panels.splice(0).forEach(p=>p.stop());document.body.replaceChildren();vi.restoreAllMocks();});
function backend(){
 const notes=new Map<string,CampaignPlayerNote>(),listeners=new Set<()=>void>();
 const store:CampaignPlayerNotes={
  list:vi.fn(async()=>({notes:[...notes.values()],hasMore:false})),get:vi.fn(async id=>notes.get(id)??null),
  save:vi.fn(async(id:string,draft:PlayerNoteDraft,revision:number|null)=>{const old=notes.get(id);if((old?.revision??null)!==revision)throw new PlayerNoteConflictError();const note={...draft,id,campaignId,revision:(revision??0)+1,createdAt:stamp,updatedAt:stamp};notes.set(id,note);listeners.forEach(l=>l());return note;}),
  subscribe:listener=>{listeners.add(listener);return()=>listeners.delete(listener);},
 };
 return {store,notes,listeners};
}
function mount(store?:CampaignPlayerNotes){const root=document.createElement('div');root.dataset.playerNotes='';document.body.append(root);const panel=new CampaignPlayerNotesPanel(store);panels.push(panel);panel.mount(root);return {root,panel};}
function click(root:HTMLElement,selector:string){root.querySelector<HTMLButtonElement>(selector)!.click();}
function input(root:HTMLElement,name:string,value:string){const field=root.querySelector<HTMLInputElement|HTMLTextAreaElement>(`[name="${name}"]`)!;field.value=value;field.dispatchEvent(new Event('input',{bubbles:true}));}
async function create(root:HTMLElement,title='Sesión 1',content='Pistas de la campaña'){
 click(root,'[data-cpn-new]');await vi.waitFor(()=>expect(root.querySelector('form')).toBeTruthy());input(root,'title',title);input(root,'content',content);
 root.querySelector('[data-cpn-form]')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));await vi.waitFor(()=>expect(root.textContent).toContain('Nota guardada'));
}

it('creates and edits shared campaign notes through two independent players',async()=>{
 const b=backend(),a=mount(b.store),other=mount(b.store);await vi.waitFor(()=>expect(a.root.textContent).toContain('Todavía no hay notas'));
 await create(a.root);await vi.waitFor(()=>expect(other.root.querySelector('[data-cpn-select]')?.textContent).toContain('Sesión 1'));
 click(other.root,'[data-cpn-select]');await vi.waitFor(()=>expect(other.root.querySelector('textarea')).toBeTruthy());input(other.root,'content','Edición del segundo jugador');expect(await other.panel.savePendingChanges()).toBe(true);
 await vi.waitFor(()=>expect(a.root.querySelector<HTMLTextAreaElement>('textarea')!.value).toBe('Edición del segundo jugador'));
 expect([...b.notes.values()][0]!.revision).toBe(2);
});
it('retains a conflicting draft, shows the server version and requires explicit reload',async()=>{
 const b=backend(),a=mount(b.store);await create(a.root);const other=mount(b.store);await vi.waitFor(()=>expect(other.root.querySelector('[data-cpn-select]')).toBeTruthy());click(other.root,'[data-cpn-select]');await vi.waitFor(()=>expect(other.root.querySelector('textarea')).toBeTruthy());
 input(a.root,'content','Mi borrador');input(other.root,'content','Cambio remoto');await other.panel.savePendingChanges();
 await vi.waitFor(()=>expect(a.root.querySelector('.cpn-conflict')).toBeTruthy());expect(a.root.querySelector<HTMLTextAreaElement>('textarea')!.value).toBe('Mi borrador');expect(a.root.querySelector('.cpn-conflict')!.textContent).toContain('Cambio remoto');
 expect(await a.panel.savePendingChanges()).toBe(false);click(a.root,'[data-cpn-reload]');expect(a.root.querySelector<HTMLTextAreaElement>('textarea')!.value).toBe('Cambio remoto');
});
it('preserves a draft across parent renders and validation errors without writing',async()=>{
 const b=backend(),a=mount(b.store);click(a.root,'[data-cpn-new]');await vi.waitFor(()=>expect(a.root.querySelector('textarea')).toBeTruthy());input(a.root,'content','Borrador de campaña');
 const next=document.createElement('div');next.dataset.playerNotes='';document.body.append(next);a.panel.mount(next);
 expect(next.querySelector<HTMLTextAreaElement>('textarea')!.value).toBe('Borrador de campaña');expect(await a.panel.savePendingChanges()).toBe(false);expect(b.store.save).not.toHaveBeenCalled();
 input(next,'title','Nombre válido');expect(await a.panel.savePendingChanges()).toBe(true);expect(b.notes.size).toBe(1);
});
it('retries a failed creation with the same identity and no lost text',async()=>{
 const b=backend(),save=vi.mocked(b.store.save),a=mount(b.store);save.mockRejectedValueOnce(new Error('Offline'));
 click(a.root,'[data-cpn-new]');await vi.waitFor(()=>expect(a.root.querySelector('textarea')).toBeTruthy());input(a.root,'title','Nota');input(a.root,'content','Contenido');
 expect(await a.panel.savePendingChanges()).toBe(false);const firstId=save.mock.calls[0]![0];expect(a.root.querySelector<HTMLTextAreaElement>('textarea')!.value).toBe('Contenido');
 expect(await a.panel.savePendingChanges()).toBe(true);expect(save.mock.calls[1]![0]).toBe(firstId);expect(b.notes.size).toBe(1);
});

it('keeps focus and the cursor when an unrelated campaign update renders the parent',async()=>{
 const b=backend(),a=mount(b.store);click(a.root,'[data-cpn-new]');await vi.waitFor(()=>expect(a.root.querySelector('textarea')).toBeTruthy());input(a.root,'content','Texto en edición');
 const field=a.root.querySelector<HTMLTextAreaElement>('textarea')!;field.focus();field.setSelectionRange(2,6);a.panel.beforeParentRender();a.root.remove();
 const next=document.createElement('div');next.dataset.playerNotes='';document.body.append(next);a.panel.mount(next);
 const replacement=next.querySelector<HTMLTextAreaElement>('textarea')!;expect(document.activeElement).toBe(replacement);expect(replacement.selectionStart).toBe(2);expect(replacement.selectionEnd).toBe(6);expect(replacement.value).toBe('Texto en edición');
});
it('escapes stored content, explains offline availability and cleans subscriptions',async()=>{
 const b=backend(),a=mount(b.store);await create(a.root,'<script>title</script>','<img src=x onerror=alert(1)>');expect(a.root.querySelector('script,img')).toBeNull();
 a.panel.stop();expect(b.listeners.size).toBe(0);const offline=mount();expect(offline.root.querySelector('form,button')).toBeNull();expect(offline.root.textContent).toContain('base de datos');
});
it('serializes double saves while retaining one creation',async()=>{
 const b=backend(),a=mount(b.store);click(a.root,'[data-cpn-new]');await vi.waitFor(()=>expect(a.root.querySelector('textarea')).toBeTruthy());input(a.root,'title','Única');input(a.root,'content','Texto');
 const first=a.panel.savePendingChanges(),second=a.panel.savePendingChanges();await Promise.all([first,second]);expect(b.store.save).toHaveBeenCalledTimes(1);expect(b.notes.size).toBe(1);
});

it.each([true,false])('exposes shared notes in Actual with character=%s without changing character data',async hasCharacter=>{
 localStorage.clear();const b=backend(),repository=new InMemoryCampaignRepository(),campaign=createTestCampaign({character:createTestCharacter()});if(!hasCharacter)campaign.characters={};
 const saved=await repository.save(campaign,{kind:'empty'}),root=document.createElement('div');document.body.append(root);
 const view=new BrowserApp(root,new CampaignApplication(repository),{storageLabel:'test',diceRoller:{roll:vi.fn()},playerNotes:b.store});
 try{await view.start();if(hasCharacter)root.querySelector<HTMLButtonElement>('[data-sheet-tab="notes"]')!.click();
 await vi.waitFor(()=>expect(root.querySelector('[data-cpn-new]')).toBeTruthy());expect(hasUnsavedFormFields(root)).toBe(false);await create(root,'Campaña compartida','Texto');expect(b.notes.size).toBe(1);expect((await repository.load())!.checksum).toBe(saved.checksum);expect(hasUnsavedFormFields(root)).toBe(false);
 }finally{view.stop();}
});
