import type {MerchantPresentation} from '../merchant-presentation';
import type {SymbiotePreferences} from '../symbiote-preferences';
import {nextIcon,type NextIcon} from './next-icons';
import {escapeNext as esc} from './next-sheet';
import {NextTooltips} from './next-tooltips';
import {ListFilterDrag} from './next-filter-drag';
import {restoreListPreferences,rememberListPreferences} from './next-filter-preferences';
import {defaultListFilters,filterAndSort,listFilterPanel,listFilterToggle,textFacet,booleanFacet,numericFacet,updateListFilters,applyListFilterCheckbox,syncListFilterCheckboxes,positionListFilterEditors,type ListFacet,type ListFilters} from './next-list-filters';

interface Entry {id:string;name:string;category:string;rarity:string;selected:boolean;quantity:number;price:number|null;search:string;html:string;}
const facets:readonly ListFacet<Entry>[]=[
  {id:'category',label:'Tipo',values:e=>textFacet(e.category)},
  {id:'rarity',label:'Rareza',values:e=>textFacet(e.rarity)},
  {id:'selected',label:'Selección',values:e=>booleanFacet(e.selected,'En carrito','Sin seleccionar')},
  {id:'price',label:'Valor base',values:e=>e.price===null?[]:numericFacet(e.price)},
];
const glyphs:Record<string,NextIcon>={interact:'store',back:'undo-2','loot-selected':'backpack','open-cart-review':'coins','confirm-cart':'check','clear-cart':'x','close-cart-review':'undo-2','remove-cart-entry':'x'};
const icons:Record<string,NextIcon>={weapon:'swords',armor:'shirt',consumable:'flask-conical',magic:'sparkles',equipment:'backpack'};
const html=(node:Element|null)=>node?.outerHTML??'';

/** Reorganizes public item previews and existing control contracts, retaining the shared commerce engine. */
export class NextMerchants implements MerchantPresentation {
  private key='';private scope='';private filters:ListFilters=defaultListFilters(facets);
  private reading=new Map<string,Set<string>>();private focusKey='';private cursor:number|null=null;
  private drag:ListFilterDrag|null=null;private tips:NextTooltips|null=null;
  private dialog='';private dialogTrigger='';
  constructor(private readonly preferences:SymbiotePreferences,private readonly refresh:()=>void){}
  beforeRender(root:HTMLElement){
    const panel=root.querySelector('.nm-merchants');if(!panel)return;
    const open=this.reading.get(this.key)??new Set<string>();
    for(const d of panel.querySelectorAll<HTMLDetailsElement>('details[data-merchant-detail]')){if(d.open)open.add(d.dataset.merchantDetail!);else open.delete(d.dataset.merchantDetail!);}this.reading.set(this.key,open);
    const target=root.getRootNode() as Document|ShadowRoot,active=target.activeElement as HTMLInputElement|null;
    this.focusKey=active&&panel.contains(active)?active.dataset.nextFocus??'':'';this.cursor=active?.type==='search'?active.selectionStart:null;
    this.tips?.hide();this.drag?.stop();this.drag=null;
  }
  render(source:string,context:Parameters<MerchantPresentation['render']>[1]):string{
    const scope=`${context.key}:${context.active??'list'}:${context.mode}`;
    if(scope!==this.scope){if(this.scope)rememberListPreferences(this.preferences,this.scope,this.filters);this.scope=scope;this.filters=restoreListPreferences(this.preferences,scope,defaultListFilters(facets));}
    this.key=`${scope}`;
    const t=document.createElement('template');t.innerHTML=source;const original=t.content.querySelector<HTMLElement>('.merchant-interactions');
    if(!original)return `<section class="nm-merchants"><h2>${nextIcon('store')}Comerciantes</h2><p class="nm-empty">No hay comerciantes con un NPC disponible. El GM puede configurarlos desde Contenido → Comerciantes.</p></section>`;
    const rows=[...original.querySelectorAll<HTMLElement>('.merchant-grid>.merchant-card')];
    if(rows.length){return `<section class="nm-merchants"><h2>${nextIcon('store')}Comerciantes <small>${rows.length}</small></h2><div class="nm-shop-list">${rows.map(row=>{
      const name=row.querySelector('h3')?.textContent??'',npc=row.querySelector('.card-kicker')?.textContent??'';
      return `<article data-merchant-card="${esc(row.dataset.merchantCard!)}"><div><span class="nm-shop-glyph">${nextIcon('store')}</span><span><strong>${esc(name)}</strong><small>${esc(npc)}</small></span>${html(row.querySelector('.merchant-state'))}</div><footer>${html(row.querySelector('.merchant-funds-indicator'))}<button type="button" data-merchant-action="interact" aria-label="Abrir ${esc(name)}">${nextIcon('chevron-right')}</button></footer></article>`;
    }).join('')}</div></section>`;}
    const entries=[...original.querySelectorAll<HTMLElement>('[data-merchant-commerce-item]')].map(row=>this.item(row));
    const search = (e: Entry) => e.search;
    const visible=filterAndSort(entries,facets,this.filters,search);
    const state=html(original.querySelector('.merchant-state')),npc=original.querySelector('.eyebrow')?.textContent?.replace('NPC asociado · ','')??'';
    const modes=original.querySelector('.merchant-commerce-mode-switch');
    if(modes)for(const b of modes.querySelectorAll('button'))b.insertAdjacentHTML('afterbegin',nextIcon(b.getAttribute('data-merchant-mode')==='sell'?'hand':'coins'));
    const commission=original.querySelector('[data-merchant-commission]')?.textContent??'';
    const loot=html(original.querySelector('[data-merchant-action="loot-selected"]'));
    const checkout=original.querySelector<HTMLButtonElement>('.merchant-cart-button');
    if(checkout&&Number(checkout.querySelector('strong')?.textContent?.match(/\d+/)?.[0]??0)>0)checkout.disabled=false;
    const review=original.querySelector('.merchant-cart-dialog');
    const content=`<section class="nm-merchants" data-merchant-card="${esc(context.active!)}">
      <header class="nm-identity"><label><span class="np-sr-only">Comerciante seleccionado</span><select data-merchant-select aria-label="Comerciante seleccionado">${context.shops.map(s=>`<option value="${esc(s.name)}" ${s.name===context.active?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label><button type="button" data-merchant-action="back" aria-label="Volver a comerciantes" data-next-tip="Volver a comerciantes">${nextIcon('undo-2')}</button></header>
      <div class="nm-context"><span>${nextIcon('store')}${esc(npc)}</span>${commission?`<span>${nextIcon('coins')}${esc(commission)}</span>`:''}${state}</div>${!checkout&&!loot?'<p class="nm-count">No hay un intercambio ni botín disponible.</p>':''}
      ${html(modes)}<div class="nm-balances">${html(original.querySelector('.merchant-resource-stack'))}</div>
      <div class="nm-toolbar"><label>${nextIcon('search')}<input type="search" data-merchant-query data-next-focus="merchant-query" aria-label="Buscar objetos del intercambio" placeholder="Buscar objeto…" value="${esc(this.filters.query)}"></label>${listFilterToggle('merchant','objetos',this.filters)}</div>
      ${listFilterPanel('merchant','objetos',entries,facets,this.filters,false,true,search)}<p class="nm-count" role="status">${visible.length} de ${entries.length} objetos · la selección de ambas listas se conserva</p>
      <div class="nm-items">${visible.map(e=>e.html).join('')||'<p class="nm-empty">Sin objetos con estos filtros.</p>'}</div>
      <footer class="nm-checkout">${html(checkout)||loot}<button type="button" data-merchant-action="clear-cart" aria-label="Vaciar carrito" data-next-tip="Vaciar carrito">${nextIcon('x')}</button></footer>
      ${html(review)}</section>`;
    const output=document.createElement('template');output.innerHTML=content;this.decorate(output.content);
    for(const d of output.content.querySelectorAll<HTMLDetailsElement>('details[data-merchant-detail]'))d.open=this.reading.get(this.key)?.has(d.dataset.merchantDetail!)??false;
    return output.innerHTML;
  }
  private item(row:HTMLElement):Entry{
    const id=row.dataset.merchantCommerceItem!,name=row.querySelector('.inventory-row-main strong')?.textContent??'',meta=row.querySelector('.inventory-row-main>span'),category=row.querySelector('.inventory-category'),rarity=row.querySelector('.rarity-badge'),input=row.querySelector<HTMLInputElement>('[data-merchant-select-quantity]')!,quantity=Number(input.max),selected=Number(input.value)>0,controls=row.querySelector('.merchant-item-controls')!,price=row.querySelector('.merchant-price-stat'),owned=row.querySelector('.merchant-owned-count');
    const value=price?.querySelector('.merchant-price')?.getAttribute('data-base-copper'),categoryValue=category?.textContent??'',rarityValue=rarity?.textContent??'';
    // The shared item card has already projected unidentified data for this viewer.
    const search=row.textContent??'';
    input.dataset.nextFocus=`merchant-quantity:${id}`;
    for(const b of controls.querySelectorAll<HTMLButtonElement>('[data-merchant-quantity-step]')){b.innerHTML=(b.dataset.merchantQuantityStep==='1'?nextIcon('plus'):'&#8722;');b.dataset.nextFocus=`merchant-step:${id}:${b.dataset.merchantQuantityStep}`;}
    controls.remove();row.querySelector('.inventory-row-header')?.remove();row.querySelector('.inventory-row-stats')?.remove();
    for(const description of row.querySelectorAll('.inventory-description')){description.classList.add('expanded');description.querySelector('[data-toggle-inventory-description]')?.remove();}
    const glyph=icons[(category?.getAttribute('data-inventory-tone')??'').split(' ')[0]!]??'backpack';
    return {id,name,category:categoryValue,rarity:rarityValue,selected,quantity,price:value?Number(value):null,search,html:`<article class="nm-item ${selected?'nm-selected':''}" data-merchant-commerce-item="${esc(id)}" data-inventory-id="${esc(id)}"><details data-merchant-detail="item:${esc(id)}"><summary><span class="nm-item-glyph" tabindex="0" data-next-tip="${esc(categoryValue+' · '+rarityValue)}">${nextIcon(glyph)}</span><span><strong>${esc(name)}</strong><small>×${quantity} disponibles</small></span>${nextIcon('chevron-down')}</summary><div class="nm-item-rules">${row.innerHTML}</div></details><div class="nm-item-facts">${html(price)}${html(owned)}<span tabindex="0" data-next-tip="${esc(meta?.textContent??'')}">${nextIcon('weight')}${esc(meta?.textContent?.match(/[\d.,]+ lb/)?.[0]??'')}</span></div>${controls.outerHTML}</article>`};
  }
  private decorate(root:ParentNode){for(const button of root.querySelectorAll<HTMLButtonElement>('button[data-merchant-action]')){const glyph=glyphs[button.dataset.merchantAction!];if(button.textContent?.trim()==='×')button.innerHTML=nextIcon('x');else if(glyph&&!button.querySelector('svg'))button.insertAdjacentHTML('afterbegin',nextIcon(glyph));button.dataset.nextFocus=`merchant-action:${button.dataset.merchantAction}:${button.dataset.merchantItemId??button.dataset.cartItemId??''}`;}}
  bind(root:HTMLElement){
    const panel=root.querySelector<HTMLElement>('.nm-merchants');if(!panel)return;
    this.decorate(panel);this.tips??=new NextTooltips(root);this.tips.afterRender();
    this.drag=new ListFilterDrag(panel,scope=>scope==='merchant'?this.filters:undefined,(_scope,id)=>{this.save();this.refresh();root.querySelector<HTMLElement>(`[data-filter-id="${id}"][data-filter-command="edit"]`)?.focus();});
    panel.addEventListener('click',e=>{const b=(e.target as Element).closest<HTMLButtonElement>('[data-next-list="merchant"]');if(!b||b.disabled)return;const key=b.dataset.nextFocus,id=b.dataset.filterId??'';if(updateListFilters(this.filters,b.dataset.filterCommand!,id)){this.save();this.refresh();if(b.dataset.filterCommand==='edit'&&this.filters.editing)root.querySelector<HTMLElement>('.nf-editor:not([hidden]) input')?.focus();else root.querySelector<HTMLElement>(`[data-next-focus="${key}"]`)?.focus();}});
    panel.addEventListener('input',e=>{const field=e.target as HTMLInputElement;if(!field.hasAttribute('data-merchant-query')||(e as InputEvent).isComposing)return;this.filters.query=field.value;this.save();this.refresh();});
    panel.addEventListener('change',e=>{const field=e.target as HTMLInputElement;if(field.dataset.nextList==='merchant'&&applyListFilterCheckbox(this.filters,field)){const value=field.value;this.save();this.refresh();[...root.querySelectorAll<HTMLInputElement>('.nf-editor:not([hidden]) input')].find(i=>i.value===value)?.focus();}});
    panel.addEventListener('keydown',e=>{if(e.key!=='Escape'||!(e.target as Element).closest('.nf-panel'))return;e.stopPropagation();e.preventDefault();if(this.filters.editing)this.filters.editing=null;else this.filters.open=false;this.save();this.refresh();root.querySelector<HTMLElement>('[data-filter-command="toggle"]')?.focus();});
    syncListFilterCheckboxes(panel);positionListFilterEditors(panel);
    const dialog=panel.querySelector<HTMLDialogElement>('.merchant-cart-dialog'),kind=dialog?'review':'';
    if(kind!==this.dialog){if(kind){this.dialogTrigger=this.focusKey;dialog?.querySelector<HTMLElement>('header button')?.focus();}else if(this.dialogTrigger){[...panel.querySelectorAll<HTMLElement>('[data-next-focus]')].find(n=>n.dataset.nextFocus===this.dialogTrigger)?.focus();}this.dialog=kind;this.focusKey='';}
    if(this.focusKey){const field=[...panel.querySelectorAll<HTMLInputElement>('[data-next-focus]')].find(n=>n.dataset.nextFocus===this.focusKey);field?.focus({preventScroll:true});if(field?.type==='search'&&this.cursor!==null)field.setSelectionRange(this.cursor,this.cursor);this.focusKey='';}
  }
  private save(){if(this.scope)rememberListPreferences(this.preferences,this.scope,this.filters);}
  async flush(){this.save();await this.preferences.flush();}
  stop(){this.save();this.drag?.stop();this.tips?.stop();}
}
