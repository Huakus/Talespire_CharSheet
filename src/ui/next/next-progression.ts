import type {CharacterV2} from '../../domain/character/character-v2';
import type {CharacterProgression,ProgressionLevel} from '../../domain/character/character-progression';
import type {ProgressionChoice} from '../../domain/character/progression-choices';
import {experienceProgress} from '../character-play-controls';
import {escapeNext as esc} from './next-sheet';
import {nextIcon} from './next-icons';
import {normalizeFilterText} from './next-list-filters';
import {canPlay,type SheetInteraction} from './next-sheet-controls';

interface HistoryState {key:string;result:CharacterProgression|null;pending:boolean;error:string;query:string;open:Set<number>;}
const values=(choices:ProgressionChoice[])=>`<dl class="ng-values">${choices.map(choice=>`<div><dt>${esc(choice.label)}</dt><dd>${esc(choice.value)}${choice.description?`<p>${esc(choice.description)}</p>`:''}</dd></div>`).join('')}</dl>`;
function levelCard(level:ProgressionLevel,open:boolean):string{
  const section=(title:string,content:string)=>`<section><h3>${title}</h3>${content}</section>`;
  const traits=(entries:ProgressionLevel['traits'],kind:string)=>entries.map((t,i)=>`<details class="ng-rule" data-next-detail="progression:${level.level}:${kind}:${i}"><summary><span>${esc(t.name)}</span><small>${t.updated?'Mejorado':'Obtenido'} · ${esc(t.group)}</small></summary><p class="next-description">${esc(t.description)}</p>${t.uses?`<p class="next-meta">${esc(t.uses)}</p>`:''}</details>`).join('');
  return `<details class="ng-level" data-ng-level="${level.level}" ${open?'open':''}><summary><span class="ng-number">${level.level}</span><span><strong>Nivel ${level.level} · ${esc(level.className)}</strong><small>${esc(level.subclass||level.decisions.find(d=>!d.label.startsWith('PG del nivel'))?.value||'Beneficios de clase')}</small></span><span class="ng-hp">${nextIcon('heart')}<strong>${level.hpMaximum}</strong><small>+${level.hpIncrease} PG</small></span>${nextIcon('chevron-down')}</summary><div class="ng-body">
    ${section('Decisiones',level.decisions.length?values(level.decisions):'<p class="next-meta">Sin elecciones adicionales en este nivel.</p>')}
    ${level.replacements.length?section('Sustituciones',`<dl class="ng-values">${level.replacements.map(r=>`<div><dt>${esc(r.label)}</dt><dd>${esc(r.before)} → ${esc(r.after)}</dd></div>`).join('')}</dl>`):''}
    ${section('Beneficios',values(level.benefits))}
    ${level.traits.length?section('Rasgos obtenidos o mejorados',traits(level.traits,'granted')):''}
    ${level.retiredTraits.length?section('Rasgos que dejaron de aplicarse',traits(level.retiredTraits,'retired')):''}
    ${level.spells.length?section('Magia incorporada',`<ul class="ng-spells">${level.spells.map(s=>`<li><span>${esc(s.name)}</span><small>${esc(s.kind)}${s.level?' · N'+s.level:''}</small></li>`).join('')}</ul><p class="next-meta">Disponible para preparar amplía tu lista; no significa preparado.</p>`):''}
    ${level.studies.length?section('Aprendizaje fuera del tutorial',values(level.studies)):''}
  </div></details>`;
}

/** Read-only history from the shared projection; daily state never creates history. */
export class NextProgressionPanel{
  private states=new Map<string,HistoryState>();
  private stopped=false;
  constructor(private readonly refresh:()=>void){}
  render(c:CharacterV2,state:SheetInteraction):string{
    const xp=experienceProgress(c.identity.level,c.identity.experience),ready=xp.next!==null&&xp.current>=xp.next;
    const heading=`<div class="na-heading"><h2 tabindex="-1">${nextIcon('trending-up')}Progresión</h2>${c.builder?`<button type="button" class="ns-operation" data-next-play="level-up" ${!ready||!canPlay(c,state)?'disabled':''}>${nextIcon('trending-up')}Subir de nivel</button>`:''}</div><div class="ng-overview"><span>Nivel <strong>${c.identity.level}</strong></span><span>Experiencia <strong>${c.identity.experience.toLocaleString('es-AR')} PX</strong></span><span>${xp.next===null?'Nivel máximo':ready?'Listo para subir de nivel':`Faltan ${Math.max(0,xp.next-xp.current).toLocaleString('es-AR')} PX`}</span></div>`;
    if(!c.builder)return `<section class="ng-progression">${heading}<p class="na-empty">Esta ficha no tiene un historial del tutorial. Sus rasgos y recursos actuales siguen disponibles en la ficha; no hay decisiones por nivel registradas.</p></section>`;
    const key=JSON.stringify([c.builder,c.spellcasting.wizard?.copied,c.metadata.createdAt,c.identity.level,c.abilities,c.combat.hitPoints.maximum]);
    let history=this.states.get(c.id);
    if(!history||history.key!==key){
      history={key,result:null,pending:true,error:'',query:history?.query??'',open:history?.open??new Set([c.identity.level])};this.states.set(c.id,history);
      const target=history;
      void import('../../domain/character/character-progression').then(module=>module.projectCharacterProgression(c)).then(result=>{if(this.stopped||this.states.get(c.id)!==target)return;target.result=result;target.pending=false;this.refresh();}).catch(error=>{if(this.stopped||this.states.get(c.id)!==target)return;target.error=error instanceof Error?error.message:String(error);target.pending=false;this.refresh();});
    }
    if(history.pending)return `<section class="ng-progression" aria-busy="true">${heading}<p role="status">Cargando el recorrido de niveles…</p></section>`;
    if(history.error)return `<section class="ng-progression">${heading}<p role="alert">No se pudo reconstruir la progresión: ${esc(history.error)}</p><button type="button" data-ng-retry="${esc(c.id)}">Volver a intentar</button></section>`;
    const result=history.result!;
    return `<section class="ng-progression" data-next-progression="${esc(c.id)}">${heading}<p class="next-meta">${esc(result.className)} · ${result.levels.length} niveles registrados. Decisiones y beneficios del tutorial; los recursos gastados y la preparación diaria se consultan en la ficha actual.</p>${result.initialLevel>1?`<p class="next-meta">Creado a nivel ${result.initialLevel}; incluye las decisiones de los niveles anteriores.</p>`:''}${result.notices.map(n=>`<p class="ng-notice">${esc(n)}</p>`).join('')}<div class="ng-tools"><label class="nc-search">${nextIcon('search')}<input type="search" data-ng-search data-next-focus="progression-query" aria-label="Buscar en la progresión" placeholder="Buscar decisión, rasgo o conjuro…" value="${esc(history.query)}"></label><label><span class="ns-sr-only">Ir al nivel</span><select data-ng-jump aria-label="Ir al nivel"><option value="">Ir al nivel</option>${result.levels.map(l=>`<option value="${l.level}">Nivel ${l.level}</option>`).join('')}</select></label><button type="button" data-ng-expand>Abrir todos</button><button type="button" data-ng-collapse>Cerrar todos</button></div><p class="next-meta" role="status" data-ng-count></p><div class="ng-timeline">${result.levels.map(l=>levelCard(l,history.open.has(l.level))).join('')}</div><p class="na-empty" data-ng-empty hidden>Sin niveles con esta búsqueda.</p></section>`;
  }
  bind(root:HTMLElement):void{
    root.querySelector<HTMLButtonElement>('[data-ng-retry]')?.addEventListener('click',event=>{this.states.delete((event.currentTarget as HTMLElement).dataset.ngRetry!);this.refresh();});
    const panel=root.querySelector<HTMLElement>('[data-next-progression]');if(!panel)return;
    const state=this.states.get(panel.dataset.nextProgression!)!,levels=[...panel.querySelectorAll<HTMLDetailsElement>('[data-ng-level]')],search=panel.querySelector<HTMLInputElement>('[data-ng-search]')!;
    const filter=()=>{state.query=search.value;const query=normalizeFilterText(state.query.trim());let count=0;
      for(const level of levels){level.hidden=!!query&&!normalizeFilterText(level.textContent??'').includes(query);if(!level.hidden){count++;if(query){level.open=true;state.open.add(Number(level.dataset.ngLevel));}}}
      panel.querySelector('[data-ng-count]')!.textContent=`${count} de ${levels.length} niveles visibles`;panel.querySelector<HTMLElement>('[data-ng-empty]')!.hidden=count>0;
    };
    search.addEventListener('input',filter);filter();
    for(const level of levels)level.addEventListener('toggle',()=>{if(!level.isConnected)return;const n=Number(level.dataset.ngLevel);if(level.open)state.open.add(n);else state.open.delete(n);});
    for(const [selector,open]of [['[data-ng-expand]',true],['[data-ng-collapse]',false]]as const)panel.querySelector(selector)!.addEventListener('click',()=>{for(const level of levels.filter(l=>!l.hidden)){level.open=open;const n=Number(level.dataset.ngLevel);if(open)state.open.add(n);else state.open.delete(n);}});
    panel.querySelector<HTMLSelectElement>('[data-ng-jump]')!.addEventListener('change',event=>{const value=(event.target as HTMLSelectElement).value,level=levels.find(l=>l.dataset.ngLevel===value);if(!level)return;search.value='';filter();level.open=true;state.open.add(Number(value));level.scrollIntoView?.({block:'start'});level.querySelector('summary')!.focus();});
  }
  stop():void{this.stopped=true;this.states.clear();}
}
