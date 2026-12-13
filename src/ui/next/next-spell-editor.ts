import type { CampaignApplication } from '../../application/campaign/campaign-application';
import type { CampaignSnapshot } from '../../application/ports/campaign-repository';
import type { CharacterV2 } from '../../domain/character/character-v2';
import type { SpellDefinition, SpellcastingProfile } from '../../domain/character/character-spell-model';
import { SpellcastingProfileSchema } from '../../domain/character/character-spell-model';
import { projectSpellcasting } from '../../domain/character/character-projection';
import { itemIsIdentified } from '../../domain/equipment/equipment-identification';
import { SAVE_DEFINITIONS } from '../../domain/character/character-checks';
import { playCharacter, playSpellCatalog } from '../localized-spells';
import { spellLearningOrigin } from '../spell-casting-filters';
import type { BrowserAppRuntime } from '../browser-app';
import type { NextWorkspaceRequest, NextWorkspaceResult } from './next-workspace-contract';
import { normalizeFilterText } from './next-list-filters';
import { escapeNext as esc } from './next-sheet';
import { nextIcon } from './next-icons';
import { uiAccentStyle } from '../design-system/theme';
import { createRandomId } from '../../shared/id';
import { classSpells } from '../../domain/character/phb-spells';
import { WIZARD_SLOTS, wizardBookDefinition } from '../../domain/character/wizard-catalog';
import { wizardCopyCost } from '../../domain/character/wizard-play';

/** Nueva's character-only spell editor. It never mounts BrowserApp or edits definitions. */
export class NextSpellEditor {
  private snapshot: CampaignSnapshot | null = null;
  private request: NextWorkspaceRequest | null = null;
  private custom: SpellDefinition[] = [];
  private catalog: SpellDefinition[] = [];
  private dirty = false;
  private busy = false;
  private conflict = false;
  private stopped = false;
  private incoming = false;
  private query = '';
  private level = '';
  private limit = 40;
  private knownLimit = 40;
  private catalogOpen = false;
  private catalogError = false;
  private otherLevels = false;
  private message = '';
  private task: Promise<boolean> | null = null;
  private stops: (()=>void)[] = [];

  constructor(private readonly root: HTMLElement, private readonly application: CampaignApplication, private readonly runtime: BrowserAppRuntime) {}
  private character(): CharacterV2 | undefined { return this.snapshot?.campaign.characters[this.request?.characterId ?? '']; }
  async open(request: NextWorkspaceRequest): Promise<void> {
    this.request = request;
    this.catalogOpen = request.purpose === 'learn-spells';
    this.snapshot = await this.application.loadCampaign();
    if (!this.character()) throw new Error('El personaje ya no está disponible.');
    try { this.custom = (await this.runtime.loadCustomContent?.())?.spells ?? []; }
    catch { this.catalogError=true;this.message = 'No se pudo cargar el catálogo de campaña. Podés usar el catálogo de reglas o reintentar.'; }
    if (this.stopped) return;
    this.catalog = playSpellCatalog(this.custom);
    this.render();
    this.root.addEventListener('input', this.onInput);
    this.root.addEventListener('change', this.onInput);
    this.root.addEventListener('click', this.onClick);
    this.root.addEventListener('submit', this.onSubmit);
    const stop = this.runtime.subscribeCampaignChanges?.(() => { if(this.busy)this.incoming=true;else void this.refresh(); });
    if (stop) this.stops.push(stop);
    const content = this.runtime.subscribeCustomContent?.(data => {
      this.custom = data.spells; this.catalog = playSpellCatalog(this.custom); this.renderCollections();
    });
    if(content)this.stops.push(content);
    if(this.runtime.storageEventKey!==undefined){
      const listener=(event:StorageEvent)=>{if(event.key===this.runtime.storageEventKey){if(this.busy)this.incoming=true;else void this.refresh();}};
      window.addEventListener('storage',listener);this.stops.push(()=>window.removeEventListener('storage',listener));
    }
  }
  workspaceState(): NextWorkspaceResult {
    return {campaignId:this.snapshot?.campaign.id??null,characterId:this.request?.characterId??null,
      manual:this.request?.manual??null,armed:this.request?.armed??false,message:this.message};
  }
  private status(text:string, error=false):void {
    this.message=text;
    const node=this.root.querySelector<HTMLElement>('[data-se-status]');
    if(node){node.textContent=text;node.hidden=!text;node.setAttribute('role',error?'alert':'status');node.classList.toggle('error',error);}
  }
  private sync():void {
    const disabled=this.busy||this.conflict||!this.character()||this.character()!.combat.hitPoints.current<=0;
    this.root.querySelector('[data-next-spell-editor]')?.setAttribute('aria-busy',String(this.busy));
    this.root.querySelectorAll<HTMLInputElement|HTMLSelectElement|HTMLButtonElement>('[data-se-write],[data-se-field],[data-se-slot]').forEach(node=>node.disabled=disabled);
    this.root.querySelectorAll<HTMLButtonElement>('[data-se-copy]').forEach(node=>node.disabled=disabled||!this.character()?.spellcasting.wizard?.bookAvailable);
    const reload=this.root.querySelector<HTMLElement>('[data-se-reload]');if(reload)reload.hidden=!this.conflict;
    this.root.querySelector<HTMLElement>('[data-se-dirty]')!.textContent=this.dirty?'Cambios sin guardar':'';
  }
  private render():void {
    const c=this.character()!;
    const learning=this.request?.purpose==='learn-spells';
    const hasSlots=Object.values(c.spellcasting.slots).some(slot=>slot.maximum>0);
    this.root.innerHTML=`<section class="se-editor" data-next-spell-editor aria-label="Magia del personaje" style="${uiAccentStyle(c.color,document.documentElement.dataset.v2Theme==='light'?'light':'dark')}">
      <form data-se-profile ${learning?'hidden':''}><section class="se-section"><h3>${nextIcon('sparkles')}Lanzamiento</h3>
        <div class="se-settings"><label>Característica<select data-se-field name="ability"><option value="" ${!c.spellcasting.ability?'selected':''}>Automática</option>${Object.entries(SAVE_DEFINITIONS).map(([key,value])=>`<option value="${key}" ${c.spellcasting.ability===key?'selected':''}>${esc(value.label)}</option>`).join('')}</select></label>
        <label>Bono de ataque<input data-se-field name="attackBonus" type="number" step="1" required value="${c.spellcasting.attackBonus}"></label>
        <label>Bono de CD<input data-se-field name="saveDcBonus" type="number" step="1" required value="${c.spellcasting.saveDcBonus}"></label></div>
        <p class="se-hint">Bonos adicionales a la característica y competencia del personaje.</p><output data-se-projection></output></section>
        <section class="se-section"><div class="se-heading"><h3>${nextIcon('circle-dashed')}Espacios de conjuro</h3><button type="button" data-se-slots-toggle aria-expanded="${this.otherLevels}">${this.otherLevels?"Ocultar niveles vacíos":"Otros niveles"}</button></div><div class="se-slot-grid" role="group" aria-label="Espacios por nivel"><span>Nivel</span><span>Máximos</span><span>Gastados</span>${Array.from({length:9},(_,i)=>{const n=i+1,slot=c.spellcasting.slots[String(n)]??{maximum:0,used:0};const empty=slot.maximum===0&&slot.used===0&&(hasSlots||n!==1),emptyAttr=empty?`data-se-empty ${this.otherLevels?'':'hidden'}`:'';return `<strong ${emptyAttr}>N${n}</strong><input ${emptyAttr} data-se-slot="${n}" data-slot-value="maximum" aria-label="Máximos de nivel ${n}" type="number" min="0" step="1" required value="${slot.maximum}"><input ${emptyAttr} data-se-slot="${n}" data-slot-value="used" aria-label="Gastados de nivel ${n}" type="number" min="0" step="1" required value="${slot.used}">`;}).join('')}</div><p class="se-hint">Los espacios y cargas de objetos conservan su propio origen.</p></section>
        <footer class="se-save"><span data-se-dirty></span><button type="submit" data-se-write>${nextIcon('check')}Guardar cambios</button></footer></form>
      <p data-se-status role="status" hidden></p><button type="button" data-se-retry-catalog ${this.catalogError?'':'hidden'}>Reintentar catálogo de campaña</button><button type="button" data-se-reload hidden>Recargar datos y descartar borrador</button>
      <section class="se-section"><div class="se-heading"><h3>${nextIcon('book-open')}${learning?'Aprender conjuros':'Conjuros conocidos'} <small data-se-count ${learning?'hidden':''}></small></h3><button type="button" data-se-toggle ${learning?'hidden':''} aria-expanded="false">${nextIcon('plus')}Añadir del catálogo</button></div>
        <div class="se-search"><label>${nextIcon('search')}<input type="search" data-se-query aria-label="Buscar conjuros" placeholder="Buscar conjuro…" value="${esc(this.query)}"></label><select data-se-level aria-label="Filtrar por nivel"><option value="">Todos</option>${Array.from({length:10},(_,n)=>`<option value="${n}" ${this.level===String(n)?'selected':''}>${n?'N'+n:'Trucos'}</option>`).join('')}</select></div>
        <div data-se-known ${learning?'hidden':''}></div><button type="button" data-se-known-more hidden>Ver más conocidos</button><section data-se-catalog hidden aria-label="Aprender conjuros"><h4>${c.spellcasting.wizard?'Copiar al libro de mago':'Catálogo de conjuros'}</h4>${c.spellcasting.wizard?`<p class="se-hint">Elegí el conjuro encontrado y su origen. Conseguí la fuente y dedicá el tiempo indicado antes de confirmar; se descuentan los materiales. El pergamino requiere una prueba de Arcano resuelta y su consumo a cargo del GM. Después podés preparar el conjuro desde Conjuros.</p><label>Origen<select data-se-write data-se-copy-source><option value="external">Texto ajeno disponible</option><option value="own">Memoria preparada / notación propia</option><option value="scroll">Pergamino</option></select></label><label class="se-check"><input type="checkbox" data-se-write data-se-scroll-check> Prueba del pergamino superada</label><p class="se-hint" data-se-book-status></p>`:'<p class="se-hint">Añadí conjuros a la ficha desde sus reglas de referencia.</p>'}<div data-se-results></div><button type="button" data-se-more hidden>Ver más resultados</button></section>
      </section></section>`;
    this.renderCollections();this.projection();this.status(this.message);this.sync();
  }
  private projection():void {
    try{
      const c=this.character()!,profile=this.profile(),projection=projectSpellcasting({...c,spellcasting:{...c.spellcasting,...profile}});
      this.root.querySelector('output')!.textContent=`Ataque ${projection.attackModifier>=0?'+':''}${projection.attackModifier} · CD ${projection.saveDc}`;
    }catch{/* Incomplete numeric drafts remain editable. */}
  }
  private profile(): SpellcastingProfile {
    const number=(input:HTMLInputElement)=>{if(!input.value.trim()||!Number.isInteger(Number(input.value)))throw new Error('Completá los valores con números enteros.');return Number(input.value);};
    const slots=Object.fromEntries(Array.from({length:9},(_,i)=>{const n=String(i+1);return [n,{maximum:number(this.root.querySelector(`[data-se-slot="${n}"][data-slot-value="maximum"]`)!),used:number(this.root.querySelector(`[data-se-slot="${n}"][data-slot-value="used"]`)!)}];}));
    if(Object.values(slots).some(slot=>slot.used<0||slot.maximum<0))throw new Error('Los espacios deben ser cero o mayores.');
    if(Object.values(slots).some(slot=>slot.used>slot.maximum))throw new Error('Los espacios gastados no pueden superar los máximos.');
    return SpellcastingProfileSchema.parse({ability:this.root.querySelector<HTMLSelectElement>('[name="ability"]')!.value||null,
      attackBonus:number(this.root.querySelector('[name="attackBonus"]')!),saveDcBonus:number(this.root.querySelector('[name="saveDcBonus"]')!),slots});
  }
  private renderCollections():void {
    if(this.stopped||!this.root.querySelector('[data-se-known]'))return;
    const c=this.character()!;
    const displayed=playCharacter(c,this.custom);
    const hidden=new Set(c.inventory.filter(item=>!itemIsIdentified(item)).map(item=>item.id));
    const spells=displayed.spellcasting.spells.filter(spell=>!spell.casting?.source.startsWith('inventory:')||![...hidden].some(id=>spell.casting!.source.startsWith(`inventory:${id}:`)));
    const matches=(spell:{name:string;level:number})=>(!this.level||String(spell.level)===this.level)&&normalizeFilterText(spell.name).includes(normalizeFilterText(this.query.trim()));
    const rule=(definition:SpellDefinition|null)=>definition?`<p>${esc(definition.description||'Sin descripción.')}</p>${definition.higherLevels?`<p>A niveles superiores: ${esc(definition.higherLevels)}</p>`:''}`:'<p>Sin definición de referencia.</p>';
    const header=(name:string,level:number,definition:SpellDefinition|null)=>`<details><summary><strong>${esc(name)}</strong><span class="se-level">${level?'N'+level:'Truco'}</span>${nextIcon('chevron-down')}</summary><div class="se-rule">${rule(definition)}</div></details>`;
    this.root.querySelector('[data-se-count]')!.textContent=String(spells.length);
    const knownMatches=spells.filter(matches);
    this.root.querySelector('[data-se-known]')!.innerHTML=this.request?.purpose==='learn-spells'?'':knownMatches.slice(0,this.knownLimit).map(spell=>{
      const stored=c.spellcasting.spells.find(entry=>entry.id===spell.id)!;
      const origin=spellLearningOrigin(stored).label;
      return `<article class="se-spell">${header(spell.name,spell.level,spell.definition)}${stored.casting?`<span class="se-origin" title="Se modifica desde su origen">${nextIcon('link')}${esc(origin)}</span>`:`<button type="button" data-se-write data-se-remove="${esc(spell.id)}" aria-label="Quitar ${esc(spell.name)} de los conocidos">${nextIcon('x')}Quitar</button>`}</article>`;
    }).join('')||`<p class="se-hint">${spells.length?'No hay conocidos con estos filtros.':'Sin conjuros conocidos.'}</p>`;
    this.root.querySelector<HTMLElement>('[data-se-known-more]')!.hidden=this.request?.purpose==='learn-spells'||knownMatches.length<=this.knownLimit;
    if(this.catalogOpen){
      const wizard=c.spellcasting.wizard;
      const source=this.copySource();
      const known=new Set(displayed.spellcasting.spells.map(spell=>normalizeFilterText(spell.name.trim())));
      const choices=wizard
        ? [...new Set([...classSpells('wizard',1,WIZARD_SLOTS[c.identity.level]!.length),...wizard.copied.map(copy=>copy.key)])].filter(key=>!wizard.book.includes(key)).map(key=>({spell:wizardBookDefinition(key,wizard.copied)!,key,index:0})).filter(({spell})=>spell&&matches(spell))
        : this.catalog.map((spell,index)=>({spell,index,key:''})).filter(({spell})=>matches(spell)&&!known.has(normalizeFilterText(spell.name.trim())));
      this.root.querySelector('[data-se-results]')!.innerHTML=choices.slice(0,this.limit).map(({spell,index,key})=>{
        const cost=wizard?wizardCopyCost(c,key,source):null;
        return `<article class="se-spell">${header(spell.name,spell.level,spell)}<div>${cost?`<p class="se-hint">${cost.gold} po · ${cost.hours} horas</p>`:''}<button type="button" data-se-write ${wizard?`data-se-copy="${esc(key)}"`:`data-se-add="${index}"`} aria-label="${wizard?'Copiar':'Añadir'} ${esc(spell.name)} ${wizard?'al libro':'a los conocidos'}">${nextIcon('plus')}${wizard?'Copiar al libro':'Añadir'}</button></div></article>`;
      }).join('')||'<p class="se-hint">No hay conjuros para aprender con estos filtros.</p>';
      this.root.querySelector<HTMLElement>('[data-se-more]')!.hidden=choices.length<=this.limit;
      const bookStatus=this.root.querySelector('[data-se-book-status]');if(bookStatus)bookStatus.textContent=wizard?.bookAvailable?'El coste incluye la reducción de tu escuela cuando corresponde.':'Necesitás recuperar el libro o reconstruirlo antes de copiar.';
    }else this.root.querySelector('[data-se-results]')!.replaceChildren();
    this.root.querySelector<HTMLElement>('[data-se-catalog]')!.hidden=!this.catalogOpen;
    const toggle=this.root.querySelector<HTMLButtonElement>('[data-se-toggle]')!;toggle.setAttribute('aria-expanded',String(this.catalogOpen));
    this.sync();
  }
  private readonly onInput=(event:Event)=>{
    const input=event.target as HTMLInputElement;
    if(input.hasAttribute('data-se-field')||input.hasAttribute('data-se-slot')){this.dirty=true;this.sync();this.projection();}
    else if(input.hasAttribute('data-se-query')){this.query=input.value;this.limit=this.knownLimit=40;this.renderCollections();}
    else if(input.hasAttribute('data-se-level')){this.level=input.value;this.limit=this.knownLimit=40;this.renderCollections();}
    else if(input.hasAttribute('data-se-copy-source'))this.renderCollections();
  };
  private readonly onSubmit=(event:Event)=>{if((event.target as Element).matches('[data-se-profile]')){event.preventDefault();void this.savePendingChanges();}};
  private readonly onClick=(event:Event)=>{
    const button=(event.target as Element).closest<HTMLButtonElement>('button');if(!button||button.disabled)return;
    if(button.hasAttribute('data-se-slots-toggle')){this.otherLevels=!this.otherLevels;this.root.querySelectorAll<HTMLElement>('[data-se-empty]').forEach(node=>node.hidden=!this.otherLevels);button.textContent=this.otherLevels?'Ocultar niveles vacíos':'Otros niveles';button.setAttribute('aria-expanded',String(this.otherLevels));}
    else if(button.hasAttribute('data-se-toggle')){this.catalogOpen=!this.catalogOpen;this.renderCollections();}
    else if(button.hasAttribute('data-se-more')){this.limit+=40;this.renderCollections();}
    else if(button.hasAttribute('data-se-known-more')){this.knownLimit+=40;this.renderCollections();}
    else if(button.hasAttribute('data-se-reload'))void this.reloadDraft();
    else if(button.hasAttribute('data-se-retry-catalog'))void this.reloadCatalog();
    else if(button.dataset.seAdd!==undefined)void this.mutateKnown('add',button.dataset.seAdd);
    else if(button.dataset.seRemove)void this.mutateKnown('remove',button.dataset.seRemove);
    else if(button.dataset.seCopy)void this.copySpell(button.dataset.seCopy);
  };
  private copySource(): 'external'|'own'|'scroll' { return (this.root.querySelector<HTMLSelectElement>('[data-se-copy-source]')?.value??'external') as 'external'|'own'|'scroll'; }
  private async copySpell(key:string):Promise<void>{
    const source=this.copySource(),scrollCheckSucceeded=this.root.querySelector<HTMLInputElement>('[data-se-scroll-check]')?.checked??false;
    if(this.busy||!await this.savePendingChanges()||this.stopped)return;
    await this.run(async()=>{
      this.snapshot=await this.application.wizardAction({...this.command(),operationId:await createRandomId('wizard'),action:{kind:'copy',key,source,scrollCheckSucceeded}});
      this.status('Conjuro copiado al libro. Podés prepararlo desde Conjuros.');this.renderCollections();
    });
  }
  private command(){const c=this.character()!;return {characterId:c.id,expectedCharacterRevision:c.revision,expectedCampaignChecksum:this.snapshot!.checksum};}
  private async refresh():Promise<void>{
    try{
      const snapshot=await this.application.loadCampaign();if(this.stopped)return;
      if(!snapshot||snapshot.campaign.id!==this.snapshot?.campaign.id||!snapshot.campaign.characters[this.request!.characterId!]){this.conflict=true;this.status('La campaña o el personaje ya no están disponibles.',true);this.sync();return;}
      const changed=snapshot.campaign.characters[this.request!.characterId!]!.revision!==this.character()!.revision;
      if(changed&&this.dirty){this.conflict=true;this.status('La ficha cambió en otro cliente. Tu borrador se conserva; recargá los datos antes de guardar.',true);this.sync();return;}
      this.snapshot=snapshot;if(changed)this.render();
    }catch{this.status('No se pudo actualizar la ficha. El borrador se conserva.',true);}
  }
  private async reloadDraft():Promise<void>{
    if(this.busy)return;
    try{
      const snapshot=await this.application.loadCampaign();if(this.stopped)return;
      if(snapshot?.campaign.id!==this.snapshot?.campaign.id||!snapshot?.campaign.characters[this.request!.characterId!]){this.status('El personaje ya no está disponible.',true);return;}
      this.snapshot=snapshot;this.dirty=false;this.conflict=false;this.message='Datos actualizados.';this.render();
    }catch{this.status('No se pudo recargar la ficha. El borrador se conserva.',true);}
  }
  private async reloadCatalog():Promise<void>{
    const button=this.root.querySelector<HTMLButtonElement>('[data-se-retry-catalog]')!;if(button.disabled)return;button.disabled=true;
    try{const content=await this.runtime.loadCustomContent?.();if(this.stopped)return;this.custom=content?.spells??[];this.catalog=playSpellCatalog(this.custom);this.catalogError=false;button.hidden=true;this.renderCollections();this.status('Catálogo actualizado.');}
    catch{if(!this.stopped)this.status('No se pudo cargar el catálogo de campaña. Podés reintentar.',true);}
    finally{button.disabled=false;}
  }
  async savePendingChanges():Promise<boolean>{
    if(this.task)await this.task;
    if(this.conflict)return false;
    if(!this.dirty)return true;
    return this.run(async()=>{
      this.snapshot=await this.application.setSpellcastingProfile({...this.command(),profile:this.profile()});
      this.dirty=false;this.status('Lanzamiento y espacios guardados.');this.projection();
    });
  }
  private async mutateKnown(kind:'add'|'remove',key:string):Promise<void>{
    const selected=kind==='add'?this.catalog[Number(key)]:undefined;
    const chosen=selected?structuredClone(selected):undefined;
    if(this.busy||!await this.savePendingChanges()||this.stopped)return;
    await this.run(async()=>{
      const c=this.character()!;
      if(kind==='remove'){
        const spell=c.spellcasting.spells.find(spell=>spell.id===key);
        if(!spell||spell.casting)throw new Error('Este conjuro se modifica desde su origen.');
        this.snapshot=await this.application.removeCharacterSpell({...this.command(),spellId:key});
      }else{
        const definition=chosen;if(!definition)throw new Error('El conjuro ya no está en el catálogo.');
        if(playCharacter(c,this.custom).spellcasting.spells.some(spell=>normalizeFilterText(spell.name.trim())===normalizeFilterText(definition.name.trim())))throw new Error('El personaje ya conoce este conjuro.');
        this.snapshot=await this.application.upsertCharacterSpell({...this.command(),spell:{order:c.spellcasting.spells.length,name:definition.name,level:definition.level,prepared:false,casting:null,definition:structuredClone(definition),effect:{active:false,description:''}}});
      }
      this.status(kind==='add'?'Conjuro añadido a los conocidos.':'Conjuro quitado de los conocidos.');this.renderCollections();
    });
  }
  private run(action:()=>Promise<void>):Promise<boolean>{
    if(this.task)return this.task;
    this.busy=true;this.sync();
    this.task=(async()=>{
      try{await action();return true;}
      catch(error){this.status(error instanceof Error?error.message:String(error),true);this.incoming=true;return false;}
      finally{if(!this.stopped&&this.incoming){this.incoming=false;await this.refresh();}this.busy=false;this.task=null;if(!this.stopped)this.sync();}
    })();return this.task;
  }
  stop():void{
    this.stopped=true;this.stops.splice(0).forEach(stop=>stop());
    this.root.removeEventListener('input',this.onInput);this.root.removeEventListener('change',this.onInput);
    this.root.removeEventListener('click',this.onClick);this.root.removeEventListener('submit',this.onSubmit);
  }
}
