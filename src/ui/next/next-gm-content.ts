import {nextCardIdentity,nextCardFact} from './next-card';
import type {GmContentPresentation} from '../gm-content-presentation';
import type {GmContentSection} from '../gm-tools-panel';
import type {SpellDefinition} from '../../domain/character/character-spell-model';
import type {EquipmentCatalogDraft} from '../../domain/equipment/equipment-catalog';
import {equipmentRarityLabel,EQUIPMENT_RARITIES,normalizeEquipmentRarity} from '../../domain/equipment/equipment-catalog';
import type {GmShop} from '../../domain/gm/gm-global-content';
import {inventoryCostInCopper,normalizeMerchantInteraction} from '../../domain/commerce/merchant-interaction';
import {isOldSpell,spellSourceLabel,spellSourceTag} from '../../domain/spells/spell-source';
import {spellClassLabel,spellSchoolKey,spellSchoolName} from '../../domain/spells/spell-catalog';
import {equipmentTagLabel} from '../../domain/equipment/equipment-tags';
import {browserSymbiotePreferences,type SymbiotePreferences} from '../symbiote-preferences';
import {nextIcon,type NextIcon} from './next-icons';
import {escapeNext as esc} from './next-sheet';
import {NextTooltips} from './next-tooltips';
import {ListFilterDrag} from './next-filter-drag';
import {rememberListPreferences,restoreListPreferences} from './next-filter-preferences';
import {applyListFilterCheckbox,booleanFacet,defaultListFilters,filterAndSort,listFilterPanel,listFilterToggle,normalizeFilterText,numericFacet,positionListFilterEditors,syncListFilterCheckboxes,textFacet,updateListFilters,type FacetValue,type ListFacet,type ListFilters} from './next-list-filters';

type Context=Parameters<GmContentPresentation['render']>[0];
interface Row {name:string;key:string;search:string;summary:string;facts:string;glyph:NextIcon;school?:string;equipmentKind?:string;favorite:boolean;readOnly:boolean;preparationKey?:string;values:Record<string,FacetValue[]>;detail:()=>string;}
const labels={spell:'Conjuros',equipment:'Objetos',shop:'Comerciantes'};
const icons:Record<GmContentSection,NextIcon>={spell:'book-open',equipment:'backpack',shop:'store'};
const facetLabels:Record<string,string>={name:'Nombre',favorite:'Favoritos',origin:'Origen',tag:'Etiquetas',level:'Nivel',school:'Escuela',class:'Clase',component:'Componentes',damage:'Daño',resolution:'Resolución',ritual:'Ritual',concentration:'Concentración',edition:'Edición',category:'Categoría',rarity:'Rareza',weight:'Peso',cost:'Valor',property:'Propiedades',attunement:'Sintonización',consumable:'Consumible',npc:'NPC',state:'Estado',commission:'Comisión',funds:'Fondos',barter:'Comprar y vender',loot:'Botín',interaction:'Disponible'};
const facetIds:Record<GmContentSection,string[]>={spell:['favorite','name','level','school','class','component','damage','resolution','ritual','concentration','edition','origin','tag'],equipment:['favorite','name','category','rarity','cost','weight','property','attunement','consumable','damage','origin','tag'],shop:['favorite','name','npc','state','commission','funds','barter','loot','interaction','category','tag']};
const texts=(values:readonly string[])=>values.flatMap(textFacet);
const favorite=(tags:readonly string[])=>tags.some(t=>t.trim().toLowerCase()==='favorite');
const visibleTags=(tags:readonly string[])=>tags.filter(t=>t.trim().toLowerCase()!=='favorite');

/** Compact catalog presentation; creation, editing and persistence remain shared. */
export class NextGmContent implements GmContentPresentation {
  private readonly preferences:SymbiotePreferences;
  private campaignId:string|null=null;
  private readonly lists=new Map<GmContentSection,ListFilters>();
  private readonly expanded=new Map<string,boolean>();
  private context:Context|null=null;
  private root:HTMLElement|null=null;
  private queryNode:HTMLInputElement|null=null;
  private querySection:GmContentSection|null=null;
  private queryFocused=false;
  private tip:NextTooltips|null=null;
  private drag:ListFilterDrag|null=null;
  private timer:ReturnType<typeof setTimeout>|null=null;
  constructor(preferences?:SymbiotePreferences){this.preferences=preferences??browserSymbiotePreferences();}
  private key(section:GmContentSection){return `next:gm:content:${this.campaignId??'none'}:${section}`;}
  private facets(section:GmContentSection):ListFacet<Row>[] {return facetIds[section].map(id=>({id,label:facetLabels[id]!,values:row=>row.values[id]??[]}));}
  private filters(section:GmContentSection):ListFilters {
    let filters=this.lists.get(section);
    if(!filters){const defaults=defaultListFilters(this.facets(section));defaults.criteria[0]!.direction='desc';filters=restoreListPreferences(this.preferences,this.key(section),defaults);this.lists.set(section,filters);}
    return filters;
  }
  private save(){for(const [section,filters] of this.lists)rememberListPreferences(this.preferences,this.key(section),filters);}
  async flush(){if(this.timer!==null)clearTimeout(this.timer);this.timer=null;this.save();await this.preferences.flush();}
  private schedule(){if(this.timer!==null)clearTimeout(this.timer);this.timer=setTimeout(()=>{this.timer=null;this.save();},300);}
  beforeRender(root:HTMLElement){
    this.tip?.stop();this.tip=null;
    for(const detail of root.querySelectorAll<HTMLDetailsElement>('[data-ngt-detail]'))this.expanded.set(detail.dataset.ngtDetail!,detail.open);
    const query=root.querySelector<HTMLInputElement>('[data-ngt-query]');
    if(query){this.queryNode=query;this.querySection=query.dataset.ngtQuery as GmContentSection;this.queryFocused=(root.getRootNode() as ShadowRoot|Document).activeElement===query;}
  }
  page(content:string,navigation:string,message:{kind:string;text:string}|null){
    return `<section class="ngt-shell"><h2>Contenido de campaña</h2>${navigation}${message?`<p role="${message.kind==='error'?'alert':'status'}">${esc(message.text)}</p>`:''}${content}</section>`;
  }
  render(context:Context):string {
    if(this.campaignId!==context.campaignId){this.save();this.campaignId=context.campaignId;this.lists.clear();this.expanded.clear();this.queryNode=null;}
    this.context=context;const section=context.section;
    if(context.editor)return `<section class="ngt-content" data-ngt-kind="${section}">${context.editor}</section>`;
    const rows=this.rows(context),facets=this.facets(section),filters=this.filters(section),scope='gm-'+section;
    const visible=filterAndSort(rows,facets,filters,row=>row.search);
    return `<section class="ngt-content" data-ngt-kind="${section}"><div class="ngt-heading"><h3>${nextIcon(icons[section])}${labels[section]} <small>${visible.length} / ${rows.length}</small></h3><button type="button" data-gm-new="${section}">${nextIcon('plus')}Crear</button></div><div class="nc-toolbar"><label class="nc-search">${nextIcon('search')}<input type="search" data-ngt-query="${section}" aria-label="Buscar ${labels[section].toLowerCase()}" placeholder="Buscar…" value="${esc(filters.query)}"></label>${listFilterToggle(scope,labels[section].toLowerCase(),filters)}</div>${listFilterPanel(scope,labels[section].toLowerCase(),rows,facets,filters,false,true,row=>row.search)}<div class="na-list">${visible.map(row=>this.card(row,context)).join('')||`<p class="na-empty">Sin resultados.</p><button type="button" data-ngt-clear>Limpiar filtros</button>`}</div>${context.preparation}</section>`;
  }
  private rows(context:Context):Row[]{
    const {section,content}=context;
    const entries=section==='spell'?content.spells:section==='equipment'?content.equipment:content.shops;
    return entries.map(value=>{
      const metadata='catalog'in value?value.catalog:null;
      const tags=visibleTags(section==='shop'?(value as GmShop).tags??[]:metadata?.tags??[]);
      const isFavorite=favorite(section==='shop'?(value as GmShop).tags??[]:metadata?.tags??[]);
      const values:Row['values']={name:textFacet(value.name),favorite:booleanFacet(isFavorite,'Favorito','Sin marcar'),origin:textFacet(metadata?.origin??'gm'),tag:texts(tags)};
      let facts='',glyph:NextIcon=icons[section],school:string|undefined,equipmentKind:string|undefined;
      let summary='',search=[value.name,...tags,metadata?.origin??'gm'].join(' '),readOnly=false,preparationKey:string|undefined,detail=()=>section==='shop'?'':context.details(value as SpellDefinition|EquipmentCatalogDraft);
      if(section==='spell'){
        const s=value as SpellDefinition;readOnly=isOldSpell(s);
        Object.assign(values,{level:numericFacet(s.level,s.level?`Nivel ${s.level}`:'Truco'),school:textFacet(s.school),class:s.classes.map(key=>({key,label:spellClassLabel(key)})),component:texts(s.components.split(/[,;\s]+/)),damage:textFacet(s.damageType),resolution:textFacet(s.attackType==='attack'?'Ataque':s.attackType==='save'?'Salvación':'Otro'),ritual:booleanFacet(s.ritual),concentration:booleanFacet(s.concentration),edition:textFacet(s.year),origin:textFacet(spellSourceLabel(spellSourceTag(s)??metadata?.origin??'gm'))});
        summary=[s.level?`Nivel ${s.level}`:'Truco',s.school,s.castingTime,s.range].filter(Boolean).join(' · ');
        school=spellSchoolKey(s.school);summary=s.level?`Nivel ${s.level}`:'Truco';
        facts=nextCardFact('school',spellSchoolName(s.school)||s.school,'Escuela del conjuro')+(s.castingTime?nextCardFact('play',s.castingTime,'Tiempo de lanzamiento: '+s.castingTime):'')+(s.range?nextCardFact('route',s.range,'Alcance: '+s.range):'')+(s.duration?nextCardFact('history',s.duration,'Duración: '+s.duration):'');
        search+=' '+[s.description,s.higherLevels,s.school,s.castingTime,s.range,s.duration,s.components,s.damageType,...s.classes,...s.classes.map(spellClassLabel)].join(' ');
      }else if(section==='equipment'){
        const e=value as EquipmentCatalogDraft;preparationKey=e.catalog?.contentKey;
        Object.assign(values,{category:textFacet(e.category),rarity:[{key:normalizeEquipmentRarity(e.rarity),label:equipmentRarityLabel(e.rarity),rank:EQUIPMENT_RARITIES.indexOf(normalizeEquipmentRarity(e.rarity))}],cost:numericFacet(inventoryCostInCopper(e.cost),`${e.cost.quantity} ${e.cost.unit}`),weight:numericFacet(e.unitWeight,`${e.unitWeight} lb`),property:texts(e.properties),attunement:booleanFacet(e.requiresAttunement),consumable:booleanFacet(e.consumable),damage:textFacet(e.weapon?.damageType)});
        summary=[e.category,equipmentRarityLabel(e.rarity),`${e.cost.quantity} ${e.cost.unit}`,`${e.unitWeight} lb`].join(' · ');
        const category=normalizeFilterText(e.category);
        equipmentKind=e.armor||/armor|armadura|shield|escudo/.test(category)?'armor':e.weapon||/weapon|arma/.test(category)?'weapon':e.consumable||/potion|pocion|scroll|pergamino/.test(category)?'consumable':e.requiresAttunement||/magic|maravillos|wondrous/.test(category)?'magic':'other';
        glyph=equipmentKind==='armor'?'shield':equipmentKind==='weapon'?'swords':equipmentKind==='consumable'?'flask-conical':equipmentKind==='magic'?'sparkles':'backpack';
        summary=equipmentRarityLabel(e.rarity);
        facts=nextCardFact('backpack',`${e.unitWeight} lb`,'Peso unitario: '+e.unitWeight+' lb')+nextCardFact('coins',`${e.cost.quantity} ${e.cost.unit}`,'Valor registrado: '+e.cost.quantity+' '+e.cost.unit);
        search+=' '+[e.description,e.category,e.rarity,...e.properties,...tags.map(equipmentTagLabel),...e.features.flatMap(f=>[f.name,f.description])].join(' ');
      }else{
        const shop=value as GmShop,interaction=normalizeMerchantInteraction(shop.interactions);
        const npcKey=normalizeFilterText(shop.npcId??'').trim();
        const npc=npcKey?content.monsters.find(m=>normalizeFilterText(m.id).trim()===npcKey||normalizeFilterText(m.name).trim()===npcKey):undefined;
        const state={active:'Activo',unconscious:'Inconsciente',dead:'Muerto'}[interaction.state];
        Object.assign(values,{npc:textFacet(npc?.name),state:textFacet(state),commission:numericFacet(interaction.commissionPercent,`${interaction.commissionPercent}%`),funds:numericFacet(interaction.fundsCopper,`${interaction.fundsCopper} PC`),barter:booleanFacet(interaction.barter),loot:booleanFacet(interaction.loot),interaction:booleanFacet(interaction.interaction),category:texts(Object.keys(shop.categories))});
        summary=[npc?.name??'Sin NPC asociado',state,`${interaction.commissionPercent}% comisión`,`${interaction.fundsCopper} PC`].join(' · ');
        summary=npc?.name??'Sin NPC asociado';
        facts=nextCardFact('user-round',state,'Estado del NPC: '+state)+nextCardFact('coins',`${interaction.commissionPercent}%`,'Comisión: '+interaction.commissionPercent+'%')+nextCardFact('currency',`${interaction.fundsCopper} PC`,'Fondos disponibles')+nextCardFact('backpack',(npc?.inventory??[]).reduce((sum,i)=>sum+i.quantity,0),'Objetos en el inventario del NPC');
        search+=' '+[npc?.name,state,...Object.keys(shop.categories),...Object.values(shop.categories).flat(),...(npc?.inventory??[]).flatMap(i=>[i.name,i.category,...i.properties])].join(' ');
        detail=()=>`<p>${interaction.interaction?'Disponible':'No disponible'} · ${interaction.barter?'Comprar y vender':'Intercambio deshabilitado'} · ${interaction.loot?'Botín habilitado':'Sin botín'}</p><h4>Inventario del NPC</h4><ul>${(npc?.inventory??[]).map(i=>`<li>${esc(i.name)} ×${i.quantity}</li>`).join('')||'<li>Sin objetos</li>'}</ul>`;
      }
      return {name:value.name,key:JSON.stringify([context.campaignId,section,value.name,readOnly,metadata?.contentKey]),search,summary,facts,glyph,...(school?{school}:{}),...(equipmentKind?{equipmentKind}:{}),favorite:isFavorite,readOnly,...(preparationKey?{preparationKey}:{}),values,detail};
    });
  }
  private card(row:Row,context:Context){
    const open=this.expanded.get(row.key)??false;
    return `<article class="na-card na-compact-card ngt-card ${context.section==='spell'?'nc-card':''}" data-ngt-card="${esc(row.name)}" ${row.school?`data-spell-school="${esc(row.school)}"`:''} ${row.equipmentKind?`data-equipment-kind="${esc(row.equipmentKind)}"`:''}><details data-ngt-detail="${esc(row.key)}" ${open?'open':''}><summary class="na-summary" data-next-tip="Ver reglas de ${esc(row.name)}">${nextCardIdentity(row.name,row.summary,row.glyph)}</summary>${open?`<div class="na-description ngt-rules">${row.detail()}</div>`:''}</details><div class="na-card-meta"><div class="na-facts">${row.facts}</div>${row.readOnly?'<small>old · Versión conservada por una ficha</small>':`<div class="na-game-controls">${context.favorite(row.name,row.favorite)}${context.actions(row.name,row.preparationKey)}</div>`}</div></article>`;
  }
  private refreshLocal(){
    const root=this.root,context=this.context,current=root?.querySelector<HTMLElement>('.ngt-content');
    if(!root||!context||!current||context.editor){context?.refresh();return;}
    const scroll=new Map([...current.querySelectorAll<HTMLElement>('.nf-editor:not([hidden])')].map(e=>[e.id,e.scrollTop]));
    this.beforeRender(root);
    const template=document.createElement('template');template.innerHTML=this.render(context);
    for(const selector of ['.ngt-heading h3','.nf-tools','.nf-panel','.na-list']){
      const previous=current.querySelector(selector),next=template.content.querySelector(selector);
      if(previous&&next)previous.replaceWith(next);
    }
    const list=current.querySelector('.na-list');if(list)context.bindCards(list);
    this.bind(root);
    for(const editor of current.querySelectorAll<HTMLElement>('.nf-editor:not([hidden])'))editor.scrollTop=scroll.get(editor.id)??0;
  }
  private changed(focus?:string){this.schedule();this.refreshLocal();if(focus)[...this.root?.querySelectorAll<HTMLElement>('[data-next-focus]')??[]].find(n=>n.dataset.nextFocus===focus)?.focus({preventScroll:true});}
  private click=(event:Event)=>{
    const button=(event.target as Element).closest<HTMLButtonElement>('button');if(!button||button.disabled||!this.context)return;
    const filters=this.filters(this.context.section);
    if(button.dataset.nextList==='gm-'+this.context.section&&updateListFilters(filters,button.dataset.filterCommand??'',button.dataset.filterId??'')){
      this.changed(button.dataset.nextFocus);if(button.dataset.filterCommand==='edit')this.root?.querySelector<HTMLElement>('.nf-editor:not([hidden]) input')?.focus();
    }else if(button.hasAttribute('data-ngt-clear')){updateListFilters(filters,'clear','');this.changed();this.root?.querySelector<HTMLElement>('[data-ngt-query]')?.focus();}
  };
  private input=(event:Event)=>{const field=event.target as HTMLInputElement;if(!field.hasAttribute('data-ngt-query')||(event as InputEvent).isComposing||!this.context)return;this.filters(this.context.section).query=field.value;this.changed();};
  private change=(event:Event)=>{const field=event.target as HTMLInputElement;if(this.context&&field.dataset.nextList==='gm-'+this.context.section&&applyListFilterCheckbox(this.filters(this.context.section),field))this.changed(field.dataset.nextFocus);};
  private toggle=(event:Event)=>{const detail=event.target as HTMLDetailsElement;if(!detail.isConnected||!detail.hasAttribute('data-ngt-detail')||this.expanded.get(detail.dataset.ngtDetail!)===detail.open)return;this.expanded.set(detail.dataset.ngtDetail!,detail.open);this.refreshLocal();};
  private keydown=(event:KeyboardEvent)=>{if(event.key!=='Escape'||!this.context||!(event.target as Element).closest('.ngt-content .nf-panel'))return;const filters=this.filters(this.context.section),id=filters.editing;filters.editing=null;if(!id)filters.open=false;event.preventDefault();this.changed(id?`filters:gm-${this.context.section}:edit:${id}`:`filters:gm-${this.context.section}:toggle:`);};
  private position=()=>{if(this.root)positionListFilterEditors(this.root);};
  bind(root:HTMLElement){
    if(this.root!==root){this.root=root;root.addEventListener('click',this.click);root.addEventListener('input',this.input);root.addEventListener('change',this.change);root.addEventListener('toggle',this.toggle,true);root.addEventListener('keydown',this.keydown);root.ownerDocument.defaultView?.addEventListener('resize',this.position);root.ownerDocument.defaultView?.addEventListener('scroll',this.position,true);
      this.drag=new ListFilterDrag(root,scope=>this.context&&scope==='gm-'+this.context.section?this.filters(this.context.section):undefined,(_,id)=>this.changed(`filters:gm-${this.context!.section}:edit:${id}`));}
    const query=root.querySelector<HTMLInputElement>('[data-ngt-query]');
    if(query&&this.queryNode&&this.querySection===query.dataset.ngtQuery){if(this.context){const value=this.filters(this.context.section).query;if(this.queryNode.value!==value)this.queryNode.value=value;}if(query!==this.queryNode)query.replaceWith(this.queryNode);if(this.queryFocused)this.queryNode.focus({preventScroll:true});}
    this.queryFocused=false;
    for(const button of root.querySelectorAll<HTMLButtonElement>('[data-gm-edit],[data-gm-template],[data-gm-delete],[data-gm-toggle-favorite],[data-prepare-existing-equipment]')){
      const icon:NextIcon=button.hasAttribute('data-gm-edit')?'pencil':button.hasAttribute('data-gm-template')?'scroll-text':button.hasAttribute('data-gm-delete')?'x':button.hasAttribute('data-gm-toggle-favorite')?'star':'wrench';
      const text=button.textContent?.trim()??'',label=button.title||text;
      button.classList.add('ns-operation');button.setAttribute('aria-label',label);button.dataset.nextTip=label;
      button.innerHTML=nextIcon(icon)+(button.hasAttribute('data-gm-delete')&&button.classList.contains('danger-confirm')?esc(text):'');
    }
    syncListFilterCheckboxes(root);this.position();this.tip=new NextTooltips(root);this.tip.afterRender();
  }
  stop(){void this.flush();this.tip?.stop();this.drag?.stop();if(this.root){this.root.removeEventListener('click',this.click);this.root.removeEventListener('input',this.input);this.root.removeEventListener('change',this.change);this.root.removeEventListener('toggle',this.toggle,true);this.root.removeEventListener('keydown',this.keydown);this.root.ownerDocument.defaultView?.removeEventListener('resize',this.position);this.root.ownerDocument.defaultView?.removeEventListener('scroll',this.position,true);}this.root=null;this.context=null;this.queryNode=null;}
}
