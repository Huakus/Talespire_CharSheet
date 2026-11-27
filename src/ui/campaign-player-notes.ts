import {PlayerNoteDraftSchema,PlayerNoteConflictError,type CampaignPlayerNotes,type CampaignPlayerNote} from '../application/ports/campaign-player-notes';
import styles from './campaign-player-notes.css?inline';

const esc=(value:string)=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#039;');
/** Campaign-level editor. Its draft survives parent renders and character changes. */
export class CampaignPlayerNotesPanel {
  private root:HTMLElement|null=null;
  private notes:CampaignPlayerNote[]=[];
  private selected:CampaignPlayerNote|null=null;
  private draft:{id:string;revision:number|null;title:string;content:string}|null=null;
  private dirty=false;private busy=false;private conflict=false;private loading=false;private hasMore=false;
  private loaded=false;private stopped=false;private incoming=false;private message='';private error=false;
  private latest:CampaignPlayerNote|null=null;
  private task:Promise<boolean>|null=null;private unsubscribe:(()=>void)|null=null;
  private loadSequence=0;
  private parentFocus:{name:string;start:number|null;end:number|null}|null=null;
  constructor(private store?:CampaignPlayerNotes){}
  beforeParentRender():void{
    const active=(this.root?.getRootNode() as Document|ShadowRoot|undefined)?.activeElement as HTMLInputElement|HTMLTextAreaElement|null;
    this.parentFocus=active&&this.root?.contains(active)&&['title','content'].includes(active.name)?{name:active.name,start:active.selectionStart,end:active.selectionEnd}:null;
  }
  mount(root:HTMLElement):void{
    this.detach();this.root=root;
    root.addEventListener('click',this.onClick);root.addEventListener('input',this.onInput);root.addEventListener('submit',this.onSubmit);
    this.render();
    if(this.parentFocus){const {name,start,end}=this.parentFocus;this.parentFocus=null;const field=root.querySelector<HTMLInputElement|HTMLTextAreaElement>(`[name="${name}"]`);if(field&&!field.disabled){field.focus({preventScroll:true});field.setSelectionRange(start??0,end??0);}}
    if(this.store&&!this.loaded&&!this.loading){
      this.unsubscribe??=this.store.subscribe?.(()=>{void this.refresh();})??null;
      void this.refresh();
    }
  }
  private detach(){if(this.root){this.root.removeEventListener('click',this.onClick);this.root.removeEventListener('input',this.onInput);this.root.removeEventListener('submit',this.onSubmit);}}
  private render():void{
    if(!this.root||this.stopped)return;
    const active=this.root.getRootNode() as Document|ShadowRoot,focused=active.activeElement as HTMLInputElement|HTMLTextAreaElement|null;
    const field=focused?.closest('[data-player-notes]')===this.root?focused?.getAttribute('name'):null;
    const start=field?focused?.selectionStart:null,end=field?focused?.selectionEnd:null;
    const disabled=this.busy?'disabled':'',draft=this.draft;
    this.root.innerHTML=`<style>${styles}</style><section class="cpn-panel" aria-label="Notas de jugadores" aria-busy="${this.busy||this.loading}"><header><div><h2>Notas de campaña</h2><p>Compartidas: cualquier jugador de esta campaña puede crear y editar estas notas.</p></div>${this.store?`<div class="cpn-buttons"><button type="button" data-cpn-new ${disabled}>Nueva nota</button><button type="button" data-cpn-refresh ${disabled}>Actualizar</button></div>`:''}</header>
      ${!this.store?'<p>Conectá la campaña a la base de datos para usar las notas compartidas.</p>':`${this.message?`<p class="cpn-message" role="${this.error?'alert':'status'}">${esc(this.message)}</p>`:''}${this.loading&&!this.loaded?'<p role="status">Cargando notas…</p>':''}
      <div class="cpn-layout"><div class="cpn-list" aria-label="Notas guardadas">${this.notes.map(note=>`<button type="button" data-cpn-select="${note.id}" aria-pressed="${this.draft?.id===note.id}" ${disabled}><strong>${esc(note.title)}</strong><small>${esc(new Date(note.updatedAt).toLocaleString('es-AR'))}</small></button>`).join('')||(!this.loading?'<p>Todavía no hay notas compartidas.</p>':'')}${this.hasMore?`<button type="button" data-cpn-more ${disabled}>Ver más notas</button>`:''}</div>
      <div>${draft?`<form data-cpn-form><label>Título<input name="title" maxlength="120" value="${esc(draft.title)}" required ${disabled}></label><label>Nota<textarea name="content" maxlength="20000" rows="10" required ${disabled}>${esc(draft.content)}</textarea></label><p class="cpn-meta">${this.dirty?'Cambios sin guardar':draft.revision===null?'Nueva nota':`Guardada · versión ${draft.revision}`}</p>${this.conflict?`<section class="cpn-conflict"><h3>Versión guardada por otra persona</h3>${this.latest?`<strong>${esc(this.latest.title)}</strong><p>${esc(this.latest.content)}</p>`:'<p>La nota ya no está disponible o no se pudo leer.</p>'}<button type="button" data-cpn-reload ${disabled}>Descartar mi borrador y cargar la versión guardada</button></section>`:''}<div class="cpn-buttons"><button type="submit" ${this.busy||this.conflict?'disabled':''}>${this.busy?'Guardando…':'Guardar nota'}</button><button type="button" data-cpn-cancel ${disabled}>Descartar borrador</button></div></form>`:'<p>Elegí una nota para leerla o editarla, o creá una nueva.</p>'}</div></div>`}</section>`;
    if(field){const replacement=this.root.querySelector<HTMLInputElement|HTMLTextAreaElement>(`[name="${field}"]`);if(replacement&&!replacement.disabled){replacement.focus({preventScroll:true});replacement.setSelectionRange(start??0,end??0);}}
  }
  private async refresh(more=false):Promise<void>{
    if(!this.store||this.stopped)return;
    if(this.busy){this.incoming=true;return;}
    const sequence=++this.loadSequence;this.loading=true;this.render();
    try{
      const page=await this.store.list(more?this.notes.length:0);
      const current=this.draft?.revision?await this.store.get(this.draft.id):null;
      if(this.stopped||sequence!==this.loadSequence||this.busy)return;
      this.notes=more?[...this.notes,...page.notes.filter(note=>!this.notes.some(n=>n.id===note.id))]:page.notes;this.hasMore=page.hasMore;this.loaded=true;
      if(this.draft?.revision&&current?.revision!==this.draft.revision){
        if(this.dirty){this.conflict=true;this.latest=current;this.message=new PlayerNoteConflictError().message;this.error=true;}
        else if(current)this.choose(current);
        else{this.draft=null;this.selected=null;this.message='La nota ya no está disponible.';}
      }
    }catch(error){if(sequence===this.loadSequence){this.message='No se pudieron cargar las notas. '+(error instanceof Error?error.message:String(error));this.error=true;}}
    finally{if(sequence===this.loadSequence){this.loading=false;this.render();}}
  }
  private choose(note:CampaignPlayerNote){this.selected=note;this.draft={...note};this.dirty=false;this.conflict=false;this.latest=null;}
  private readonly onInput=(event:Event):void=>{
    const field=event.target as HTMLInputElement|HTMLTextAreaElement;
    if(!this.draft||this.busy||!['title','content'].includes(field.name))return;
    this.draft={...this.draft,[field.name]:field.value};this.dirty=true;
    const status=this.root?.querySelector('.cpn-meta');if(status)status.textContent='Cambios sin guardar';
  };
  private readonly onSubmit=(event:Event):void=>{if((event.target as Element).matches('[data-cpn-form]')){event.preventDefault();void this.savePendingChanges();}};
  private readonly onClick=(event:Event):void=>{
    const button=(event.target as Element).closest<HTMLButtonElement>('button');if(!button||button.disabled||this.busy)return;
    if(button.hasAttribute('data-cpn-refresh'))void this.refresh();
    else if(button.hasAttribute('data-cpn-more'))void this.refresh(true);
    else if(button.hasAttribute('data-cpn-cancel')||button.hasAttribute('data-cpn-reload')){
      if(button.hasAttribute('data-cpn-reload')&&this.latest)this.choose(this.latest);
      else{this.draft=null;this.selected=null;this.dirty=false;this.conflict=false;this.latest=null;}
      this.message='';this.error=false;this.render();
    }else if(button.hasAttribute('data-cpn-new')||button.dataset.cpnSelect)void this.openNote(button.dataset.cpnSelect??null);
  };
  private async openNote(id:string|null){
    if(!await this.savePendingChanges()||this.stopped)return;
    const note=id?this.notes.find(n=>n.id===id):null;
    if(id&&!note)return;
    ++this.loadSequence;this.loading=false;
    if(note)this.choose(note);else{this.selected=null;this.draft={id:crypto.randomUUID(),revision:null,title:'',content:''};this.dirty=false;this.conflict=false;}
    this.message='';this.error=false;this.render();this.root?.querySelector<HTMLInputElement>('[name="title"]')?.focus();
  }
  async savePendingChanges():Promise<boolean>{
    if(this.task)return this.task;
    if(this.conflict)return false;
    if(!this.dirty)return true;
    if(!this.store||!this.draft)return false;
    const parsed=PlayerNoteDraftSchema.safeParse({title:this.draft.title,content:this.draft.content});
    if(!parsed.success){this.message='Completá título y texto (máximo 120 y 20.000 caracteres).';this.error=true;this.render();return false;}
    const draft={...this.draft};this.busy=true;++this.loadSequence;this.loading=false;this.render();
    this.task=(async()=>{
      try{
        const note=await this.store!.save(draft.id,parsed.data,draft.revision);if(this.stopped)return true;
        this.choose(note);this.notes=[note,...this.notes.filter(n=>n.id!==note.id)];this.message='Nota guardada para toda la campaña.';this.error=false;return true;
      }catch(error){
        if(this.stopped)return false;
        if(error instanceof PlayerNoteConflictError){this.conflict=true;try{this.latest=await this.store!.get(draft.id);}catch{this.latest=null;}}
        this.message=error instanceof Error?error.message:String(error);this.error=true;return false;
      }finally{this.busy=false;this.task=null;this.render();if(this.incoming&&!this.stopped){this.incoming=false;void this.refresh();}}
    })();return this.task;
  }
  stop():void{this.stopped=true;++this.loadSequence;this.unsubscribe?.();this.unsubscribe=null;this.detach();this.root=null;}
}
