import {CampaignPlayerNotesPanel} from '../campaign-player-notes';
import type {EquipmentExecutionState,EquipmentUpdate,EquipmentCommand} from './next-equipment-runtime';
import {unidentifiedItemView} from '../../domain/equipment/equipment-identification';
import type { SpellExecutionState, SpellResolution } from '../spell-execution';
import { classResource } from './next-resource-controls';
import {characterTraits,defaultTraitFilters,traitEntries} from './next-traits';
import {NextProgressionPanel} from './next-progression';
import {NextPetsPanel} from './next-pets';
import {nextIcon} from './next-icons';
import { restoreListPreferences, rememberListPreferences } from './next-filter-preferences';
import { updateListFilters, positionListFilterEditors, applyListFilterCheckbox, syncListFilterCheckboxes } from './next-list-filters';
import { ListFilterDrag } from './next-filter-drag';
import {recordNextFilterTiming} from './next-filter-performance';
import type { CampaignSnapshot } from "../../application/ports/campaign-repository";
import type { CharacterV2 } from "../../domain/character/character-v2";
import { uiAccentStyle } from "../design-system/theme";
import { browserSymbiotePreferences, type SymbiotePreferences } from "../symbiote-preferences";
import { characterIdentityHeader, characterSheetContent, updateNextSheetLayout, conditionChoices } from "./next-sheet";
import { NextTooltips } from "./next-tooltips";
import type { CampaignApplication, CharacterResourceAction } from "../../application/campaign/campaign-application";
import type { DiceRoller } from "../../application/ports/dice-roller";
import { projectCharacterStatistics, projectAdjustedRollMode, projectAbilityCheckModifier } from "../../domain/character/character-projection";
import { SAVE_DEFINITIONS, SKILL_DEFINITIONS, type SaveKey, type SkillKey } from "../../domain/character/character-checks";
import { combineRollModes, toggleManualRollMode, toggleManualRollModeLock, consumeManualRollMode, experienceProgress, applyCheckConditionDice, type ManualRollModeState } from "../character-play-controls";
import type { SheetInteraction } from "./next-sheet-controls";
import { workspaceControl } from "./next-sheet-controls";
import { characterActions, defaultActionFilters } from "./next-actions";
import { characterSpells, defaultSpellFilters } from "./next-spells";
import { readSpellCastFields, applySpellCastFields, type SpellCastFields } from '../spell-cast-controls';
import { characterEquipment, defaultEquipmentFilters } from "./next-equipment";
import { playCharacter } from "../localized-spells";
import type { BrowserAppRuntime, CharacterSheetTab } from "../browser-app";
import type { SpellDefinition } from "../../domain/character/character-spell-model";
import type { NextWorkspace, NextWorkspaceResult, NextSpellUpdate } from "./next-workspace-contract";
import type {NextSessionHistory} from './next-session-history';

export interface NextAppOptions {
  history?: NextSessionHistory;
  pets?:{application:CampaignApplication;runtime:BrowserAppRuntime};
  playerNotes?: import('../../application/ports/campaign-player-notes').CampaignPlayerNotes;
  role: "player" | "gm";
  loadCampaign: () => Promise<CampaignSnapshot | null>;
  subscribeChanges?: (listener: (snapshot?: CampaignSnapshot) => void) => () => void;
  storageEventKey?: string;
  connectCharacterQueries?: (read: () => CharacterV2 | null, reportError: () => void) => () => void;
  preferences?: SymbiotePreferences;
  workspace?: NextWorkspace;
  mountOracle?: (host:HTMLElement|null)=>void;
  allowArchivedCharacters?: boolean;
  loadContent?: BrowserAppRuntime['loadCustomContent'];
  subscribeContent?: BrowserAppRuntime['subscribeCustomContent'];
  subscribeContentChanges?: BrowserAppRuntime['subscribeCustomContentChanges'];
  play?: { application: Pick<CampaignApplication,"applyCharacterResource"|"editCharacter"|"advanceGuidedCharacter"|"setTraitUsed"|"upsertTrait">; diceRoller: DiceRoller };
}

function escape(value: string | number): string {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");
}

const characterSections = [
  ['traits','Rasgos y recursos','sparkles'],['progression','Progresión','trending-up'],
  ['edit-notes','Notas del personaje','notebook'],['pets','Mascotas','paw-print'],
  ['extras','Extras','paw-print'],['interactions','Comerciantes','store'],
  ['edit','Editar ficha','pencil'],['lore','Campaña','library'],['oracle','Oráculo','sparkles'],
] as const;

/** Commands are opt-in; readers without a play adapter remain read-only. */
export class NextApp {
  private readonly playerNotes: CampaignPlayerNotesPanel;
  private snapshot: CampaignSnapshot | null = null;
  private selectedCharacterId: string | null = null;
  private selectedEncounterId: string | null = null;
  private section: string;
  private characterSection='sheet';
  private moreOpen=false;
  private readonly petPanels=new Map<string,NextPetsPanel>();
  private readonly progression=new NextProgressionPanel(()=>{if(!this.stopped)this.renderPreservingReadingState();});
  private stopped = false;
  private started = false;
  private stopChanges: (() => void) | null = null;
  private stopCharacterQueries: (() => void) | null = null;
  private loadSequence = 0;
  private message = "";
  private contentError='';
  private contentSequence=0;
  private loading=true;
  private busy = false;
  private workspaceOpen=false;
  private readonly equipmentResolutions=new Map<string,EquipmentExecutionState>();
  private readonly equipmentUpdates=new Map<string,EquipmentUpdate>();
  private readonly actionResolutions = new Map<string, SpellExecutionState>();
  private readonly spellResolutions = new Map<string, SpellExecutionState>();
  private readonly resolutionUpdates = new Map<string, NextSpellUpdate>();
  private readonly spellChoices = new Map<string, SpellCastFields>();
  private spellCatalog:SpellDefinition[]=[];
  private readonly contentStops:Array<()=>void>=[];
  private filterCampaign: string | null = null;
  private actionFilters = defaultActionFilters();
  private spellFilters = defaultSpellFilters();
  private equipmentFilters = defaultEquipmentFilters();
  private traitFilters=defaultTraitFilters();
  private filterDrag: ListFilterDrag | null = null;
  private focusFilter(scope: string, id: string): void {
    this.root.querySelector<HTMLElement>(`button.nf-chip[data-next-list="${scope}"][data-filter-id="${id}"]`)?.focus({preventScroll:true});
  }
  private listFilters(scope: string) {
    return scope === 'actions' ? this.actionFilters : scope === 'spells' ? this.spellFilters : scope === 'equipment' ? this.equipmentFilters : scope==='traits'?this.traitFilters:undefined;
  }
  private readonly handleInput = (event: Event): void => {
    if ((event.target as Element).closest('.next-workspace-dialog')) return;
    const input=event.target as HTMLInputElement;
    const scope=['action','spell','equipment','trait'].find(scope=>input.hasAttribute(`data-next-${scope}-query`));
    if(!scope||(event as InputEvent).isComposing)return;
    const filters=this.listFilters(scope==='action'?'actions':scope==='spell'?'spells':scope==='trait'?'traits':scope)!;
    const selection=[input.selectionStart,input.selectionEnd,input.selectionDirection??'none'] as const;
    filters.query=input.value;
    this.renderPreservingReadingState(true);
    const replacement=this.root.querySelector<HTMLInputElement>(`[data-next-${scope}-query]`);
    if(replacement&&this.root.ownerDocument.activeElement!==replacement)replacement.focus({preventScroll:true});
    replacement?.setSelectionRange(...selection);
  };
  private readonly armed = new Set<string>();
  private readonly manualModes = new Map<string, ManualRollModeState>();
  private readonly handleSubmit = (event: Event) => {
    const form=(event.target as Element).closest<HTMLFormElement>('form[data-next-form]');
    if(!form||!this.root.contains(form))return;
    event.preventDefault();
    const values=new FormData(form);
    void this.playAction(form.dataset.nextForm!,Number(values.get('amount')),String(values.get('color')??''));
  };
  private readonly handleKeydown = (event: KeyboardEvent):void => {
    if(event.key!=='Escape')return;
    const panel=(event.target as Element).closest<HTMLElement>('.nf-panel');
    if(panel){
      const scope=panel.id.replace('filters-',''),filters=this.listFilters(scope);
      if(filters){
        const editing=filters.editing;filters.editing=null;if(!editing)filters.open=false;
        this.renderPreservingReadingState(true);
        if(editing)this.focusFilter(scope,editing);else this.root.querySelector<HTMLElement>(`[data-next-list="${scope}"][data-filter-command="toggle"]`)?.focus({preventScroll:true});
        this.tooltips?.hide();
      }
      return;
    }
    if(this.moreOpen){this.setMoreOpen(false);this.root.querySelector<HTMLElement>('[data-next-more]')?.focus({preventScroll:true});return;}
    const details=this.root.querySelector<HTMLDetailsElement>('.ns-level-details[open], .ns-person-menu[open]');
    if(details&&details.contains(event.target as Node)){details.open=false;details.querySelector<HTMLElement>('summary')?.focus({preventScroll:true});this.tooltips?.hide();}
  };
  private readonly expandedConditions = new Set<string>();
  private tooltips: NextTooltips | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private readonly relayout = () => { updateNextSheetLayout(this.root); positionListFilterEditors(this.root); };
  private readonly preferences: SymbiotePreferences;
  private readonly handleStorage = (event: StorageEvent): void => {
    if (event.key === this.options.storageEventKey) this.refresh();
  };
  private readonly handleClick = (event: Event): void => {
    const gmCharacter = event.composedPath().find(node => node instanceof HTMLButtonElement && node.hasAttribute('data-next-gm-character')) as HTMLButtonElement | undefined;
    if (gmCharacter && this.options.role === 'gm') {
      const id = gmCharacter.dataset.nextGmCharacter!;
      if (gmCharacter.disabled || !this.characters().some(character => character.id === id)) return;
      this.selectedCharacterId = id;this.section = 'characters';this.characterSection = 'sheet';this.moreOpen = false;this.message = '';
      if (this.snapshot) this.preferences.rememberCharacter(this.snapshot.campaign.id, id);
      this.render();this.root.querySelector<HTMLSelectElement>('#character-title-select')?.focus({preventScroll:true});return;
    }
    if ((event.target as Element).closest('.next-workspace-dialog')) return;
    const history=(event.target as Element).closest<HTMLButtonElement>('[data-next-history-command]');
    if(history){if(!history.disabled)void this.performHistory(history.dataset.nextHistoryCommand as 'undo'|'redo');return;}
    const more=(event.target as Element).closest<HTMLButtonElement>('[data-next-more]');
    if(more){this.setMoreOpen(!this.moreOpen);return;}
    const page=(event.target as Element).closest<HTMLButtonElement>('[data-next-page]');
    if(page){
      if(page.disabled)return;
      const code=page.dataset.nextPage!;
      if(!characterSections.some(([id])=>id===code)||code==='oracle'&&(this.options.role==='gm'||!this.options.mountOracle))return;
      this.moreOpen=false;this.message='';
      if(this.options.role==='gm'){this.section='characters';this.characterSection=code;}else this.section=code;
      this.render();this.root.querySelector<HTMLElement>('[data-next-more]')?.focus({preventScroll:true});return;
    }
    const traitControl=(event.target as Element).closest<HTMLButtonElement>('[data-next-trait]');
    if(traitControl){if(!traitControl.disabled)void this.performTrait(traitControl.dataset.nextTrait!,traitControl.dataset.traitCommand!);return;}
    const characterSection=(event.target as Element).closest<HTMLButtonElement>('button[data-next-character-section]');
    if(characterSection&&this.options.role==='gm'&&['sheet','actions','spells','equipment','more'].includes(characterSection.dataset.nextCharacterSection??'')){
      this.moreOpen=false;this.message='';this.characterSection=characterSection.dataset.nextCharacterSection!;this.render();this.root.querySelector<HTMLButtonElement>(`[data-next-character-section="${this.characterSection}"]`)?.focus();return;
    }
    const itemControl=(event.target as Element).closest<HTMLButtonElement>('[data-next-item-operation]');
    if(itemControl&&this.root.contains(itemControl)){if(!itemControl.disabled)void this.performEquipment(itemControl);return;}
    const actionControl = (event.target as Element).closest<HTMLButtonElement>('[data-next-action-resolution]');
    if (actionControl && this.root.contains(actionControl)) { if (!actionControl.disabled) void this.performDirect('actions', actionControl.dataset.nextActionId!, actionControl.dataset.nextActionResolution as SpellResolution); return; }
    const spellControl = (event.target as Element).closest<HTMLButtonElement>('[data-next-spell-resolution]');
    if (spellControl && this.root.contains(spellControl)) { if (!spellControl.disabled) void this.performDirect('spells', spellControl.dataset.nextSpellId!, spellControl.dataset.nextSpellResolution as SpellResolution); return; }
    const workspace=(event.target as Element).closest<HTMLButtonElement>('button[data-next-workspace]');
    if(workspace&&this.root.contains(workspace)){
      if(!workspace.disabled) {
        const [kind, entity] = workspace.dataset.nextWorkspace!.split(':');
        const character = this.snapshot?.campaign.characters[this.selectedCharacterId ?? ''];
        if (kind === 'resource' && entity && character && !classResource(character, entity)) void this.performDirect('traits', entity);
        else void this.openWorkspace(workspace.dataset.nextWorkspace!);
      }
      return;
    }
    const listButton=(event.target as Element).closest<HTMLButtonElement>('button[data-next-list]');
    if(listButton&&this.root.contains(listButton)){
      const scope=listButton.dataset.nextList!,filters=this.listFilters(scope);
      if(!filters||listButton.disabled||!updateListFilters(filters,listButton.dataset.filterCommand!,listButton.dataset.filterId??''))return;
      const focus=listButton.dataset.nextFocus;
      this.renderPreservingReadingState(true);
      if(listButton.dataset.filterCommand==='close'){this.focusFilter(scope,listButton.dataset.filterId!);return;}
      if(listButton.dataset.filterCommand==='edit'&&filters.editing){this.root.querySelector<HTMLElement>(`#filters-${scope} .nf-editor:not([hidden]) input[type="checkbox"]`)?.focus();return;}
      const replacement=[...this.root.querySelectorAll<HTMLButtonElement>('[data-next-focus]')].find(node=>node.dataset.nextFocus===focus);
      if(replacement&&!replacement.disabled)replacement.focus({preventScroll:true});
      else this.focusFilter(scope,listButton.dataset.filterId!);
      return;
    }
    const reset=(event.target as Element).closest<HTMLButtonElement>('[data-next-action-reset],[data-next-spell-reset],[data-next-equipment-reset]');
    if(reset){
      const scope=reset.hasAttribute('data-next-action-reset')?'actions':reset.hasAttribute('data-next-spell-reset')?'spells':'equipment';
      updateListFilters(this.listFilters(scope)!,'clear','');this.renderPreservingReadingState(true);
      this.root.querySelector<HTMLElement>(`[data-next-list="${scope}"][data-filter-command="toggle"]`)?.focus({preventScroll:true});return;
    }
    for(const details of this.root.querySelectorAll<HTMLDetailsElement>('.ns-level-details[open], .ns-person-menu[open]'))if(!details.contains(event.target as Node))details.open=false;
    const play=(event.target as Element).closest<HTMLButtonElement>('button[data-next-play]');
    if(play&&this.root.contains(play)){if(!play.disabled)void this.playAction(play.dataset.nextPlay!);return;}
    const toggle = (event.target as Element).closest<HTMLButtonElement>("button[data-next-conditions]");
    if (toggle && this.root.contains(toggle) && toggle.dataset.nextConditions === this.selectedCharacterId) {
      const id = toggle.dataset.nextConditions!;
      if (this.expandedConditions.has(id)) this.expandedConditions.delete(id); else this.expandedConditions.add(id);
      this.render();
      this.root.querySelector<HTMLButtonElement>("[data-next-conditions]")?.focus({ preventScroll: true });
      return;
    }
    const button = (event.target as Element).closest<HTMLButtonElement>("button[data-next-section]");
    if (!button || !this.root.contains(button) || !this.sections().some(([id]) => id === button.dataset.nextSection)) return;
    this.moreOpen=false;this.message='';this.section = button.dataset.nextSection!;
    this.render();
    this.root.querySelector<HTMLButtonElement>(`[data-next-section="${this.section}"]`)?.focus();
  };
  private readonly handleChange = (event: Event): void => {
    if ((event.target as Element).closest('.next-workspace-dialog')) return;
    const select = event.target as HTMLSelectElement;
    const spellCard = select.closest<HTMLElement>('[data-next-spell-card]');
    if (spellCard && this.selectedCharacterId) {
      this.spellChoices.set(this.selectedCharacterId + ':' + spellCard.dataset.nextSpellCard, readSpellCastFields(spellCard));
      if(select.hasAttribute('data-cast-slot-level'))select.title=select.selectedOptions[0]?.title??'Nivel y modo de lanzamiento';
      return;
    }
    if(select.dataset.nextList&&['check','check-all'].includes(select.dataset.filterCommand??'')){
      const input=event.target as HTMLInputElement,filters=this.listFilters(input.dataset.nextList!);
      if(filters&&applyListFilterCheckbox(filters,input)){
        input.focus({preventScroll:true});this.renderPreservingReadingState(true);
      }
      return;
    }
    if (select.hasAttribute("data-next-encounter")) {
      if (this.options.role !== "gm" || !this.snapshot?.campaign.encounters[select.value]) return;
      this.selectedEncounterId = select.value;
      this.render();
      this.root.querySelector<HTMLSelectElement>("[data-next-encounter]")?.focus();
      return;
    }
    if (select.id !== "character-title-select" || !this.characters().some(character => character.id === select.value)) return;
    this.selectedCharacterId = select.value;this.message='';
    if (this.snapshot) this.preferences.rememberCharacter(this.snapshot.campaign.id, select.value);
    this.render();
    this.root.querySelector<HTMLSelectElement>("#character-title-select")?.focus();
  };

  constructor(private readonly root: HTMLElement, private readonly options: NextAppOptions) {
    this.playerNotes=new CampaignPlayerNotesPanel(options.playerNotes);
    this.section = options.role === "gm" ? "combat" : "sheet";
    this.preferences = options.preferences ?? browserSymbiotePreferences();
  }

  async start(): Promise<void> {
    if (this.started || this.stopped) return;
    this.started = true;
    this.contentStops.push(this.options.history?.subscribe(()=>{
      const host=this.root.querySelector('[data-next-history]');
      if(host)host.innerHTML=this.historyControls();
    })??(()=>{}));
    this.contentStops.push(this.options.workspace?.subscribeSpellUpdates?.(update=>{
      if(this.stopped || update.campaignId!==this.snapshot?.campaign.id || !update.characterId)return;
      const key=update.characterId+':'+update.entityId;
      const action=update.kind==='action',resolutions=action?this.actionResolutions:this.spellResolutions;
      this.resolutionUpdates.set((action?'actions:':'spells:')+key,update);
      const waitingFocused=(this.root.ownerDocument.activeElement as HTMLElement | null)?.getAttribute(action?'data-next-action-status':'data-next-spell-status')===update.entityId;
      if(update.state)resolutions.set(key,update.state);else resolutions.delete(key);
      if(update.manual)this.manualModes.set(update.characterId,update.manual);else this.manualModes.delete(update.characterId);
      if(update.armed)this.armed.add(update.characterId);else this.armed.delete(update.characterId);
      this.message=update.message??'';
      this.renderPreservingReadingState();
      if(waitingFocused&&this.selectedCharacterId===update.characterId){
        const card=[...this.root.querySelectorAll<HTMLElement>(action?'[data-next-action-card]':'[data-next-spell-card]')].find(card=>card.getAttribute(action?'data-next-action-card':'data-next-spell-card')===update.entityId);
        card?.querySelector<HTMLElement>(action?'[data-next-action-resolution]:not(:disabled),[data-next-action-status]':'[data-next-spell-resolution]:not(:disabled),[data-next-spell-status]')?.focus({preventScroll:true});
      }
      if(!update.state)void this.reload().then(()=>{if(!this.stopped){this.message=update.message??'';this.renderPreservingReadingState();}}).catch(()=>{});
    })??(()=>{}));
    this.contentStops.push(this.options.workspace?.subscribeEquipmentUpdates?.(update=>{
      if(this.stopped||update.campaignId!==this.snapshot?.campaign.id)return;
      const key=update.characterId+':'+update.itemId;this.equipmentUpdates.set(key,update);
      if(update.state)this.equipmentResolutions.set(key,update.state);else this.equipmentResolutions.delete(key);
      this.message=update.message;this.renderPreservingReadingState();
      if(!update.state)void this.reload().then(()=>{if(!this.stopped)this.renderPreservingReadingState();}).catch(()=>{});
    })??(()=>{}));
    this.tooltips = new NextTooltips(this.root);
    this.filterDrag = new ListFilterDrag(this.root, scope=>this.listFilters(scope), (scope,id)=>{
      this.renderPreservingReadingState(true);this.focusFilter(scope,id);this.tooltips?.hide();
    });
    if (typeof ResizeObserver !== "undefined") { this.resizeObserver = new ResizeObserver(this.relayout); this.resizeObserver.observe(this.root); }
    this.root.ownerDocument.defaultView?.addEventListener("resize", this.relayout);
    this.root.addEventListener("click", this.handleClick);
    this.contentStops.push(this.options.workspace?.subscribeSectionUpdates?.(snapshot=>{
      if(!this.stopped&&snapshot.campaign.id===this.snapshot?.campaign.id&&snapshot.campaign.revision>this.snapshot.campaign.revision)this.accept(snapshot);
    })??(()=>{}));
    this.root.addEventListener("change", this.handleChange);
    this.root.addEventListener("input", this.handleInput);
    this.root.addEventListener("submit", this.handleSubmit);
    this.root.addEventListener("keydown", this.handleKeydown);
    if(this.options.subscribeContent)this.contentStops.push(this.options.subscribeContent(content=>{if(!this.stopped){++this.contentSequence;this.spellCatalog=content.spells;this.contentError='';this.renderPreservingReadingState();}}));
    if(this.options.subscribeContentChanges)this.contentStops.push(this.options.subscribeContentChanges(()=>{void this.loadContent();}));
    if (this.options.storageEventKey !== undefined) this.root.ownerDocument.defaultView?.addEventListener("storage", this.handleStorage);
    try {
      this.stopCharacterQueries = this.options.connectCharacterQueries?.(() => this.characters().find(character => character.id === this.selectedCharacterId) ?? null,
        () => { if (!this.stopped) { this.message = "No se pudo responder a la consulta de estadísticas del GM."; this.render(); } }) ?? null;
      this.stopChanges = this.options.subscribeChanges?.(snapshot => {
        if (this.stopped) return;
        if (snapshot) { ++this.loadSequence; this.accept(snapshot); }
        else this.refresh();
      }) ?? null;
      await Promise.all([this.reload(),this.loadContent()]);
    }
    catch (error) { this.stop(); throw error; }
  }

  private refresh(): void {
    void this.reload().catch(() => {
      if (this.stopped) return;
      this.message = "No se pudo actualizar la consulta. Se conservan los últimos datos cargados.";
      this.render();
    });
  }

  stop(): void {
    for(const panel of this.petPanels.values())panel.stop();this.petPanels.clear();
    this.progression.stop();
    this.playerNotes.stop();
    this.saveFilters();
    void this.preferences.flush();
    this.stopped = true;
    ++this.contentSequence;
    ++this.loadSequence;
    this.stopChanges?.();
    this.stopChanges = null;
    this.stopCharacterQueries?.();
    this.stopCharacterQueries = null;
    this.contentStops.splice(0).forEach(stop=>stop());
    this.options.workspace?.stop();
    this.options.mountOracle?.(null);
    this.listCards.clear();this.listCards.nodes.clear();this.displayedCharacter=null;
    this.root.ownerDocument.defaultView?.removeEventListener("storage", this.handleStorage);
    this.root.removeEventListener("click", this.handleClick);
    this.root.removeEventListener("change", this.handleChange);
    this.root.removeEventListener("input", this.handleInput);
    this.root.removeEventListener("submit", this.handleSubmit);
    this.root.removeEventListener("keydown", this.handleKeydown);
    this.resizeObserver?.disconnect(); this.resizeObserver = null;
    this.root.ownerDocument.defaultView?.removeEventListener("resize", this.relayout);
    this.tooltips?.stop(); this.tooltips = null;
    this.filterDrag?.stop(); this.filterDrag = null;
  }

  async savePendingChanges(): Promise<boolean> {
    for(const panel of this.petPanels.values())if(!await panel.savePendingChanges())return false;
    if(!await this.playerNotes.savePendingChanges())return false;
    this.saveFilters();
    await this.preferences.flush();
    if(this.spellResolutions.size||this.actionResolutions.size||this.equipmentResolutions.size){this.message='Terminá la resolución pendiente antes de cerrar o recargar la ficha.';this.renderPreservingReadingState();return false;}
    if(this.busy)return false;
    return this.options.workspace?this.options.workspace.savePendingChanges():true;
  }

  private async loadContent():Promise<void>{
    if(!this.options.loadContent)return;
    const sequence=++this.contentSequence;
    try{const content=await this.options.loadContent();if(!this.stopped&&sequence===this.contentSequence){this.spellCatalog=content.spells;this.contentError='';this.renderPreservingReadingState();}}
    catch(error){if(!this.stopped&&sequence===this.contentSequence){this.contentError='No se pudo cargar el catálogo de campaña: '+(error instanceof Error?error.message:String(error));this.renderPreservingReadingState();}}
  }

  private async openWorkspace(code:string):Promise<void>{
    if(!this.options.workspace||this.busy||this.stopped)return;
    const [kind,entityId]=code.split(':'),id=this.selectedCharacterId,c=this.snapshot?.campaign.characters[id??''];
    const tabs:Record<string,CharacterSheetTab>={hp:'summary',rest:'summary',edit:'summary',create:'summary','edit-traits':'traits','edit-actions':'actions',actions:'actions','edit-spells':'spells','learn-spells':'spells',spells:'spells',prepare:'spells',inventory:'inventory',currency:'inventory',resource:'summary',traits:'traits',progression:'progression',notes:'notes','edit-notes':'notes',extras:'extras',interactions:'interactions',lore:'lore',gm:'summary'};
    const titles:Record<CharacterSheetTab,string>={summary:'Ficha',inventory:'Equipo',spells:'Conjuros',actions:'Acciones',traits:'Rasgos',notes:'Notas',extras:'Extras',pets:'Mascotas',interactions:'Comerciantes',progression:'Progresión',lore:'Campaña'};
    const tab=tabs[kind??''];if(!tab||kind==='gm'&&this.options.role!=='gm')return;
    if(c&&c.combat.hitPoints.current<=0&&kind!=='hp'&&kind!=='gm'){this.message='Con 0 PG solo se permiten salvaciones de muerte y curación.';this.render();return;}
    if(c&&this.hasPending(c.id)){this.message='Terminá la resolución pendiente antes de gestionar el inventario u otra operación.';this.renderPreservingReadingState();return;}
    this.busy=true;this.workspaceOpen=true;this.message='';this.render();
    try{
      const anchor = (entityId ? [...this.root.querySelectorAll<HTMLButtonElement>('[data-next-workspace]')].find(button => button.dataset.nextWorkspace === code)?.closest<HTMLElement>('.na-card,.ns-resource') : null) ?? this.root.querySelector<HTMLElement>('.next-content') ?? undefined;
      const entityName = entityId && c ? c.actions.find(action=>action.id===entityId)?.name ?? c.traits.flatMap(group=>group.traits).find(trait=>trait.id===entityId)?.name ?? c.spellcasting.spells.find(spell=>spell.id===entityId)?.name ?? c.inventory.filter(item=>item.id===entityId).map(unidentifiedItemView)[0]?.name : null;
      const operationTitle = kind === 'rest' ? 'Descansos' : kind === 'hp' ? 'PG' : kind === 'prepare' ? 'Preparar conjuros' : kind === 'learn-spells' ? 'Aprender conjuros' : kind === 'edit-spells' ? 'Magia del personaje' : kind === 'edit-actions' ? 'Acciones del personaje' : kind==='inventory'&&!entityId?'Inventario del personaje': entityName ?? titles[tab];
      const result=await this.options.workspace.open({characterId:kind==='create'?null:id,tab,purpose:kind!,mode:['edit','edit-traits','edit-actions','edit-spells','learn-spells','edit-notes','create'].includes(kind!)?'edit':'play',title:kind==='gm'?'Control de campaña':c?`${c.name} · ${operationTitle}`:'Personajes',...(entityId?{entityId}:{}),...(kind==='gm'?{gm:true,gmSection:this.section==='content'?'content' as const:'encounter' as const}:{}),manual:this.manualModes.get(id??'')??null,armed:this.armed.has(id??'')},anchor);
      if(this.stopped)return;
      await this.adoptWorkspaceResult(result);
      if(kind==='gm')await this.loadContent();
      if(result?.campaignId===this.snapshot?.campaign.id&&result?.characterId&&this.snapshot?.campaign.characters[result.characterId]){
        if(this.selectedCharacterId===id||kind==='create')this.selectedCharacterId=result.characterId;
        if(result.manual)this.manualModes.set(result.characterId,result.manual);else this.manualModes.delete(result.characterId);
        if(result.armed&&this.snapshot.campaign.characters[result.characterId]!.combat.inspiration)this.armed.add(result.characterId);else this.armed.delete(result.characterId);
        this.message=result.message??'';
      }
    }catch(error){if(!this.stopped)this.message=error instanceof Error?error.message:String(error);}
    finally{this.busy=false;this.workspaceOpen=false;if(!this.stopped){this.renderPreservingReadingState();if(this.selectedCharacterId===id)this.focusAfterOperation([...this.root.querySelectorAll<HTMLButtonElement>('[data-next-workspace]')].find(button=>button.dataset.nextWorkspace===code));}}
  }

  private async performDirect(tab: 'actions'|'traits'|'spells', entityId: string, resolution: SpellResolution = 'launch'): Promise<void> {
    const workspace = this.options.workspace, id = this.selectedCharacterId, character = this.snapshot?.campaign.characters[id ?? ''];
    if (!workspace || this.busy || this.stopped || !character || character.combat.hitPoints.current <= 0) return;
    if([...this.equipmentResolutions.keys()].some(key=>key.startsWith(id+':'))){this.message='Terminá primero el uso pendiente del objeto.';this.renderPreservingReadingState();return;}
    const card = [...this.root.querySelectorAll<HTMLElement>('.na-action-card')].find(card => card.querySelector<HTMLElement>('[data-next-action-id]')?.dataset.nextActionId === entityId);
    const hitOutcome = card?.querySelector<HTMLSelectElement>('[data-next-weapon-outcome]')?.value as 'hit'|'critical'|'natural-20'|undefined;
    const phaseBlade = card?.querySelector<HTMLInputElement>('[data-next-phase-blade]')?.checked;
    const spellCard = [...this.root.querySelectorAll<HTMLElement>('[data-next-spell-card]')].find(card => card.dataset.nextSpellCard === entityId);
    const fields = spellCard ? readSpellCastFields(spellCard) : undefined;
    const operationKey=tab+':'+id+':'+entityId,previousUpdate=this.resolutionUpdates.get(operationKey);
    if (tab === 'spells' && fields) this.spellChoices.set(id + ':' + entityId, fields);
    this.busy = true; this.message = ''; this.renderPreservingReadingState();
    try {
      const result = await workspace.perform({characterId: id, tab, mode: 'play', purpose: tab, title: '', entityId, manual: this.manualModes.get(id!) ?? null, armed: this.armed.has(id!)},
        tab === 'actions' ? {kind:'action', resolution, ...(hitOutcome ? {hitOutcome} : {}), ...(phaseBlade === undefined ? {} : {phaseBlade})} : tab === 'spells' ? {kind:'spell', resolution, ...(fields ? {fields} : {})} : {kind:'trait'});
      if (this.stopped) return;
      await this.adoptWorkspaceResult(result);
      if (result.campaignId === this.snapshot?.campaign.id && result.characterId === id) {
        if (result.manual) this.manualModes.set(id!, result.manual); else this.manualModes.delete(id!);
        if (result.armed) this.armed.add(id!); else this.armed.delete(id!);
        const latest=this.resolutionUpdates.get(operationKey);
        // A native result may arrive while the request's snapshot is being reloaded.
        // The event state is newer than the captured submission response.
        if(latest===previousUpdate){
          if(tab==='actions'){if(result.actionState)this.actionResolutions.set(id+':'+entityId,result.actionState);else this.actionResolutions.delete(id+':'+entityId);}
          if (tab === 'spells') { if(result.spellState)this.spellResolutions.set(id + ':' + entityId, result.spellState);else this.spellResolutions.delete(id + ':' + entityId); }
        }
        this.message = latest!==previousUpdate?latest?.message??'':result.message;
      }
    } catch (error) { if (!this.stopped) this.message = error instanceof Error ? error.message : String(error); }
    finally {
      this.busy = false;
      if (!this.stopped) {
        this.renderPreservingReadingState();
        const control = tab === 'spells'
          ? [...this.root.querySelectorAll<HTMLButtonElement>('[data-next-spell-resolution]')].find(button => button.dataset.nextSpellId === entityId && button.dataset.nextSpellResolution !== 'launch' && !button.disabled)
            ?? [...this.root.querySelectorAll<HTMLButtonElement>('[data-next-spell-resolution="launch"]')].find(button => button.dataset.nextSpellId === entityId && !button.disabled)
          : [...this.root.querySelectorAll<HTMLButtonElement>('[data-next-action-resolution]')].find(button => button.dataset.nextActionId === entityId && button.dataset.nextActionResolution !== 'cancel' && !button.disabled);
        this.focusAfterOperation(control ?? [...this.root.querySelectorAll<HTMLElement>('[data-next-spell-status]')].find(node=>tab==='spells'&&node.dataset.nextSpellStatus===entityId)
          ?? [...this.root.querySelectorAll<HTMLElement>('[data-next-action-status]')].find(node=>tab==='actions'&&node.dataset.nextActionStatus===entityId)
          ?? [...this.root.querySelectorAll<HTMLButtonElement>('[data-next-workspace]')].find(button => button.dataset.nextWorkspace === (tab === 'spells' ? 'prepare:' : 'resource:') + entityId));
      }
    }
  }

  private hasPending(id:string):boolean{return [this.actionResolutions,this.spellResolutions,this.equipmentResolutions].some(map=>[...map.keys()].some(key=>key.startsWith(id+':')));}
  private async performEquipment(button:HTMLButtonElement):Promise<void>{
    const c=this.snapshot?.campaign.characters[this.selectedCharacterId??''];if(!c||this.busy||this.stopped||!this.options.workspace)return;
    if([this.actionResolutions,this.spellResolutions].some(map=>[...map.keys()].some(key=>key.startsWith(c.id+':')))){this.message='Terminá el ataque o conjuro pendiente antes de cambiar o usar el objeto.';this.renderPreservingReadingState();return;}
    const itemId=button.dataset.nextItem!,context=button.closest<HTMLElement>('[data-next-feature-context],[data-next-item-context]')??button.closest<HTMLElement>('[data-next-item-card]');
    const command:EquipmentCommand={operation:button.dataset.nextItemOperation as EquipmentCommand['operation'],...(button.dataset.nextFeature?{featureId:button.dataset.nextFeature}:{})};
    for(const field of context?.querySelectorAll<HTMLInputElement|HTMLSelectElement>('[data-item-field]')??[]){const key=field.dataset.itemField!;const value=field instanceof HTMLInputElement&&field.type==='checkbox'?field.checked:field.value;(command as unknown as Record<string,unknown>)[key]=['amount','slotLevel','day','hours','altitude','seconds','distance','rounds','attackBonus','saveDc','abilityModifier'].includes(key)?value===''?undefined:Number(value):value;}
    if(button.dataset.itemOptionKey)(command as unknown as Record<string,unknown>)[button.dataset.itemOptionKey]=button.dataset.itemOption;
    const key=c.id+':'+itemId,previous=this.equipmentUpdates.get(key);this.busy=true;this.message='';this.renderPreservingReadingState();
    try{const result=await this.options.workspace.perform({characterId:c.id,entityId:itemId,tab:'inventory',mode:'play',purpose:'inventory',title:'',manual:this.manualModes.get(c.id)??null,armed:this.armed.has(c.id)},{kind:'equipment',command});await this.adoptWorkspaceResult(result);if(this.stopped)return;if(result.campaignId===this.snapshot?.campaign.id)this.message=this.equipmentUpdates.get(key)===previous?result.message:this.equipmentUpdates.get(key)?.message??'';}
    catch(error){if(!this.stopped)this.message=error instanceof Error?error.message:String(error);}
    finally{this.busy=false;if(!this.stopped){this.renderPreservingReadingState();const card=[...this.root.querySelectorAll<HTMLElement>('[data-next-item-card],[data-next-item-context]')].find(card=>(card.dataset.nextItemCard??card.dataset.nextItemContext)===itemId);this.focusAfterOperation(card?.querySelector<HTMLElement>('[data-next-item-operation="next"]:not(:disabled),[data-next-item-status],[data-next-item-operation]:not(:disabled)'));}}
  }
  private interaction(): SheetInteraction { return { enabled:!!this.options.play, operational:!!this.options.workspace, busy:this.busy, armed:this.armed.has(this.selectedCharacterId??''), manual:this.manualModes.get(this.selectedCharacterId??'')??null, actionResolutions:this.actionResolutions, spellResolutions:this.spellResolutions,equipmentResolutions:this.equipmentResolutions,recipients:Object.values(this.snapshot?.campaign.characters??{}) }; }
  private async performTrait(id:string,command:string):Promise<void>{
    const base=this.snapshot,c=base?.campaign.characters[this.selectedCharacterId??''],adapter=this.options.play;
    if(!base||!c||!adapter||this.busy||this.stopped||c.combat.hitPoints.current<=0)return;
    const trait=traitEntries(c).find(t=>t.id===id);if(!trait)return;
    if(this.hasPending(c.id)){this.message='Terminá la resolución pendiente antes de cambiar recursos o efectos.';this.renderPreservingReadingState();return;}
    this.busy=true;this.message='';this.renderPreservingReadingState();
    try{
      const context={characterId:c.id,groupId:trait.groupId,traitId:id,expectedCharacterRevision:c.revision,expectedCampaignChecksum:base.checksum};
      let saved:CampaignSnapshot;
      if(command==='effect')saved=await adapter.application.upsertTrait({...context,trait:{...trait,effect:{...trait.effect,active:!trait.effect.active}}});
      else if(command==='recover'&&!classResource(c,id)&&trait.uses.used>0)saved=await adapter.application.setTraitUsed({...context,used:trait.uses.used-1});
      else return;
      if(!this.stopped&&this.snapshot?.campaign.id===base.campaign.id){if(this.snapshot.campaign.revision<=saved.campaign.revision)this.accept(saved);this.message=command==='effect'?'Efecto actualizado.':'Uso recuperado.';}
    }catch(error){if(!this.stopped)this.message=error instanceof Error?error.message:String(error);}
    finally{this.busy=false;if(!this.stopped){this.renderPreservingReadingState();this.focusAfterOperation(this.root.querySelector<HTMLElement>(`[data-next-focus="trait:${id}:${command}"]`));}}
  }
  private activeElement():Element|null {
    let active=this.root.ownerDocument.activeElement;
    while(active?.shadowRoot?.activeElement)active=active.shadowRoot.activeElement;
    return active;
  }
  /** A completed async operation must not take focus from a newer user gesture. */
  private focusAfterOperation(target:HTMLElement|null|undefined):void {
    const active=this.activeElement(),doc=this.root.ownerDocument;
    if(active?.isConnected&&active!==doc.body&&active!==doc.documentElement)return;
    target?.focus({preventScroll:true});
  }
  private focusPlay(action:string,afterOperation=false):void {
    const target=[...this.root.querySelectorAll<HTMLButtonElement>('[data-next-play]')].find(button=>button.dataset.nextPlay===action&&!button.disabled);
    if(afterOperation)this.focusAfterOperation(target);else target?.focus({preventScroll:true});
  }

  private historyControls(): string {
    const id=this.selectedCharacterId, history=this.options.history;
    if(!id||!history)return '';
    const state=history.view(id), disabled=this.busy||state.busy||this.hasPending(id);
    const button=(kind:'undo'|'redo',label:string,entry:string|undefined)=>`<button type="button" data-next-history-command="${kind}" data-next-focus="history:${kind}" aria-label="${label}" data-next-tip="${escape(entry?`${label}: ${entry}`:`Sin acciones para ${label.toLowerCase()} en esta sesión`)}" ${disabled||!entry?'disabled':''}>${nextIcon(kind==='undo'?'undo-2':'redo-2')}<span>${label}</span></button>`;
    return `${button('undo','Deshacer',state.undo)}${button('redo','Rehacer',state.redo)}<details data-next-detail="session-history"><summary>Historial de esta sesión</summary>${state.entries.length?`<ol>${state.entries.map(entry=>`<li><time>${escape(entry.time.slice(11,19))}</time> ${escape(entry.label)}</li>`).join('')}</ol>`:'<p>Sin cambios guardados en esta sesión.</p>'}</details>`;
  }
  private async performHistory(kind:'undo'|'redo'):Promise<void> {
    const history=this.options.history,id=this.selectedCharacterId;
    if(!history||!id||this.busy||this.hasPending(id)||this.stopped)return;
    this.busy=true;this.message='';this.renderPreservingReadingState();
    try {const saved=await history.perform(kind,id);if(!this.stopped&&saved.campaign.id===this.snapshot?.campaign.id){this.accept(saved);this.message=kind==='undo'?'Acción deshecha.':'Acción rehecha.';}}
    catch(error){this.message=error instanceof Error?error.message:String(error);}
    finally {this.busy=false;if(!this.stopped)this.renderPreservingReadingState();}
  }

  private async rollInitiative():Promise<void>{
    const workspace=this.options.workspace,id=this.selectedCharacterId,campaignId=this.snapshot?.campaign.id;
    if(!workspace||!id||this.busy||this.stopped)return;
    if(this.equipmentResolutions.size){this.message='Terminá primero el uso pendiente del objeto.';this.renderPreservingReadingState();return;}
    this.busy=true;this.message='';this.renderPreservingReadingState();
    try{
      const result=await workspace.perform({characterId:id,tab:'summary',mode:'play',purpose:'initiative-roll',title:'',manual:this.manualModes.get(id)??null,armed:this.armed.has(id)},{kind:'initiative'});
      await this.adoptWorkspaceResult(result);
      if(!this.stopped&&result.campaignId===campaignId&&this.snapshot?.campaign.id===campaignId&&result.characterId===id){
        if(result.manual)this.manualModes.set(id,result.manual);else this.manualModes.delete(id);
        if(result.armed)this.armed.add(id);else this.armed.delete(id);
        this.message=result.message;
      }
    }catch(error){if(!this.stopped)this.message=error instanceof Error?error.message:String(error);}
    finally{this.busy=false;if(!this.stopped){this.renderPreservingReadingState();if(this.selectedCharacterId===id)this.focusPlay('roll:initiative',true);}}
  }

  private async playAction(action:string,amount?:number,color?:string):Promise<void> {
    const adapter=this.options.play,base=this.snapshot,id=this.selectedCharacterId,c=id?base?.campaign.characters[id]:null;
    if(!adapter||!base||!id||!c||this.busy||this.stopped)return;
    if(c.combat.hitPoints.current<=0&&!['heal','death:success','death:failure','death:reset'].includes(action)){this.message='Con 0 PG solo se permiten salvaciones de muerte y curación.';this.render();return;}
    if(action==='roll:initiative'){await this.rollInitiative();return;}
    const [kind,key]=action.split(':');
    if(kind==='mode'||kind==='lock') {
      if(key!=='advantage'&&key!=='disadvantage')return;
      const current=this.manualModes.get(id)??null,next=kind==='mode'?toggleManualRollMode(current,key):toggleManualRollModeLock(current,key);
      if(next)this.manualModes.set(id,next);else this.manualModes.delete(id);
      this.render();this.focusPlay(action);return;
    }
    if(action==='inspiration'&&c.combat.inspiration&&!this.armed.has(id)){this.armed.add(id);this.render();this.focusPlay(action);return;}
    this.busy=true;this.message='';this.renderPreservingReadingState();
    const adopt=(snapshot:CampaignSnapshot)=>{if(!this.stopped&&this.snapshot?.campaign.id===base.campaign.id){++this.loadSequence;if(this.snapshot.campaign.revision<=snapshot.campaign.revision)this.accept(snapshot);}};
    const resource=async(value:CharacterResourceAction)=>{const result=await adapter.application.applyCharacterResource({characterId:id,expectedCharacterRevision:c.revision,expectedCampaignChecksum:base.checksum,action:value});adopt(result.snapshot);};
    try {
      if(action==='inspiration'){await resource({kind:'toggle-inspiration'});this.armed.delete(id);}
      else if(action==='heal'){if(!Number.isSafeInteger(amount)||amount!<1)throw new Error('Ingresá una cantidad entera positiva.');await resource({kind:'heal',amount:amount!});}
      else if(kind==='condition'){
        const active=c.combat.conditions.find(condition=>condition.key===key),choice=conditionChoices.find(condition=>condition.key===key);
        if(active)await resource({kind:'remove-condition',conditionId:active.id});
        else if(choice)await resource({kind:'add-condition',key:choice.key,label:choice.label,level:null});
        else throw new Error('Condición desconocida.');
      }
      else if(kind==='death'){
        if(c.combat.hitPoints.current>0)throw new Error('Las salvaciones de muerte solo se gestionan con 0 PG.');
        if(key==='reset')await resource({kind:'set-death-saves',successes:0,failures:0});
        else if(key==='success'||key==='failure')await resource({kind:'record-death-save',outcome:key});
      }
      else if(action==='color'){
        if(!color||!/^#[0-9a-f]{6}$/i.test(color))throw new Error('Elegí un color válido.');
        adopt(await adapter.application.editCharacter({characterId:id,expectedCharacterRevision:c.revision,expectedCampaignChecksum:base.checksum,patch:{color}}));
      }
      else if(action==='experience'){
        if(!Number.isSafeInteger(amount)||amount!<1||!Number.isSafeInteger(c.identity.experience+amount!))throw new Error('Ingresá una cantidad entera positiva de experiencia.');
        adopt(await adapter.application.editCharacter({characterId:id,expectedCharacterRevision:c.revision,expectedCampaignChecksum:base.checksum,patch:{identity:{experience:c.identity.experience+amount!}}}));
      }
      else if(action==='level-up'){
        const xp=experienceProgress(c.identity.level,c.identity.experience);
        if(!c.builder||xp.next===null||xp.current<xp.next)throw new Error('Todavía no está disponible la subida guiada.');
        const {openCharacterBuilder}=await import('../character-builder');
        await openCharacterBuilder({campaignId:base.campaign.id,character:c,diceRoller:adapter.diceRoller,onCreate:async()=>{throw new Error('Este asistente solo permite subir de nivel.');},onAdvance:async choice=>{
          if(this.stopped||this.snapshot?.campaign.id!==base.campaign.id)throw new Error('La vista o campaña cambió. Volvé a abrir el asistente.');
          const updated=await adapter.application.advanceGuidedCharacter({characterId:id,choice,expectedCharacterRevision:c.revision,expectedCampaignChecksum:base.checksum,expectedCampaignId:base.campaign.id});adopt(updated);
        }});
      }
      else if(kind==='roll'){
        const [check,checkKey]=key?.split('/')??[],stats=projectCharacterStatistics(c);
        let modifier:number,label:string,mode:'normal'|'advantage'|'disadvantage';
        if(check==='skill'&&checkKey&&checkKey in SKILL_DEFINITIONS){const k=checkKey as SkillKey,definition=SKILL_DEFINITIONS[k];modifier=stats.skills[k];label=definition.label;mode=projectAdjustedRollMode(c,'skills',[k,definition.label],c.checks.skills[k].rollMode);}
        else if((check==='ability'||check==='save')&&checkKey&&checkKey in SAVE_DEFINITIONS){const k=checkKey as SaveKey;modifier=check==='save'?stats.savingThrows[k]:projectAbilityCheckModifier(c,k);label=(check==='save'?'Salvación de ':'')+SAVE_DEFINITIONS[k].label;mode=projectAdjustedRollMode(c,check==='save'?'saves':'skills',[k,k.slice(0,3)],check==='save'?c.checks.savingThrows[k].rollMode:'normal');}
        else throw new Error('Tirada desconocida.');
        const inspired=c.combat.inspiration&&this.armed.has(id),manual=this.manualModes.get(id)??null;
        const conditions=new Set(c.combat.conditions.map(value=>value.key));
        const expression=applyCheckConditionDice(`1d20${modifier>=0?'+':''}${modifier}`,conditions);
        await adapter.diceRoller.roll({name:label,characterId:id,expressions:[expression],mode:combineRollModes(mode,manual?.mode??'normal',inspired?'advantage':'normal')});
        const next=consumeManualRollMode(manual);if(next)this.manualModes.set(id,next);else this.manualModes.delete(id);
        if(inspired){this.armed.delete(id);await resource({kind:'toggle-inspiration'});}
      }
    } catch(error){try{await this.reload();}catch{/* Keep the last snapshot if refreshing also fails. */}this.message=error instanceof Error?error.message:String(error);}
    finally{this.busy=false;if(!this.stopped){this.renderPreservingReadingState();if(this.selectedCharacterId===id){if(action==='color')this.focusAfterOperation(this.root.querySelector<HTMLElement>('.ns-person-menu summary'));else this.focusPlay(action,true);}}}
  }

  private async reload(): Promise<void> {
    const sequence = ++this.loadSequence;
    const snapshot = await this.options.loadCampaign();
    if (!this.stopped && sequence === this.loadSequence) this.accept(snapshot);
  }

  private async adoptWorkspaceResult(result:NextWorkspaceResult|null):Promise<void> {
    const saved=result?.snapshot;
    if(!saved || saved.campaign.id!==result.campaignId){await this.reload();return;}
    if(this.stopped||this.snapshot?.campaign.id!==saved.campaign.id)return;
    ++this.loadSequence;
    if(saved.campaign.revision>=this.snapshot.campaign.revision)this.accept(saved);
  }

  private accept(snapshot: CampaignSnapshot | null): void {
    this.options.history?.observe(snapshot);
    this.loading=false;
    if(this.snapshot?.campaign.id!==snapshot?.campaign.id){this.armed.clear();this.manualModes.clear();this.actionResolutions.clear();this.spellResolutions.clear();this.resolutionUpdates.clear();this.equipmentResolutions.clear();this.equipmentUpdates.clear();this.spellChoices.clear();}
    for(const id of this.armed)if(!snapshot?.campaign.characters[id]?.combat.inspiration)this.armed.delete(id);
    if (this.filterCampaign !== (snapshot?.campaign.id ?? null)) {
      this.saveFilters();
      this.filterCampaign = snapshot?.campaign.id ?? null;
      this.actionFilters = restoreListPreferences(this.preferences, this.filterKey('actions'), defaultActionFilters());
      this.spellFilters = restoreListPreferences(this.preferences, this.filterKey('spells'), defaultSpellFilters());
      this.equipmentFilters = restoreListPreferences(this.preferences, this.filterKey('equipment'), defaultEquipmentFilters());
      this.traitFilters=restoreListPreferences(this.preferences,this.filterKey('traits'),defaultTraitFilters());
    }
    this.snapshot = snapshot;
    this.message = "";
    if (!this.selectedEncounterId || !snapshot?.campaign.encounters[this.selectedEncounterId]) {
      this.selectedEncounterId = Object.keys(snapshot?.campaign.encounters ?? {})[0] ?? null;
    }
    const characters = this.characters();
    if (!characters.some(character => character.id === this.selectedCharacterId)) {
      const remembered = snapshot ? this.preferences.lastCharacterId(snapshot.campaign.id) : null;
      this.selectedCharacterId = characters.find(character => character.id === remembered)?.id ?? characters[0]?.id ?? null;
    }
    this.renderPreservingReadingState();
  }

  private filterKey(scope: string): string { return `next:lists:${this.options.role}:${this.filterCampaign ?? 'none'}:${scope}`; }
  private readonly listCards = Object.assign(new Map<string,string>(), {nodes:new Map<string,HTMLElement>(), reuseNodes:false});
  private displayedCharacter: {source:CharacterV2; catalog:readonly SpellDefinition[]; value:CharacterV2} | null = null;
  private filterSaveTimer: ReturnType<typeof setTimeout> | undefined;
  private readonly boundSpellCards = new WeakSet<HTMLElement>();
  private scheduleFilterSave():void {
    clearTimeout(this.filterSaveTimer);
    this.filterSaveTimer=setTimeout(()=>{this.filterSaveTimer=undefined;this.saveFilters();},300);
  }
  private saveFilters(): void {
    clearTimeout(this.filterSaveTimer);this.filterSaveTimer=undefined;
    if (!this.filterCampaign) return;
    for (const scope of ['actions', 'spells', 'equipment','traits']) rememberListPreferences(this.preferences, this.filterKey(scope), this.listFilters(scope)!);
  }

  private renderPreservingReadingState(reuseListCards = false): void {
    const started=reuseListCards?performance.now():0;
    const itemFields=reuseListCards?[]:[...this.root.querySelectorAll<HTMLInputElement|HTMLSelectElement>('[data-item-field]')].map(field=>({item:field.closest<HTMLElement>('[data-next-item-context]')?.dataset.nextItemContext,feature:field.closest<HTMLElement>('[data-next-feature-context]')?.dataset.nextFeatureContext,key:field.dataset.itemField,value:field.value,checked:(field as HTMLInputElement).checked}));
    const weaponFields = reuseListCards?[]:[...this.root.querySelectorAll<HTMLInputElement|HTMLSelectElement>('[data-next-weapon-action]')].map(field => ({id: field.dataset.nextWeaponAction, phase: field.hasAttribute('data-next-phase-blade'), value: field.value, checked: (field as HTMLInputElement).checked}));
    const filterScroll = new Map([...this.root.querySelectorAll<HTMLElement>('.nf-editor:not([hidden])')].map(editor=>[editor.id,editor.scrollTop]));
    // Preserve expanded descriptions and reading position during live updates.
    const expanded = new Set([...this.root.querySelectorAll<HTMLDetailsElement>("details[data-next-detail][open]")].map(node => node.dataset.nextDetail));
    const scroll = this.root.ownerDocument.scrollingElement?.scrollTop ?? 0;
    const surface=this.root.getRootNode() as Document|ShadowRoot;
    const focused = this.root.contains(surface.activeElement)
      ? surface.activeElement as HTMLElement : null;
    const focusSection = focused?.dataset.nextSection;
    const focusCharacter = focused?.id === "character-title-select";
    const focusEncounter = focused?.hasAttribute("data-next-encounter");
    const focusDetail = focused?.closest<HTMLDetailsElement>("details[data-next-detail]")?.dataset.nextDetail;
    const focusStatistic = focused?.dataset.nextFocus;
    const textSelection=focused instanceof HTMLInputElement&&['text','search'].includes(focused.type)?[focused.selectionStart,focused.selectionEnd,focused.selectionDirection??'none']as const:null;
    const focusConditions = focused?.hasAttribute("data-next-conditions");
    const focusActionQuery = focused?.hasAttribute('data-next-action-query');
    const focusSpellQuery = focused?.hasAttribute('data-next-spell-query');
    const focusEquipmentQuery = focused?.hasAttribute('data-next-equipment-query');
    const focusCharacterSection=focused?.dataset.nextCharacterSection;
    const beforeRender=reuseListCards?performance.now():0;
    this.render(reuseListCards);
    const afterRender=reuseListCards?performance.now():0;
    for(const saved of itemFields){const field=[...this.root.querySelectorAll<HTMLInputElement|HTMLSelectElement>('[data-item-field]')].find(field=>field.dataset.itemField===saved.key&&field.closest<HTMLElement>('[data-next-item-context]')?.dataset.nextItemContext===saved.item&&field.closest<HTMLElement>('[data-next-feature-context]')?.dataset.nextFeatureContext===saved.feature);if(field){field.value=saved.value;if(field instanceof HTMLInputElement)field.checked=saved.checked;}}
    for (const saved of weaponFields) {
      const field = [...this.root.querySelectorAll<HTMLInputElement|HTMLSelectElement>('[data-next-weapon-action]')].find(field => field.dataset.nextWeaponAction === saved.id && field.hasAttribute('data-next-phase-blade') === saved.phase);
      if (field) { field.value = saved.value; if (saved.phase) (field as HTMLInputElement).checked = saved.checked; }
    }
    for(const editor of this.root.querySelectorAll<HTMLElement>('.nf-editor:not([hidden])'))editor.scrollTop=filterScroll.get(editor.id)??0;
    for (const node of this.root.querySelectorAll<HTMLDetailsElement>("details[data-next-detail]")) if (!reuseListCards || !node.closest('[data-next-list-card]')) node.open = expanded.has(node.dataset.nextDetail);
    if (focusSection) this.root.querySelector<HTMLButtonElement>(`[data-next-section="${focusSection}"]`)?.focus({ preventScroll: true });
    if (focusCharacter) this.root.querySelector<HTMLSelectElement>("#character-title-select")?.focus({ preventScroll: true });
    if (focusEncounter) this.root.querySelector<HTMLSelectElement>("[data-next-encounter]")?.focus({ preventScroll: true });
    if (focusDetail) [...this.root.querySelectorAll<HTMLDetailsElement>("details[data-next-detail]")].find(node => node.dataset.nextDetail === focusDetail)?.querySelector("summary")?.focus({ preventScroll: true });
    if (focusStatistic) {const target=[...this.root.querySelectorAll<HTMLElement>("[data-next-focus]")].find(node => node.dataset.nextFocus === focusStatistic);target?.focus({ preventScroll: true });if(target instanceof HTMLInputElement&&textSelection)target.setSelectionRange(...textSelection);}
    if (focusConditions) this.root.querySelector<HTMLButtonElement>("[data-next-conditions]")?.focus({ preventScroll: true });
    for(const [restore,selector] of [[focusActionQuery,'[data-next-action-query]'],[focusSpellQuery,'[data-next-spell-query]'],[focusEquipmentQuery,'[data-next-equipment-query]']] as const)if(restore){
      const input=this.root.querySelector<HTMLInputElement>(selector);
      if(input&&surface.activeElement!==input)input.focus({preventScroll:true});
      if(input&&textSelection)input.setSelectionRange(...textSelection);
    }
    if (focusCharacterSection) this.root.querySelector<HTMLButtonElement>(`[data-next-character-section="${focusCharacterSection}"]`)?.focus({preventScroll:true});
    if (this.root.ownerDocument.scrollingElement) this.root.ownerDocument.scrollingElement.scrollTop = scroll;
    if(reuseListCards){const end=performance.now();recordNextFilterTiming(this.root,started,{scope:(this.options.role==='gm'?this.characterSection:this.section),captureMs:beforeRender-started,renderMs:afterRender-beforeRender,restoreMs:end-afterRender,totalMs:end-started});}
  }

  private characters(): CharacterV2[] {
    return Object.values(this.snapshot?.campaign.characters ?? {}).filter(character => this.options.role === "gm" || this.options.allowArchivedCharacters || !character.archived)
      .sort((left, right) => left.name.localeCompare(right.name, "es"));
  }

  private sections(): readonly (readonly [string, string])[] {
    return this.options.role === "gm"
      ? [["combat", "Combate"], ["monsters", "Monstruos"], ["characters", "Personajes"], ["content", "Contenido"], ["notes", "Notas"], ...(this.options.mountOracle?[["oracle","Oráculo"] as const]:[])]
      : this.options.workspace?[["sheet","Ficha"],["actions","Acciones"],["spells","Conjuros"],["equipment","Equipo"],["notes","Notas"],["more","Más"]]:[["sheet", "Ficha"], ["turn", "Turno"], ["equipment", "Equipo"], ["notes", "Notas"], ["more", "Más"]];
  }

  private setMoreOpen(open:boolean):void {
    this.moreOpen=open;
    this.root.querySelectorAll<HTMLElement>('[data-next-secondary]').forEach(node=>{node.hidden=!open;});
    this.root.querySelectorAll<HTMLElement>('[data-next-more]').forEach(node=>node.setAttribute('aria-expanded',String(open)));
  }

  private navigation(entries:readonly (readonly [string,string])[],characterNav:boolean,character?:CharacterV2):string {
    const expandable=!!this.options.workspace&&(characterNav||this.options.role==='player');
    const selected=characterNav?this.characterSection:this.section;
    const secondary=characterSections.some(([id])=>id===selected);
    const attr=characterNav?'data-next-character-section':'data-next-section';
    return `<nav class="${characterNav?'ns-character-sections':''}" aria-label="${characterNav?'Secciones del personaje':'Secciones de la nueva interfaz'}">${entries.map(([id,label])=>`<button type="button" ${attr}="${id}" ${id==='more'&&expandable?`data-next-more aria-expanded="${this.moreOpen}" aria-controls="next-secondary-sections"`:''} aria-pressed="${id===selected||(id==='more'&&expandable&&secondary)}">${id==='oracle'?nextIcon('sparkles'):''}${label}</button>`).join('')}${expandable?`<div id="next-secondary-sections" data-next-secondary ${this.moreOpen?'':'hidden'}>${character?characterSections.filter(([id])=>id!=='oracle'||this.options.role==='player'&&!!this.options.mountOracle).map(([id,label,icon])=>workspaceControl(character,{...this.interaction(),busy:false},id,label,icon,['traits','progression','pets','oracle'].includes(id)).replace('class="ns-operation"','').replace('data-next-workspace=',`data-next-page="${id}" aria-pressed="${id===selected}" data-next-workspace=`)).join(''):''}</div>`:''}</nav>`;
  }

  private async mountCharacterSection(host:HTMLElement,character:CharacterV2,campaignId:string):Promise<void>{
    const code=this.options.role==='gm'?this.characterSection:this.section;
    const tabs:Record<string,CharacterSheetTab>={'edit-notes':'notes',extras:'extras',interactions:'interactions',edit:'summary',lore:'lore'};
    const tab=tabs[code];if(!tab||!this.options.workspace?.mountSection)return;
    try{await this.options.workspace.mountSection(host,{campaignId,...(this.snapshot?{snapshot:this.snapshot}:{}),characterId:character.id,tab,purpose:code,title:characterSections.find(([id])=>id===code)?.[1]??code,mode:code==='edit'||code==='edit-notes'?'edit':'play'});}
    catch(error){if(!this.stopped&&host.isConnected){host.textContent='No se pudo abrir la sección: '+(error instanceof Error?error.message:String(error));const retry=document.createElement('button');retry.type='button';retry.textContent='Reintentar';retry.onclick=()=>{void this.mountCharacterSection(host,character,campaignId);};host.append(retry);}}
  }

  private detail(id: string, title: string, description: string, meta = ""): string {
    return `<details data-next-detail="${escape(id)}"><summary>${escape(title)}</summary>${meta ? `<p class="next-meta">${escape(meta)}</p>` : ""}<p class="next-description">${escape(description || "Sin descripción.")}</p></details>`;
  }

  private characterContent(character: CharacterV2): string {
    const section=this.options.role==='gm'&&this.section==='characters'?this.characterSection:this.section;
    if(section==='oracle'&&this.options.role==='player'&&this.options.mountOracle)return '<div data-next-oracle-host></div>';
    if(section==='pets')return '<div data-next-pets></div>';
    if(section==='traits')return characterTraits(character,this.traitFilters,this.interaction());
    if(section==='progression')return this.progression.render(character,this.interaction());
    const page=characterSections.find(([id])=>id===section);
    if(page&&this.options.workspace)return `<div data-next-section-host aria-label="${escape(page[1])}"><p role="status">Cargando sección…</p></div>`;
    if(section==='actions')return characterActions(character,this.actionFilters,this.interaction(),this.listCards);
    if(section==='spells')return characterSpells(character,this.spellFilters,this.interaction(),this.listCards);
    if (section === "equipment") return characterEquipment(character,this.equipmentFilters,this.interaction(),this.listCards);
    if (section === "sheet" || section === "characters") {
      return characterSheetContent(character, this.expandedConditions.has(character.id),this.interaction());
    }
    if(section==='more')return `<h2>Notas del personaje</h2>${character.notes.flatMap(group=>group.notes).map(note=>this.detail(note.id,note.title,note.content)).join('')||'<p>Sin notas registradas.</p>'}`;
    return `${characterActions(character, this.actionFilters,this.interaction())}${characterSpells(character,this.spellFilters,this.interaction(),this.listCards)}`;
  }

  private gmContent(): string {
    if(this.section==='oracle'&&this.options.mountOracle)return '<div data-next-oracle-host></div>';
    if(this.section==='content'&&this.options.workspace?.mountCombat)return '<div data-next-combat><p role="status">Cargando contenido de campaña…</p></div>';
    if(this.section==='monsters'&&this.options.workspace?.mountCombat)return '<div data-next-combat><p role="status">Cargando monstruos…</p></div>';
    if(this.section==='monsters')return '<h2>Monstruos</h2><p>El catálogo requiere los controles de campaña del GM.</p>';
    if(this.section==='combat'&&this.options.workspace?.mountCombat)return '<div data-next-combat><p role="status">Cargando combate de TaleSpire…</p></div>';
    if(this.options.workspace&&this.section==='content')return `<h2>Contenido de campaña</h2><button type="button" class="ns-operation" data-next-workspace="gm" ${this.busy?'disabled':''}>Abrir controles de campaña</button>`;
    if (this.section === "content") return "<h2>Contenido de campaña</h2><p>La consulta y edición de monstruos, objetos, conjuros y comerciantes continúa en la interfaz actual.</p>";
    const encounters = Object.values(this.snapshot?.campaign.encounters ?? {});
    const encounter = encounters.find(entry => entry.id === this.selectedEncounterId);
    return `<h2>${this.options.workspace?'Combate':'Combate guardado'}</h2>${this.options.workspace?`<button type="button" class="ns-operation" data-next-workspace="gm" ${this.busy?'disabled':''}>Gestionar combate y cola de iniciativa</button>`:'<p class="next-meta">Esta vista consulta el estado guardado. No controla ni sincroniza la cola nativa de TaleSpire.</p>'}
      ${encounters.length > 1 ? `<label>Encuentro consultado<select data-next-encounter>${encounters.map(entry => `<option value="${escape(entry.id)}" ${entry.id === this.selectedEncounterId ? "selected" : ""}>${escape(entry.name)}</option>`).join("")}</select></label>` : ""}
      ${encounter ? `<section class="next-encounter"><div class="next-section-heading"><h3>${escape(encounter.name)}</h3><span class="next-meta">${encounter.combatants.length} combatientes</span></div>
      <ol class="next-combat-list">${[...encounter.combatants].sort((a, b) => a.order - b.order).map(combatant => `<li class="${combatant.id === encounter.activeCombatantId ? "next-current-combatant" : ""}">
        <div class="next-combatant-identity"><strong>${escape(combatant.name)}</strong>${combatant.id === encounter.activeCombatantId ? '<span class="next-turn-label">Turno guardado</span>' : ""}</div>
        <dl class="next-combatant-stats"><div><dt>PG</dt><dd>${combatant.hitPoints.current}<span> / ${combatant.hitPoints.maximum}</span>${combatant.hitPoints.temporary ? `<small>+${combatant.hitPoints.temporary} temporales</small>` : ""}</dd></div><div><dt>CA</dt><dd>${combatant.armorClass ?? "—"}</dd></div></dl>
      </li>`).join("")}</ol>${encounter.combatants.length ? "" : "<p>Este encuentro no tiene combatientes.</p>"}</section>` : "<p>No hay encuentros guardados.</p>"}`;
  }

  private render(reuseListCards = false): void {
    if(reuseListCards){this.scheduleFilterSave();if(this.renderFilteredList())return;}
    this.listCards.reuseNodes = reuseListCards;
    if (!reuseListCards) { this.listCards.clear(); this.listCards.nodes.clear(); }
    else for (const card of this.root.querySelectorAll<HTMLElement>('article[data-next-list-card]')) this.listCards.nodes.set(card.dataset.nextListCard!,card);
    this.options.workspace?.detachCombat?.();
    this.options.workspace?.detachSection?.();
    for(const panel of this.petPanels.values())panel.beforeParentRender();
    this.playerNotes.beforeParentRender();
    const inline = this.root.querySelector<HTMLDialogElement>('[data-next-inline-workspace]');
    const inlineCode = inline?.dataset.nextWorkspaceCode ?? inline?.parentElement?.querySelector<HTMLElement>('[data-next-workspace]')?.dataset.nextWorkspace;
    const active=this.activeElement();
    const inlineFocus=inline?.contains(this.root.ownerDocument.activeElement)?active as HTMLElement|null:null;
    inline?.remove();
    this.tooltips?.hide();
    const characters = this.characters();
    const storedCharacter = characters.find(entry => entry.id === this.selectedCharacterId);
    if (!reuseListCards) this.displayedCharacter=null;
    if (storedCharacter && (!this.displayedCharacter || this.displayedCharacter.source!==storedCharacter || this.displayedCharacter.catalog!==this.spellCatalog)) {
      this.displayedCharacter={source:storedCharacter,catalog:this.spellCatalog,value:playCharacter(storedCharacter,this.spellCatalog)};
    }
    const character=storedCharacter?this.displayedCharacter!.value:undefined;
    const showCharacter = this.options.role === "player" || this.section === "characters";
    const theme = this.root.ownerDocument.documentElement.dataset.v2Theme === "light" ? "light" : "dark";
    this.root.innerHTML = `<section class="next-interface" aria-busy="${this.busy}" style="${character ? uiAccentStyle(character.color, theme) : ""}">
      ${this.options.workspace?'':`<p class="next-preview-notice">${this.options.play?'Nueva · piloto de Ficha. Equipo, acciones y edición general continúan en Actual.':'Vista previa de consulta · Volvé a Actual para jugar o editar.'}</p>`}
      ${this.options.role==='gm'?this.navigation(this.sections(),false,character):''}
      ${showCharacter?`<header><h1 class="ns-sr-only">${this.options.role === "gm" ? "Control GM" : "Ficha de personaje"}</h1>${character ? characterIdentityHeader(character, characters,this.interaction()) : ""}</header>`:'<h1 class="ns-sr-only">Control GM</h1>'}
      ${showCharacter&&character&&this.options.history?`<div class="ns-session-history" data-next-history>${this.historyControls()}</div>`:''}
      ${this.options.role==='player'?this.navigation(this.sections(),false,character):''}
      ${this.busy&&!this.workspaceOpen?'<p class="next-meta" role="status">Procesando el cambio… Podés seguir consultando la ficha.</p>':''}
      ${this.contentError?`<p role="status">${escape(this.contentError)}</p>`:""}${this.message ? `<p role="status">${escape(this.message)}</p>` : ""}
      ${this.options.workspace&&this.options.role==='gm'&&this.section==='characters'?this.navigation([['sheet','Ficha'],['actions','Acciones'],['spells','Conjuros'],['equipment','Equipo'],['more','Más']],true,character):''}
      <section class="next-content" aria-label="${this.options.workspace?'Contenido de campaña':'Contenido de consulta'}">${this.loading?'<p role="status">Cargando campaña…</p>':!this.snapshot ? this.options.workspace?'<h2>No hay campaña cargada</h2><button type="button" data-next-workspace="create">Crear campaña o personaje</button>':"<h2>No hay campaña cargada</h2><p>Volvé a la interfaz actual para crear o seleccionar una campaña.</p>" : this.section==='notes' ? '<div data-player-notes></div>' : showCharacter ? character ? this.characterContent(character) : this.options.workspace?'<h2>No hay personajes disponibles</h2><button type="button" data-next-workspace="create">Crear personaje</button>':"<h2>No hay personajes disponibles</h2><p>La creación de personajes sigue en la interfaz actual.</p>" : this.gmContent()}</section>
    </section>`;
    for (const placeholder of this.root.querySelectorAll<HTMLTemplateElement>('template[data-next-list-card]')) {
      const card=this.listCards.nodes.get(placeholder.dataset.nextListCard!);
      if (card) placeholder.replaceWith(card);
    }
    if (inline) {
      const anchor = [...this.root.querySelectorAll<HTMLElement>('[data-next-workspace]')].find(button => button.dataset.nextWorkspace === inlineCode)?.closest('.na-card,.ns-resource');
      (anchor ?? this.root.querySelector('.next-content'))?.append(inline);
      inlineFocus?.focus({preventScroll:true});
    }
    syncListFilterCheckboxes(this.root);
    this.options.mountOracle?.(this.root.querySelector<HTMLElement>('[data-next-oracle-host]'));
    const sectionHost=this.root.querySelector<HTMLElement>('[data-next-section-host]');
    if(sectionHost&&character&&this.snapshot)void this.mountCharacterSection(sectionHost,character,this.snapshot.campaign.id);
    const combatHost=this.root.querySelector<HTMLElement>('[data-next-combat]');if(combatHost)this.mountCombat(combatHost);
    this.progression.bind(this.root);
    const petsHost=this.root.querySelector<HTMLElement>('[data-next-pets]');
    if(petsHost&&character&&this.snapshot&&this.options.pets){const key=this.snapshot.campaign.id+':'+character.id;let panel=this.petPanels.get(key);if(!panel){panel=new NextPetsPanel(this.options.pets.application,this.options.pets.runtime,character.id,snapshot=>{if(!this.stopped&&snapshot.campaign.id===this.snapshot?.campaign.id&&snapshot.campaign.revision>=this.snapshot.campaign.revision)this.accept(snapshot);});this.petPanels.set(key,panel);}panel.mount(petsHost,this.snapshot);}
    const summaryTraits=this.root.querySelector<HTMLDetailsElement>('[data-next-summary-traits]');
    if(summaryTraits&&character){const key=`next:summary-traits:${this.options.role}:${this.snapshot?.campaign.id}:${character.id}`;summaryTraits.open=this.preferences.get(key)==='open';summaryTraits.addEventListener('toggle',()=>{if(summaryTraits.isConnected)this.preferences.set(key,summaryTraits.open?'open':'closed');});}
    this.bindSpellCards(this.root,character);
    const notesHost=this.root.querySelector<HTMLElement>('[data-player-notes]');if(notesHost)this.playerNotes.mount(notesHost);
    this.tooltips?.afterRender();
    for(const details of this.root.querySelectorAll<HTMLDetailsElement>('.ns-level-details'))details.addEventListener('toggle',()=>{if(details.isConnected&&details.open)this.tooltips?.hide();});
    this.relayout();
  }

  /** Filtering changes only its list region: keep the header, navigation and game hosts intact. */
  private renderFilteredList():boolean {
    const section=this.options.role==='gm'&&this.section==='characters'?this.characterSection:this.section;
    const selector=section==='spells'?'.nc-spells':section==='equipment'?'.ne-equipment':section==='actions'?'.na-actions':section==='traits'?'.nt-traits':null;
    const current=selector?this.root.querySelector<HTMLElement>('.next-content '+selector):null;
    const character=this.displayedCharacter?.value;
    if(!current||!selector||!character)return false;
    this.listCards.reuseNodes=true;
    for(const card of current.querySelectorAll<HTMLElement>('article[data-next-list-card]'))this.listCards.nodes.set(card.dataset.nextListCard!,card);
    const template=document.createElement('template');template.innerHTML=this.characterContent(character);
    const replacement=template.content.querySelector<HTMLElement>(selector);
    const list=replacement?.querySelector<HTMLElement>(':scope>.na-list'),oldList=current.querySelector(':scope>.na-list');
    if(!replacement||!list||!oldList)return false;
    // A card can disappear from the results while its editor remains open.
    // Dock the same editor outside the cards, preserving its draft and search.
    const inline=oldList.querySelector<HTMLDialogElement>('[data-next-inline-workspace]');
    if(inline)this.root.querySelector('.next-content')?.append(inline);
    this.tooltips?.hide();
    for(const part of ['.nf-tools','.nf-panel']){
      const next=replacement.querySelector(part),previous=current.querySelector(part);
      if(next&&previous)previous.replaceWith(next);
    }
    const query=current.querySelector<HTMLInputElement>('input[type="search"]');
    const filters=this.listFilters(section!);if(query&&filters&&query.value!==filters.query)query.value=filters.query;
    for(const placeholder of list.querySelectorAll<HTMLTemplateElement>('template[data-next-list-card]')){
      const card=this.listCards.nodes.get(placeholder.dataset.nextListCard!);if(card)placeholder.replaceWith(card);
    }
    oldList.replaceWith(list);
    this.bindSpellCards(list,character);
    syncListFilterCheckboxes(current);positionListFilterEditors(current);
    return true;
  }

  private bindSpellCards(root:ParentNode,character:CharacterV2|undefined):void {
    for (const card of root.querySelectorAll<HTMLElement>('[data-next-spell-card]')) {
      if(this.boundSpellCards.has(card))continue;
      this.boundSpellCards.add(card);
      const choices = this.spellChoices.get(this.selectedCharacterId + ':' + card.dataset.nextSpellCard);
      if (choices) applySpellCastFields(card, choices);
      const castLevel=card.querySelector<HTMLSelectElement>('[data-cast-slot-level]');
      if(castLevel)castLevel.title=castLevel.selectedOptions[0]?.title??'Nivel y modo de lanzamiento';
      for (const field of card.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input,select')) {
        const key = [...field.attributes].find(attribute => attribute.name.startsWith('data-'))?.name ?? '';
        field.dataset.nextFocus = `spell:${card.dataset.nextSpellCard}:${key}`;
        field.disabled ||= this.busy || !character || character.combat.hitPoints.current <= 0 || this.spellResolutions.has(this.selectedCharacterId + ':' + card.dataset.nextSpellCard);
      }
    }
  }

  private mountCombat(host:HTMLElement):void{
    const label=this.section==='content'?'contenido':this.section==='monsters'?'monstruos':'combate';
    void this.options.workspace?.mountCombat?.(host,this.section==='content'?'content':this.section==='monsters'?'monsters':'encounter').catch(error=>{
      if(this.stopped||!host.isConnected)return;
      host.innerHTML=`<p role="alert">No se pudo cargar ${label}: ${escape(error instanceof Error?error.message:String(error))}</p><button type="button" data-next-retry-combat>Reintentar ${label}</button>`;
      host.querySelector('button')!.addEventListener('click',()=>this.mountCombat(host));
    });
  }
}
