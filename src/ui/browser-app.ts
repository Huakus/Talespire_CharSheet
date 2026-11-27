import {CampaignPlayerNotesPanel} from './campaign-player-notes';
import { SpellExecutions, ResolutionExecutions, type ResolutionAttempt, type SpellAttempt } from './spell-execution';
import { spellCastPlan } from './spell-cast-plan';
import type { DiceRollResult } from '../application/ports/dice-roller';
import { spellCastControls, applySpellCastFields } from './spell-cast-controls';
import type { NextDirectCommand, NextDirectResult } from './next/next-workspace-contract';
import { spellLaunchState } from './spell-launch-state';
import { renderSaveDifficulty } from './save-difficulty';
import { renderDamageTypes } from './damage-types';
import { experienceProgress, inspiredRollMode, combineRollModes, toggleManualRollMode, toggleManualRollModeLock, consumeManualRollMode, applyCheckConditionDice, type ManualRollModeState, type ManualRollMode } from "./character-play-controls";
export { experienceProgress, inspiredRollMode, combineRollModes, toggleManualRollMode, toggleManualRollModeLock, consumeManualRollMode, type ManualRollModeState } from "./character-play-controls";
import { itemIsIdentified, unidentifiedItemView, unidentifiedItemName } from "../domain/equipment/equipment-identification";
import { bindInventoryDescriptions, renderCollapsibleInventoryDescription, renderInventoryRichText } from "./inventory-description-view";
import { renderMartialPanel,bindMartialPanel } from "./martial-play-panel";
import { confirmAction } from "./confirm-action";
import { renderSorcererPanel,bindSorcererPanel,sorcererSpellExtras,sorcererCastOptions } from "./sorcerer-play-panel";
import { CharacterProgressionPanel } from "./character-progression-panel";
import { renderRangerPanel,bindRangerPanel } from "./ranger-play-panel";
import { renderDruidPanel,bindDruidPanel,druidCastingOptions } from "./druid-play-panel";
import { renderBardPanel,bindBardPanel } from "./bard-play-panel";
import { renderBarbarianPanel,bindBarbarianPanel } from "./barbarian-play-panel";
import { barbarianRaging } from "../domain/character/barbarian-rules";
import { projectActionRollMode } from "../domain/character/character-projection";
import { renderRoguePanel,bindRoguePanel } from "./rogue-play-panel";
import { rogueSkillMinimum } from "../domain/character/rogue-play";
import { renderClericPanel,bindClericPanel } from "./cleric-play-panel";
import { localizedCharacter,localizedManagedSpell,localizedSpellDefinition,playSpellCatalog,resolvePlaySpell } from "./localized-spells";
import { SPELL_ABILITY_LABELS, SPELL_PREPARATION_LABELS, spellPersonalInfo, type SpellPersonalFacet } from "./spell-casting-filters";
import { PHB_SPELLS } from "../domain/character/phb-spells";
import { itemSpellState } from "../domain/character/item-spells";
import { itemSpellOptions } from "./item-spell-options";
import { isOldSpell, resolveLearnedSpell, spellSourceLabel, spellSourceTag } from "../domain/spells/spell-source";
import {
  CampaignApplication,
  type CharacterResourceAction,
} from "../application/campaign/campaign-application";
import {
  CampaignRepositoryConflictError,
  type CampaignSnapshot,
} from "../application/ports/campaign-repository";
import type { CharacterV2 } from "../domain/character/character-v2";
import { renderWarlockPanel,bindWarlockPanel,warlockCastingOptions,warlockSpellExtras } from "./warlock-play-panel";
import { renderWizardPanel, bindWizardPanel, spellReady, spellRitualAvailable, wizardFreeModes, wizardFreeOptions, wizardSpellExtras } from "./wizard-play-panel";
import type { WizardCastOptions } from "../domain/character/wizard-play";
import { createRandomId } from "../shared/id";
import { CharacterRevisionConflictError, editCharacterCore } from "../domain/character/edit-character";
import { canonicalJsonStringify, type JsonValue } from "../shared/json";
import {
  projectActionAttackModifier,
  projectActionDamageBonus,
  projectCharacterStatistics,
  projectInventory,
  projectSpellcasting,
  projectSpellDamageExpression,
  projectAdjustedRollMode,
  projectAbilityCheckModifier,
  projectAbilityMaximum,
} from "../domain/character/character-projection";
import type { CharacterStatisticsProjection, InventoryProjection } from "../domain/character/character-projection";
import {
  SAVE_DEFINITIONS,
  SKILL_DEFINITIONS,
  type CharacterChecks,
  type RollMode,
  type SaveKey,
  type SkillKey,
} from "../domain/character/character-checks";
import { InsufficientHitDiceError } from "../domain/character/character-resources";
import {
  CURRENCY_DENOMINATIONS,
  currencyFromCopper,
  currencyTotalInCopper,
  type CurrencyDenomination,
} from "../domain/character/character-currency";
import type {
  CharacterActionDraft,
  CharacterActionV2,
} from "../domain/character/character-action-model";
import type {
  CharacterInventoryItemDraft,
  CharacterInventoryItemV2,
  InventoryFeature,
} from "../domain/character/character-inventory-model";
import { inventoryItemsCanStack } from "../domain/character/character-inventory";
import type {
  CharacterSpellDraft,
  CharacterSpellV2,
  SpellDefinition,
} from "../domain/character/character-spell-model";
import type {
  CharacterExtraDraft,
  CharacterNoteDraft,
  CharacterTraitDraft,
} from "../domain/character/character-content-model";
import {
  merchantCanBeLooted,
  merchantCanPay,
  merchantBarterTotals,
  inventoryCostInCopper,
  merchantChallengeBreakdown,
  merchantAfterAssaultAttempt,
  merchantAfterIntimidation,
  merchantAfterPersuasion,
  merchantAfterPilferAttempt,
  merchantAfterPlantAttempt,
  merchantAssaultSelectionAllowed,
  merchantChallengeTarget,
  merchantPilferTarget,
  merchantPilferBreakdown,
  merchantFundsAfterTrade,
  merchantSuspicionDifficulty,
  merchantNpcStatistics,
  merchantUnitPriceInCopper,
  normalizeMerchantInteraction,
  type MerchantChallenge,
  type MerchantDifficultyBreakdown,
} from "../domain/commerce/merchant-interaction";
import type { CampaignMerchantTradeCommand } from "../domain/commerce/merchant-trade";
import type { GmShop } from "../domain/gm/gm-global-content";
import type { MonsterDefinition } from "../domain/monsters/monster-catalog";
import {
  equipmentRarityLabel,
  normalizeEquipmentDefinition,
  normalizeEquipmentRarity,
  type EquipmentCatalogDraft,
} from "../domain/equipment/equipment-catalog";
import { SPELL_CLASS_OPTIONS, spellClassLabel, spellClassLabels, spellDamageTypeName } from "../domain/spells/spell-catalog";
import { CampaignStorageCapacityError } from "../infrastructure/persistence/blob-campaign-repository";
import type { CampaignStorageUsage } from "../infrastructure/persistence/blob-campaign-repository";
import type { DiceRoller } from "../application/ports/dice-roller";
import type {
  CharacterSummaryRequest,
  TaleSpireEncounterSyncState,
  TaleSpireInitiativeState,
  TaleSpireTransportDiagnostics,
} from "../infrastructure/talespire/talespire-player-collaboration";
import type { PlayerCustomContent } from "../infrastructure/talespire/custom-content-transfer";
import { bindViewportConstrainedDetails } from "./floating-panel";
import { inventoryCatalogDefinition, renderSharedInventoryCard } from "./inventory-view";
import { inventoryPlayerText, inventorySupplementalText } from "./inventory-description";
import { bindEquipmentToolChecks, renderEquipmentToolCheck } from "./equipment-tool-checks";
import { inventoryEquipmentDefinition, equipmentBearerIssue, equipmentPlainDescription } from "../domain/equipment/equipment-live";
import { equipmentClassResourceIssue } from "../domain/equipment/equipment-class-resources";
import { CORE_RESONANCES, coreFeatureIssue, isLucentCore, lucentCoreState, type CoreResonance } from "../domain/equipment/equipment-lucent-core";
import type { LucentCoreAction } from "../domain/character/character-inventory";
import { DAMAGE_TYPES } from "../domain/equipment/equipment-constants";
import { inventoryHealingExpression } from "../domain/equipment/equipment-healing";
import { equipmentStudyRule, equipmentStudyHours } from "../domain/equipment/equipment-study";
import { hasNativeWeaponEffects, projectWeaponHitDamage, type WeaponHitOutcome } from "../domain/equipment/equipment-weapon-effects";
import { renderConditionalEquipmentChecks } from "./equipment-conditional-checks";
import { equipmentChannelCapability, equipmentChannelChoices } from "../domain/equipment/equipment-channel-divinity";
import { renderEquipmentChannelUse } from "./equipment-channel-divinity";
import { equipmentFlightRule,equipmentFlightState,type EquipmentFlightAction } from "../domain/equipment/equipment-flight";
import { renderEquipmentFlight } from "./equipment-flight";
import {equipmentLastChargeRule}from"../domain/equipment/equipment-last-charge";
import {renderEquipmentLastCharge}from"./equipment-last-charge";
import { equipmentPackContents } from "../domain/equipment/equipment-packs";
import { equipmentConsumableRule, equipmentImprovisedRangedAttack, type EquipmentConsumableAction, type EquipmentEffectAction } from "../domain/equipment/equipment-consumables";
import { renderEquipmentConsumable, renderEquipmentActiveEffects } from "./equipment-consumables";
import { independentEquipmentUses } from "../domain/equipment/equipment-independent-uses";
import { equipmentFoodCapability } from "../domain/equipment/equipment-food";
import { abilityModifier, projectAbilityScore } from "../domain/character/character-projection";
import { projectEquipmentSpellSlots, inventorySlotRecovery, recoverableEquipmentSlotCount } from "../domain/equipment/equipment-spell-slots";
import { equipmentTagLabel, visibleEquipmentTags } from "../domain/equipment/equipment-tags";
import {
  canOpenPersistencePanel,
  openPersistencePanel,
  renderAppConnectionIndicators,
  subscribeAppConnectionStatus,
  getAppConnectionStatuses,
} from "./app-chrome";
import { captureIssueFormState, openIssueReportDialog, renderIssueReportButton } from "./issue-report-dialog";
import { openCharacterBuilder } from "./character-builder";
import type { CampaignIssueReporter, IssueUiContext } from "../infrastructure/remote/supabase-campaign-issue-client";
import type { CampaignLoreReader } from "../application/ports/campaign-lore-reader";
import { CampaignLoreBrowser } from "./campaign-lore-browser";
import { normalizeUiHexColor, UI_ACCENT_PRESETS, uiAccentStyle } from "./design-system/theme";
import { normalizeUiQuantity, renderUiEmptyState } from "./design-system/primitives";
import { browserSymbiotePreferences } from "./symbiote-preferences";
import {
  bindInventoryStructuredEditors,
  inventoryFeatureKindLabel,
  readInventoryFeatures,
  readTopLevelInventoryBonuses,
  renderInventoryBonusEditor,
  renderInventoryFeatureEditor,
  replaceInventoryStructuredEditors,
} from "./inventory-capability-editor";
import { normalizeRollShortcut } from "../domain/dice/dice-expression";

export interface BrowserAppRuntime {
  actionExecutionChanged?: (update: import('./next/next-workspace-contract').NextSpellUpdate) => void;
  spellExecutionChanged?: (update: import('./next/next-workspace-contract').NextSpellUpdate) => void;
  subscribeDiceCancellations?: (listener: (correlationId: string) => void) => () => void;
  listPreferences?: import("./symbiote-preferences").SymbiotePreferences;
  allowArchivedCharacters?: boolean;
  canManageCharacters?: boolean;
  issueReporter?: CampaignIssueReporter;
  storageLabel: string;
  storageEventKey?: string;
  subscribeCampaignChanges?: (listener: (snapshot: CampaignSnapshot) => void) => () => void;
  loadStorageUsage?: () => Promise<CampaignStorageUsage>;
  diceRoller: DiceRoller;
  subscribeDiceResults?: (listener: (result: import("../infrastructure/talespire/talespire-dice-roller").TaleSpireResolvedRoll) => void) => () => void;
  selectMiniature?: () => Promise<NonNullable<CharacterV2["taleSpire"]>>;
  createMiniatureThumbnail?: (link: NonNullable<CharacterV2["taleSpire"]>) => Promise<HTMLElement | null>;
  requestInitiativeList?: () => Promise<void>;
  sendInitiative?: (value: number, characterId?: string, context?: import("../domain/encounter/encounter-protocol").InitiativeDeliveryContext) => Promise<void>;
  subscribeInitiativeDelivery?: (listener: (state: { kind: "success" | "error"; text: string }) => void) => () => void;
  sendCharacterSummary?: (character: CharacterV2) => Promise<void>;
  subscribeInitiative?: (listener: (state: TaleSpireInitiativeState) => void) => () => void;
  runSyncTransportProbe?: (messageCharacters: number) => Promise<void>;
  refreshSyncPeers?: () => Promise<void>;
  subscribeTransportDiagnostics?: (listener: (state: TaleSpireTransportDiagnostics) => void) => () => void;
  subscribeCharacterSummaryRequests?: (listener: (request: CharacterSummaryRequest) => void) => () => void;
  respondToCharacterSummaryRequest?: (character: CharacterV2, request: CharacterSummaryRequest) => Promise<void>;
  subscribeEncounterSync?: (listener: (state: TaleSpireEncounterSyncState) => void) => () => void;
  loadCustomContent?: () => Promise<{ spells: SpellDefinition[]; equipment: EquipmentCatalogDraft[]; monsters: MonsterDefinition[]; shops: GmShop[] }>;
  refreshCustomContent?: () => Promise<{ spells: SpellDefinition[]; equipment: EquipmentCatalogDraft[]; monsters: MonsterDefinition[]; shops: GmShop[] }>;
  subscribeCustomContentChanges?: (listener: () => void) => () => void;
  subscribeCustomContent?: (listener: (content: PlayerCustomContent) => void) => () => void;
  requestCustomContent?: () => Promise<void>;
  saveCustomSpell?: (definition: SpellDefinition) => Promise<void>;
  saveCustomEquipment?: (definition: EquipmentCatalogDraft) => Promise<void>;
  saveShop?: (shop: GmShop, previousKey?: string | null) => Promise<void>;
  saveMonster?: (monster: MonsterDefinition, previousKey?: string | null) => Promise<void>;
  executeMerchantTrade?: (command: CampaignMerchantTradeCommand) => Promise<void>;
  loreReader?: CampaignLoreReader;
  playerNotes?: import('../application/ports/campaign-player-notes').CampaignPlayerNotes;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function spellPreparationBadge(character: CharacterV2, spell: CharacterSpellV2): string {
  const state = spellPersonalInfo(character, spell).preparation;
  const title = state === "unnecessary" ? "No requiere preparación" : spell.prepared ? "Preparado" : "No preparado";
  return `<span class="cantrip-label" data-spell-casting="preparation" title="${title}">${SPELL_PREPARATION_LABELS[state]}</span>`;
}

function spellCastingBadges(character: CharacterV2, spell: CharacterSpellV2): string {
  const casting = spell.casting;
  if (!casting) return "";
  const origin = casting.kind === "item" ? itemSpellState(character,spell).item?.name ?? "Objeto no disponible" : spellPersonalInfo(character, spell).learningLabel;
  const ability = SPELL_ABILITY_LABELS[casting.ability];
  const preparation = spellPreparationBadge(character, spell);
  return `<span class="cantrip-label" data-spell-casting="source" title="Origen de aprendizaje">${escapeHtml(origin)}</span>${preparation}<span class="cantrip-label" data-spell-casting="ability" title="${SAVE_DEFINITIONS[casting.ability].label}">${ability}</span>`;
}

function preference(key: string, fallback: string): string {
  try { return window.localStorage.getItem(`talespire-5e-toolset:v2:${key}`) ?? fallback; }
  catch { return fallback; }
}



function numberInput(name: string, label: string, value: number, min?: number): string {
  const minimum = min === undefined ? "" : ` min="${min}"`;
  return `<label>${label}<input name="${name}" type="number" step="1"${minimum} value="${value}"></label>`;
}

function textInput(name: string, label: string, value: string): string {
  return `<label>${label}<input name="${name}" value="${escapeHtml(value)}"></label>`;
}

function readInteger(data: FormData, key: string): number {
  const value = data.get(key);
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${key}: se requiere un número entero`);
  }
  const parsed = Number(value);
  if (!Number.isInteger(parsed)) {
    throw new Error(`${key}: debe ser un número entero`);
  }
  return parsed;
}

function readText(data: FormData, key: string): string {
  const value = data.get(key);
  if (typeof value !== "string") throw new Error(`${key}: se requiere texto`);
  return value;
}

function formatError(error: unknown): string {
  if (error instanceof CampaignRepositoryConflictError) {
    if (error.conflictPaths.length > 0) {
      return `Otro jugador modificó el mismo dato (${error.conflictPaths.join(", ")}). Se conservó la versión remota; revisá el valor antes de volver a guardar.`;
    }
    return "La campaña cambió desde que abriste el formulario. Se recargó la versión más reciente; revisá tus cambios antes de volver a guardar.";
  }
  if (error instanceof CharacterRevisionConflictError) {
    return "El personaje cambió desde que abriste el formulario. Revisá la versión más reciente antes de volver a guardar.";
  }
  if (error instanceof CampaignStorageCapacityError) {
    const attemptedMb = (error.attemptedBytes / 1_000_000).toFixed(2);
    const maximumMb = (error.maximumBytes / 1_000_000).toFixed(2);
    return `La campaña ocuparía ${attemptedMb} MB y TaleSpire permite ${maximumMb} MB. No se escribió ningún cambio.`;
  }
  if (error instanceof InsufficientHitDiceError) {
    return `No se pueden gastar ${error.requested} dados de golpe; sólo quedan ${error.available}.`;
  }
  return error instanceof Error ? error.message : String(error);
}

const playerConditions = [
  ["blinded", "Cegado"],
  ["charmed", "Hechizado"],
  ["deafened", "Ensordecido"],
  ["frightened", "Asustado"],
  ["grappled", "Agarrado"],
  ["incapacitated", "Incapacitado"],
  ["invisible", "Invisible"],
  ["paralyzed", "Paralizado"],
  ["petrified", "Petrificado"],
  ["poisoned", "Envenenado"],
  ["prone", "Derribado"],
  ["restrained", "Apresado"],
  ["stunned", "Aturdido"],
  ["unconscious", "Inconsciente"],
  ["concentration", "Concentración"],
  ["bless", "Bendición"],
  ["bane", "Perdición"],
  ["guidance", "Guía"],
  ["haste", "Acelerar"],
  ["hex", "Maleficio"],
  ["raging", "Furia"],
] as const;

const ABILITY_ABBREVIATIONS: Record<SaveKey, string> = {
  strength: "FUE",
  dexterity: "DES",
  constitution: "CON",
  intelligence: "INT",
  wisdom: "SAB",
  charisma: "CAR",
};

export type CharacterSheetMode = "play" | "edit";
/** A presentation may reuse the character commands/forms without mounting the classic shell. */
export interface CharacterPanelPresentation {
  render(model: {
    character: CharacterV2 | null;
    tab: CharacterSheetTab;
    mode: CharacterSheetMode;
    purpose: string;
    entityId?: string | undefined;
    tabs: readonly { id: CharacterSheetTab; label: string }[];
    content: string;
    controls: string;
    management: string;
    message: { kind: "success" | "error"; text: string } | null;
  }): string;
  resources(character: CharacterV2, purpose?: string): string;
}
export type CharacterSheetTab =
  | "summary"
  | "actions"
  | "spells"
  | "inventory"
  | "interactions"
  | "traits"
  | "progression"
  | "notes"
  | "extras"
  | "lore"
  | "initiative";

const characterSheetTabs: readonly { id: CharacterSheetTab; label: string; shortLabel: string }[] = [
  { id: "summary", label: "Resumen", shortLabel: "Resumen" },
  { id: "actions", label: "Acciones", shortLabel: "Acciones" },
  { id: "spells", label: "Conjuros", shortLabel: "Conjuros" },
  { id: "inventory", label: "Inventario", shortLabel: "Equipo" },
  { id: "interactions", label: "Comerciantes", shortLabel: "Comercio" },
  { id: "traits", label: "Rasgos", shortLabel: "Rasgos" },
  { id: "progression", label: "Progresión", shortLabel: "Niveles" },
  { id: "notes", label: "Notas", shortLabel: "Notas" },
  { id: "extras", label: "Extras", shortLabel: "Extras" },
  { id: "lore", label: "Campaña", shortLabel: "Lore" },
];

function sheetModePreference(): CharacterSheetMode {
  return preference("sheet-mode", "play") === "edit" ? "edit" : "play";
}

function sheetTabPreference(): CharacterSheetTab {
  const stored = preference("sheet-tab", "summary");
  return characterSheetTabs.some((tab) => tab.id === stored)
    ? stored as CharacterSheetTab
    : "summary";
}

function normalizedSearchText(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase().trim();
}

function catalogTags(value: { catalog?: { tags: string[] } | null } | null | undefined): string[] {
  return [...new Set((value?.catalog?.tags ?? []).map((tag) => tag.trim()).filter((tag) => tag && normalizedSearchText(tag) !== "favorite"))];
}

function uniqueLabels(values: readonly string[]): string[] {
  return [...new Set(values.filter(Boolean))].sort((left, right) => left.localeCompare(right, "es", { numeric: true, sensitivity: "base" }));
}

function compactCastingTime(value: string): string {
  return value
    .replace(/^1 acci[oó]n adicional$/i, "1AA")
    .replace(/^1 acci[oó]n$/i, "1A")
    .replace(/^1 reacci[oó]n$/i, "1R");
}

function spellSchoolTone(value: string): string {
  const school = normalizedSearchText(value);
  if (school.includes("abjur")) return "abjuration";
  if (school.includes("conjur")) return "conjuration";
  if (school.includes("adivin") || school.includes("divin")) return "divination";
  if (school.includes("encant") || school.includes("enchant")) return "enchantment";
  if (school.includes("evoc")) return "evocation";
  if (school.includes("ilus") || school.includes("illus")) return "illusion";
  if (school.includes("nigrom") || school.includes("necrom")) return "necromancy";
  if (school.includes("transmut")) return "transmutation";
  return "neutral";
}

function inventoryCategoryTone(item: Pick<CharacterInventoryItemV2, "category" | "weapon" | "armor" | "consumable">): string {
  const category = normalizedSearchText(item.category);
  if (item.weapon || category.includes("weapon") || category.includes("arma")) return "weapon";
  if (category.includes("shield") || category.includes("escudo")) return "shield";
  if (item.armor || category.includes("armor") || category.includes("armadura")) return "armor";
  if (item.consumable || category.includes("potion") || category.includes("pocion") || category.includes("scroll") || category.includes("pergamino")) return "consumable";
  if (category.includes("tool") || category.includes("herramienta")) return "tool";
  if (category.includes("mount") || category.includes("vehicle") || category.includes("montura") || category.includes("vehiculo")) return "vehicle";
  if (category.includes("wondrous") || category.includes("maravilloso")) return "wondrous";
  if (category.includes("adventuring") || category.includes("aventura")) return "gear";
  return "other";
}

function inventoryCategoryLabel(item: Pick<CharacterInventoryItemV2, "category" | "weapon" | "armor" | "consumable">): string {
  const labels: Record<string, string> = {
    weapon: "Arma",
    shield: "Escudo",
    armor: "Armadura",
    consumable: "Consumible",
    tool: "Herramienta",
    vehicle: "Montura/vehículo",
    wondrous: "Objeto maravilloso",
    gear: "Equipo",
  };
  return labels[inventoryCategoryTone(item)] ?? (item.category || "Objeto");
}

export function formatCurrencyInLargestDenominations(value: number): string {
  const currency = currencyFromCopper(Math.max(0, Math.trunc(value)));
  const parts = CURRENCY_DENOMINATIONS
    .filter((denomination) => currency[denomination.key] > 0)
    .map((denomination) => `${currency[denomination.key]} ${denomination.abbreviation}`);
  return parts.length ? parts.join(" · ") : "0 PC";
}

export function clampMerchantQuantity(value: number, maximum: number): number {
  return normalizeUiQuantity(value, 0, Number.isFinite(maximum) ? maximum : 0);
}

export function merchantBalancePreview(currentCopper: number, adjustmentCopper: number, mode: "buy" | "sell"): {
  currentAmount: number;
  adjustmentAmount: number;
  resultingAmount: number;
  currentShare: number;
  adjustmentShare: number;
} {
  const current = Math.max(0, Math.trunc(currentCopper));
  const adjustment = Math.max(0, Math.trunc(adjustmentCopper));
  const resulting = mode === "buy" ? Math.max(0, current - adjustment) : current + adjustment;
  const scale = mode === "buy" ? Math.max(1, current, adjustment) : Math.max(1, resulting);
  const currentAmount = mode === "buy" ? resulting : current;
  const currentShare = adjustment === 0 ? 100 : currentAmount / scale * 100;
  return {
    currentAmount,
    adjustmentAmount: adjustment,
    resultingAmount: resulting,
    currentShare,
    adjustmentShare: Math.max(0, 100 - currentShare),
  };
}

export function strengthBasedIntimidationModifier(projection: {
  abilityModifiers: Pick<CharacterStatisticsProjection["abilityModifiers"], "strength" | "charisma">;
  skills: Pick<CharacterStatisticsProjection["skills"], "intimidation">;
}): number {
  return projection.skills.intimidation - projection.abilityModifiers.charisma + projection.abilityModifiers.strength;
}

export function isValidHitPointAmount(value: string | number): boolean {
  const amount = typeof value === "number" ? value : Number(value);
  return Number.isInteger(amount) && amount > 0;
}

interface SpellViewEntry {
  spell: CharacterSpellV2;
  known: boolean;
  favorite: boolean;
}

type CombatResolutionKind = "attack" | "damage";

interface ReversibleCharacterAction {
  type: "character";
  id: number;
  label: string;
  characterId: string;
  before: CharacterV2;
  after: CharacterV2;
  relatedCharacters: {
    characterId: string;
    before: CharacterV2;
    after: CharacterV2;
  }[];
  occurredAt: string;
}

interface ReversibleCombatAction {
  type: "combat";
  id: number;
  label: string;
  characterId: string;
  executionKey: string;
  before: CombatResolutionKind[];
  after: CombatResolutionKind[];
  beforeDamage: string | null;
  afterDamage: string | null;
  occurredAt: string;
}

type ReversibleAction = ReversibleCharacterAction | ReversibleCombatAction;

interface SessionActionLogEntry {
  id: number;
  label: string;
  occurredAt: string;
  kind: "action" | "roll" | "undo" | "redo" | "system";
}

interface MerchantTradeSelection {
  item: CharacterInventoryItemV2;
  quantity: number;
  unitPriceCopper: number;
}

interface MerchantCartSelection {
  buy: MerchantTradeSelection[];
  sell: MerchantTradeSelection[];
  totals: ReturnType<typeof merchantBarterTotals>;
}

interface PreparedMerchantRoll {
  shopName: string;
  label: string;
  challenge: MerchantChallenge;
  difficulty: number;
  rollExpression: string;
  breakdown: MerchantDifficultyBreakdown;
  selections: MerchantTradeSelection[];
  execute: (difficulty: number, selections: MerchantTradeSelection[]) => Promise<void>;
}

const changeFieldLabels: Record<string, string> = {
  name: "Nombre", color: "Color", identity: "Identidad", className: "Clase", subclass: "Subclase",
  species: "Raza", subrace: "Subraza", background: "Trasfondo", playerName: "Jugador",
  level: "Nivel", experience: "Experiencia", alignment: "Alineamiento", abilities: "Características",
  strength: "Fuerza", dexterity: "Destreza", constitution: "Constitución", intelligence: "Inteligencia",
  wisdom: "Sabiduría", charisma: "Carisma", combat: "Combate", armorClass: "Clase de armadura",
  speed: "Velocidad", initiative: "Iniciativa", hitPoints: "Puntos de golpe", current: "Actual",
  maximum: "Máximo", temporary: "Temporales", hitDice: "Dados de golpe", remaining: "Restantes",
  dieSize: "Tipo de dado", inspiration: "Inspiración", exhaustion: "Agotamiento", currency: "Monedas",
  copper: "Cobre", silver: "Plata", electrum: "Electro", gold: "Oro", platinum: "Platino",
  proficiencies: "Competencias", weapons: "Armas", armor: "Armaduras", languages: "Idiomas", tools: "Herramientas",
  actions: "Acciones", inventory: "Inventario", spells: "Conjuros", traits: "Rasgos", notes: "Notas",
  extras: "Extras", quantity: "Cantidad", equipped: "Equipado", attuned: "Sintonizado", prepared: "Preparado",
  used: "Usados", slots: "Espacios de conjuro", conditions: "Condiciones", taleSpire: "Miniatura TaleSpire",
};

function changeValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "sí" : "no";
  if (typeof value === "string") return `“${value}”`;
  if (Array.isArray(value)) return value.length ? value.map(changeValue).join(", ") : "ninguno";
  return String(value);
}

function changePath(path: string[]): string {
  return path.map((part) => changeFieldLabels[part] ?? part).join(" › ");
}

function objectIdentity(value: unknown): string | null {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return null;
  for (const key of ["name", "title", "key", "id"]) {
    const candidate = Reflect.get(value, key);
    if (typeof candidate === "string" && candidate) return candidate;
  }
  return null;
}

export function describeCharacterChanges(before: CharacterV2, after: CharacterV2): string[] {
  const changes: string[] = [];
  const ignoredRootFields = new Set(["schemaVersion", "id", "revision", "metadata"]);
  const visit = (previous: unknown, next: unknown, path: string[]): void => {
    if (Object.is(previous, next)) return;
    if (path.length === 1 && ignoredRootFields.has(path[0]!)) return;
    if (Array.isArray(previous) && Array.isArray(next)) {
      if (previous.every((value) => typeof value !== "object") && next.every((value) => typeof value !== "object")) {
        if (JSON.stringify(previous) !== JSON.stringify(next)) changes.push(`${changePath(path)} → ${changeValue(next)}`);
        return;
      }
      const previousById = new Map(previous.map((value) => [objectIdentity(value), value]).filter(([key]) => key !== null) as [string, unknown][]);
      const nextById = new Map(next.map((value) => [objectIdentity(value), value]).filter(([key]) => key !== null) as [string, unknown][]);
      if (previousById.size !== previous.length || nextById.size !== next.length) {
        changes.push(`${changePath(path)} → ${next.length} elemento${next.length === 1 ? "" : "s"}`);
        return;
      }
      for (const [id, value] of nextById) {
        if (!previousById.has(id)) changes.push(`${changePath(path)} → agregado ${changeValue(objectIdentity(value) ?? id)}`);
        else visit(previousById.get(id), value, [...path, objectIdentity(value) ?? id]);
      }
      for (const [id, value] of previousById) {
        if (!nextById.has(id)) changes.push(`${changePath(path)} → eliminado ${changeValue(objectIdentity(value) ?? id)}`);
      }
      return;
    }
    if (previous !== null && next !== null && typeof previous === "object" && typeof next === "object" && !Array.isArray(previous) && !Array.isArray(next)) {
      const previousRecord = previous as Record<string, unknown>;
      const nextRecord = next as Record<string, unknown>;
      for (const key of new Set([...Object.keys(previousRecord), ...Object.keys(nextRecord)])) {
        visit(previousRecord[key], nextRecord[key], [...path, key]);
      }
      return;
    }
    changes.push(`${changePath(path)} → ${changeValue(next)}`);
  };
  visit(before, after, []);
  return changes;
}

interface SessionNotification {
  id: number;
  kind: "success" | "error";
  text: string;
  occurredAt: string;
}

export class BrowserApp {
  private readonly preferences = browserSymbiotePreferences();
  private snapshot: CampaignSnapshot | null = null;
  private selectedCharacterId: string | null = null;
  private storageUsage: CampaignStorageUsage | null = null;
  private actionFilter = "all";
  private spellFilter = "all";
  private spellPropertyFilters = new Set<string>();
  private spellTagFilters = new Set<string>();
  private spellClassFilters = new Set<string>();
  private spellPersonalFilters: Record<SpellPersonalFacet, Set<string>> = { learning: new Set(), availability: new Set(), ability: new Set() };
  private spellFilterCharacterId: string | null = null;
  private includeUnknownSpells = false;
  private spellSearch = "";
  private showSpellDescriptions = preference("spell-descriptions", "shown") !== "hidden";
  private expandedSpellDescriptions = new Set<string>();
  private armedInspirationCharacterIds = new Set<string>();
  private manualRollModes = new Map<string, ManualRollModeState>();
  private readonly spellExecutions = new SpellExecutions((attempt, state) => {
    this.runtime.spellExecutionChanged?.({campaignId:attempt.campaignId, characterId:attempt.characterId, entityId:attempt.spellId,
      manual:this.manualRollModes.get(attempt.characterId) ?? null, armed:this.armedInspirationCharacterIds.has(attempt.characterId),
      state, message:state?.error ?? (state?.stage.startsWith('waiting-') ? 'Esperando el resultado en TaleSpire…' : state ? '' : 'Lanzamiento registrado.')});
  });
  private readonly actionOutcomes = new Map<string, {hitOutcome?: WeaponHitOutcome; phaseBlade?: boolean}>();
  private readonly actionExecutions = new ResolutionExecutions<ResolutionAttempt & {actionId:string}>((attempt,state)=>{
    if(!state)this.actionOutcomes.delete(`${attempt.campaignId}:${attempt.characterId}:${attempt.actionId}`);
    this.runtime.actionExecutionChanged?.({kind:'action',campaignId:attempt.campaignId,characterId:attempt.characterId,entityId:attempt.actionId,
      manual:this.manualRollModes.get(attempt.characterId)??null,armed:this.armedInspirationCharacterIds.has(attempt.characterId),state,
      message:state?.error??(state?.stage.startsWith('waiting-')?'Esperando el resultado en TaleSpire…':state?'':'Acción completada.')});
  },'la acción');
  private combatExecutions = new Map<string, Set<CombatResolutionKind>>();
  private combatExecutionDamage = new Map<string, string>();
  private undoStacks = new Map<string, ReversibleAction[]>();
  private redoStacks = new Map<string, ReversibleAction[]>();
  private actionLogs = new Map<string, SessionActionLogEntry[]>();
  private nextHistoryId = 1;
  private inventoryFilters = new Set<string>();
  private inventoryTagFilters = new Set<string>();
  private inventoryRarityFilters = new Set<string>();
  private inventorySearch = "";
  private includeUnownedInventory = false;
  private showInventoryDescriptions = preference("inventory-descriptions", "shown") !== "hidden";
  private expandedInventoryDescriptions = new Set<string>();
  private autoSaveTimer: number | null = null;
  private characterFormDirty = false;
  private initiativeState: TaleSpireInitiativeState = { entries: [], activeTurn: null, round: null };
  private transportDiagnostics: TaleSpireTransportDiagnostics | null = null;
  private encounterSyncState: TaleSpireEncounterSyncState | null = null;
  private customSpells: SpellDefinition[] = [];
  private customEquipment: EquipmentCatalogDraft[] = [];
  private customMonsters: MonsterDefinition[] = [];
  private customShops: GmShop[] = [];
  private activeMerchantName: string | null = null;
  private merchantMode: "buy" | "sell" = "buy";
  private merchantCartQuantities = new Map<string, number>();
  private merchantCartReviewShopName: string | null = null;
  private customContentRefreshPromise: ReturnType<NonNullable<BrowserAppRuntime["refreshCustomContent"]>> | null = null;
  private pendingMerchantChallenges = new Map<string, { dc: number; label: string; onSuccess?: () => Promise<void>; onResolved?: (success: boolean) => Promise<string | void> }>();
  private preparedMerchantRoll: PreparedMerchantRoll | null = null;
  private theme: "dark" | "light" = preference("theme", "dark") as "dark" | "light";
  private sheetMode: CharacterSheetMode = sheetModePreference();
  private activeSheetTab: CharacterSheetTab = sheetTabPreference();
  private readonly progressionPanel = new CharacterProgressionPanel(() => { if (this.activeSheetTab === "progression") this.render(); });
  private notifications: SessionNotification[] = [];
  private unreadImportantNotifications = 0;
  private nextNotificationId = 1;
  private currentMessage: { kind: "success" | "error"; text: string } | null = null;
  private readonly loreBrowser: CampaignLoreBrowser | null;

  private get message(): { kind: "success" | "error"; text: string } | null {
    return this.currentMessage;
  }

  private set message(value: { kind: "success" | "error"; text: string } | null) {
    this.currentMessage = value;
    if (value === null) return;
    this.notifications.push({
      id: this.nextNotificationId++,
      kind: value.kind,
      text: value.text,
      occurredAt: new Date().toISOString(),
    });
    if (this.notifications.length > 100) this.notifications.splice(0, this.notifications.length - 100);
    if (value.kind === "error") this.unreadImportantNotifications += 1;
  }

  private readonly playerNotes: CampaignPlayerNotesPanel;

  constructor(
    private readonly root: HTMLElement,
    private readonly application: CampaignApplication,
    private readonly runtime: BrowserAppRuntime,
    private readonly panelPresentation?: CharacterPanelPresentation,
  ) {
    this.playerNotes = new CampaignPlayerNotesPanel(runtime.playerNotes);
    this.loreBrowser = runtime.loreReader ? new CampaignLoreBrowser(runtime.loreReader, () => this.render()) : null;
    if (this.activeSheetTab === "lore" && !this.loreBrowser) this.activeSheetTab = "summary";
  }

  async start(): Promise<void> {
    const track=(stop:(()=>void)|undefined)=>{if(stop)this.stops.push(stop);};
    this.stops.push(subscribeAppConnectionStatus(() => this.refreshConnectionIndicators()));
    if (this.runtime.subscribeCampaignChanges) this.stops.push(this.runtime.subscribeCampaignChanges(snapshot => this.handleRemoteCampaignChange(snapshot)));
    track(this.runtime.subscribeDiceCancellations?.(key => {this.spellExecutions.cancelTray(key);this.actionExecutions.cancelTray(key);}));
    const stopDice = this.runtime.subscribeDiceResults?.((result) => {
      if (result.correlationId) {void this.spellExecutions.resolve(result.correlationId, result.total);void this.actionExecutions.resolve(result.correlationId, result.total);}
      if (result.purpose === "initiative" && result.characterId && result.encounterId && result.initiativeEpoch !== undefined && result.correlationId) {
        void this.saveRolledInitiative(result.characterId, result.total, { encounterId: result.encounterId, epoch: result.initiativeEpoch, rollId: result.correlationId });
      }
      this.appendActionLog(`${result.name}: resultado ${result.total}`, "roll", result.characterId);
      if (this.pendingMerchantChallenges.has(result.name)) {
        void this.resolveMerchantChallenge(result.name, result.total);
        return;
      }
      this.render();
    });
    track(this.runtime.subscribeCharacterSummaryRequests?.((request) => { void this.respondToCharacterSummaryRequest(request); }));
    track(this.runtime.subscribeInitiative?.((state) => {
      this.initiativeState = state;
      this.render();
    }));
    if (stopDice) this.stops.push(stopDice);
    track(this.runtime.subscribeInitiativeDelivery?.((state) => { this.message = state; this.render(); }));
    track(this.runtime.subscribeTransportDiagnostics?.((state) => {
      this.transportDiagnostics = state;
      this.render();
    }));
    track(this.runtime.subscribeEncounterSync?.((state) => {
      this.encounterSyncState = state;
      this.render();
    }));
    if (this.runtime.loadCustomContent) {
      try {
        const content = await this.runtime.loadCustomContent();
        this.customSpells = content.spells;
        this.customEquipment = content.equipment;
        this.customMonsters = content.monsters;
        this.customShops = content.shops;
      } catch (error) {
        this.message = { kind: "error", text: `No se pudo cargar el contenido global: ${formatError(error)}` };
      }
    }
    track(this.runtime.subscribeCustomContent?.((content) => {
      this.customSpells = content.spells;
      this.customEquipment = content.equipment;
      this.customMonsters = content.monsters;
      this.render();
    }));
    track(this.runtime.subscribeCustomContentChanges?.(() => { void this.refreshCustomContent(); }));
    await this.reload();
    void this.loreBrowser?.load();
    void this.runtime.requestCustomContent?.().catch(() => undefined);
    if (this.runtime.storageEventKey !== undefined) {
      const listener=(event:StorageEvent)=>{if(event.key===this.runtime.storageEventKey)void this.handleLocalExternalChange();};
      window.addEventListener("storage",listener);
      this.stops.push(()=>window.removeEventListener("storage",listener));
    }
  }

  private readonly stops: Array<() => void> = [];
  private workspaceGuardInstalled=false;
  private workspaceConflict=false;
  private panelPurpose='';
  private panelEntity: string | undefined;
  private panelNavigation: Promise<void> = Promise.resolve();
  private readonly guardWorkspaceEvent=(event:Event)=>{
    const element=event.target as Element;
    if(this.workspaceConflict&&(event.type==='submit'||event.type==='click'&&element.closest('button')&&!element.closest('[data-workspace-discard]'))){event.preventDefault();event.stopImmediatePropagation();return;}
    const character=this.snapshot?.campaign.characters[this.selectedCharacterId??''];
    if(!character||character.combat.hitPoints.current>0)return;
    const target=event.target as Element,button=target.closest('button');
    const permittedButton=button?.matches('[data-workspace-discard],[data-sheet-tab],[data-add-death-save],[data-reset-death-saves],[data-resource-action="heal"],[data-resource-action="death-saves"]');
    const permittedField=target.matches('#character-select,#resource-amount,#death-successes,#death-failures');
    if(event.type==='submit'||(event.type==='click'?button&&!permittedButton:!permittedField)){
      event.preventDefault();event.stopImmediatePropagation();
    }
  };

  /** Reuse the operational controller inside another presentation, without copying rules. */
  async openWorkspaceContext(context: { characterId: string | null; tab: CharacterSheetTab; mode: CharacterSheetMode; purpose?: string; entityId?: string; manual?: ManualRollModeState | null; armed?: boolean }): Promise<void> {
    if (!await this.savePendingChanges()) throw new Error("No se pudieron guardar los cambios pendientes.");
    await this.reload();
    if(context.characterId && !this.snapshot?.campaign.characters[context.characterId])throw new Error("El personaje ya no está disponible.");
    this.selectedCharacterId=context.characterId;
    this.activeSheetTab=context.tab;
    this.sheetMode=context.mode;
    this.panelPurpose=context.purpose??'';
    this.panelEntity=context.entityId;
    // Compact views own list preferences; controller filters must never hide a requested entity.
    if (context.entityId || context.purpose === 'prepare') {
      this.actionFilter='all'; this.spellFilter='all'; this.spellSearch='';
      this.spellPropertyFilters.clear(); this.spellTagFilters.clear(); this.spellClassFilters.clear(); this.clearSpellPersonalFilters();
      this.inventorySearch=''; this.inventoryFilters.clear(); this.inventoryTagFilters.clear(); this.inventoryRarityFilters.clear();
    }
    this.message=null;
    if(!this.workspaceGuardInstalled){
      this.workspaceGuardInstalled=true;
      for(const name of ['click','input','change','submit'])this.root.addEventListener(name,this.guardWorkspaceEvent,true);
      this.stops.push(()=>{for(const name of ['click','input','change','submit'])this.root.removeEventListener(name,this.guardWorkspaceEvent,true);this.workspaceGuardInstalled=false;});
    }
    if(context.characterId){
      if(context.manual)this.manualRollModes.set(context.characterId,{...context.manual});else this.manualRollModes.delete(context.characterId);
      if(context.armed)this.armedInspirationCharacterIds.add(context.characterId);else this.armedInspirationCharacterIds.delete(context.characterId);
    }
    this.render();
    this.focusWorkspaceEntity(context.entityId);
  }

  workspaceHasPendingResolution(characterId:string):boolean{return this.spellExecutions.pending(characterId)||this.actionExecutions.pending(characterId);}
  canChangeInterface():boolean{return !this.spellExecutions.pending()&&!this.actionExecutions.pending();}

  /** The same handlers used by the bound forms, awaited by Nueva's compact controls. */
  async performWorkspaceCommand(command: NextDirectCommand): Promise<NextDirectResult> {
    const character = this.snapshot?.campaign.characters[this.selectedCharacterId ?? ''];
    if (!character || character.combat.hitPoints.current <= 0) throw new Error('La acción requiere un personaje con PG.');
    if (command.kind === 'prepare-spell') {
      const card = [...this.root.querySelectorAll<HTMLElement>('[data-spell-id]')].find(node => node.dataset.spellId === this.panelEntity);
      const control = card?.querySelector<HTMLButtonElement>('[data-spell-action="prepare"]');
      if (!control || control.disabled) throw new Error('Este conjuro requiere su lista de preparación de clase.');
      await this.handleSpellAction(control);
    } else if (command.kind === 'spell') {
      const campaignId = this.snapshot!.campaign.id, spellId = this.panelEntity!;
      const key = `${campaignId}:${character.id}:${spellId}`;
      await this.spellExecutions.perform(key, command.resolution, () => {
        const card = [...this.root.querySelectorAll<HTMLElement>('[data-spell-id]')].find(node => node.dataset.spellId === spellId);
        const spell = character.spellcasting.spells.find(spell => spell.id === spellId);
        const cast = card?.querySelector<HTMLButtonElement>('[data-spell-action="cast"]');
        if (!card || !spell || !cast || cast.disabled) throw new Error('El conjuro no está listo para lanzar.');
        if (command.fields) {
          const selected = command.fields['data-cast-slot-level'];
          const slot = card.querySelector<HTMLSelectElement>('[data-cast-slot-level]');
          if (typeof selected === 'string' && ![...slot?.options ?? []].some(option => option.value === selected && !option.disabled && option.dataset.castAvailable !== 'false')) throw new Error('El lanzamiento elegido ya no está disponible.');
          applySpellCastFields(card, command.fields);
        }
        const plan = spellCastPlan(character, spell, card);
        // Preserve the chosen level and formula through remote changes and navigation.
        const rollCard = card.cloneNode(true) as HTMLElement;
        rollCard.removeAttribute('data-combat-execution-key');
        const damage = rollCard.querySelector<HTMLButtonElement>('[data-combat-roll="damage"]');
        if (damage) damage.dataset.rollExpression = plan.damage;
        const attempt: SpellAttempt = {campaignId, characterId:character.id, spellId,
          attack:spell.definition?.attackType === 'attack', damage:!!plan.damage,
          roll:async(kind, correlationId) => {
            await this.openWorkspaceContext({characterId:character.id,tab:'spells',mode:'play',purpose:'spells',entityId:spellId,
              manual:this.manualRollModes.get(character.id) ?? null,armed:this.armedInspirationCharacterIds.has(character.id)});
            const button = rollCard.querySelector<HTMLButtonElement>(`[data-combat-roll="${kind}"]`);
            if (!button) throw new Error('Falta la tirada del conjuro.');
            button.disabled = false;
            return this.rollDice(button, {correlationId,characterId:character.id});
          },
          commit:async() => {
            const current = await this.application.loadCampaign();
            if (!current || current.campaign.id !== campaignId) throw new Error('La campaña del conjuro cambió.');
            const owner = current.campaign.characters[character.id];
            if (!owner) throw new Error('El personaje del conjuro ya no está disponible.');
            if (!plan.ritualWithoutResource) {
              const saved = await this.application.castCharacterSpell({characterId:character.id,spellId,...plan.options,
                expectedCharacterRevision:owner.revision,expectedCampaignChecksum:current.checksum});
              this.acceptCharacterSnapshot(saved, `Lanzar conjuro: ${spell.name}`, [], character.id);
              // A storage-meter refresh must not turn a successful cost into a retry.
              await this.refreshStorageUsage().catch(error => console.warn('No se pudo actualizar el uso de almacenamiento.', error));
            }
          }};
        return attempt;
      });
      const state = this.spellExecutions.state(key);
      return {...this.workspaceState(), pending:[], message:state ? state.error ?? this.message?.text ?? '' : 'Lanzamiento registrado.', spellState:state};
    } else if (command.kind === 'trait') {
      const card = [...this.root.querySelectorAll<HTMLElement>('[data-trait-card]')].find(node => node.dataset.traitId === this.panelEntity);
      const trait = character.traits.flatMap(group => group.traits).find(trait => trait.id === this.panelEntity);
      const control = card?.querySelector<HTMLButtonElement>('[data-trait-use="1"]');
      if (!control || !trait || trait.uses.used >= trait.uses.maximum) throw new Error('No quedan usos de este rasgo.');
      await this.changeTraitUse(control);
    } else if(command.kind==='action') {
      const campaignId=this.snapshot!.campaign.id,actionId=this.panelEntity!,key=`${campaignId}:${character.id}:${actionId}`;
      this.actionOutcomes.set(key,{...(command.hitOutcome?{hitOutcome:command.hitOutcome}:{}),...(command.phaseBlade===undefined?{}:{phaseBlade:command.phaseBlade})});
      await this.actionExecutions.perform(key,command.resolution,()=>{
        const action=character.actions.find(action=>action.id===actionId);
        const card=[...this.root.querySelectorAll<HTMLElement>('[data-combat-execution-key]')].find(node=>node.dataset.combatExecutionKey===`action:${character.id}:${actionId}`);
        if(!action||!card)throw new Error('La acción ya no está disponible.');
        const item=character.inventory.find(item=>item.id===action.inventoryItemId);
        if(action.inventoryItemId&&(!item||!itemIsIdentified(item)))throw new Error('El objeto de la acción no está disponible.');
        const rollCard=card.cloneNode(true) as HTMLElement;rollCard.removeAttribute('data-combat-execution-key');
        return {campaignId,characterId:character.id,actionId,attack:action.categories.includes('attack'),damage:!!action.damageExpression,
          roll:async(kind,correlationId)=>{
            const current=await this.application.loadCampaign();
            if(current?.campaign.id!==campaignId)throw new Error('La campaña de la acción cambió.');
            await this.openWorkspaceContext({characterId:character.id,tab:'actions',mode:'play',purpose:'actions',entityId:actionId,
              manual:this.manualRollModes.get(character.id)??null,armed:this.armedInspirationCharacterIds.has(character.id)});
            const options=this.actionOutcomes.get(key),outcome=rollCard.querySelector<HTMLSelectElement>('[data-weapon-hit-outcome]'),phase=rollCard.querySelector<HTMLInputElement>('[data-weapon-phase-blade]');
            if(outcome&&options?.hitOutcome)outcome.value=options.hitOutcome;
            if(phase&&options?.phaseBlade!==undefined)phase.checked=options.phaseBlade;
            const button=rollCard.querySelector<HTMLButtonElement>(`[data-combat-roll="${kind}"]`);
            if(!button)throw new Error('Falta la tirada de la acción.');button.disabled=false;
            return this.rollDice(button,{correlationId,characterId:character.id});
          },
          commit:async()=>{const current=await this.application.loadCampaign();if(current?.campaign.id!==campaignId||!current.campaign.characters[character.id])throw new Error('La campaña o el personaje de la acción cambiaron.');this.appendActionLog(`Acción completada: ${action.name}`,'action',character.id);},
        };
      });
      const state=this.actionExecutions.state(key);
      return {...this.workspaceState(),pending:[],actionState:state,message:state?state.error??this.message?.text??'':'Acción completada.'};
    }
    return {...this.workspaceState(), message:this.message?.text??'',pending:[]};
  }

  private readonly classCommands = new Set<Promise<void>>();
  private trackClassCommand(run: () => Promise<void>): Promise<void> {
    const task = run(); this.classCommands.add(task);
    void task.then(() => this.classCommands.delete(task), () => this.classCommands.delete(task));
    return task;
  }
  private async waitForClassCommands(): Promise<void> {
    while (this.classCommands.size) await Promise.allSettled([...this.classCommands]);
  }

  /** A single class operation with no choices can run from the sheet's Use button. */
  async performSimpleWorkspaceResource(): Promise<boolean> {
    if (this.panelPurpose !== 'resource') return false;
    const character = this.snapshot?.campaign.characters[this.selectedCharacterId ?? ''];
    if (!character || character.combat.hitPoints.current <= 0) return false;
    const panel = this.root.querySelector<HTMLElement>('.np-content');
    const visible = (node: Element) => !node.closest('[hidden]');
    const buttons = [...(panel?.querySelectorAll<HTMLButtonElement>('button') ?? [])].filter(visible);
    const fields = [...(panel?.querySelectorAll('input,select,textarea') ?? [])].filter(visible);
    if (buttons.length !== 1 || fields.length || buttons[0]!.disabled) return false;
    buttons[0]!.click();
    await this.waitForClassCommands();
    return true;
  }

  focusWorkspaceEntity(entity?:string):void {
    if(entity){
      const target=[...this.root.querySelectorAll<HTMLElement>('[data-combat-execution-key],[data-inventory-id],[data-spell-id],[data-trait-id],[data-note-id]')].find(node=>node.dataset.inventoryId===entity||node.dataset.spellId===entity||node.dataset.traitId===entity||node.dataset.noteId===entity||node.dataset.combatExecutionKey?.endsWith(':'+entity));
      target?.scrollIntoView?.({block:'start'});
      const focus=target?.querySelector<HTMLElement>('button:not(:disabled),input:not(:disabled),summary');
      focus?.focus({preventScroll:true});
    }
  }

  workspaceState(): { campaignId: string | null; characterId: string | null; manual: ManualRollModeState | null; armed: boolean; message: string } {
    const id=this.selectedCharacterId;
    return {campaignId:this.snapshot?.campaign.id??null,characterId:id,manual:id?this.manualRollModes.get(id)??null:null,armed:!!id&&this.armedInspirationCharacterIds.has(id),message:this.message?.text??''};
  }

  stop(): void {
    this.playerNotes.stop();
    this.spellExecutions.stop();
    this.actionExecutions.stop();this.actionOutcomes.clear();
    this.stops.splice(0).forEach(stop => stop());
    if (this.autoSaveTimer !== null) window.clearTimeout(this.autoSaveTimer);
    this.autoSaveTimer = null;
  }

  async savePendingChanges(): Promise<boolean> {
    if(!await this.playerNotes.savePendingChanges())return false;
    await this.waitForClassCommands();
    if(this.workspaceConflict)return false;
    if (this.autoSaveTimer !== null) window.clearTimeout(this.autoSaveTimer);
    this.autoSaveTimer = null;
    const form = this.root.querySelector<HTMLFormElement>("#character-form");
    return form && this.characterFormDirty ? this.persistCharacterForm(form) : true;
  }

  private handleRemoteCampaignChange(snapshot: CampaignSnapshot): void {
    const selectedCharacterId = this.selectedCharacterId;
    const previousCharacter = selectedCharacterId
      ? this.snapshot?.campaign.characters[selectedCharacterId]
      : undefined;
    const updatedCharacter = selectedCharacterId
      ? snapshot.campaign.characters[selectedCharacterId]
      : undefined;
    const selectedCharacterIsUnchanged = previousCharacter !== undefined
      && updatedCharacter !== undefined
      && previousCharacter.revision === updatedCharacter.revision;
    if(this.workspaceGuardInstalled&&this.characterFormDirty&&(!selectedCharacterIsUnchanged||snapshot.campaign.id!==this.snapshot?.campaign.id)){
      this.workspaceConflict=true;
      if(this.autoSaveTimer!==null)window.clearTimeout(this.autoSaveTimer);
      this.autoSaveTimer=null;
      const form=this.root.querySelector<HTMLFormElement>('#character-form');
      if(form)this.showWorkspaceSaveError(form,new Error('La ficha cambió en otro cliente. Tu borrador sigue abierto; revisá los cambios antes de continuar.'));
      return;
    }

    if (!selectedCharacterIsUnchanged) {
      this.undoStacks.clear();
      this.redoStacks.clear();
    }
    this.appendActionLog("Cambios de otro jugador sincronizados.", "system");
    this.message = {
      kind: "success",
      text: "Se sincronizaron cambios de otro jugador.",
    };
    this.snapshot = snapshot;
    if (!updatedCharacter) {
      const preferredCharacterId = this.preferences.lastCharacterId(snapshot.campaign.id);
      this.selectedCharacterId = preferredCharacterId && snapshot.campaign.characters[preferredCharacterId]
        ? preferredCharacterId
        : Object.values(snapshot.campaign.characters)[0]?.id ?? null;
      this.rememberSelectedCharacter();
    }
    if (!selectedCharacterIsUnchanged) this.render();
  }

  private async handleLocalExternalChange(): Promise<void> {
    if(this.workspaceGuardInstalled&&this.characterFormDirty){
      const snapshot=await this.application.loadCampaign();
      if(snapshot)this.handleRemoteCampaignChange(snapshot);
      return;
    }
    this.undoStacks.clear();
    this.redoStacks.clear();
    this.actionLogs.clear();
    this.combatExecutions.clear();
    this.combatExecutionDamage.clear();
    this.appendActionLog("Historial reversible reiniciado por una actualización externa.", "system");
    this.message = {
      kind: "success",
      text: "Se detectó una actualización local y se recargó la campaña.",
    };
    await this.reload();
  }

  private async reload(): Promise<void> {
    try {
      const [snapshot, storageUsage] = await Promise.all([
        this.application.loadCampaign(),
        this.runtime.loadStorageUsage?.() ?? Promise.resolve(null),
      ]);
      this.snapshot = snapshot;
      this.storageUsage = storageUsage;
      const characters = this.snapshot ? Object.values(this.snapshot.campaign.characters) : [];
      const preferredCharacterId = this.snapshot ? this.preferences.lastCharacterId(this.snapshot.campaign.id) : null;
      if (
        this.selectedCharacterId === null ||
        !this.snapshot?.campaign.characters[this.selectedCharacterId]
      ) {
        this.selectedCharacterId = preferredCharacterId && this.snapshot?.campaign.characters[preferredCharacterId]
          ? preferredCharacterId
          : characters[0]?.id ?? null;
      }
      this.rememberSelectedCharacter();
    } catch (error) {
      this.snapshot = null;
      this.message = { kind: "error", text: formatError(error) };
    }
    this.render();
  }

  private render(): void {
    this.playerNotes.beforeParentRender();
    const focusRoot = this.root.getRootNode() as Document | ShadowRoot;
    const active = this.panelPresentation ? focusRoot.activeElement as HTMLElement | null : null;
    const panelFocus = active?.matches('[data-character-panel-tab],[data-sheet-mode-choice]') ? active : null;
    const panelFocusSelector = panelFocus?.hasAttribute('data-character-panel-tab')
      ? '[data-character-panel-tab]' : panelFocus ? `[data-sheet-mode-choice="${panelFocus.dataset.sheetModeChoice}"]` : null;
    if (this.snapshot && !this.runtime.allowArchivedCharacters && this.selectedCharacterId && this.snapshot.campaign.characters[this.selectedCharacterId]?.archived) {
      this.selectedCharacterId = Object.values(this.snapshot.campaign.characters).find(c => !c.archived)?.id ?? null;
      this.characterFormDirty = false;
      this.rememberSelectedCharacter();
    }
    if (this.autoSaveTimer !== null) {
      window.clearTimeout(this.autoSaveTimer);
      this.autoSaveTimer = null;
    }
    const snapshot = this.snapshot;
    document.documentElement.dataset.v2Theme = this.theme;
    const selected = snapshot && this.selectedCharacterId
      ? snapshot.campaign.characters[this.selectedCharacterId] ?? null
      : null;

    this.root.innerHTML = snapshot
      ? this.renderWorkspace(snapshot, selected ? localizedCharacter(selected,this.customSpells) : null)
      : `<div class="standalone-notifications">${this.renderNotificationCenter()}</div>${this.renderWelcome()}`;
    this.bindEvents();
    const notesHost=this.root.querySelector<HTMLElement>('[data-player-notes]');if(notesHost)this.playerNotes.mount(notesHost);
    if (panelFocusSelector) this.root.querySelector<HTMLElement>(panelFocusSelector)?.focus({ preventScroll: true });
    if(this.workspaceGuardInstalled&&selected&&selected.combat.hitPoints.current<=0){
      for(const button of this.root.querySelectorAll<HTMLButtonElement>('button'))if(!button.matches('[data-sheet-tab],[data-add-death-save],[data-reset-death-saves],[data-resource-action="heal"],[data-resource-action="death-saves"]'))button.disabled=true;
    }
    if (selected) void this.refreshMiniatureThumbnail(selected);
  }

  private spellCatalog(): readonly SpellDefinition[] {
    return playSpellCatalog(this.customSpells);
  }

  private findSpell(name: string): SpellDefinition | null {
    const normalized = name.trim().toLocaleLowerCase();
    return this.spellCatalog().find((spell) => spell.name.toLocaleLowerCase() === normalized) ?? null;
  }

  private spellWithCatalogDefinition(spell: CharacterSpellV2): CharacterSpellV2 {
    return resolvePlaySpell(spell,this.customSpells,this.spellCatalog());
  }

  private equipmentCatalog(): readonly EquipmentCatalogDraft[] {
    return this.customEquipment.filter((item) => !item.catalog?.tags.includes("revision_pendiente"));
  }

  private findEquipment(name: string): EquipmentCatalogDraft | null {
    const normalized = name.trim().toLocaleLowerCase();
    return this.customEquipment.find((item) => item.name.toLocaleLowerCase() === normalized) ?? null;
  }

  private renderStorageUsage(): string {
    if (this.storageUsage === null) return "";
    const used = (this.storageUsage.usedBytes / 1_000_000).toFixed(2);
    const maximum = (this.storageUsage.maximumBytes / 1_000_000).toFixed(2);
    return ` · ${used} / ${maximum} MB`;
  }

  private async refreshStorageUsage(): Promise<void> {
    if (this.runtime.loadStorageUsage) {
      this.storageUsage = await this.runtime.loadStorageUsage();
    }
  }

  private async refreshMiniatureThumbnail(character: CharacterV2): Promise<void> {
    if (!character.taleSpire || !this.runtime.createMiniatureThumbnail) return;
    try {
      const thumbnail = await this.runtime.createMiniatureThumbnail(character.taleSpire);
      const container = this.root.querySelector<HTMLElement>("#miniature-thumbnail");
      if (thumbnail && container && this.selectedCharacterId === character.id) {
        container.replaceChildren(thumbnail);
      }
    } catch {
      // The persisted creature link remains useful if a content pack is not
      // currently available, so thumbnail failures are intentionally nonfatal.
    }
  }

  private async createCharacter(): Promise<void> {
    if (!this.snapshot) return;
    const input = this.root.querySelector<HTMLInputElement>("#new-character-name");
    const name = input?.value ?? '';
    if (this.panelPresentation && !await this.savePendingChanges()) return;
    try {
      const previousIds = new Set(Object.keys(this.snapshot.campaign.characters));
      this.snapshot = await this.application.createCharacter({
        name,
        expectedCampaignChecksum: this.snapshot.checksum,
      });
      const created = Object.values(this.snapshot.campaign.characters).find((character) => !previousIds.has(character.id));
      this.selectedCharacterId = created?.id ?? this.selectedCharacterId;
      this.rememberSelectedCharacter();
      this.message = { kind: "success", text: "Personaje creado." };
      this.render();
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
      this.render();
    }
  }

  private async openGuidedBuilder(advance: boolean): Promise<void> {
    if (!this.snapshot) return;
    const form = this.root.querySelector<HTMLFormElement>("#character-form");
    if (form && this.characterFormDirty && !await this.persistCharacterForm(form, false)) return;
    const base = this.snapshot;
    const character = advance && this.selectedCharacterId ? base.campaign.characters[this.selectedCharacterId] : undefined;
    if (advance && !character) return;
    const requireCampaign = () => { if (this.snapshot?.campaign.id !== base.campaign.id) throw new Error("La campaña cambió. Cerrá el asistente y abrilo en la campaña correcta."); };
    try {
      await openCharacterBuilder({
        campaignId: base.campaign.id,
        name: this.root.querySelector<HTMLInputElement>("#new-character-name")?.value ?? "",
        ...(character ? { character } : {}),
        diceRoller: this.runtime.diceRoller,
        onCreate: async (operationId, creation, initialLevels) => {
          requireCampaign();
          const snapshot = await this.application.createGuidedCharacter({ operationId, creation, initialLevels, expectedCampaignChecksum: base.checksum, expectedCampaignId: base.campaign.id, equipmentCatalog: this.equipmentCatalog() });
          this.snapshot = snapshot;
          this.selectedCharacterId = Object.values(snapshot.campaign.characters).find((entry) => entry.builder?.creationOperationId === operationId)?.id ?? this.selectedCharacterId;
          this.rememberSelectedCharacter();
          this.sheetMode = "play";
          this.activeSheetTab = "summary";
          this.message = { kind: "success", text: "Personaje creado con el tutorial de 2014." };
          await this.refreshStorageUsage();
          this.render();
        },
        onAdvance: async (choice) => {
          requireCampaign();
          if (!character) throw new Error("No hay personaje para subir de nivel.");
          let snapshot: CampaignSnapshot;
          try {
            snapshot = await this.application.advanceGuidedCharacter({ characterId: character.id, choice, expectedCharacterRevision: character.revision, expectedCampaignChecksum: base.checksum, expectedCampaignId: base.campaign.id });
          } catch (error) {
            if (error instanceof CharacterRevisionConflictError) throw new Error("La hoja del personaje cambió mientras el asistente estaba abierto. Guardá y cerrá el asistente, actualizá la hoja y volvé a abrirlo para revisar la subida. Tus elecciones siguen guardadas en este dispositivo.", { cause: error });
            throw error;
          }
          this.selectedCharacterId = character.id;
          this.acceptCharacterSnapshot(snapshot, `Subir a Guerrero ${choice.level}`);
          this.rememberSelectedCharacter();
          this.message = { kind: "success", text: `Nivel ${choice.level} confirmado. Se conservaron los recursos de partida.` };
          await this.refreshStorageUsage();
          this.render();
        },
      });
    } catch (error) { this.message = { kind: "error", text: formatError(error) }; this.render(); }
  }

  private async deleteCharacter(): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    if (!character || !await confirmAction(`Eliminar a ${character.name}`, "Se eliminará su hoja y se quitarán sus asociaciones. Esta acción no se puede deshacer.")) return;
    try {
      this.snapshot = await this.application.deleteCharacter({
        characterId: character.id,
        expectedCampaignChecksum: this.snapshot.checksum,
      });
      this.selectedCharacterId = Object.values(this.snapshot.campaign.characters)[0]?.id ?? null;
      this.rememberSelectedCharacter();
      this.message = { kind: "success", text: "Personaje eliminado." };
      this.render();
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
      this.render();
    }
  }

  private renderWelcome(): string {
    return `<section class="welcome"><h2>La aplicación está vacía</h2><p>Creá una campaña nueva para comenzar.</p><button type="button" id="create-empty-campaign">Crear campaña nueva</button></section>`;
  }

  private renderWorkspace(snapshot: CampaignSnapshot, selected: CharacterV2 | null): string {
    if (this.panelPresentation) return this.renderCharacterPanel(selected);
    return `<main class="editor">${selected ? this.renderCharacterForm(selected) : `<div class="sheet-empty"><p>No hay personajes.</p>${this.renderCharacterManagement()}${this.runtime.playerNotes?'<div data-player-notes></div>':''}</div>`}</main>`;
  }

  private renderCharacterPanel(selected: CharacterV2 | null): string {
    const presentation = this.panelPresentation!;
    const character = selected ? this.characterWithVisibleEquipment(selected) : null;
    let content: string;
    if (!character) content = this.renderCharacterManagement();
    else if (this.panelPurpose === 'currency') content = this.renderCurrencyResourceControl(character);
    else if (this.activeSheetTab === 'initiative') {
      content = this.renderInitiativePanel(character, projectCharacterStatistics(character))
        || '<p>La iniciativa compartida no está disponible en esta sesión.</p>';
    } else if (this.sheetMode === 'play' && this.activeSheetTab === 'summary') {
      content = presentation.resources(character, this.panelPurpose)
        + (['rest','hp'].includes(this.panelPurpose) ? '' : [renderRoguePanel, renderBarbarianPanel, renderBardPanel, renderDruidPanel,
          renderMartialPanel, renderSorcererPanel, renderRangerPanel, renderWizardPanel,
          renderWarlockPanel, renderClericPanel].map(render => render(character)).join(''))
        + (['rest','resource'].includes(this.panelPurpose) ? '' : this.renderConditionToggles(character));
    } else content = this.renderActiveCharacterTab(character, projectCharacterStatistics(character));
    const management = this.renderCharacterManagement()
      + (character ? `<button type="button" id="guided-level-up" ${character.builder && character.identity.level < 20 ? '' : 'disabled'}>Subir de nivel con tutorial</button>` : '')
      + (character && this.runtime.canManageCharacters ? '<button type="button" class="danger" id="delete-character">Eliminar personaje</button>' : '');
    return presentation.render({
      character, tab: this.activeSheetTab, mode: this.sheetMode, purpose: this.panelPurpose, entityId: this.panelEntity,
      tabs: [...this.availableCharacterSheetTabs(), { id: 'initiative', label: 'Iniciativa' }], content,
      controls: character ? this.renderManualRollModeControl(character) + this.renderInspirationButton(character) + this.renderActionHistoryControls() : '',
      management, message: this.message,
    });
  }

  private renderCharacterManagement(): string {
    return `<div class="character-management">
      <label>Nuevo personaje<input id="new-character-name" placeholder="Nombre"></label>
      <button type="button" class="secondary-button" id="create-character">Crear</button>
      <button type="button" id="create-guided-character">Crear con tutorial</button>
    </div>`;
  }

  private characterWithVisibleEquipment(character: CharacterV2): CharacterV2 {
    const hidden = new Set(character.inventory.filter(item => !itemIsIdentified(item)).map(item => item.id));
    return { ...character, actions: character.actions.filter(action => !action.inventoryItemId || !hidden.has(action.inventoryItemId)),
      spellcasting: { ...character.spellcasting, spells: character.spellcasting.spells.filter(spell => ![...hidden].some(id => spell.casting?.source.startsWith(`inventory:${id}:`))) } };
  }

  private renderCharacterForm(character: CharacterV2): string {
    character = this.characterWithVisibleEquipment(character);
    const projection = projectCharacterStatistics(character);
    const signed = (value: number): string => value >= 0 ? `+${value}` : String(value);
    const initiativeMode = projectAdjustedRollMode(character, "skills", ["Initiative"], character.checks.initiative.rollMode);
    const characters = Object.values(this.snapshot?.campaign.characters ?? {}).filter(c => !c.archived || this.runtime.allowArchivedCharacters).sort((a, b) => a.name.localeCompare(b.name));
    return `
      <section class="character-sheet-shell" data-sheet-mode="${this.sheetMode}" style="${uiAccentStyle(character.color, this.theme)}">
        <header class="sheet-hero" style="border-top-color:${character.color}">
          <div class="sheet-identity">
            <select id="character-title-select" aria-label="Personaje seleccionado">${characters.map((entry) => `<option value="${entry.id}" ${entry.id === character.id ? "selected" : ""} style="color:${entry.color}">● ${escapeHtml(entry.name)}</option>`).join("")}</select>
            <span>${escapeHtml(character.identity.className || "Sin clase")}${character.identity.subclass ? ` · ${escapeHtml(character.identity.subclass)}` : ""} · nivel ${character.identity.level}</span>
          </div>
          <div class="hero-vitals sheet-hero-secondary" aria-label="Estadísticas rápidas">
            <div class="hero-hit-points" title="${character.combat.hitPoints.current} PG + ${character.combat.hitPoints.temporary} temporales"><span>PG total</span><strong>${character.combat.hitPoints.current + character.combat.hitPoints.temporary}<small> / ${character.combat.hitPoints.maximum}</small></strong></div>
            <div><span>CA</span><strong>${character.combat.armorClass}</strong></div>
            <button type="button" class="header-stat-button hero-initiative roll-button" data-roll-name="Iniciativa: ${escapeHtml(character.name)}" data-roll-expression="1d20${signed(projection.initiativeModifier)}" data-roll-mode="${initiativeMode}"><span>INIC</span><strong>${signed(projection.initiativeModifier)}</strong></button>
            ${this.renderManualRollModeControl(character)}
            ${this.renderInspirationButton(character)}
            ${this.renderCurrencyIndicator(character)}
            <div class="hero-rest-buttons"><button type="button" class="header-stat-button hero-rest-button" data-resource-action="short-rest" title="Descanso corto"><span>Descanso</span><strong>corto</strong></button><button type="button" class="header-stat-button hero-rest-button" data-resource-action="long-rest" title="Descanso largo"><span>Descanso</span><strong>largo</strong></button></div>
          </div>
          <div class="sheet-header-controls">
            <div class="compact-header-actions">${this.renderActionHistoryControls()}${renderAppConnectionIndicators()}${this.renderNotificationCenter()}</div>
            <details class="sheet-menu"><summary>⋯</summary><div>
              <button type="button" class="secondary-button" data-open-persistence ${canOpenPersistencePanel() ? "" : "disabled"}>Persistencia</button>
              <section class="menu-section sheet-view-settings"><strong>Vista</strong><div class="mode-switch" role="group" aria-label="Modo de la hoja">
                <button type="button" data-sheet-mode-choice="play" class="${this.sheetMode === "play" ? "active" : ""}" aria-pressed="${this.sheetMode === "play"}">Juego</button>
                <button type="button" data-sheet-mode-choice="edit" class="${this.sheetMode === "edit" ? "active" : ""}" aria-pressed="${this.sheetMode === "edit"}">Edición</button>
              </div></section>
              <details class="color-picker menu-color-picker"><summary title="Cambiar color del personaje"><span>Color</span><i style="--swatch-color:${character.color}" aria-hidden="true"></i></summary><div class="color-picker-menu"><div class="color-palette" role="group" aria-label="Colores sugeridos">${UI_ACCENT_PRESETS.map((color) => `<button type="button" class="color-swatch ${color.toLowerCase() === character.color.toLowerCase() ? "active" : ""}" style="--swatch-color:${color}" data-character-color-value="${color}" aria-label="Usar color ${color}" aria-pressed="${color.toLowerCase() === character.color.toLowerCase()}"></button>`).join("")}</div><div class="color-custom-row"><label><span>Hexadecimal</span><input id="character-color" type="text" value="${character.color}" maxlength="7" spellcheck="false" aria-label="Color hexadecimal" placeholder="#RRGGBB"></label><button type="button" id="apply-character-color">Aplicar</button></div></div></details>
              <label>Tema<select id="theme"><option value="dark" ${this.theme === "dark" ? "selected" : ""}>Oscuro</option><option value="light" ${this.theme === "light" ? "selected" : ""}>Claro</option></select></label>
              ${this.runtime.canManageCharacters ? '<button type="button" class="secondary-button danger" id="delete-character">Eliminar personaje</button>' : ""}
              <button type="button" id="guided-level-up" ${character.builder && character.identity.level < 20 ? "" : "disabled"} title="${character.builder ? "Continuar el tutorial de tu clase" : "Disponible para personajes creados con el tutorial"}">Subir de nivel con tutorial</button>
              <details class="menu-section"><summary>Administrar personajes</summary>${this.renderCharacterManagement()}</details>
              ${this.renderTransportDiagnostics()}
            </div></details>
          </div>
        </header>
        <nav class="sheet-tabs" aria-label="Secciones de la hoja">
          ${this.availableCharacterSheetTabs().map((tab) => `<button type="button" data-sheet-tab="${tab.id}" class="sheet-tab-button ${this.activeSheetTab === tab.id ? "active" : ""}" aria-current="${this.activeSheetTab === tab.id ? "page" : "false"}"><span>${tab.label}</span><small>${tab.shortLabel}</small></button>`).join("")}
        </nav>
        <div class="sheet-panel" data-active-sheet-tab="${this.activeSheetTab}">
          ${this.renderActiveCharacterTab(character, projection)}
        </div>
      </section>`;
  }

  private renderInspirationButton(character: CharacterV2): string {
    const inspirationArmed = character.combat.inspiration && this.armedInspirationCharacterIds.has(character.id);
    const inspirationState = !character.combat.inspiration ? "inactive" : inspirationArmed ? "armed" : "available";
    const inspirationAction = !character.combat.inspiration ? "Activar" : inspirationArmed ? "Desactivar" : "Usar";
    return `<button type="button" class="inspiration-button hero-inspiration ${inspirationState}" data-resource-action="inspiration" aria-pressed="${inspirationArmed}" title="${inspirationArmed ? "La próxima tirada d20 compatible se hará con inspiración" : `${inspirationAction} inspiración`}"><span>Inspiración</span><strong>${inspirationAction}</strong>${inspirationArmed ? "<small>Próxima tirada</small>" : ""}</button>`;
  }

  private renderManualRollModeControl(character: CharacterV2): string {
    const current = this.manualRollModes.get(character.id) ?? null;
    const options: readonly [ManualRollMode, string][] = [
      ["advantage", "Ventaja"],
      ["disadvantage", "Desventaja"],
    ];
    return `<div class="hero-roll-modes" role="group" aria-label="Ventaja o desventaja manual para tiradas d20">
      ${options.map(([mode, label]) => {
        const active = current?.mode === mode;
        const locked = active && current.locked;
        return `<div class="hero-roll-mode-row ${mode}"><button type="button" data-manual-roll-mode="${mode}" class="hero-roll-mode-toggle ${active ? "active" : ""}" aria-pressed="${active}" title="${active ? `Desactivar ${label.toLowerCase()}` : `Activar ${label.toLowerCase()} para la próxima tirada d20`}">${label}</button><button type="button" data-manual-roll-lock="${mode}" class="hero-roll-mode-lock ${locked ? "active" : ""}" aria-pressed="${locked}" aria-label="${locked ? `Desbloquear ${label.toLowerCase()}` : `Conservar ${label.toLowerCase()} después de tirar`}" title="${locked ? "Bloqueado: no se desactiva después de tirar" : "Bloquear para conservar después de tirar"}" ${active ? "" : "disabled"}>${locked ? "🔒" : "🔓"}</button></div>`;
      }).join("")}
    </div>`;
  }

  private renderCurrencyIndicator(character: CharacterV2): string {
    return this.renderCopperIndicator(currencyTotalInCopper(character.currency), "Monedas");
  }

  private renderActionHistoryControls(): string {
    const characterId = this.selectedCharacterId;
    const undoStack = characterId ? this.undoStacks.get(characterId) ?? [] : [];
    const redoStack = characterId ? this.redoStacks.get(characterId) ?? [] : [];
    const actionLog = characterId ? this.actionLogs.get(characterId) ?? [] : [];
    const entries = actionLog.slice(-20).reverse();
    const latest = actionLog.at(-1);
    return `<div class="action-history-controls" aria-label="Historial de acciones del personaje"><button type="button" data-history-action="undo" title="Deshacer última acción de este personaje" aria-label="Deshacer última acción de este personaje" ${undoStack.length ? "" : "disabled"}>↶</button><button type="button" data-history-action="redo" title="Rehacer última acción de este personaje" aria-label="Rehacer última acción de este personaje" ${redoStack.length ? "" : "disabled"}>↷</button><details class="action-log"><summary title="Abrir historial de este personaje"><span>${latest ? escapeHtml(latest.label) : "Sin actividad en esta sesión"}</span></summary><div>${entries.length ? `<ol>${entries.map((entry) => `<li data-log-kind="${entry.kind}"><time>${entry.occurredAt.slice(11, 19)}</time><span>${escapeHtml(entry.label)}</span></li>`).join("")}</ol>` : '<p>Sin acciones registradas para este personaje.</p>'}</div></details></div>`;
  }

  private monsterCatalogNames(): readonly string[] {
    const names = new Map<string, string>();
    for (const name of this.customMonsters.map((monster) => monster.name)) {
      const key = normalizedSearchText(name);
      if (key && !names.has(key)) names.set(key, name);
    }
    return [...names.values()];
  }

  private findMonster(name: string) {
    const key = normalizedSearchText(name);
    return this.customMonsters.find((monster) => normalizedSearchText(monster.name) === key) ?? null;
  }

  private refreshConnectionIndicators(): void {
    const current = this.root.querySelector<HTMLElement>(".connection-indicators");
    if (current) current.outerHTML = renderAppConnectionIndicators();
    const button = this.root.querySelector<HTMLButtonElement>("[data-open-persistence]");
    if (button) button.disabled = !canOpenPersistencePanel();
  }

  private renderNotificationCenter(): string {
    const notifications = (this.notifications ?? []).slice().reverse();
    const unread = this.unreadImportantNotifications ?? 0;
    return `${renderIssueReportButton(Boolean(this.runtime.issueReporter))}<details class="notification-center ${unread ? "has-unread" : ""}"><summary title="Mensajes" aria-label="Mensajes${unread ? `: ${unread} importantes sin leer` : ""}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"></path></svg>${unread ? `<strong class="notification-badge">${unread}</strong>` : ""}</summary><div><header><strong>Mensajes</strong><small>${notifications.length} en esta sesión</small></header>${notifications.length ? `<ol>${notifications.map((entry) => `<li class="${entry.kind}"><time>${entry.occurredAt.slice(11, 19)}</time><span>${escapeHtml(entry.text)}</span></li>`).join("")}</ol>` : "<p>Sin mensajes en esta sesión.</p>"}</div></details>`;
  }

  private issueUiContext(): IssueUiContext {
    return {
      view: { mode: 'player', theme: this.theme, sheetMode: this.sheetMode, screen: this.activeSheetTab, characterFormDirty: this.characterFormDirty,
        spellSearch: this.spellSearch, inventorySearch: this.inventorySearch, activeMerchantName: this.activeMerchantName,
        filters: { actions: this.actionFilter, spells: this.spellFilter, spellProperties: [...this.spellPropertyFilters],
          spellTags: [...this.spellTagFilters], spellClasses: [...this.spellClassFilters], spellPersonal: Object.fromEntries(Object.entries(this.spellPersonalFilters).map(([key, values]) => [key, [...values]])), includeUnknownSpells: this.includeUnknownSpells,
          inventory: [...this.inventoryFilters], inventoryTags: [...this.inventoryTagFilters], inventoryRarities: [...this.inventoryRarityFilters],
          includeUnownedInventory: this.includeUnownedInventory },
        manualRollMode: this.selectedCharacterId ? this.manualRollModes.get(this.selectedCharacterId) ?? null : null,
        merchantMode: this.merchantMode, merchantCart: [...this.merchantCartQuantities.entries()],
        initiative: this.initiativeState, encounter: this.encounterSyncState, transport: this.transportDiagnostics },
      selectedCharacterId: this.selectedCharacterId,
      character: this.selectedCharacterId ? this.snapshot?.campaign.characters[this.selectedCharacterId] ?? null : null,
      campaignChecksum: this.snapshot?.checksum ?? null,
      campaignRevision: this.snapshot?.campaign.revision ?? null,
      loadedCampaign: this.snapshot?.campaign ?? null,
      pendingForms: captureIssueFormState(this.root),
      notifications: this.notifications.slice(-40),
      actions: (this.selectedCharacterId ? this.actionLogs.get(this.selectedCharacterId) ?? [] : []).slice(-40),
      connection: getAppConnectionStatuses(),
    };
  }

  private renderTransportDiagnostics(): string {
    if (!this.runtime.runSyncTransportProbe || !this.runtime.subscribeTransportDiagnostics) return "";
    const diagnostics = this.transportDiagnostics;
    const probes = diagnostics?.probes.slice(-12).reverse() ?? [];
    const statusLabel = (status: TaleSpireTransportDiagnostics["probes"][number]["status"]): string => ({
      pending: "Esperando",
      received: "Recibido",
      failed: "Falló",
      timeout: "Sin respuesta",
    })[status];
    const formatCharacters = (characters: number): string => `${characters} car.`;
    return `<details class="menu-section sync-diagnostics"><summary>Diagnóstico de sincronización</summary><div>
      <p>Cliente: <strong>${escapeHtml(diagnostics?.ownClientId ?? "sin identificar")}</strong> · Pares compatibles: <strong>${diagnostics?.peers.length ?? 0}</strong></p>
      <div class="sync-peer-list">${diagnostics?.peers.length ? diagnostics.peers.map((peer) => `<span>${escapeHtml(peer.label)} <small>${escapeHtml(peer.clientMode)}</small></span>`).join("") : '<span class="muted">No hay otros clientes con este symbiote conectado. El compañero debe abrirlo o dejarlo ejecutándose en segundo plano.</span>'}</div>
      <p>Límite observado: 500 caracteres · techo recomendado: 480.</p>
      <div class="sync-probe-controls"><select id="sync-probe-size" aria-label="Caracteres del mensaje de prueba"><option value="256">256 caracteres</option><option value="384">384 caracteres</option><option value="480" selected>480 caracteres</option><option value="500">500 caracteres (límite)</option></select><button type="button" id="run-sync-probe" ${diagnostics?.peers.length ? "" : "disabled"}>Probar transporte</button><button type="button" class="secondary-button" id="refresh-sync-peers">Actualizar clientes</button></div>
      <div class="sync-probe-results">${probes.length ? probes.map((probe) => `<div data-probe-status="${probe.status}"><strong>${escapeHtml(probe.targetLabel)}</strong><span>${formatCharacters(probe.sentCharacters)} → ${probe.receivedCharacters === null ? "—" : formatCharacters(probe.receivedCharacters)}</span><span>${statusLabel(probe.status)}</span><span>${probe.roundTripMs === null ? "—" : `${probe.roundTripMs} ms`}</span>${probe.error ? `<small>${escapeHtml(probe.error)}</small>` : ""}</div>`).join("") : '<p class="muted">Todavía no se ejecutaron pruebas.</p>'}</div>
    </div></details>`;
  }

  private renderCurrencyResourceControl(character: CharacterV2): string {
    const targets = this.transferTargetOptions(character.id);
    const normalizedCurrency = currencyFromCopper(currencyTotalInCopper(character.currency));
    const currencyControls = CURRENCY_DENOMINATIONS.map((denomination) => `<div class="currency-denomination-control" data-currency-control="${denomination.key}">
      <strong data-coin-kind="${denomination.key}" title="${denomination.label}"><span>${denomination.abbreviation}</span><small>${normalizedCurrency[denomination.key]}</small></strong>
      <input data-currency-amount="${denomination.key}" type="number" min="0" step="1" value="0" aria-label="Cantidad de ${denomination.label.toLowerCase()}">
    </div>`).join("");
    return `<details class="currency-manager">
      <summary class="inventory-utility-button">Monedas</summary>
      <div class="currency-manager-popover"><header><strong>Gestor de monedas</strong><small>Completá una o más cantidades y elegí una acción.</small></header><div class="currency-denomination-grid" aria-label="Gestor de monedas">${currencyControls}</div><label class="currency-transfer-target">Destinatario<select data-currency-batch-target><option value="">Seleccionar personaje…</option>${targets}</select></label><footer><button type="button" data-currency-batch-action="add" disabled>Agregar</button><button type="button" data-currency-batch-action="remove" disabled>Quitar</button><button type="button" data-currency-batch-action="transfer" disabled>Transferir</button><button type="button" data-reset-currency-controls>Resetear</button><button type="button" data-close-currency-manager>Cerrar</button></footer></div>
      <datalist id="equipment-catalog-names">${this.equipmentCatalog().map((item) => `<option value="${escapeHtml(this.inventoryDisplayName(item))}"></option>`).join("")}</datalist>
    </details>`;
  }

  private renderInventoryAttunementControl(character: CharacterV2, projection: InventoryProjection): string {
    const attunedItems = character.inventory.filter((item) => itemIsIdentified(item) && item.attuned);
    const pendingItems = character.inventory.filter((item) => itemIsIdentified(item) && item.requiresAttunement && item.equipped && !item.attuned);
    const available = Math.max(0, projection.maximumAttuned - projection.attuned);
    const itemList = (items: CharacterInventoryItemV2[]) => items.length
      ? `<ul>${items.map((item) => `<li>${escapeHtml(this.inventoryDisplayName(item))}</li>`).join("")}</ul>`
      : '<p class="muted">Ninguno.</p>';
    return `<details class="inventory-attunement-control"><summary class="inventory-utility-button" title="${available} espacios de sintonización libres">Sintonización <strong>${projection.attuned}/${projection.maximumAttuned}</strong></summary><div><p><strong>${available}</strong> espacios libres. Equipá un objeto que la requiera y usá <em>Sintonizar</em> en su tarjeta.</p><section><strong>Sintonizados</strong>${itemList(attunedItems)}</section>${pendingItems.length ? `<section><strong>Equipados pendientes</strong>${itemList(pendingItems)}</section>` : ""}</div></details>`;
  }

  private transferTargetOptions(sourceCharacterId: string): string {
    if (!this.snapshot) return "";
    return Object.values(this.snapshot.campaign.characters)
      .filter((character) => character.id !== sourceCharacterId && (!character.archived || this.runtime.allowArchivedCharacters))
      .sort((left, right) => left.name.localeCompare(right.name, "es", { sensitivity: "base" }))
      .map((character) => `<option value="${character.id}">${escapeHtml(character.name)}</option>`)
      .join("");
  }

  private renderConditionToggles(character: CharacterV2): string {
    const activeByKey = new Map(character.combat.conditions.map((condition) => [condition.key, condition]));
    const available = new Map<string, string>(playerConditions.map(([key, label]) => [key, label]));
    for (const condition of character.combat.conditions) {
      if (!available.has(condition.key)) available.set(condition.key, condition.label);
    }
    if (character.builder?.classKey === "barbarian") available.delete("raging");
    const conditions = [...available].map(([key, label]) => ({ key, label, active: activeByKey.get(key) ?? null }))
      .sort((left, right) => Number(!left.active) - Number(!right.active) || left.label.localeCompare(right.label, "es", { sensitivity: "base" }));
    return `<div class="condition-toggle-panel" aria-label="Condiciones"><small>Condiciones</small><div class="condition-toggle-list">${conditions.map(({ key, label, active }) => `<button type="button" class="condition-toggle ${active ? "active" : ""}" data-toggle-condition="${escapeHtml(key)}" data-condition-label="${escapeHtml(label)}" ${active ? `data-condition-id="${active.id}"` : ""} aria-pressed="${!!active}" title="${active ? "Desactivar" : "Activar"} ${escapeHtml(label)}">${escapeHtml(label)}</button>`).join("")}</div></div>`;
  }

  private renderActiveCharacterTab(
    character: CharacterV2,
    projection: CharacterStatisticsProjection,
  ): string {
    if (this.activeSheetTab === "summary") {
      return this.sheetMode === "edit"
        ? this.renderSummaryEditor(character, projection)
        : this.renderSummaryPlay(character, projection);
    }
    if (this.activeSheetTab === "actions") {
      return this.sheetMode === "edit"
        ? this.renderActions(character)
        : this.renderActionsPlay(character);
    }
    if (this.activeSheetTab === "spells") {
      return this.sheetMode === "edit"
        ? this.renderSpells(character)
        : this.renderSpellsPlay(character);
    }
    if (this.activeSheetTab === "inventory") return this.sheetMode === "edit" ? this.renderInventory(character) : this.renderInventoryPlay(character);
    if (this.activeSheetTab === "interactions") return this.renderMerchantInteractions(character, projection);
    if (this.activeSheetTab === "traits") return this.sheetMode === "edit" ? this.renderTraits(character) : this.renderTraitsPlay(character);
    if (this.activeSheetTab === "progression") return this.progressionPanel.render(character);
    if (this.activeSheetTab === "notes") return `${this.panelPresentation?'':'<div data-player-notes></div>'}<h3>Notas del personaje</h3>${this.sheetMode === "edit" ? this.renderNotes(character) : this.renderNotesPlay(character)}`;
    if (this.activeSheetTab === "extras") return this.sheetMode === "edit" ? this.renderExtras(character) : this.renderExtrasPlay(character);
    if (this.activeSheetTab === "lore") return this.loreBrowser?.render() ?? this.renderEmptyPanel("La biblioteca de campaña requiere una conexión con Supabase.");
    return this.renderSummaryPlay(character, projection);
  }

  private merchantInventory(shop: GmShop): CharacterInventoryItemV2[] {
    return this.linkedMerchantNpc(shop)?.inventory ?? [];
  }

  private linkedMerchantNpc(shop: GmShop): MonsterDefinition | null {
    const key = normalizedSearchText(shop.npcId ?? "");
    return key ? this.customMonsters.find((monster) => normalizedSearchText(monster.id) === key || normalizedSearchText(monster.name) === key) ?? null : null;
  }

  private formatCopper(value: number): string {
    return formatCurrencyInLargestDenominations(value);
  }

  private formatCurrencyValue(value: number): string {
    return formatCurrencyInLargestDenominations(value);
  }

  private merchantCartKey(characterId: string, shopName: string, mode: "buy" | "sell", itemId: string): string {
    return JSON.stringify([characterId, shopName, mode, itemId]);
  }

  private merchantCartQuantity(character: CharacterV2, shop: GmShop, mode: "buy" | "sell", item: CharacterInventoryItemV2): number {
    const key = this.merchantCartKey(character.id, shop.name, mode, item.id);
    const quantity = clampMerchantQuantity(this.merchantCartQuantities.get(key) ?? 0, item.quantity);
    if (quantity > 0) this.merchantCartQuantities.set(key, quantity); else this.merchantCartQuantities.delete(key);
    return quantity;
  }

  private setMerchantCartQuantity(character: CharacterV2, shop: GmShop, mode: "buy" | "sell", itemId: string, quantity: number, maximum: number): void {
    const key = this.merchantCartKey(character.id, shop.name, mode, itemId);
    const normalized = clampMerchantQuantity(quantity, maximum);
    if (normalized > 0) this.merchantCartQuantities.set(key, normalized); else this.merchantCartQuantities.delete(key);
  }

  private merchantCartSelection(shop: GmShop, character: CharacterV2): MerchantCartSelection {
    const interaction = this.merchantInteractionForCharacter(shop, character);
    const selections = (mode: "buy" | "sell", source: readonly CharacterInventoryItemV2[]): MerchantTradeSelection[] => source.flatMap((item) => {
      if (mode === "sell" && item.equipped) {
        this.setMerchantCartQuantity(character, shop, mode, item.id, 0, item.quantity);
        return [];
      }
      const quantity = this.merchantCartQuantity(character, shop, mode, item);
      return quantity > 0 ? [{ item, quantity, unitPriceCopper: inventoryCostInCopper(item.cost) }] : [];
    });
    const buy = selections("buy", this.merchantInventory(shop));
    const sell = selections("sell", character.inventory);
    const buySubtotal = buy.reduce((sum, entry) => sum + entry.unitPriceCopper * entry.quantity, 0);
    const sellSubtotal = sell.reduce((sum, entry) => sum + entry.unitPriceCopper * entry.quantity, 0);
    return { buy, sell, totals: merchantBarterTotals(buySubtotal, sellSubtotal, interaction.commissionPercent) };
  }

  private projectedMerchantCartCharacter(character: CharacterV2, cart: MerchantCartSelection): CharacterV2 {
    const inventory = character.inventory.map((item) => structuredClone(item));
    for (const selection of cart.sell) {
      const item = inventory.find((entry) => entry.id === selection.item.id);
      if (item) item.quantity = Math.max(0, item.quantity - selection.quantity);
    }
    for (const selection of cart.buy) {
      const transferable = { ...selection.item, equipped: false, attuned: false };
      const stack = inventory.find((entry) => inventoryItemsCanStack({ ...transferable, group: entry.group }, entry));
      if (stack) stack.quantity += selection.quantity;
      else inventory.push({ ...structuredClone(transferable), id: `cart:${selection.item.id}`, order: inventory.length, group: "backpack", quantity: selection.quantity });
    }
    return { ...character, inventory: inventory.filter((item) => item.quantity > 0) };
  }

  private renderMerchantMoneyMeter(owner: "character" | "merchant", currentCopper: number, deltaCopper: number): string {
    const projected = Math.max(0, currentCopper + deltaCopper);
    const scale = Math.max(1, currentCopper, projected);
    const percentage = projected / scale * 100;
    const label = owner === "character" ? "Tus monedas" : "Monedas comerciante";
    const adjustment = `${deltaCopper >= 0 ? "+" : "−"}${this.formatCurrencyValue(Math.abs(deltaCopper))}`;
    return `<div class="inventory-weight-meter merchant-money-meter ${owner === "merchant" ? "secondary" : "primary"}" data-merchant-money-meter data-balance-owner="${owner}" role="meter" aria-label="${label}: ${this.formatCurrencyValue(projected)} (${adjustment})" aria-valuemin="0" aria-valuemax="${scale}" aria-valuenow="${projected}" style="--merchant-money-share:${percentage}%"><div class="merchant-money-composition" aria-hidden="true"><i></i></div><span>${label}</span><strong>${this.formatCurrencyValue(projected)}</strong><em>${adjustment}</em></div>`;
  }

  private async refreshCustomContent(renderAfter = true): Promise<void> {
    if (!this.runtime.refreshCustomContent) return;
    const refresh = this.customContentRefreshPromise ?? this.runtime.refreshCustomContent();
    this.customContentRefreshPromise = refresh;
    const content = await refresh.finally(() => {
      if (this.customContentRefreshPromise === refresh) this.customContentRefreshPromise = null;
    });
    this.customSpells = content.spells;
    this.customEquipment = content.equipment;
    this.customMonsters = content.monsters;
    this.customShops = content.shops;
    if (renderAfter) this.render();
  }

  private renderMerchantWeightPreview(character: CharacterV2, cart: MerchantCartSelection): string {
    const projected = this.projectedMerchantCartCharacter(character, cart);
    return this.renderInventoryWeightMeter(projected, projectInventory(projected), {
      label: "Peso proyectado",
      className: "merchant-weight-preview",
      attributes: "data-merchant-weight-preview",
    });
  }

  private renderMerchantPrice(value: number): string {
    const currency = currencyFromCopper(Math.max(0, Math.trunc(value)));
    const visible = CURRENCY_DENOMINATIONS.filter((denomination) => currency[denomination.key] > 0);
    const denominations = visible.length ? visible : [CURRENCY_DENOMINATIONS.at(-1)!];
    return `<span class="merchant-price" aria-label="${escapeHtml(this.formatCurrencyValue(value))}">${denominations.map((denomination) =>
      `<span data-coin-kind="${denomination.key}" title="${denomination.label}"><strong>${currency[denomination.key]}</strong><small>${denomination.abbreviation}</small></span>`,
    ).join('<i aria-hidden="true">·</i>')}</span>`;
  }

  private renderCopperIndicator(value: number, label: string, className = ""): string {
    const currency = currencyFromCopper(Math.max(0, Math.trunc(value)));
    const visible = CURRENCY_DENOMINATIONS.filter((denomination) => currency[denomination.key] > 0);
    const denominations = visible.length ? visible : [CURRENCY_DENOMINATIONS.at(-1)!];
    const compactValue = denominations.map((denomination) =>
      `<span data-coin-kind="${denomination.key}" title="${denomination.label}"><strong>${currency[denomination.key]}</strong><small>${denomination.abbreviation}</small></span>`,
    ).join("");
    const accessibleValue = denominations.map((denomination) => `${currency[denomination.key]} ${denomination.abbreviation}`).join(", ");
    return `<div class="hero-currency-indicator${className ? ` ${className}` : ""}" aria-label="${escapeHtml(label)}: ${accessibleValue}" title="${accessibleValue}"><small>${escapeHtml(label)}</small><span class="currency-compact-value">${compactValue}</span></div>`;
  }

  private merchantSuspicionKey(shop: GmShop): string {
    return shop.npcId?.trim() || shop.name;
  }

  private merchantInteractionForCharacter(shop: GmShop, character: CharacterV2): ReturnType<typeof normalizeMerchantInteraction> {
    const interaction = normalizeMerchantInteraction(shop.interactions);
    return {
      ...interaction,
      theftsThisInteraction: character.commerce.suspicionByMerchant[this.merchantSuspicionKey(shop)] ?? interaction.theftsThisInteraction,
    };
  }

  private renderMerchantRollDialog(prepared: PreparedMerchantRoll): string {
    const quantities = prepared.selections.map((selection) => `<label class="merchant-roll-item"><span>${escapeHtml(this.inventoryDisplayName(selection.item))}</span><input data-merchant-roll-item-id="${escapeHtml(selection.item.id)}" type="number" min="1" max="${selection.item.quantity}" step="1" value="${selection.quantity}"><small>de ${selection.item.quantity}</small></label>`).join("");
    return `<dialog class="merchant-roll-dialog" open aria-labelledby="merchant-roll-title">
      <div class="merchant-roll-confirmation">
        <header><div><small>Acción preparada</small><strong id="merchant-roll-title">${escapeHtml(this.visibleItemNames(prepared.label))}</strong></div><button type="button" class="icon-button" data-merchant-action="cancel-roll" aria-label="Cerrar" title="Cerrar">×</button></header>
        <div class="merchant-roll-inputs"><label>Modificador del intento<input data-merchant-difficulty type="number" step="1" value="${prepared.difficulty}"></label>${quantities}</div>
        <p class="merchant-roll-equation" data-merchant-roll-equation>${prepared.breakdown.parts.map((part, index) => `${index ? " + " : ""}(${part.value})`).join("")} = <strong>CD ${prepared.breakdown.total}</strong></p>
        <div class="merchant-roll-breakdown" data-merchant-roll-breakdown>${prepared.breakdown.parts.map((part) => `<span><b>${escapeHtml(part.label)}</b><strong>${part.value >= 0 ? "+" : ""}${part.value}</strong><small>${escapeHtml(part.explanation)}</small></span>`).join("")}</div>
        <p class="merchant-roll-versus">Tirada del personaje: <strong data-merchant-roll-expression>${escapeHtml(prepared.rollExpression)}</strong> contra <strong data-merchant-roll-dc>CD ${prepared.breakdown.total}</strong>.</p>
        <footer><button type="button" data-merchant-action="roll-prepared">Tirar dado</button><button type="button" class="secondary-button" data-merchant-action="cancel-roll">Cancelar</button></footer>
      </div>
    </dialog>`;
  }

  private renderMerchantCartReview(shop: GmShop, character: CharacterV2, cart: MerchantCartSelection): string {
    const interaction = this.merchantInteractionForCharacter(shop, character);
    const playerFunds = currencyTotalInCopper(character.currency);
    const projectedPlayerFunds = playerFunds + cart.totals.characterCurrencyDeltaCopper;
    const projectedMerchantFunds = interaction.fundsCopper + cart.totals.merchantCurrencyDeltaCopper;
    const currentWeight = projectInventory(character).totalWeight;
    const projectedWeight = projectInventory(this.projectedMerchantCartCharacter(character, cart)).totalWeight;
    const lines = (entries: readonly MerchantTradeSelection[], mode: "buy" | "sell"): string => entries.map((entry) =>
      `<li><span><b>${escapeHtml(this.inventoryDisplayName(entry.item))}</b><small>${mode === "buy" ? "Recibís" : "Entregás"} ${entry.quantity} × ${this.formatCurrencyValue(entry.unitPriceCopper)}</small></span><strong>${this.formatCurrencyValue(entry.unitPriceCopper * entry.quantity)}</strong><button type="button" data-merchant-action="remove-cart-entry" data-cart-mode="${mode}" data-cart-item-id="${escapeHtml(entry.item.id)}" aria-label="Quitar ${escapeHtml(this.inventoryDisplayName(entry.item))} del carrito">×</button></li>`,
    ).join("");
    const settlement = cart.totals.characterCurrencyDeltaCopper < 0
      ? `Pagás ${this.formatCurrencyValue(-cart.totals.characterCurrencyDeltaCopper)}`
      : cart.totals.characterCurrencyDeltaCopper > 0
        ? `Recibís ${this.formatCurrencyValue(cart.totals.characterCurrencyDeltaCopper)}`
        : "No se intercambian monedas";
    const valid = cart.buy.length + cart.sell.length > 0 && projectedPlayerFunds >= 0 && projectedMerchantFunds >= 0 && interaction.barter && interaction.state === "active";
    return `<dialog class="merchant-cart-dialog merchant-roll-dialog" open aria-labelledby="merchant-cart-title"><div class="merchant-cart-review">
      <header><div><small>Confirmación del carrito</small><strong id="merchant-cart-title">Intercambio con ${escapeHtml(shop.name)}</strong></div><button type="button" class="icon-button" data-merchant-action="close-cart-review" aria-label="Cerrar">×</button></header>
      <div class="merchant-cart-columns"><section><h3>Comprás</h3>${cart.buy.length ? `<ul>${lines(cart.buy, "buy")}</ul>` : "<p>Sin objetos.</p>"}<footer>Valor <strong>${this.formatCurrencyValue(cart.totals.buySubtotalCopper)}</strong></footer></section><section><h3>Vendés</h3>${cart.sell.length ? `<ul>${lines(cart.sell, "sell")}</ul>` : "<p>Sin objetos.</p>"}<footer>Valor <strong>${this.formatCurrencyValue(cart.totals.sellSubtotalCopper)}</strong></footer></section></div>
      <section class="merchant-cart-settlement"><h3>Detalle del intercambio</h3><div><span>Diferencia de valor real<strong>${this.formatCurrencyValue(Math.abs(cart.totals.netBaseCopper))}</strong></span><span>Comisión ${interaction.commissionPercent}% sólo sobre la diferencia<strong>${this.formatCurrencyValue(cart.totals.commissionCopper)}</strong></span><span class="merchant-cart-final">Resultado<strong>${settlement}</strong></span></div></section>
      <div class="merchant-cart-projections"><span><small>Tus monedas</small><b>${this.formatCurrencyValue(playerFunds)} → ${projectedPlayerFunds >= 0 ? this.formatCurrencyValue(projectedPlayerFunds) : "Fondos insuficientes"}</b></span><span><small>Monedas comerciante</small><b>${this.formatCurrencyValue(interaction.fundsCopper)} → ${projectedMerchantFunds >= 0 ? this.formatCurrencyValue(projectedMerchantFunds) : "Fondos insuficientes"}</b></span><span><small>Peso del inventario</small><b>${currentWeight.toFixed(1)} → ${projectedWeight.toFixed(1)} lb</b></span></div>
      ${valid ? "" : '<p class="merchant-cart-warning">El intercambio cambió o no tiene fondos suficientes. Revisá el carrito antes de confirmar.</p>'}
      <footer class="merchant-cart-actions"><button type="button" class="secondary-button" data-merchant-action="clear-cart">Vaciar carrito</button><button type="button" class="secondary-button" data-merchant-action="close-cart-review">Seguir editando</button><button type="button" data-merchant-action="confirm-cart" ${valid ? "" : "disabled"}>Confirmar intercambio</button></footer>
    </div></dialog>`;
  }

  private renderMerchantInteractions(character: CharacterV2, projection: CharacterStatisticsProjection): string {
    const shops = this.customShops.filter((shop) => normalizeMerchantInteraction(shop.interactions).interaction && this.linkedMerchantNpc(shop));
    if (!shops.length) return this.renderEmptyPanel("No hay comerciantes con un NPC válido disponibles para interactuar.");
    const active = shops.find((shop) => shop.name === this.activeMerchantName) ?? null;
    const stateLabel = { active: "Activo", unconscious: "Inconsciente", dead: "Muerto" } as const;
    if (!active) return `<section class="play-section merchant-interactions"><div class="section-heading"><div><p class="eyebrow">NPC asociados</p><h2>Comerciantes</h2></div></div><div class="merchant-grid">${shops.map((shop) => {
      const interaction = this.merchantInteractionForCharacter(shop, character);
      const npc = this.linkedMerchantNpc(shop)!;
      const statistics = merchantNpcStatistics(npc);
      return `<article class="play-card merchant-card" data-merchant-card="${escapeHtml(shop.name)}"><header><div><span class="card-kicker">${escapeHtml(npc.name)}</span><h3>${escapeHtml(shop.name)}</h3></div><div class="merchant-card-heading-tools">${this.renderCopperIndicator(interaction.fundsCopper, "Fondos", "merchant-funds-indicator")}<span class="merchant-state" data-state="${interaction.state}">${stateLabel[interaction.state]}</span></div></header><div class="merchant-compact-facts"><span>Reputación <strong>${interaction.reputation}</strong></span><span>Comisión <strong>${interaction.commissionPercent}%</strong></span><span>Sospecha <strong>+${merchantSuspicionDifficulty(interaction)} CD</strong></span><span>CAR <strong>${statistics.charisma >= 0 ? "+" : ""}${statistics.charisma}</strong></span><span>PER <strong>${statistics.perception >= 0 ? "+" : ""}${statistics.perception}</strong></span></div><button type="button" data-merchant-action="interact">Abrir</button></article>`;
    }).join("")}</div></section>`;
    const interaction = this.merchantInteractionForCharacter(active, character);
    const npc = this.linkedMerchantNpc(active)!;
    const statistics = merchantNpcStatistics(npc);
    const canTrade = interaction.barter && interaction.state === "active";
    const buyAvailable = canTrade || interaction.state === "active" && (interaction.steal || interaction.assault) || merchantCanBeLooted(interaction);
    const sellAvailable = canTrade || interaction.state === "active" && interaction.plantEvidence;
    if (this.merchantMode === "buy" && !buyAvailable && sellAvailable) this.merchantMode = "sell";
    if (this.merchantMode === "sell" && !sellAvailable && buyAvailable) this.merchantMode = "buy";
    if (!canTrade) this.merchantCartReviewShopName = null;
    const cart = this.merchantCartSelection(active, character);
    const merchantInventory = this.merchantInventory(active);
    const availableItems = this.merchantMode === "buy" ? merchantInventory : character.inventory;
    const shownItems = availableItems.filter((item) => this.inventoryIsVisible(item));
    const canUseBuyMode = (interaction.state === "active" && (interaction.barter || interaction.steal || interaction.assault)) || merchantCanBeLooted(interaction);
    const canUseSellMode = interaction.state === "active" && (interaction.barter || interaction.plantEvidence);
    const canSelectInCurrentMode = this.merchantMode === "buy" ? canUseBuyMode : canUseSellMode;
    let commerceCards = shownItems.map((item) => this.renderInventoryPlayCard(character, item, false, {
      mode: this.merchantMode,
      unitPriceCopper: inventoryCostInCopper(item.cost),
      selectedQuantity: this.merchantCartQuantity(character, active, this.merchantMode, item),
      ownedQuantity: this.merchantMode === "buy" ? character.inventory.filter((owned) => normalizedSearchText(owned.name) === normalizedSearchText(item.name)).reduce((sum, owned) => sum + owned.quantity, 0) : 0,
      disabled: !canSelectInCurrentMode || (this.merchantMode === "sell" && item.equipped),
      ...(this.merchantMode === "buy" && interaction.steal && interaction.state === "active"
        ? { itemChallenge: { action: "pilfer-item" as const, label: "Hurtar", dc: merchantPilferTarget(interaction, statistics.perception, item) } }
        : this.merchantMode === "sell" && interaction.plantEvidence && interaction.state === "active"
          ? { itemChallenge: { action: "plant-item" as const, label: "Implantar", dc: merchantPilferTarget(interaction, statistics.perception, item) } }
          : {}),
    })).join("");
    const challengeDc = merchantChallengeTarget(interaction, statistics.charisma);
    const assaultModifier = strengthBasedIntimidationModifier(projection);
    const prepared = this.preparedMerchantRoll?.shopName === active.name ? this.preparedMerchantRoll : null;
    const cartUnits = [...cart.buy, ...cart.sell].reduce((sum, entry) => sum + entry.quantity, 0);
    const playerFunds = currencyTotalInCopper(character.currency);
    const projectedPlayerFunds = playerFunds + cart.totals.characterCurrencyDeltaCopper;
    const projectedMerchantFunds = interaction.fundsCopper + cart.totals.merchantCurrencyDeltaCopper;
    const cartValid = cartUnits > 0 && interaction.barter && interaction.state === "active" && projectedPlayerFunds >= 0 && projectedMerchantFunds >= 0;
    const actionButton = (action: string, label: string, dc: number): string => `<button type="button" data-merchant-action="${action}" data-merchant-base-dc="${dc}" data-merchant-dc-label="${escapeHtml(label)}" ${interaction.state === "active" ? "" : "disabled"}><span>${escapeHtml(label)}</span><strong>CD ${dc}</strong></button>`;
    return `<section class="play-section merchant-interactions" data-merchant-card="${escapeHtml(active.name)}">
      <div class="section-heading merchant-detail-heading"><div><p class="eyebrow">NPC asociado · ${escapeHtml(npc.name)}</p><h2>${escapeHtml(active.name)}</h2></div><div class="merchant-heading-tools"><span class="merchant-state" data-state="${interaction.state}">${stateLabel[interaction.state]}</span><button type="button" class="secondary-button merchant-back-button" data-merchant-action="back">Volver</button></div></div>
      <div class="merchant-stat-ledger"><section><small>Trato</small><span><b>Reputación</b><strong>${interaction.reputation}</strong></span><span><b>Comisión</b><strong>${interaction.commissionPercent}%</strong></span><span><b>Sospecha</b><strong>+${merchantSuspicionDifficulty(interaction)} CD</strong></span></section><section><small>Defensas del NPC</small><span><b>CAR</b><strong>${statistics.charisma >= 0 ? "+" : ""}${statistics.charisma}</strong></span><span><b>PER</b><strong>${statistics.perception >= 0 ? "+" : ""}${statistics.perception}</strong></span></section><section><small>Tus pruebas</small><span><b>Persuasión</b><strong>${projection.skills.persuasion >= 0 ? "+" : ""}${projection.skills.persuasion}</strong></span><span><b>Intimidación</b><strong>${projection.skills.intimidation >= 0 ? "+" : ""}${projection.skills.intimidation}</strong></span><span><b>Asalto (FUE)</b><strong>${assaultModifier >= 0 ? "+" : ""}${assaultModifier}</strong></span><span><b>Juego de manos</b><strong>${projection.skills.sleightOfHand >= 0 ? "+" : ""}${projection.skills.sleightOfHand}</strong></span></section></div>
      <nav class="merchant-commerce-mode-switch" aria-label="Sección del intercambio">${canUseBuyMode ? `<button type="button" data-merchant-mode="buy" class="buy ${this.merchantMode === "buy" ? "active" : ""}" aria-pressed="${this.merchantMode === "buy"}"><span>${canTrade ? "Comprar" : "Inventario del comerciante"}</span><small>${cart.buy.reduce((sum, entry) => sum + entry.quantity, 0)} en carrito</small></button>` : ""}${canUseSellMode ? `<button type="button" data-merchant-mode="sell" class="sell ${this.merchantMode === "sell" ? "active" : ""}" aria-pressed="${this.merchantMode === "sell"}"><span>${canTrade ? "Vender" : "Mis objetos"}</span><small>${cart.sell.reduce((sum, entry) => sum + entry.quantity, 0)} en carrito</small></button>` : ""}</nav>
      <div class="merchant-operation-summary"><div class="merchant-resource-stack">${this.renderMerchantMoneyMeter("character", playerFunds, canTrade ? cart.totals.characterCurrencyDeltaCopper : 0)}${this.renderMerchantMoneyMeter("merchant", interaction.fundsCopper, canTrade ? cart.totals.merchantCurrencyDeltaCopper : 0)}${this.renderMerchantWeightPreview(character, cart)}</div>${canTrade ? `<button type="button" class="merchant-cart-button" data-merchant-action="open-cart-review" ${cartValid ? "" : "disabled"}><span>Revisar intercambio</span><strong>${cartUnits} objeto${cartUnits === 1 ? "" : "s"}</strong></button>` : ""}</div>
      <nav class="merchant-action-bar merchant-secondary-actions" aria-label="Otras acciones del comerciante">${interaction.negotiation ? actionButton("persuade", "Persuadir", challengeDc) : ""}${interaction.intimidation ? actionButton("intimidate", "Intimidar", challengeDc) : ""}${interaction.assault && interaction.state === "active" ? `<button type="button" data-merchant-action="assault-selected" data-merchant-base-dc="${challengeDc}" data-merchant-dc-label="Asaltar" disabled><span>Asaltar</span><strong>CD ${challengeDc}</strong></button>` : ""}${merchantCanBeLooted(interaction) ? '<button type="button" data-merchant-action="loot-selected" disabled><span>Saquear</span></button>' : ""}</nav>
      ${this.renderInventoryDiscoveryTools(character, { allowCatalog: false, showResources: false, source: availableItems })}
      <div class="inventory-dense-list merchant-inventory-list">${commerceCards || `<div class="sheet-empty"><p>No hay objetos que coincidan con la búsqueda y los filtros.</p></div>`}</div>
      ${prepared ? this.renderMerchantRollDialog(prepared) : ""}
      ${this.merchantCartReviewShopName === active.name ? this.renderMerchantCartReview(active, character, cart) : ""}
    </section>`;
  }

  private renderSummaryEditor(character: CharacterV2, projection: CharacterStatisticsProjection): string {
    const signed = (value: number): string => value >= 0 ? `+${value}` : String(value);
    return `<form id="character-form" class="summary-editor" data-character-id="${character.id}" data-character-revision="${character.revision}"><input type="hidden" name="color" value="${character.color}">
        <div class="section-heading"><div><p class="eyebrow">Datos fundamentales</p><h2>Editar resumen</h2></div><button type="submit">Guardar cambios</button></div>
        <fieldset class="identity-editor"><legend>Identidad</legend><div class="field-grid identity-field-grid">
          ${textInput("name", "Nombre", character.name)}
          ${textInput("className", "Clase(s)", character.identity.className)}
          ${textInput("subclass", "Subclase(s)", character.identity.subclass)}
          ${numberInput("level", "Nivel", character.identity.level, 0)}
          ${numberInput("experience", "Experiencia", character.identity.experience, 0)}
          ${textInput("species", "Raza", character.identity.species)}
          ${textInput("subrace", "Subraza", character.identity.subrace)}
          ${textInput("background", "Trasfondo", character.identity.background)}
          ${textInput("alignment", "Alineamiento", character.identity.alignment)}
        </div></fieldset>
        <fieldset><legend>Características</legend><div class="field-grid compact">
          ${numberInput("strength", `FUE ${signed(projection.abilityModifiers.strength)}`, character.abilities.strength)}
          ${numberInput("dexterity", `DES ${signed(projection.abilityModifiers.dexterity)}`, character.abilities.dexterity)}
          ${numberInput("constitution", `CON ${signed(projection.abilityModifiers.constitution)}`, character.abilities.constitution)}
          ${numberInput("intelligence", `INT ${signed(projection.abilityModifiers.intelligence)}`, character.abilities.intelligence)}
          ${numberInput("wisdom", `SAB ${signed(projection.abilityModifiers.wisdom)}`, character.abilities.wisdom)}
          ${numberInput("charisma", `CAR ${signed(projection.abilityModifiers.charisma)}`, character.abilities.charisma)}
        </div></fieldset>
        ${this.renderChecks(character, projection)}
        <fieldset><legend>Competencias adicionales</legend><div class="field-grid">
          <label>Armas<textarea name="proficiencyWeapons" placeholder="Una por línea o separadas por coma">${escapeHtml(character.proficiencies.weapons.join("\n"))}</textarea></label>
          <label>Armaduras<textarea name="proficiencyArmor" placeholder="Una por línea o separadas por coma">${escapeHtml(character.proficiencies.armor.join("\n"))}</textarea></label>
          <label>Idiomas<textarea name="proficiencyLanguages" placeholder="Uno por línea o separados por coma">${escapeHtml(character.proficiencies.languages.join("\n"))}</textarea></label>
          <label>Herramientas<textarea name="proficiencyTools" placeholder="Una por línea o separadas por coma">${escapeHtml(character.proficiencies.tools.join("\n"))}</textarea></label>
        </div></fieldset>
        <fieldset><legend>Combate</legend><div class="field-grid">
          ${numberInput("armorClass", "Clase de armadura", character.combat.armorClass)}
          ${textInput("speed", "Velocidad", character.combat.speed)}
          ${textInput("initiative", "Iniciativa", character.combat.initiative)}
          ${numberInput("hpCurrent", "PG actuales", character.combat.hitPoints.current)}
          ${numberInput("hpMaximum", "PG máximos", character.combat.hitPoints.maximum, 0)}
          ${numberInput("hpTemporary", "PG temporales", character.combat.hitPoints.temporary, 0)}
          ${numberInput("hitDiceRemaining", "Dados de golpe restantes", character.combat.hitDice.remaining, 0)}
          <label>Tipo de dado<select name="hitDieSize">${[4, 6, 8, 10, 12, 20].map((size) => `<option value="${size}" ${size === character.combat.hitDice.dieSize ? "selected" : ""}>d${size}</option>`).join("")}</select></label>
          ${numberInput("exhaustion", "Agotamiento", character.combat.exhaustion, 0)}
          <label class="checkbox"><input name="inspiration" type="checkbox" ${character.combat.inspiration ? "checked" : ""}> Inspiración</label>
        </div></fieldset>
      </form>`;
  }

  private renderSummaryPlay(character: CharacterV2, projection: CharacterStatisticsProjection): string {
    const signed = (value: number): string => value >= 0 ? `+${value}` : String(value);
    const abilityLabels = ABILITY_ABBREVIATIONS;
    const proficiencyGroups = [
      { key: "weapons", label: "Armas", values: character.proficiencies.weapons },
      { key: "armor", label: "Armaduras", values: character.proficiencies.armor },
      { key: "tools", label: "Herramientas", values: character.proficiencies.tools },
      { key: "languages", label: "Idiomas", values: character.proficiencies.languages },
    ] as const;
    const proficiencyCount = proficiencyGroups.reduce((total, group) => total + group.values.length, 0);
    const activeEffects = [
      ...character.inventory.filter(item=>item.equipped&&(!item.requiresAttunement||item.attuned)&&!equipmentBearerIssue(character,item)&&equipmentFlightRule(item)&&(equipmentFlightState(item).flying||equipmentFlightState(item).descending)).map(item=>({source:item.name,description:equipmentFlightState(item).flying?`Vuelo activo: velocidad igual a caminar (${character.combat.speed}).`:`Descenso controlado: ${equipmentFlightState(item).altitudeFeet} pies hasta el suelo.`,kind:"Objeto"})),
      ...character.spellcasting.spells.filter((spell) => spell.effect.active && spell.effect.description.trim()).map((spell) => ({ source: spell.name, description: spell.effect.description, kind: "Conjuro" })),
      ...character.inventory.filter((item) => itemIsIdentified(item) && item.equipped && (!item.requiresAttunement || item.attuned) && item.effect.active && item.effect.description.trim()).map((item) => ({ source: item.name, description: item.effect.description, kind: "Objeto" })),
      ...character.inventory.flatMap((item) => itemIsIdentified(item) && item.equipped && (!item.requiresAttunement || item.attuned) ? item.features.filter((feature) => feature.active && feature.description.trim()).map((feature) => ({ source: `${item.name} · ${feature.name}`, description: feature.description, kind: inventoryFeatureKindLabel(feature.kind) })) : []),
      ...character.traits.flatMap((group) => group.traits).filter((trait) => trait.effect.active && trait.effect.description.trim()).map((trait) => ({ source: trait.name, description: trait.effect.description, kind: "Rasgo" })),
    ];
    return `<div class="play-dashboard">
      ${this.renderResourcePanel(character)}
      ${renderRoguePanel(character)}${renderBarbarianPanel(character)}${renderBardPanel(character)}${renderDruidPanel(character)}${renderMartialPanel(character)}${renderSorcererPanel(character)}${renderRangerPanel(character)}
      ${activeEffects.length ? `<section class="active-effects" aria-label="Efectos activos"><div class="section-heading"><h2>Efectos activos</h2><span>${activeEffects.length}</span></div><div>${activeEffects.map((effect) => `<article><span>${effect.kind}</span><strong>${escapeHtml(effect.source)}</strong><p>${escapeHtml(effect.description)}</p></article>`).join("")}</div></section>` : ""}
      <section class="play-section checks-play-section" aria-label="Características, habilidades y salvaciones">
        <div class="ability-cards">${(Object.keys(abilityLabels) as (keyof CharacterV2["abilities"])[]).map((key) => {
          const mode = projectAdjustedRollMode(character, "skills", [key, abilityLabels[key]], "normal");
          return `<button type="button" class="ability-card roll-button" data-roll-name="Prueba de ${abilityLabels[key]}" data-roll-expression="1d20${signed(projectAbilityCheckModifier(character, key))}" data-roll-mode="${mode}"><span>${abilityLabels[key]}</span><strong>${signed(projection.abilityModifiers[key])}</strong><small title="Base: ${character.abilities[key]}${character.equipmentBenefits.some(b=>b.ability===key)?` · Máximo: ${projectAbilityMaximum(character,key)}${character.equipmentBenefits.filter(b=>b.ability===key).map(b=>` · ${escapeHtml(b.name)}: +${b.increase} permanente`).join("")}`:""}">${projection.abilityScores[key]}</small></button>`;
        }).join("")}</div>
        <div class="passive-score-strip" title="Puntuaciones pasivas" aria-label="Puntuaciones pasivas"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.5-5 9.5-5 9.5 5 9.5 5-3.5 5-9.5 5-9.5-5-9.5-5Z"></path><circle cx="12" cy="12" r="2.5"></circle></svg><div><span>Percepción</span><strong>${projection.passives.perception}</strong></div><div><span>Investigación</span><strong>${projection.passives.investigation}</strong></div><div><span>Perspicacia</span><strong>${projection.passives.insight}</strong></div></div>
        <div class="checks-roll-layout"><div class="quick-roll-list skills">${(Object.keys(SKILL_DEFINITIONS) as SkillKey[]).map((key) => {
          const definition = SKILL_DEFINITIONS[key];
          const state = character.checks.skills[key];
          const mode = projectAdjustedRollMode(character, "skills", [key, definition.label], state.rollMode);
          return `<button type="button" class="quick-roll roll-button" title="${rogueSkillMinimum(character,key) > 1 ? "Talento Seguro: aplic\u00e1 m\u00ednimo 10 al d20 desde Talentos de P\u00edcaro" : ""}" data-roll-name="${escapeHtml(definition.label)}" data-roll-expression="1d20${signed(projection.skills[key])}" data-roll-mode="${mode}"><span>${state.proficiency === 2 ? "◆" : state.proficiency === 1 ? "●" : state.proficiency === 0.5 ? "◐" : "○"} ${escapeHtml(definition.label)}</span><strong>${signed(projection.skills[key])}</strong></button>`;
        }).join("")}</div><div class="quick-roll-list saves">${(Object.keys(SAVE_DEFINITIONS) as SaveKey[]).map((key) => {
          const definition = SAVE_DEFINITIONS[key];
          const state = character.checks.savingThrows[key];
          const mode = projectAdjustedRollMode(character, "saves", [key, key.slice(0, 3)], state.rollMode);
          return `<button type="button" class="quick-roll roll-button" data-roll-name="Salvación de ${escapeHtml(definition.label)}" data-roll-expression="1d20${signed(projection.savingThrows[key])}" data-roll-mode="${mode}"><span>${state.proficiency > 0 ? "●" : "○"} Sal. de ${ABILITY_ABBREVIATIONS[key]}</span><strong>${signed(projection.savingThrows[key])}</strong></button>`;
        }).join("")}</div>
        </div>
        ${this.renderConditionToggles(character)}
      </section>
      <section class="play-section proficiency-section"><div class="section-heading"><h2>Competencias</h2><span>${proficiencyCount}</span></div><div class="proficiency-groups">${proficiencyGroups.map((group) => `<article class="proficiency-group" data-proficiency-group="${group.key}"><header><strong>${group.label}</strong><span>${group.values.length}</span></header><div class="tag-list">${group.values.length ? group.values.map((value) => `<span>${escapeHtml(value)}</span>`).join("") : '<span class="muted">Ninguna</span>'}</div></article>`).join("")}</div></section>
    </div>`;
  }

  private renderEmptyPanel(message: string): string {
    return renderUiEmptyState({
      title: "Nada que mostrar todavía",
      text: message,
      className: "sheet-empty",
      ...(this.sheetMode === "play" ? { action: { label: "Abrir modo Edición", attributes: { "data-sheet-mode-choice": "edit" } } } : {}),
    });
  }

  private renderActionFilterBar(character: CharacterV2): string {
    const filters: readonly [string, string][] = [["all", "Todas"], ["attack", "Ataques"], ["action", "Acciones"], ["bonus-action", "Adicionales"], ["reaction", "Reacciones"], ["other", "Otras"]];
    const featureKinds = character.inventory.flatMap((item) => itemIsIdentified(item) && item.equipped ? item.features.filter((feature) => feature.showInActions || ["action", "bonus-action", "reaction"].includes(feature.kind)) : []);
    return `<nav class="filter-bar" aria-label="Filtrar acciones">${filters.map(([value, label]) => {
      const featureCount = value === "all"
        ? featureKinds.length
        : featureKinds.filter((feature) => value === "other" ? !["action", "bonus-action", "reaction"].includes(feature.kind) : feature.kind === value).length;
      const count = (value === "all" ? character.actions.length : character.actions.filter((action) => action.categories.includes(value as CharacterActionV2["categories"][number])).length) + featureCount;
      return `<button type="button" data-action-filter="${value}" class="${this.actionFilter === value ? "active" : ""}"><span>${label}</span><strong>${count}</strong></button>`;
    }).join("")}</nav>`;
  }

  private renderSpellFilterBar(character: CharacterV2): string {
    const labels = ["Trucos", "N1", "N2", "N3", "N4", "N5", "N6", "N7", "N8", "N9"];
    const filters = ["all", ...Array.from({ length: 10 }, (_, level) => String(level))];
    const sourceSpells = this.spellSourceEntries(character).map(({ spell }) => spell);
    return `<nav class="filter-bar spell-filter-bar" aria-label="Filtrar conjuros">${filters.map((value) => {
      const spells = value === "all" ? sourceSpells : sourceSpells.filter((spell) => spell.level === Number(value));
      const prepared = spells.filter((spell) => spell.prepared).length;
      const slot = value !== "all" && Number(value) > 0 ? projectEquipmentSpellSlots(character, Number(value)) : undefined;
      const label = value === "all" ? "Todos" : labels[Number(value)]!;
      const slotText = slot && slot.maximum > 0 ? ` · ${Math.max(0, slot.maximum - slot.used)} disp./${slot.used} usados` : "";
      const marks = slot && slot.maximum > 0
        ? `${Array.from({ length: Math.max(0, slot.maximum - slot.used) }, () => '<i class="available">O</i>').join("")}${Array.from({ length: slot.used }, () => '<i class="used">X</i>').join("")}`
        : "";
      return `<button type="button" data-spell-filter="${value}" class="${this.spellFilter === value ? "active" : ""}" title="${spells.length} visibles · ${prepared} preparados${slotText}"><span>${label}</span><strong>${spells.length}/${prepared}</strong>${marks ? `<small class="slot-marks">${marks}</small>` : ""}</button>`;
    }).join("")}</nav>`;
  }

  private isFavoriteSpell(character: CharacterV2, spellName: string): boolean {
    const normalizedName = normalizedSearchText(spellName);
    return character.spellcasting.favoriteSpells.some((name) => normalizedSearchText(name) === normalizedName);
  }

  private spellMatchesProperty(character: CharacterV2, spell: CharacterSpellV2, filter: string): boolean {
    const definition = spell.definition;
    if (filter === "prepared") return spell.prepared;
    if (filter === "favorite") return this.isFavoriteSpell(character, spell.name);
    if (filter === "ritual") return definition?.ritual ?? false;
    if (filter === "concentration") return definition?.concentration ?? false;
    if (filter === "attack") return definition?.attackType === "attack";
    if (filter === "save") return definition?.attackType === "save";
    return true;
  }

  private spellMatchesProperties(character: CharacterV2, spell: CharacterSpellV2, known = true, ignoreFacet?: SpellPersonalFacet): boolean {
    const definition = spell.definition;
    const matchesProperties = [...this.spellPropertyFilters].every((filter) => this.spellMatchesProperty(character, spell, filter));
    const tags = this.spellTags(definition);
    const classes = definition?.classes ?? [];
    const personal = this.spellFilterInfo(character, spell, known);
    return matchesProperties &&
      (Object.keys(this.spellPersonalFilters) as SpellPersonalFacet[]).every((facet) => facet === ignoreFacet || this.spellPersonalFilters[facet].size === 0 || this.spellPersonalFilters[facet].has(personal[facet])) &&
      (this.spellTagFilters.size === 0 || tags.some((tag) => [...this.spellTagFilters].some((selected) => normalizedSearchText(selected) === normalizedSearchText(tag)))) &&
      (this.spellClassFilters.size === 0 || classes.some((spellClass) => this.spellClassFilters.has(spellClass)));
  }

  private spellTags(definition: SpellDefinition | null): string[] {
    if (!definition) return [];
    return catalogTags(definition.catalog ? definition : this.findSpell(definition.name) ?? definition);
  }

  private spellSourceEntries(character: CharacterV2): { spell: CharacterSpellV2; known: boolean }[] {
    if (this.spellFilterCharacterId !== character.id) {
      if (this.spellFilterCharacterId !== null) this.clearSpellPersonalFilters();
      this.spellFilterCharacterId = character.id;
    }
    const knownNames = new Set(character.spellcasting.spells.map((spell) => normalizedSearchText(spell.name)));
    const availableCatalog = this.includeUnknownSpells ? this.spellCatalog() : [];
    const unknownSpells: CharacterSpellV2[] = availableCatalog
        .filter((definition) => !knownNames.has(normalizedSearchText(definition.name)))
        .map((definition, index) => ({
          id: `catalog_${String(index).padStart(24, "0")}`,
          order: index,
          name: definition.name,
          level: definition.level,
          prepared: false,
          casting: null,
          definition,
          effect: { description: "", active: false },
        }));
    return [
      ...character.spellcasting.spells.map((spell) => ({ spell: this.spellWithCatalogDefinition(spell), known: true })),
      ...unknownSpells.map((spell) => ({ spell, known: false })),
    ];
  }

  private visibleSpellEntries(character: CharacterV2): SpellViewEntry[] {
    const query = normalizedSearchText(this.spellSearch);
    return this.spellSourceEntries(character)
      .filter(({ spell }) => this.spellFilter === "all" || spell.level === Number(this.spellFilter))
      .filter(({ spell, known }) => this.spellMatchesProperties(character, spell, known))
      .filter(({ spell }) => !query || this.spellSearchValue(spell).includes(query))
      .map(({ spell, known }) => ({ spell, known, favorite: this.isFavoriteSpell(character, spell.name) }))
      .sort((left, right) => {
        const leftRank = left.known ? left.spell.prepared || left.spell.level === 0 ? 0 : 1 : 2;
        const rightRank = right.known ? right.spell.prepared || right.spell.level === 0 ? 0 : 1 : 2;
        return leftRank - rightRank ||
          left.spell.name.localeCompare(right.spell.name, "es", { sensitivity: "base" });
      });
  }

  private spellSearchValue(spell: CharacterSpellV2): string {
    const definition = spell.definition;
    return normalizedSearchText([
      spell.name, definition?.school ?? "", ...(definition?.classes ?? []), ...spellClassLabels(definition?.classes ?? []),
      definition?.description ?? "", definition?.components ?? "",
      definition?.damageType ?? "", definition?.castingTime ?? "",
      ...this.spellTags(definition),
    ].join(" "));
  }

  private renderSpellSearchRow(includeDescriptionToggle = true): string {
    return `<div class="spell-search-row"><label class="spell-search"><span>Buscar</span><input id="spell-search" type="search" value="${escapeHtml(this.spellSearch)}" placeholder="Nombre, escuela, efecto…"></label>${includeDescriptionToggle ? `<button type="button" class="description-toggle" data-toggle-spell-descriptions aria-pressed="${this.showSpellDescriptions}">${this.showSpellDescriptions ? "Ocultar descripciones" : "Mostrar descripciones"}</button>` : ""}</div>`;
  }

  private renderSpellPropertyFilters(character: CharacterV2, includeCatalog = true): string {
    const filters: readonly [string, string][] = [["favorite", "Favoritos"], ["ritual", "Ritual"], ["concentration", "Concentración"], ["attack", "Ataque"], ["save", "Salvación"]];
    const sourceSpells = this.spellSourceEntries(character).map(({ spell }) => spell);
    const tags = uniqueLabels([...this.spellCatalog().flatMap((spell) => catalogTags(spell)),...sourceSpells.flatMap((spell) => catalogTags(spell.definition))]);
    const classes = uniqueLabels([
      ...sourceSpells.flatMap((spell) => spell.definition?.classes ?? []),
      ...this.spellCatalog().flatMap((spell) => spell.classes),
    ]);
    const noFilters = this.spellPropertyFilters.size === 0 && this.spellTagFilters.size === 0 && this.spellClassFilters.size === 0 && Object.values(this.spellPersonalFilters).every((selected) => selected.size === 0);
    const tagMenu = tags.length ? `<details class="gm-filter-group player-filter-group ${this.spellTagFilters.size ? "active" : ""}"><summary>Fuente${this.spellTagFilters.size ? `<strong>${this.spellTagFilters.size}</strong>` : ""}</summary><div>${tags.map((tag) => `<button type="button" data-spell-tag-filter="${escapeHtml(tag)}" class="${this.spellTagFilters.has(tag) ? "active" : ""}" aria-pressed="${this.spellTagFilters.has(tag)}">${escapeHtml(spellSourceLabel(tag))}</button>`).join("")}</div></details>` : "";
    const classMenu = classes.length ? `<details class="gm-filter-group player-filter-group ${this.spellClassFilters.size ? "active" : ""}"><summary>Lista de clase${this.spellClassFilters.size ? `<strong>${this.spellClassFilters.size}</strong>` : ""}</summary><div>${classes.map((spellClass) => `<button type="button" data-spell-class-filter="${escapeHtml(spellClass)}" class="${this.spellClassFilters.has(spellClass) ? "active" : ""}" aria-pressed="${this.spellClassFilters.has(spellClass)}">${escapeHtml(spellClassLabel(spellClass))}</button>`).join("")}</div></details>` : "";
    return `<nav class="filter-bar property-filter" aria-label="Filtros de conjuros"><button type="button" data-clear-spell-properties class="${noFilters ? "active" : ""}" aria-pressed="${noFilters}">Limpiar</button>${filters.map(([value, label]) => `<button type="button" data-spell-property-filter="${value}" class="${this.spellPropertyFilters.has(value) ? "active" : ""}" aria-pressed="${this.spellPropertyFilters.has(value)}"><span>${label}</span><strong>${sourceSpells.filter((spell) => this.spellMatchesProperty(character, spell, value)).length}</strong></button>`).join("")}${this.renderSpellPersonalFilters(character)}${classMenu}${tagMenu}${includeCatalog ? `<button type="button" class="catalog-toggle ${this.includeUnknownSpells ? "active" : ""}" data-include-unknown-spells aria-pressed="${this.includeUnknownSpells}" title="${this.includeUnknownSpells ? "Ocultar" : "Mostrar"} conjuros que el personaje no conoce"><span>Catálogo</span></button>` : ""}</nav>`;
  }

  private spellFilterInfo(character: CharacterV2, spell: CharacterSpellV2, known: boolean) {
    return { ...spellPersonalInfo(character, spell, known), availability: known ? spellLaunchState(character, spell).canLaunch ? "ready" : "unready" : "unlearned" };
  }

  private clearSpellPersonalFilters(): void {
    Object.values(this.spellPersonalFilters).forEach((selected) => selected.clear());
  }

  private renderSpellPersonalFilters(character: CharacterV2): string {
    const entries = this.spellSourceEntries(character);
    const query = normalizedSearchText(this.spellSearch);
    const facets: [SpellPersonalFacet, string][] = [["learning", "Aprendido por"], ["availability", "Disponibilidad"], ["ability", "Característica"]];
    return facets.map(([facet, title]) => {
      const selected = this.spellPersonalFilters[facet];
      const choices = new Map<string, string>();
      if (facet === "availability") { choices.set("ready", "Listos para usar"); choices.set("unready", "No listos para usar"); }
      else for (const { spell, known } of entries) {
        const info = spellPersonalInfo(character, spell, known), value = info[facet];
        const label = facet === "learning" ? info.learningLabel : value === "unassigned" ? "Sin asignar" : SPELL_ABILITY_LABELS[value as keyof typeof SPELL_ABILITY_LABELS];
        if (facet !== "ability" || known) choices.set(value, label);
      }
      for (const value of selected) if (!choices.has(value)) choices.set(value, facet === "ability" ? SPELL_ABILITY_LABELS[value as keyof typeof SPELL_ABILITY_LABELS] ?? "Sin asignar" : "Sin resultados");
      if (!choices.size) return "";
      const candidates = entries.filter(({ spell, known }) => (this.spellFilter === "all" || spell.level === Number(this.spellFilter)) && (!query || this.spellSearchValue(spell).includes(query)) && this.spellMatchesProperties(character, spell, known, facet));
      const options = [...choices];
      if (facet !== "availability") options.sort((a, b) => a[1].localeCompare(b[1], "es"));
      const clear = `<button type="button" data-clear-spell-personal-filter="${facet}" class="${selected.size ? "" : "active"}" aria-pressed="${!selected.size}">Sin filtro</button>`;
      const selection = [...selected].map((value) => choices.get(value) ?? value).join(", ");
      return `<details class="gm-filter-group player-filter-group spell-personal-filter ${selected.size ? "active" : ""}" data-spell-facet-menu="${facet}"><summary><span>${title}${selection ? `<small class="spell-filter-current">${escapeHtml(selection)}</small>` : ""}</span>${selected.size ? `<strong>${selected.size}</strong>` : ""}</summary><div>${clear}${options.map(([value, label]) => {
        const count = candidates.filter(({ spell, known }) => this.spellFilterInfo(character, spell, known)[facet] === value).length;
        const active = selected.has(value), disabled = count === 0 && !active;
        const help = facet === "ability" && value !== "unassigned" ? SAVE_DEFINITIONS[value as SaveKey].label : label;
        return `<button type="button" data-spell-personal-filter="${facet}" data-spell-facet-value="${escapeHtml(value)}" class="${active ? "active" : ""}" aria-pressed="${active}" title="${escapeHtml(disabled ? `${help}: sin coincidencias con los otros filtros` : help)}" ${disabled ? "disabled" : ""}><span>${escapeHtml(label)}</span><strong>${count}</strong></button>`;
      }).join("")}</div></details>`;
    }).join("");
  }

  private renderSpellDiscoveryTools(character: CharacterV2, includeCatalog = true, includeDescriptionToggle = true): string {
    return `<div class="spell-discovery">${this.renderSpellSearchRow(includeDescriptionToggle)}${this.renderSpellPropertyFilters(character, includeCatalog)}</div>`;
  }

  private renderCollapsibleSpellDescription(description: string, key: string): string {
    const expanded = this.expandedSpellDescriptions.has(key);
    return `<div class="spell-description ${expanded ? "expanded" : ""}" data-spell-description="${escapeHtml(key)}"><p class="card-description">${escapeHtml(description)}</p><button type="button" class="spell-description-more" data-toggle-spell-description aria-expanded="${expanded}">${expanded ? "Leer menos" : "Leer más"}</button></div>`;
  }

  private inventoryMatchesFilter(item: CharacterInventoryItemV2 | EquipmentCatalogDraft, filter: string): boolean {
    if (!itemIsIdentified(item) && !this.runtime.canManageCharacters) return false;
    const category = normalizedSearchText(item.category);
    if (filter === "equipped") return item.equipped;
    if (filter === "weapon") return item.weapon !== null || category.includes("weapon") || category.includes("arma");
    if (filter === "armor") return item.armor !== null || category.includes("armor") || category.includes("armadura") || category.includes("shield") || category.includes("escudo");
    if (filter === "consumable") return item.consumable;
    if (filter === "usable") return item.usable;
    if (filter === "attunement") return item.requiresAttunement;
    return false;
  }

  private inventorySearchValue(item: CharacterInventoryItemV2 | EquipmentCatalogDraft): string {
    if (!itemIsIdentified(item) && !this.runtime.canManageCharacters && "id" in item) return normalizedSearchText([unidentifiedItemView(item).name, item.identification?.appearance].join(" "));
    return normalizedSearchText([
      item.name,
      item.category,
      this.inventoryRarity(item),
      equipmentRarityLabel(this.inventoryRarity(item)),
      item.description,
      item.weapon?.category ?? "",
      item.weapon?.damageType ?? "",
      item.armor?.armorCategory ?? "",
      ...item.properties,
      ...this.inventoryTags(item), ...this.inventoryTags(item).map(equipmentTagLabel),
    ].join(" "));
  }

  private inventoryDefinition(item: CharacterInventoryItemV2 | EquipmentCatalogDraft): EquipmentCatalogDraft | null {
    return inventoryCatalogDefinition(item, this.customEquipment);
  }

  private inventoryTags(item: CharacterInventoryItemV2 | EquipmentCatalogDraft): string[] {
    if (!itemIsIdentified(item) && !this.runtime.canManageCharacters) return [];
    return visibleEquipmentTags(catalogTags(this.inventoryDefinition(item) ?? item));
  }

  private inventoryRarity(item: CharacterInventoryItemV2 | EquipmentCatalogDraft): string {
    if (!itemIsIdentified(item) && !this.runtime.canManageCharacters) return "none";
    const definition = this.inventoryDefinition(item);
    if (definition) return normalizeEquipmentRarity(definition.rarity);
    return normalizeEquipmentRarity("none");
  }

  private inventoryIsVisible(item: CharacterInventoryItemV2 | EquipmentCatalogDraft): boolean {
    const query = normalizedSearchText(this.inventorySearch);
    return (!query || this.inventorySearchValue(item).includes(query)) &&
      [...this.inventoryFilters].every((filter) => this.inventoryMatchesFilter(item, filter)) &&
      (this.inventoryTagFilters.size === 0 || this.inventoryTags(item).some((tag) =>
        [...this.inventoryTagFilters].some((selected) => normalizedSearchText(selected) === normalizedSearchText(tag)))) &&
      (this.inventoryRarityFilters.size === 0 || this.inventoryRarityFilters.has(this.inventoryRarity(item)));
  }

  private inventoryCatalogEntries(character: CharacterV2): EquipmentCatalogDraft[] {
    const availableCatalog = this.includeUnownedInventory ? this.equipmentCatalog() : [];
    const owned = new Set(character.inventory.map((item) => normalizedSearchText(item.name)));
    const unique = new Map<string, EquipmentCatalogDraft>();
    for (const definition of availableCatalog) {
      const key = normalizedSearchText(definition.name);
      if (!owned.has(key) && !unique.has(key) && this.inventoryIsVisible(definition)) unique.set(key, definition);
    }
    return [...unique.values()].sort((left, right) => left.name.localeCompare(right.name, "es", { sensitivity: "base" }));
  }

  private renderInventoryFilterBar(character: CharacterV2, allowCatalog = true, sourceItems: readonly (CharacterInventoryItemV2 | EquipmentCatalogDraft)[] = character.inventory): string {
    const filters: readonly [string, string][] = [["equipped", "Equipado"], ["weapon", "Armas"], ["armor", "Armaduras"], ["consumable", "Consumibles"], ["usable", "Usables"], ["attunement", "Sintonización"]];
    const source = allowCatalog ? [...sourceItems, ...this.equipmentCatalog()] : [...sourceItems];
    const tags = uniqueLabels(source.flatMap((item) => this.inventoryTags(item)));
    const rarities = uniqueLabels(source.map((item) => this.inventoryRarity(item)));
    const noFilters = this.inventoryFilters.size === 0 && this.inventoryTagFilters.size === 0 && this.inventoryRarityFilters.size === 0;
    const tagMenu = tags.length ? `<details class="gm-filter-group player-filter-group ${this.inventoryTagFilters.size ? "active" : ""}"><summary>Etiquetas${this.inventoryTagFilters.size ? `<strong>${this.inventoryTagFilters.size}</strong>` : ""}</summary><div>${tags.map((tag) => `<button type="button" data-inventory-tag-filter="${escapeHtml(tag)}" class="${this.inventoryTagFilters.has(tag) ? "active" : ""}" aria-pressed="${this.inventoryTagFilters.has(tag)}">${escapeHtml(equipmentTagLabel(tag))}</button>`).join("")}</div></details>` : "";
    const rarityMenu = rarities.length ? `<details class="gm-filter-group player-filter-group ${this.inventoryRarityFilters.size ? "active" : ""}"><summary>Rareza${this.inventoryRarityFilters.size ? `<strong>${this.inventoryRarityFilters.size}</strong>` : ""}</summary><div>${rarities.map((rarity) => `<button type="button" data-inventory-rarity-filter="${escapeHtml(rarity)}" class="${this.inventoryRarityFilters.has(rarity) ? "active" : ""}" aria-pressed="${this.inventoryRarityFilters.has(rarity)}">${escapeHtml(equipmentRarityLabel(rarity))}</button>`).join("")}</div></details>` : "";
    return `<nav class="filter-bar property-filter inventory-filter-bar" aria-label="Filtros del inventario"><button type="button" data-clear-inventory-filters class="${noFilters && !this.inventorySearch && !this.includeUnownedInventory ? "active" : ""}" aria-pressed="${noFilters && !this.inventorySearch && !this.includeUnownedInventory}">Limpiar</button>${filters.map(([value, label]) => `<button type="button" data-inventory-filter="${value}" class="${this.inventoryFilters.has(value) ? "active" : ""}" aria-pressed="${this.inventoryFilters.has(value)}"><span>${label}</span><strong>${sourceItems.filter((item) => this.inventoryMatchesFilter(item, value)).length}</strong></button>`).join("")}${tagMenu}${rarityMenu}${allowCatalog ? `<button type="button" class="catalog-toggle ${this.includeUnownedInventory ? "active" : ""}" data-include-unowned-inventory aria-pressed="${this.includeUnownedInventory}">${this.includeUnownedInventory ? "Ocultar catálogo" : "Mostrar catálogo"}</button>` : ""}</nav>`;
  }

  private renderInventoryDiscoveryTools(character: CharacterV2, options: { allowCatalog?: boolean; showResources?: boolean; source?: readonly (CharacterInventoryItemV2 | EquipmentCatalogDraft)[] } = {}): string {
    const projection = projectInventory(character);
    const allowCatalog = options.allowCatalog ?? true;
    const source = options.source ?? character.inventory;
    return `<div class="spell-discovery inventory-discovery">
      <div class="spell-search-row inventory-search-row"><label class="spell-search inventory-search"><span>Buscar</span><input id="inventory-search" type="search" value="${escapeHtml(this.inventorySearch)}" placeholder="Nombre, tipo, propiedad…"></label><button type="button" class="description-toggle" data-toggle-inventory-descriptions aria-pressed="${this.showInventoryDescriptions}">${this.showInventoryDescriptions ? "Ocultar descripciones" : "Mostrar descripciones"}</button></div>
      ${options.showResources === false ? "" : `<div class="inventory-resource-row">${this.renderCurrencyResourceControl(character)}${this.renderInventoryAttunementControl(character, projection)}${this.renderInventoryWeightMeter(character, projection)}</div>`}
      ${this.renderInventoryFilterBar(character, allowCatalog, source)}
    </div>`;
  }

  private renderCollapsibleInventoryDescription(description: string, key: string, definition: ReturnType<typeof inventoryEquipmentDefinition> = null, item?: CharacterInventoryItemV2 | EquipmentCatalogDraft): string {
    return renderCollapsibleInventoryDescription(description, key, definition, this.expandedInventoryDescriptions.has(key), item);
  }

  private renderInventoryRichText(description: string, rollName: string): string {
    return renderInventoryRichText(description, rollName);
  }

  private inventoryFeatureCanBeUsed(item: CharacterInventoryItemV2, feature: InventoryFeature): boolean {
    const character = this.snapshot?.campaign.characters[this.selectedCharacterId ?? ""];
    const capability = inventoryEquipmentDefinition(item)?.capabilities.find(c => c.id === feature.id);
    const recovery = inventorySlotRecovery(item, feature.id);
    const canRecover = recovery === null || !!character && (character.spellcasting.druid?.form?.currentHp ?? character.combat.hitPoints.current) > 0 && !character.combat.conditions.some(c => ["incapacitated", "unconscious", "stunned", "paralyzed", "petrified", "dead", "silenced"].includes(c.key)) && Array.from({length: 9}, (_, i) => i + 1).some(level => recoverableEquipmentSlotCount(character, level) > 0);
    return canRecover && (!character || !equipmentBearerIssue(character, item, feature.id) && !equipmentClassResourceIssue(character, item, feature.id)) && !coreFeatureIssue(item, feature.id) && item.quantity > 0 && (item.equipped || item.consumable || capability?.requirements.presence === "possessed") &&
      (!item.requiresAttunement || item.attuned) &&
      (feature.chargeCost === 0 || (item.charges !== null && item.charges.current >= feature.chargeCost)) &&
      (feature.uses === null || feature.uses.current > 0);
  }

  private renderInventoryFeatureCapability(item: CharacterInventoryItemV2, feature: InventoryFeature, actionCard = false, description = inventoryPlayerText(inventorySupplementalText(feature.description))): string {
    const canUse = this.inventoryFeatureCanBeUsed(item, feature);
    const healingExpression = inventoryHealingExpression(item,feature.id);
    const slotRecovery = inventorySlotRecovery(item, feature.id);
    const actor = this.snapshot?.campaign.characters[this.selectedCharacterId ?? ""];
    const resourceIssue = actor ? equipmentClassResourceIssue(actor, item, feature.id) : "";
    const owned = actor?.inventory.some((entry)=>entry.id===item.id) === true;
    if(actor&&owned&&equipmentChannelCapability(item)?.id===feature.id)return `<article class="inventory-feature-capability" data-inventory-card data-inventory-id="${escapeHtml(item.id)}"><header><h4>${escapeHtml(feature.name)}</h4></header>${description?`<div class="rich-inventory-text">${this.renderInventoryRichText(description,item.name)}</div>`:""}${renderEquipmentChannelUse(actor,item)}</article>`;
    const canDrink = canUse && !!actor && (actor.spellcasting.druid?.form?.currentHp ?? actor.combat.hitPoints.current) > 0 && !actor.combat.conditions.some((condition)=>["incapacitated","unconscious","stunned","paralyzed","petrified","dead"].includes(condition.key));
    const healingRecipients = Object.values(this.snapshot?.campaign.characters ?? {}).filter(c => c.id !== actor?.id && (!c.archived || this.runtime.allowArchivedCharacters));
    const canRoll = !item.rules || item.quantity > 0 && (item.equipped || item.consumable) && (!item.requiresAttunement || item.attuned) && (!actor || !equipmentBearerIssue(actor,item,feature.id));
    const spellGrant = this.snapshot?.campaign.characters[this.selectedCharacterId ?? ""]?.spellcasting.spells.some((s) => s.casting?.kind === "item" && s.casting.source === `inventory:${item.id}:${feature.id}`);
    const shouldOfferUse = !equipmentPackContents(item) && !equipmentConsumableRule(item) && !equipmentFoodCapability(item) && (!["passive", "other"].includes(feature.kind) || feature.toggleable || feature.chargeCost > 0 || feature.uses !== null);
    const resourceLabels = [
      feature.uses ? `${feature.uses.current}/${feature.uses.maximum} usos` : "",
      feature.chargeCost > 0 ? `${feature.chargeCost} ${feature.chargeCost === 1 ? "carga" : "cargas"}` : "",
      feature.active ? "Activo" : "",
    ].filter(Boolean);
    const controls = `${feature.rolls.map((roll) => `<button type="button" class="roll-button" ${!canRoll ? 'disabled title="Equipá y, si corresponde, sintonizá el objeto."' : 'title="La tirada no gasta recursos; Usar registra el coste de la capacidad."'} data-roll-name="${escapeHtml(`${item.name}: ${roll.label}`)}" data-roll-expression="${escapeHtml(roll.expression)}" data-roll-mode="${roll.mode}">${escapeHtml(roll.label)}</button>`).join("")}${shouldOfferUse ? feature.toggleable && feature.active
      ? `<button type="button" class="secondary-button" data-inventory-feature-action="deactivate" data-feature-id="${escapeHtml(feature.id)}">Desactivar</button>`
      : `<button type="button" data-inventory-feature-action="use" data-feature-id="${escapeHtml(feature.id)}" ${resourceIssue ? `title="${escapeHtml(resourceIssue)}"` : ""} ${canUse ? "" : "disabled"}>${spellGrant ? "Lanzar" : feature.toggleable ? "Activar" : "Usar"}</button>` : ""}`;
    return `<article class="inventory-feature-capability ${feature.active ? "active" : ""} ${actionCard ? "play-card action-play-card inventory-feature-action-card" : ""}" data-inventory-card data-inventory-id="${escapeHtml(item.id)}">
      <header><div><span class="card-kicker">${escapeHtml(inventoryFeatureKindLabel(feature.kind))}</span><h${actionCard ? "3" : "4"}>${escapeHtml(feature.name)}</h${actionCard ? "3" : "4"}></div>${resourceLabels.length ? `<span class="card-badge">${escapeHtml(resourceLabels.join(" · "))}</span>` : ""}</header>
      ${description ? `<div class="rich-inventory-text">${this.renderInventoryRichText(description, `${item.name}: ${feature.name}`)}</div>` : ""}
      ${controls ? `<div class="inventory-feature-controls">${slotRecovery !== null && actor && owned ? `<label>Espacio gastado<select data-equipment-recover-slot><option value="">Elegí el espacio que recuperás</option>${Array.from({length: 9}, (_, i) => i + 1).map(level => { const count = recoverableEquipmentSlotCount(actor, level); return `<option value="${level}" ${count ? "" : 'disabled title="No hay espacios gastados recuperables de este nivel."'}>Nivel ${level}${level > slotRecovery ? ` → recupera nivel ${slotRecovery}` : ""} · ${count} gastados</option>`; }).join("")}</select></label>` : ""}${controls}</div>` : ""}
      ${healingExpression && owned ? `<div class="inventory-feature-controls"><label>Curación (${escapeHtml(healingExpression)})<input type="number" data-equipment-healing-result min="1" placeholder="Vacío para tirar"></label><button type="button" data-equipment-self-healing="${escapeHtml(feature.id)}" ${canDrink ? "" : "disabled"}>Beber y curarme</button>${healingRecipients.length ? `<label>Administrar a<select data-equipment-healing-recipient><option value="">Elegí un personaje al alcance</option>${healingRecipients.map(c => `<option value="${escapeHtml(c.id)}" ${c.combat.conditions.some(s => s.key === "dead") || c.combat.deathSaves.failures >= 3 ? "disabled" : ""}>${escapeHtml(c.name)}</option>`).join("")}</select></label><button type="button" data-equipment-administer-healing="${escapeHtml(feature.id)}" ${canDrink ? "" : "disabled"}>Administrar y curar</button>` : ""}<small>Consume una dosis y aplica la curación en la misma operación. Beberla o administrarla requiere una acción y tener al receptor al alcance.</small></div>` : ""}
    </article>`;
  }

  private renderActionsPlay(character: CharacterV2, embedded = false): string {
    const filtered = this.actionFilter === "all"
      ? character.actions
      : character.actions.filter((action) => action.categories.includes(this.actionFilter as CharacterActionV2["categories"][number]));
    const inventoryFeatures = character.inventory.flatMap((item) => itemIsIdentified(item) && item.equipped
      ? item.features
        .filter((feature) => feature.showInActions || ["action", "bonus-action", "reaction"].includes(feature.kind))
        .filter((feature) => this.actionFilter === "all" || feature.kind === this.actionFilter || (this.actionFilter === "other" && !["action", "bonus-action", "reaction"].includes(feature.kind)))
        .map((feature) => ({ item, feature }))
      : []);
    return `${embedded ? '<div class="actions-spells-group action-group">' : '<section class="play-section collection-play">'}
      ${this.renderActionFilterBar(character)}
      ${filtered.length || inventoryFeatures.length ? `<div class="play-card-grid">${filtered.map((action) => {
        const attack = projectActionAttackModifier(character, action);
        const damageBonus = projectActionDamageBonus(character, action);
        const signedAttack = attack >= 0 ? `+${attack}` : String(attack);
        const damage = `${action.damageExpression}${damageBonus > 0 ? `+${damageBonus}` : damageBonus < 0 ? damageBonus : ""}`;
        const mode = projectActionRollMode(character,action);
        const executionKey = `action:${character.id}:${action.id}`;
        const armed = this.combatExecutions.get(executionKey);
        const weaponItem=character.inventory.find(i=>i.id===action.inventoryItemId),nativeWeapon=!!weaponItem&&hasNativeWeaponEffects(weaponItem);
        return `<article class="play-card spell-play-card action-play-card" data-combat-execution-key="${executionKey}" data-combat-name="${escapeHtml(action.name)}" ${nativeWeapon?`data-weapon-action-id="${escapeHtml(action.id)}"`:""}>
          <header class="spell-play-header"><div class="spell-title"><div class="spell-meta-line"><span class="card-kicker">${escapeHtml(action.activation || action.categories.join(" · "))}</span><span class="action-kind-label">Acción</span></div><div class="spell-name-line"><h3>${escapeHtml(action.name)}</h3><span class="spell-inline-facts">${escapeHtml(action.reach || "—")}${action.damageType ? ` · ${escapeHtml(action.damageType)}` : ""}</span></div></div><div class="spell-card-controls"><button type="button" data-arm-combat-action>Lanzar</button><button type="button" class="roll-button" data-combat-roll="attack" data-roll-name="Ataque: ${escapeHtml(action.name)}" data-roll-expression="1d20${signedAttack}" data-roll-mode="${mode}" ${armed?.has("attack") ? "" : "disabled"}>Ataque</button>${damage ? `<button type="button" class="roll-button" data-combat-roll="damage" data-roll-name="Daño: ${escapeHtml(action.name)}" data-roll-expression="${escapeHtml(damage)}" data-roll-mode="normal" ${armed?.has("damage") ? "" : "disabled"}>Daño</button>` : ""}</div></header>
          ${action.description && this.showSpellDescriptions ? this.renderCollapsibleSpellDescription(action.description, `action:${action.id}`) : ""}
          ${nativeWeapon?'<label>Resultado del impacto<select data-weapon-hit-outcome><option value="hit">Impacto normal</option><option value="critical">Crítico sin 20 natural</option><option value="natural-20">20 natural</option></select></label><small>Elegí el resultado real antes de tirar daño. Se aplican los dados de crítico y solo los poderes que correspondan al arma.</small>':""}
          ${weaponItem&&inventoryEquipmentDefinition(weaponItem)?.capabilities.some(c=>c.id==="phase-blade")?'<label><input type="checkbox" data-weapon-phase-blade checked>Usar Hoja Fásica si el ataque obtuvo un 20 natural</label>':""}
          <div class="action-readouts"><span>Ataque <strong>${signedAttack}</strong></span>${damage ? `<span>Daño <strong>${escapeHtml(damage)}</strong>${action.damageType ? ` <em class="damage-badge">${renderDamageTypes(action.damageType)}</em>` : ""}</span>` : ""}</div>
        </article>`;
      }).join("")}${inventoryFeatures.map(({ item, feature }) => this.renderInventoryFeatureCapability(item, feature, true)).join("")}</div>` : embedded ? '<p class="combined-empty">Sin acciones configuradas.</p>' : this.renderEmptyPanel("Agregá acciones y ataques desde el modo Edición.")}
    ${embedded ? "</div>" : "</section>"}`;
  }

  private renderSpellsPlay(character: CharacterV2, embedded = false, includeSearchRow = true): string {
    const projection = projectSpellcasting(character);
    const entries = this.visibleSpellEntries(character);
    const attackMode = projectAdjustedRollMode(character, "combatStats", ["SpellAttackModifier", "SpellAttackandSave"], "normal");
    return `${embedded ? '<div class="actions-spells-group spell-group">' : '<section class="play-section collection-play">'}
      ${renderWizardPanel(character)}${renderWarlockPanel(character)}${renderClericPanel(character)}${renderRoguePanel(character)}${renderBarbarianPanel(character)}${renderBardPanel(character)}${renderDruidPanel(character)}${renderMartialPanel(character)}${renderSorcererPanel(character)}${renderRangerPanel(character)}
      ${includeSearchRow ? this.renderSpellDiscoveryTools(character) : `<div class="spell-discovery spell-property-tools">${this.renderSpellPropertyFilters(character)}</div>`}${this.renderSpellFilterBar(character)}
      ${entries.length ? `<div class="play-card-grid spell-play-grid">${entries.map(({ spell, known, favorite }) => {
        const definition = spell.definition;
        const projection = projectSpellcasting(character, spell);
        const tags = this.spellTags(definition);
        const damage = projectSpellDamageExpression(character, spell);
        const { canLaunch, initialDamage, selection } = spellCastControls(character, spell, known);
        const castingBadges = spellCastingBadges(character, spell);
        const preparation = castingBadges || (known
          ? spell.level > 0
            ? `<button type="button" class="preparation-toggle ${spell.prepared ? "active" : ""}" data-spell-action="prepare" title="${spell.prepared ? "Despreparar" : "Preparar"} conjuro">${spell.prepared ? "PREP" : "NO PREP"}</button>`
            : '<span class="cantrip-label">Siempre disponible</span>'
          : '<span class="preparation-toggle catalog-preparation">No conocido</span>');
        const executionKey = `spell:${character.id}:${spell.id}`;
        const armed = this.combatExecutions.get(executionKey);
        const resolutionDamage = armed?.has("damage") ? this.combatExecutionDamage.get(executionKey) ?? initialDamage : initialDamage;
        const controls = known
          ? `${selection}<button type="button" data-spell-cast-control data-spell-action="cast" ${canLaunch ? "" : "disabled"}>Lanzar</button>${definition?.attackType === "attack" ? `<button type="button" class="roll-button" data-combat-roll="attack" data-roll-name="Ataque de conjuro: ${escapeHtml(spell.name)}" data-roll-expression="1d20${projection.attackModifier >= 0 ? "+" : ""}${projection.attackModifier}" data-roll-mode="${attackMode}" ${armed?.has("attack") ? "" : "disabled"}>Ataque</button>` : ""}${damage ? `<button type="button" class="roll-button" data-combat-roll="damage" data-spell-damage-button data-roll-name="Daño de ${escapeHtml(spell.name)}" data-roll-expression="${escapeHtml(resolutionDamage)}" data-roll-mode="normal" ${armed?.has("damage") ? "" : "disabled"}>Daño</button>` : ""}`
          : "";
        return `<article class="play-card spell-play-card ${known ? "known-spell" : "catalog-spell"} ${spell.prepared || spell.level === 0 ? "prepared" : ""} ${canLaunch ? "" : "spell-disabled"}" data-spell-card ${known ? `data-spell-id="${spell.id}"` : ""} data-spell-name="${escapeHtml(spell.name)}" data-combat-execution-key="${executionKey}" data-combat-name="${escapeHtml(spell.name)}" data-spell-search-value="${escapeHtml(this.spellSearchValue(spell))}">
          <header class="spell-play-header"><div class="spell-title"><div class="spell-meta-line"><span class="card-kicker">${spell.level === 0 ? "Truco" : `Nivel ${spell.level}`}</span>${definition?.school ? `<span class="school-badge" data-school-tone="${spellSchoolTone(definition.school)}">${escapeHtml(definition.school)}</span>` : ""}${preparation}<button type="button" class="favorite-toggle ${favorite ? "active" : ""}" data-spell-action="favorite" aria-pressed="${favorite}" title="${favorite ? "Quitar de favoritos" : "Agregar a favoritos"}">${favorite ? "★" : "☆"}</button></div><div class="spell-name-line"><h3>${escapeHtml(spell.name)}</h3>${definition ? `<span class="spell-inline-facts">${escapeHtml(compactCastingTime(definition.castingTime || "—"))} · ${escapeHtml(definition.range || "—")} · ${escapeHtml(definition.duration || "—")}</span>` : ""}</div></div><div class="spell-card-controls">${controls}</div></header>${sorcererSpellExtras(character,spell)}${wizardSpellExtras(character,spell)}${warlockSpellExtras(character,spell)}
          ${tags.length ? `<div class="catalog-tags player-catalog-tags">${tags.map((tag) => `<span>${escapeHtml(spellSourceLabel(tag))}</span>`).join("")}</div>` : ""}
          ${definition ? definition.description && this.showSpellDescriptions ? this.renderCollapsibleSpellDescription(definition.description, known ? spell.id : `catalog:${normalizedSearchText(spell.name)}`) : "" : '<p class="muted">Sin definición de catálogo.</p>'}
          <div class="action-readouts">${definition?.attackType === "attack" ? `<span>Ataque <strong>${projection.attackModifier >= 0 ? "+" : ""}${projection.attackModifier}</strong></span>` : definition?.attackType === "save" ? renderSaveDifficulty(definition.saveAbility, projection.saveDc) : ""}${damage ? `<span>Daño <strong data-spell-damage-readout>${escapeHtml(resolutionDamage)}</strong>${definition?.damageType ? ` <em class="damage-badge">${renderDamageTypes(definition.damageType)}</em>` : ""}</span>` : ""}</div>
          ${known && spell.effect.description ? `<div class="effect-control"><span>${escapeHtml(spell.effect.description)}</span><select data-effect-toggle="spell" aria-label="Estado del efecto"><option value="off" ${spell.effect.active ? "" : "selected"}>Inactivo</option><option value="on" ${spell.effect.active ? "selected" : ""}>Activo</option></select></div>` : ""}
        </article>`;
      }).join("")}</div>` : '<div class="sheet-empty spell-empty"><strong>No hay conjuros con las características seleccionadas</strong><p>Probá quitar filtros, cambiar el nivel o limpiar la búsqueda.</p><button type="button" data-clear-spell-filters>Limpiar filtros</button></div>'}
    ${embedded ? "</div>" : "</section>"}`;
  }

  private renderInventoryWeightMeter(
    character: CharacterV2,
    projection: InventoryProjection,
    options: { label?: string; className?: string; attributes?: string } = {},
  ): string {
    const ratio = projection.carryingCapacity > 0 ? projection.totalWeight / projection.carryingCapacity : 0;
    const percentage = Math.max(0, Math.round(ratio * 100));
    const weightByTone = new Map<string, { label: string; weight: number }>();
    for (const item of character.inventory) {
      const weight = Math.max(0, item.unitWeight * item.quantity);
      if (weight <= 0) continue;
      const tone = inventoryCategoryTone(item);
      const current = weightByTone.get(tone);
      weightByTone.set(tone, {
        label: current?.label ?? inventoryCategoryLabel(item),
        weight: (current?.weight ?? 0) + weight,
      });
    }
    const toneOrder = ["weapon", "armor", "shield", "consumable", "tool", "wondrous", "gear", "vehicle", "other"];
    const breakdown = toneOrder
      .map((tone) => ({ tone, ...weightByTone.get(tone) }))
      .filter((entry): entry is { tone: string; label: string; weight: number } => entry.weight !== undefined);
    const segments = breakdown.map((entry) => {
      const segment = projection.carryingCapacity > 0 ? Math.max(0, entry.weight / projection.carryingCapacity * 100) : 0;
      return `<i data-inventory-tone="${entry.tone}" style="--weight-segment:${segment}%" title="${escapeHtml(entry.label)}: ${entry.weight.toFixed(1)} lb"></i>`;
    }).join("");
    const breakdownLabel = breakdown.map((entry) => `${entry.label}: ${entry.weight.toFixed(1)} lb`).join(", ");
    const label = options.label ?? "Peso";
    const ariaLabel = options.label ?? "Peso transportado";
    return `<div class="inventory-weight-meter${options.className ? ` ${options.className}` : ""} ${projection.overCapacity ? "over-capacity" : ""}" ${options.attributes ?? ""} role="meter" aria-label="${escapeHtml(ariaLabel)}" aria-valuemin="0" aria-valuemax="${projection.carryingCapacity}" aria-valuenow="${projection.totalWeight}" aria-valuetext="${projection.totalWeight.toFixed(1)} de ${projection.carryingCapacity.toFixed(0)} libras${breakdownLabel ? `. ${escapeHtml(breakdownLabel)}` : ""}"><div class="inventory-weight-composition" aria-hidden="true">${segments}</div><span>${escapeHtml(label)}</span><strong>${projection.totalWeight.toFixed(1)}<small>/${projection.carryingCapacity.toFixed(0)} lb</small></strong><em>${percentage}%</em></div>`;
  }

  private renderInventoryPlay(character: CharacterV2): string {
    const items = character.inventory
      .filter((item) => this.inventoryIsVisible(item))
      .sort((left, right) => Number(right.equipped) - Number(left.equipped) || left.name.localeCompare(right.name, "es", { sensitivity: "base" }));
    const equipped = items.filter((item) => item.equipped);
    const stored = items.filter((item) => !item.equipped);
    const catalog = this.inventoryCatalogEntries(character);
    return `<section class="play-section collection-play">
      ${renderEquipmentActiveEffects(character, Object.values(this.snapshot?.campaign.characters??{}).filter(c=>!c.archived||c.id===character.id))}
      ${character.equipmentMeals.length?`<details class="equipment-meals"><summary>Alimentos registrados</summary><ul>${[...new Set(character.equipmentMeals.map(m=>m.day))].sort((a,b)=>b-a).slice(0,7).map(day=>`<li>Día ${day}: ${character.equipmentMeals.filter(m=>m.day===day).reduce((n,m)=>n+m.days,0)} ración(es) de un día.</li>`).join("")}</ul></details>`:""}
      ${this.renderInventoryDiscoveryTools(character)}
      ${equipped.length ? `<section class="inventory-list-group equipped-group"><h3>Equipado <small>${equipped.length}</small></h3><div class="inventory-dense-list">${equipped.map((item) => this.renderInventoryPlayCard(character, item)).join("")}</div></section>` : ""}
      ${stored.length ? `<section class="inventory-list-group"><h3>Inventario <small>${stored.length}</small></h3><div class="inventory-dense-list">${stored.map((item) => this.renderInventoryPlayCard(character, item)).join("")}</div></section>` : ""}
      ${catalog.length ? `<section class="inventory-list-group catalog-group"><h3>Fuera del inventario <small>${catalog.length}</small></h3><div class="inventory-dense-list">${catalog.map((item) => this.renderInventoryPlayCard(character, item, true)).join("")}</div></section>` : ""}
      ${!items.length && !catalog.length ? '<div class="sheet-empty spell-empty"><strong>No hay objetos con las características seleccionadas</strong><p>Probá quitar filtros, cambiar la búsqueda o incluir el catálogo.</p><button type="button" data-clear-inventory-search>Limpiar filtros</button></div>' : ""}
    </section>`;
  }

  private renderInventoryPlayCard(
    character: CharacterV2,
    item: CharacterInventoryItemV2 | EquipmentCatalogDraft,
    catalog = false,
    commerce?: { mode: "buy" | "sell"; unitPriceCopper: number; selectedQuantity: number; ownedQuantity: number; disabled: boolean; itemChallenge?: { action: "pilfer-item" | "plant-item"; label: string; dc: number } },
  ): string {
    const unidentified = !itemIsIdentified(item);
    if (unidentified && "id" in item && !this.runtime.canManageCharacters) item = unidentifiedItemView(item);
    const owned = !catalog && "id" in item;
    const ownedItem = owned ? item as CharacterInventoryItemV2 : null;
    const description = item.description.trim() || (!unidentified ? this.findEquipment(item.name)?.description.trim() : "") || "";
    const categoryTone = inventoryCategoryTone(item);
    const useDisabled = !ownedItem?.usable || (!ownedItem.equipped && !ownedItem.consumable) ||
      (ownedItem.charges !== null && ownedItem.charges.current < 1) || ownedItem.quantity < 1;
    const targets = this.transferTargetOptions(character.id);
    const quantity = ownedItem?.quantity ?? 0;
    const tags = this.inventoryTags(item);
    const rarity = this.inventoryRarity(item);
    const linkedAction = ownedItem && (!unidentified || this.runtime.canManageCharacters) ? character.actions.find((action) => action.inventoryItemId === ownedItem.id) : undefined;
    const damageBase = linkedAction?.damageExpression || item.weapon?.damageExpression || "";
    const damageBonus = linkedAction ? projectActionDamageBonus(character, linkedAction) : item.weapon?.damageBonus ?? 0;
    const damageExpression = damageBase ? `${damageBase}${damageBonus > 0 ? `+${damageBonus}` : damageBonus < 0 ? damageBonus : ""}` : "";
    const definition = unidentified && !this.runtime.canManageCharacters ? null : inventoryEquipmentDefinition(item);
    const displayedText = [description, ...(definition && description === equipmentPlainDescription(definition) ? definition.description.map(block => block.type === "paragraph" ? block.text : block.type === "list" ? block.items.join("\n") : block.rows.map(row => row.join(" · ")).join("\n")) : [])];
    const featureDescriptions = new Map([...item.features].sort((a, b) => a.order - b.order).map(feature => {
      const extra = inventoryPlayerText(inventorySupplementalText(feature.description, displayedText));
      displayedText.push(extra);
      return [feature.id, this.showInventoryDescriptions ? extra : ""];
    }));
    const interactiveFeaturesHtml = !commerce && ownedItem?.features.length ? `<div class="inventory-capability-groups">${[
      { label: "Efectos pasivos", features: ownedItem.features.filter((feature) => feature.kind === "passive") },
      { label: "Capacidades activables", features: ownedItem.features.filter((feature) => !["passive", "other"].includes(feature.kind)) },
      { label: "Otros efectos", features: ownedItem.features.filter((feature) => feature.kind === "other") },
    ].filter((group) => group.features.length).map((group) => `<section><h4>${group.label}</h4>${group.features.sort((left, right) => left.order - right.order).map((feature) => this.renderInventoryFeatureCapability(ownedItem, feature, false, featureDescriptions.get(feature.id) ?? "")).join("")}</section>`).join("")}</div>` : "";
    const previewFeaturesHtml = !interactiveFeaturesHtml && item.features.length ? `<div class="inventory-capability-groups inventory-capability-preview"><section><h4>Capacidades</h4>${[...item.features].sort((left, right) => left.order - right.order).map((feature) => {
      const extra = featureDescriptions.get(feature.id) ?? "";
      return `<article class="inventory-feature-capability"><header><div><span class="card-kicker">${escapeHtml(inventoryFeatureKindLabel(feature.kind))}</span><h4>${escapeHtml(feature.name)}</h4></div></header>${extra ? `<div class="rich-inventory-text">${commerce ? extra.split(/\r?\n\s*\r?\n/).filter(Boolean).map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("") : this.renderInventoryRichText(extra, `${item.name}: ${feature.name}`)}</div>` : ""}${feature.rolls.length ? `<div class="inventory-feature-controls">${feature.rolls.map((roll) => commerce ? `<span class="card-badge">${escapeHtml(roll.label)}: ${escapeHtml(roll.expression)}</span>` : `<button type="button" class="roll-button" data-roll-name="${escapeHtml(`${item.name}: ${roll.label}`)}" data-roll-expression="${escapeHtml(roll.expression)}" data-roll-mode="${roll.mode}">${escapeHtml(roll.label)}</button>`).join("")}</div>` : ""}</article>`;
    }).join("")}</section></div>` : "";
    const featuresHtml = interactiveFeaturesHtml || previewFeaturesHtml;
    const commerceControl = commerce && ownedItem ? `<div class="inventory-card-controls merchant-item-controls"><div class="merchant-quantity-control ${commerce.disabled ? "disabled" : ""}" aria-label="Cantidad de ${escapeHtml(ownedItem.name)}"><div><button type="button" data-merchant-quantity-step="-1" aria-label="Quitar una unidad de ${escapeHtml(ownedItem.name)}" ${commerce.disabled || commerce.selectedQuantity <= 0 ? "disabled" : ""}>−</button><button type="button" data-merchant-quantity-step="1" aria-label="Agregar una unidad de ${escapeHtml(ownedItem.name)}" ${commerce.disabled || commerce.selectedQuantity >= quantity ? "disabled" : ""}>+</button></div><input type="number" inputmode="numeric" data-merchant-select-quantity min="0" max="${quantity}" step="1" value="${commerce.selectedQuantity}" aria-label="Cantidad a intercambiar de ${escapeHtml(ownedItem.name)}" ${commerce.disabled ? "disabled" : ""}><small>de ${quantity}</small></div>${commerce.itemChallenge ? `<button type="button" class="secondary-button merchant-item-challenge-button" data-merchant-action="${commerce.itemChallenge.action}" data-merchant-item-id="${escapeHtml(ownedItem.id)}" data-base-item-dc="${commerce.itemChallenge.dc}" ${commerce.selectedQuantity > 0 ? "" : "disabled"}><span>${escapeHtml(commerce.itemChallenge.label)}</span><strong>CD ${commerce.itemChallenge.dc}</strong></button>` : ""}</div>` : "";
    const effectAvailable = Boolean(ownedItem?.equipped && (!ownedItem.requiresAttunement || ownedItem.attuned));
    const effectActive = Boolean(effectAvailable && ownedItem?.effect.active);
    const effectText = ownedItem ? inventorySupplementalText(ownedItem.effect.description, displayedText) : "";
    const effectHtml = !commerce && ownedItem?.effect.description ? `<div class="effect-control compact-effect ${effectAvailable ? "" : "unavailable"}"><span>${escapeHtml(effectText || "Efecto del objeto")}</span><select data-effect-toggle="inventory" aria-label="Estado del efecto" title="${effectAvailable ? "Estado del efecto" : "El objeto debe estar equipado y, cuando corresponda, sintonizado"}" ${effectAvailable ? "" : "disabled"}><option value="off" ${effectActive ? "" : "selected"}>Inactivo</option><option value="on" ${effectActive ? "selected" : ""}>Activo</option></select></div>` : "";
    const descriptionHtml = description && this.showInventoryDescriptions ? this.renderCollapsibleInventoryDescription(description, ownedItem?.id ?? `catalog:${normalizedSearchText(item.name)}`, inventoryEquipmentDefinition(item), item) : "";
    const transferControl = ownedItem ? `<details class="inventory-item-transfer"><summary>Transferir</summary><div><select data-item-transfer-target aria-label="Personaje destinatario"><option value="">Destinatario…</option>${targets}</select><div><input data-item-transfer-quantity type="number" min="1" max="${quantity}" step="1" value="1" aria-label="Cantidad a transferir"><button type="button" data-transfer-inventory-item disabled>Confirmar</button></div></div></details>` : "";
    const inventoryHeaderControl = ownedItem ? `<div class="inventory-card-controls"><div class="inventory-card-primary"><label class="inventory-card-quantity"><span>Cant.</span><input data-inventory-quantity-input type="number" min="1" step="1" value="${quantity}" aria-label="Cantidad de ${escapeHtml(this.inventoryDisplayName(item))}"></label><button type="button" ${unidentified ? "disabled" : ""} class="inventory-state-toggle ${ownedItem.equipped ? "active" : ""}" data-inventory-action="equip" aria-pressed="${ownedItem.equipped}" aria-label="${ownedItem.equipped ? "Quitar" : "Equipar"} ${escapeHtml(this.inventoryDisplayName(item))}" title="${ownedItem.equipped ? "Quitar" : "Equipar"}">${ownedItem.equipped ? "✓" : "✕"}</button></div>${transferControl}</div>` : '<span class="inventory-catalog-state">No adquirido</span>';
    const actionsHtml = commerce ? "" : `<div class="inventory-row-actions">${catalog ? `<button type="button" data-add-catalog-inventory="${escapeHtml(this.inventoryDisplayName(item))}">Agregar</button>` : `${ownedItem?.usable && !equipmentConsumableRule(ownedItem) && !equipmentFoodCapability(ownedItem) ? `<button type="button" data-inventory-action="use" ${useDisabled ? "disabled" : ""} title="${useDisabled && !ownedItem.consumable && !ownedItem.equipped ? "Debe estar equipado" : "Usar objeto"}">Usar</button>` : ""}${ownedItem?.requiresAttunement && ownedItem.equipped ? `<button type="button" class="secondary-button" data-inventory-action="attune">${ownedItem.attuned ? "Desintonizar" : "Sintonizar"}</button>` : ""}`}</div>`;
    return renderSharedInventoryCard({
      item, rarity, rarityLabel: equipmentRarityLabel(rarity), categoryTone, categoryLabel: inventoryCategoryLabel(item), quantity: quantity || 1,
      catalog, commerce: !!commerce, ...(commerce ? { disabled: commerce.disabled } : {}),
      articleAttributes: ownedItem ? (commerce ? `data-merchant-commerce-item="${escapeHtml(ownedItem.id)}"` : "data-inventory-card") : "",
      headerControlHtml: commerceControl || inventoryHeaderControl,
      statsHtml: `${commerce && !unidentified ? `<span class="merchant-price-stat"><small>Valor base</small>${this.renderMerchantPrice(commerce.unitPriceCopper)}<em>c/u</em></span>${commerce.mode === "buy" ? `<span class="merchant-owned-count"><small>Ya tenés</small><strong>${commerce.ownedQuantity}</strong></span>` : ""}` : ""}${damageExpression ? `<button type="button" class="roll-button inventory-damage-roll" data-roll-name="Daño: ${escapeHtml(this.inventoryDisplayName(item))}" data-roll-expression="${escapeHtml(damageExpression)}" data-roll-mode="normal">${escapeHtml(damageExpression)} ${escapeHtml(item.weapon?.damageType ?? "")}</button>` : ""}${item.charges ? `<span>${item.charges.current}/${item.charges.maximum} ${equipmentFlightRule(item) ? "min de vuelo" : "cargas"}</span>` : ""}${ownedItem?.attuned ? "<span>Sintonizado</span>" : ""}${ownedItem?.equipped ? "<span>Equipado</span>" : ""}`,
      descriptionHtml: effectHtml + descriptionHtml + featuresHtml, tags, actionsHtml: (unidentified ? '<span class="card-badge">Sin identificar · requiere GM</span>' : actionsHtml) + (!commerce && ownedItem && !unidentified ? this.renderEquipmentFood(character,ownedItem) + renderEquipmentConsumable(character, ownedItem, Object.values(this.snapshot?.campaign.characters ?? {}).filter(c=>!c.archived||c.id===character.id)) + this.renderEquipmentPack(ownedItem) + renderEquipmentToolCheck(ownedItem) + renderConditionalEquipmentChecks(character,ownedItem) + renderEquipmentFlight(character,ownedItem) + renderEquipmentLastCharge(ownedItem) + this.renderEquipmentStudy(character,ownedItem) + this.renderEquipmentRecovery(ownedItem) + this.renderEquipmentSpellStorage(ownedItem) + this.renderLucentCore(character, ownedItem) + this.renderAssistedEquipmentCosts(character, ownedItem) : ""),
    });
  }

  private renderEquipmentStudy(character: CharacterV2, item: CharacterInventoryItemV2): string {
    const rule=equipmentStudyRule(item); if(!rule || rule.kind!=="study")return "";
    const lastDay=Math.max(0,...(item.rules?.study?.sessions??[]).map(s=>s.day));
    const hours=equipmentStudyHours(item,character.id,lastDay);
    return `<details class="inventory-study"><summary>Estudiar el libro · ${hours}/${rule.hours} horas</summary><p>Completá ${rule.hours} horas dentro de ${rule.days} días de campaña. El aumento de atributo y de su máximo es permanente; no requiere equipar el libro.</p><label>Día de campaña<input type="number" data-study-day min="0" step="1" value="${lastDay}"></label><label>Horas de esta sesión<input type="number" data-study-hours min="0.25" max="24" step="0.25" value="8"></label><button type="button" data-equipment-study ${item.charges?.current ? "" : "disabled"}>Registrar estudio</button>${item.charges?.current ? "" : "<p>El libro ha perdido su magia. Solo vuelve a recuperarla al cumplirse su periodo de recuperación.</p>"}</details>`;
  }

  private renderEquipmentPack(item: CharacterInventoryItemV2): string {
    const contents = equipmentPackContents(item); if (!contents) return "";
    const catalog = this.equipmentCatalog(), complete = contents.every(p => catalog.some(c => c.catalog?.contentKey === p.contentKey));
    return `<details class="inventory-pack"><summary>Contenido del paquete</summary><ul>${contents.map(p => `<li>${escapeHtml(catalog.find(c => c.catalog?.contentKey === p.contentKey)?.name ?? "Componente del paquete")} × ${p.quantity}</li>`).join("")}</ul><p>Desembalar reemplaza una unidad del paquete por su contenido. Las demás pertenencias se conservan.</p><button type="button" data-equipment-unpack ${complete && item.quantity > 0 ? "" : "disabled"}>Desembalar una unidad</button>${complete ? "" : '<p>Cargá el catálogo para obtener todos sus componentes.</p>'}</details>`;
  }

  private renderEquipmentFood(character:CharacterV2,item:CharacterInventoryItemV2):string{
    const food=equipmentFoodCapability(item);if(!food)return"";
    return `<details class="equipment-food"><summary>Comer una ración</summary><p>Consume una unidad y registra alimento para ${food.days} día(s). El agua se lleva por separado.</p><label>Día de campaña<input type="number" data-food-day min="0" step="1" value="${Math.max(0,...character.equipmentMeals.map(m=>m.day))}"></label><button type="button" data-equipment-food ${item.quantity?"":"disabled"}>Comer y registrar</button></details>`;
  }

  private renderEquipmentRecovery(item: CharacterInventoryItemV2): string {
    if (isLucentCore(item)) return "";
    const independent=independentEquipmentUses(inventoryEquipmentDefinition(item));
    if(independent.length){
      const events=[...new Set(independent.flatMap(e=>e.resource.recovery.kind==="event"?[e.resource.recovery.event]:[]))];
      const spent=independent.some(e=>(item.features.find(f=>f.id===e.capability!.id)?.uses?.current??0)<1);
      return `<details class="inventory-recovery"><summary>Usos independientes</summary><p>Cada conjuro tiene su propio uso; lanzar uno no gasta los demás.</p>${events.map(event=>`<button type="button" class="secondary-button" data-recover-equipment="${event}" ${spent?"":"disabled"}>Confirmar ${event==="dawn"?"amanecer":event} y recuperar usos</button>`).join("")}</details>`;
    }
    const resources = inventoryEquipmentDefinition(item)?.resources.filter((r) => r.kind !== "spell-storage");
    if (resources?.length !== 1 || !item.charges) return "";
    const resource = resources[0]!, recovery = resource.recovery;
    if (recovery.kind !== "event") return "";
    const event = ({ dawn: "al amanecer", dusk: "al anochecer", "short-rest": "tras descanso corto", "long-rest": "tras descanso largo", other: "al cumplir la condición" })[recovery.event];
    return `<details class="inventory-recovery"><summary>Recuperación ${event}</summary><p>${escapeHtml(recovery.explanation)}</p>${recovery.event==="other"?'<label><input type="checkbox" data-equipment-recovery-condition>Se cumplió la condición especial indicada</label>':""}${recovery.amount.kind === "roll" ? `<label>Resultado de ${escapeHtml(recovery.amount.expression)}<input type="number" data-equipment-recovery-roll inputmode="numeric" placeholder="Vacío para tirar"></label>` : ""}<button type="button" class="secondary-button" data-recover-equipment="${escapeHtml(recovery.event)}" ${item.charges.current >= item.charges.maximum ? "disabled" : ""}>Confirmar evento y recuperar${recovery.amount.kind === "roll" ? ` ${escapeHtml(recovery.amount.expression)}` : ""}</button><small>Usar cuando se cumpla el evento indicado. Conserva lo gastado y respeta el máximo.</small></details>`;
  }

  private renderLucentCore(character: CharacterV2, item: CharacterInventoryItemV2): string {
    if (!isLucentCore(item)) return "";
    const state = lucentCoreState(item), ready = item.equipped && item.attuned && !equipmentBearerIssue(character,item);
    const active = ready && state.active && state.remainingRounds > 0;
    const investigation = projectCharacterStatistics(character).skills.investigation;
    return `<details class="inventory-lucent-core"><summary>Núcleo Luciente · ${state.unstable ? "inestable" : "estable"}</summary>
      <p>Configuración: ${state.resonance ? CORE_RESONANCES[state.resonance] : "sin configurar"}.${state.lastCheckTotal === null ? "" : ` Última prueba: ${state.lastCheckTotal} contra CD 12.`}</p>
      <label>Resonancia<select data-core-resonance>${Object.entries(CORE_RESONANCES).map(([key,label]) => `<option value="${key}" ${key === state.resonance ? "selected disabled" : ""}>${label}${key === state.resonance ? " · ya configurada" : ""}</option>`).join("")}</select></label>
      <label>Resultado del d20<input data-core-d20 type="number" min="1" max="20" placeholder="Vacío para tirar"></label><button type="button" data-lucent-core-action="configure" ${ready ? "" : "disabled"}>Reconfigurar · acción · INT + herramientas CD 12</button>
      ${state.wearCheckPending ? `<p>Desgaste pendiente: al gastar tres cargas antes de un descanso largo debe resolverse un d20. Con 1, Revelación queda bloqueada hasta reparar.</p><button type="button" data-lucent-core-action="wear" ${ready ? "" : "disabled"}>Resolver desgaste · d20</button>` : ""}
      ${state.active ? `<p>${active ? "Efecto activo" : "Efecto suspendido mientras no se cumplan los requisitos"}: ${CORE_RESONANCES[state.active]} · ${state.remainingRounds} rondas restantes. ${state.active === "blue" ? "Resistencia al frío y ventaja frente al clima extremo." : state.active === "green" ? "Ventaja en Investigación aeloriana y búsquedas descritas." : "Interacción con mecanismos aelorianos."}</p><button type="button" data-lucent-core-action="round">Avanzar una ronda</button><button type="button" data-lucent-core-action="minute">Avanzar un minuto</button><button type="button" data-lucent-core-action="end">Terminar efecto</button>${active && state.active === "green" ? `<button type="button" class="roll-button" data-roll-name="Núcleo: Investigación aeloriana" data-roll-expression="1d20${investigation >= 0 ? "+" : ""}${investigation}" data-roll-mode="advantage">Investigación aeloriana · ventaja</button>` : ""}` : ""}
      <fieldset><legend>Recarga y reparación</legend><label><input type="checkbox" data-core-rest>Se completó un descanso largo</label><label><input type="checkbox" data-core-crystal>Hay un fragmento de Cristal Luciente insertado o disponible para la reparación</label><button type="button" data-lucent-core-action="recover" ${ready && !state.wearCheckPending ? "" : "disabled"}>Confirmar recarga a 3</button>${state.unstable ? `<label><input type="checkbox" data-core-materials>Se utilizaron materiales metálicos por valor de 25 po</label><button type="button" data-lucent-core-action="repair" ${ready ? "" : "disabled"}>Confirmar reparación</button>` : ""}<p>Descansar solo no recarga el núcleo. Estos controles confirman las condiciones; no retiran automáticamente materiales de otro inventario. El paso del tiempo se registra en rondas, sin usar tiempo real.</p></fieldset></details>`;
  }

  private renderEquipmentSpellStorage(item: CharacterInventoryItemV2): string {
    const storage = item.rules?.storage;
    const capacity = inventoryEquipmentDefinition(item)?.resources.find((r) => r.kind === "spell-storage")?.maximum;
    if (!storage || !capacity) return "";
    if (!storage.known) return '<p>Contenido sin identificar. Registrá qué conjuros contiene el anillo antes de lanzarlos.</p>';
    const used = storage.spells.reduce((n, s) => n + s.slotLevel, 0);
    const ready = item.quantity > 0 && item.equipped && (!item.requiresAttunement || item.attuned);
    const spells = this.spellCatalog().filter((s) => s.level > 0 && s.level <= capacity - used).sort((a,b) => a.name.localeCompare(b.name, "es"));
    return `<details class="inventory-spell-storage"><summary>Conjuros almacenados · ${used}/${capacity} niveles</summary>${storage.spells.length ? storage.spells.map((s) => `<p><strong>${escapeHtml(String(s.definition.name))}</strong> · nivel ${s.slotLevel} · ${s.definition.attackType === "save" ? renderSaveDifficulty(String(s.definition.saveAbility ?? ""), s.saveDc) : `CD ${s.saveDc ?? "—"}`} · ataque ${s.attackBonus ?? "—"} <button type="button" data-cast-stored-spell="${escapeHtml(s.id)}" ${ready ? "" : 'disabled title="Equipá y sintonizá el objeto"'}>Lanzar y liberar espacio</button></p>`).join("") : "<p>Vacío.</p>"}${spells.length ? `<fieldset><legend>Registrar un conjuro lanzado al objeto</legend><label>Conjuro<select data-storage-spell>${spells.map((s) => `<option value="${escapeHtml(s.name)}">${escapeHtml(s.name)} (nivel ${s.level})</option>`).join("")}</select></label><label>Nivel del espacio usado<input data-storage-level type="number" min="1" max="${capacity - used}" value="1"></label><label>Característica del lanzador<select data-storage-ability><option value="intelligence">INT</option><option value="wisdom">SAB</option><option value="charisma">CAR</option></select></label><label>Modificador original<input data-storage-modifier type="number" placeholder="Modificador de la característica"></label><label>CD original<input data-storage-dc type="number" min="0" placeholder="CD del lanzador"></label><label>Ataque original<input data-storage-attack type="number" placeholder="Bono del lanzador"></label><label><input data-storage-confirm type="checkbox">El lanzador gastó y registró su espacio de conjuro.</label><button type="button" data-store-equipment-spell>Guardar conjuro</button><p>Se conservan el nivel, la CD y el ataque originales. Al lanzarlo, el portador mantiene la concentración si corresponde. La carga registra un lanzamiento ya realizado; no gasta otro espacio.</p></fieldset>` : "<p>Sin capacidad libre.</p>"}</details>`;
  }

  private renderAssistedEquipmentCosts(character: CharacterV2, item: CharacterInventoryItemV2): string {
    const definition = inventoryEquipmentDefinition(item);
    if (!definition) return "";
    const resource = definition.resources.find((r) => r.kind !== "spell-storage");
    const manualCharges = item.charges && resource && item.features.every((f) => f.chargeCost === 0);
    const wholeUnit = item.consumable && !definition.capabilities.some((cap) => cap.consumeQuantity > 0);
    if (!manualCharges && !wholeUnit) return "";
    const ready = item.quantity > 0 && (item.equipped || item.consumable) && (!item.requiresAttunement || item.attuned) && !equipmentBearerIssue(character, item);
    return `<details class="inventory-assisted-cost"><summary>Registrar costes del uso</summary><p>Aplicá la regla de la descripción y registrá su coste. Los efectos que siguen siendo asistidos se detallan en el objeto.</p>${manualCharges ? `<label>${escapeHtml(resource!.name)} gastadas<input data-equipment-spend-amount type="number" min="1" max="${item.charges!.current}" value="1"></label><button type="button" data-equipment-assisted-cost="charges" ${ready && item.charges!.current > 0 ? "" : "disabled"}>Registrar gasto</button><p>${escapeHtml(resource!.exhaustion)}</p>` : ""}${wholeUnit ? '<button type="button" data-equipment-assisted-cost="unit">Registrar consumo de una unidad completa</button>' : ""}</details>`;
  }

  private renderTraitsPlay(character: CharacterV2): string {
    if (!character.traits.some((group) => group.traits.length)) return this.renderEmptyPanel("Agregá rasgos desde el modo Edición.");
    return `<div class="content-play-groups">${character.traits.filter((group) => group.traits.length).map((group) => `<section class="play-section"><div class="section-heading"><h2>${escapeHtml(group.title)}</h2><span>${group.traits.length} rasgos</span></div><div class="play-card-grid">${group.traits.map((trait) => {
      const remaining = Math.max(0, trait.uses.maximum - trait.uses.used);
      return `<article class="play-card trait-play-card" data-trait-card data-group-id="${group.id}" data-trait-id="${trait.id}"><header><h3>${escapeHtml(trait.name)}</h3>${trait.uses.maximum > 0 ? `<span class="card-badge">${remaining} / ${trait.uses.maximum} usos</span>` : ""}</header>${trait.description ? `<p class="card-description">${escapeHtml(trait.description)}</p>` : ""}${trait.adjustment ? `<div class="tag-list"><span>${escapeHtml(trait.adjustment.category)} · ${escapeHtml(trait.adjustment.subcategory)} ${trait.adjustment.value >= 0 ? "+" : ""}${trait.adjustment.value}</span></div>` : ""}${trait.effect.description ? `<div class="effect-control"><span>${escapeHtml(trait.effect.description)}</span><select data-effect-toggle="trait" aria-label="Estado del efecto"><option value="off" ${trait.effect.active ? "" : "selected"}>Inactivo</option><option value="on" ${trait.effect.active ? "selected" : ""}>Activo</option></select></div>` : ""}${trait.uses.maximum > 0 ? '<div class="card-buttons"><button type="button" class="secondary-button" data-trait-use="-1">Recuperar</button><button type="button" data-trait-use="1">Gastar uso</button></div>' : ""}</article>`;
    }).join("")}</div></section>`).join("")}</div>`;
  }

  private renderNotesPlay(character: CharacterV2): string {
    if (!character.notes.some((group) => group.notes.length)) return this.renderEmptyPanel("Agregá notas desde el modo Edición.");
    return `<div class="content-play-groups">${character.notes.filter((group) => group.notes.length).map((group) => `<section class="play-section"><div class="section-heading"><h2>${escapeHtml(group.title)}</h2><span>${group.notes.length} notas</span></div><div class="notes-play-grid">${group.notes.map((note) => `<article class="play-card note-play-card"><header><h3>${escapeHtml(note.title)}</h3></header>${note.tags.length ? `<div class="tag-list">${note.tags.map((tag) => `<span>${escapeHtml(tag)}</span>`).join("")}</div>` : ""}<p class="card-description">${escapeHtml(note.content)}</p></article>`).join("")}</div></section>`).join("")}</div>`;
  }

  private renderExtrasPlay(character: CharacterV2): string {
    if (character.extras.length === 0) return this.renderEmptyPanel("Agregá mascotas, formas o criaturas desde el modo Edición.");
    return `<section class="play-section"><div class="play-card-grid">${character.extras.map((extra) => `<article class="play-card extra-play-card" data-extra-card data-extra-id="${extra.id}">
      <header><h3>${escapeHtml(extra.name)}</h3><span class="card-badge">PG ${extra.hitPoints.current} / ${extra.hitPoints.maximum}${extra.hitPoints.temporary ? ` +${extra.hitPoints.temporary}` : ""}</span></header>
      <div class="condition-pills">${extra.conditions.length ? extra.conditions.map((condition) => `<span class="condition-pill">${escapeHtml(condition.label)}<button type="button" data-remove-extra-condition="${condition.id}" title="Quitar condición">×</button></span>`).join("") : '<span class="muted">Sin condiciones</span>'}</div>
      <div class="resource-actions"><label>Cantidad<input data-extra-amount type="number" min="1" value="1"></label><button type="button" data-extra-hp="damage">Daño</button><button type="button" data-extra-hp="heal">Curar</button><button type="button" data-extra-hp="temporary">PG temp.</button></div>
      <div class="resource-actions"><label>Condición<select data-extra-condition-select>${playerConditions.map(([key, label]) => `<option value="${key}">${label}</option>`).join("")}</select></label><button type="button" data-add-extra-condition>Agregar</button></div>
      <details class="stat-block"><summary>Ver stat block</summary><pre>${escapeHtml(JSON.stringify(extra.statBlock, null, 2))}</pre></details>
    </article>`).join("")}</div></section>`;
  }

  private renderInitiativePanel(character: CharacterV2, projection: CharacterStatisticsProjection): string {
    if (!this.runtime.requestInitiativeList && !this.runtime.sendInitiative && !this.runtime.sendCharacterSummary) return "";
    const state = this.initiativeState;
    const sync = this.encounterSyncState;
    return `<section class="initiative-panel">
      <div class="initiative-heading"><strong>Iniciativa compartida</strong><span>Ronda ${state.round ?? "—"}</span></div>
      ${sync && sync.status !== "idle" ? `<p class="encounter-sync ${sync.status}">${sync.status === "synchronized" ? `Encuentro sincronizado · revisión ${sync.revision ?? "—"}` : sync.status === "requesting" ? "Solicitando encuentro…" : sync.status === "receiving" ? "Recibiendo encuentro…" : `Error de sincronización: ${escapeHtml(sync.error ?? "desconocido")}`}</p>` : ""}
      <div class="initiative-list">${state.entries.length === 0 ? '<span class="muted">Sin lista recibida del GM</span>' : state.entries.map((entry, index) => `<span class="initiative-entry ${index === state.activeTurn ? "active" : ""} ${entry.visible ? "" : "hidden-entry"}">${escapeHtml(entry.name)}${entry.bloodied ? " · herido" : ""}</span>`).join("")}</div>
      <div class="resource-actions">
        ${this.runtime.requestInitiativeList ? '<button type="button" id="request-initiative-list">Solicitar lista</button>' : ""}
        ${this.runtime.sendCharacterSummary ? '<button type="button" id="send-character-summary">Enviar estadísticas al GM</button>' : ""}
        ${this.runtime.sendInitiative ? `<button type="button" id="roll-initiative">Tirar iniciativa (${projection.initiativeModifier >= 0 ? "+" : ""}${projection.initiativeModifier})</button><label>Resultado<input id="initiative-result" type="number" step="1"></label><button type="button" id="send-initiative">Enviar resultado</button>` : ""}
      </div>
    </section>`;
  }

  private renderActions(character: CharacterV2): string {
    const filtered = this.actionFilter === "all"
      ? character.actions
      : character.actions.filter((action) => action.categories.includes(this.actionFilter as CharacterActionV2["categories"][number]));
    return `
      <fieldset aria-label="Acciones y ataques">
        ${this.renderActionFilterBar(character)}
        <div class="action-cards">
          ${filtered.map((action) => this.renderActionCard(character, action)).join("")}
          ${this.actionFilter === "all" ? this.renderActionCard(character, null) : ""}
        </div>
      </fieldset>`;
  }

  private renderActionCard(
    character: CharacterV2,
    action: CharacterActionV2 | null,
  ): string {
    const categories = action?.categories ?? ["action"];
    const ability = action?.ability ?? "strength";
    const attack = action ? projectActionAttackModifier(character, action) : 0;
    const damageBonus = action ? projectActionDamageBonus(character, action) : 0;
    const effectiveMode = action
      ? projectActionRollMode(character,action)
      : "normal";
    const signed = attack >= 0 ? `+${attack}` : String(attack);
    return `
      <details class="action-card collapsible-editor" data-action-card data-action-id="${action?.id ?? ""}" ${action ? "" : "open"}>
        <summary class="editor-card-summary"><strong>${escapeHtml(action?.name ?? "Agregar acción")}</strong><span>${action ? `${escapeHtml(action.activation || action.categories.join(" · "))} · ataque ${signed}` : "Nueva"}</span></summary>
        <div class="editor-card-body">
        <div class="action-card-heading">
          <label>Nombre<input data-field="name" value="${escapeHtml(action?.name ?? "")}" placeholder="Nueva acción"></label>
          ${action ? `<output title="Ataque calculado">Ataque ${signed}</output>` : ""}
        </div>
        <div class="field-grid">
          ${numberInput("unused", "Orden", action?.order ?? character.actions.length)}
          <label>Activación<input data-field="activation" value="${escapeHtml(action?.activation ?? "")}" placeholder="Acción, adicional…"></label>
          <label>Alcance<input data-field="reach" value="${escapeHtml(action?.reach ?? "")}"></label>
          <label>Característica<select data-field="ability">${Object.entries({ strength: "FUE", dexterity: "DES", constitution: "CON", intelligence: "INT", wisdom: "SAB", charisma: "CAR" }).map(([value, label]) => `<option value="${value}" ${value === ability ? "selected" : ""}>${label}</option>`).join("")}</select></label>
          <label class="checkbox"><input data-field="proficient" type="checkbox" ${action?.proficient ? "checked" : ""}> Competente</label>
          <label>Bono de ataque<input data-field="attackBonus" type="number" value="${action?.attackBonus ?? 0}"></label>
          <label>Daño<input data-field="damageExpression" value="${escapeHtml(action?.damageExpression ?? "")}" placeholder="1d8+3"></label>
          <label>Bono de daño<input data-field="damageBonus" type="number" value="${action?.damageBonus ?? 0}"></label>
          <label>Tipo de daño<input data-field="damageType" value="${escapeHtml(action?.damageType ?? "")}"></label>
          <label>Tipo de arma<input data-field="weaponType" value="${escapeHtml(action?.weaponType ?? "")}"></label>
          <label>Propiedades<input data-field="properties" value="${escapeHtml(action?.properties ?? "")}"></label>
          <label>Objeto vinculado<input data-field="inventoryItemId" value="${escapeHtml(action?.inventoryItemId ?? "")}"></label>
          <label>Modo<select data-field="rollMode">${[["normal", "Normal"], ["advantage", "Ventaja"], ["disadvantage", "Desventaja"]].map(([value, label]) => `<option value="${value}" ${value === (action?.rollMode ?? "normal") ? "selected" : ""}>${label}</option>`).join("")}</select></label>
        </div>
        <label>Descripción<textarea data-field="description">${escapeHtml(action?.description ?? "")}</textarea></label>
        <div class="category-checks">
          ${[["attack", "Ataque"], ["action", "Acción"], ["bonus-action", "Adicional"], ["reaction", "Reacción"], ["other", "Otra"]].map(([value, label]) => `<label class="checkbox"><input data-category="${value}" type="checkbox" ${categories.includes(value as CharacterActionV2["categories"][number]) ? "checked" : ""}> ${label}</label>`).join("")}
        </div>
        <div class="card-buttons">
          ${action ? `<button type="button" class="roll-button" data-roll-name="Ataque: ${escapeHtml(action.name)}" data-roll-expression="1d20${signed}" data-roll-mode="${effectiveMode}">Tirar ataque</button>${action.damageExpression ? `<button type="button" class="roll-button" data-roll-name="Daño: ${escapeHtml(action.name)}" data-roll-expression="${escapeHtml(action.damageExpression)}${damageBonus > 0 ? `+${damageBonus}` : damageBonus < 0 ? damageBonus : ""}" data-roll-mode="normal">Tirar daño</button>` : ""}` : ""}
          <button type="button" data-save-action>${action ? "Guardar acción" : "Agregar acción"}</button>
          ${action ? '<button type="button" class="danger" data-delete-action>Eliminar</button>' : ""}
        </div>
        </div>
      </details>`;
  }

  private renderInventory(character: CharacterV2): string {
    const visibleItems = character.inventory
      .filter((item) => this.inventoryIsVisible(item))
      .sort((left, right) => Number(right.equipped) - Number(left.equipped) || left.name.localeCompare(right.name, "es", { sensitivity: "base" }));
    const equippedItems = visibleItems.filter((item) => item.equipped);
    const storedItems = visibleItems.filter((item) => !item.equipped);
    const catalog = this.inventoryCatalogEntries(character);
    return `
      <fieldset aria-label="Inventario y equipo">
        <div class="inventory-toolbar">
          <span>${visibleItems.length} de ${character.inventory.length} objetos visibles</span>
          <button type="button" class="secondary-button" data-reset-inventory-charges="short-rest">Recuperar cargas de descanso corto</button>
          <button type="button" class="secondary-button" data-reset-inventory-charges="long-rest">Recuperar cargas de descanso largo</button>
          <button type="button" class="secondary-button" data-reset-inventory-charges="at-dawn">Recuperar cargas al amanecer</button>
        </div>
        ${this.renderInventoryDiscoveryTools(character)}
        <div class="inventory-groups">
          ${equippedItems.length ? `<section class="inventory-group-v2"><h3>Equipado</h3>${equippedItems.map((item) => this.renderInventoryCard(character, item)).join("")}</section>` : ""}
          ${storedItems.length ? `<section class="inventory-group-v2"><h3>Inventario</h3>${storedItems.map((item) => this.renderInventoryCard(character, item)).join("")}</section>` : ""}
          ${catalog.length ? `<section class="inventory-group-v2 catalog-editor-group"><h3>Fuera del inventario</h3><div class="inventory-dense-list">${catalog.map((item) => this.renderInventoryPlayCard(character, item, true)).join("")}</div></section>` : ""}
        </div>
      </fieldset>`;
  }

  private renderSpells(character: CharacterV2, includeSearchRow = true): string {
    const projection = projectSpellcasting(character);
    const entries = this.visibleSpellEntries(character);
    const selectedAbility = projection.ability ?? "intelligence";
    const labels = ["Trucos", "Nivel 1", "Nivel 2", "Nivel 3", "Nivel 4", "Nivel 5", "Nivel 6", "Nivel 7", "Nivel 8", "Nivel 9"];
    return `
      <fieldset aria-label="Conjuros">
        ${renderWizardPanel(character)}${renderWarlockPanel(character)}${renderClericPanel(character)}${renderRoguePanel(character)}${renderBarbarianPanel(character)}${renderBardPanel(character)}${renderDruidPanel(character)}${renderMartialPanel(character)}${renderSorcererPanel(character)}${renderRangerPanel(character)}
        <details class="compact-config"><summary>Configuración y espacios de conjuro</summary><div class="field-grid spell-settings">
          <label>Característica<select id="spellcasting-ability">${Object.entries({ strength: "FUE", dexterity: "DES", constitution: "CON", intelligence: "INT", wisdom: "SAB", charisma: "CAR" }).map(([value, label]) => `<option value="${value}" ${value === selectedAbility ? "selected" : ""}>${label}</option>`).join("")}</select></label>
          <label>Nivel visible<select id="spell-visible-level"><option value="">Todos</option>${Array.from({ length: 10 }, (_, level) => `<option value="${level}" ${character.spellcasting.selectedLevel === String(level) ? "selected" : ""}>${labels[level]}</option>`).join("")}</select></label>
          <label>Bono extra de ataque<input id="spell-attack-bonus" type="number" step="1" value="${character.spellcasting.attackBonus}"></label>
          <label>Bono extra de CD<input id="spell-save-bonus" type="number" step="1" value="${character.spellcasting.saveDcBonus}"></label>
          <label class="checkbox"><input id="spell-show-upcast" type="checkbox" ${character.spellcasting.showUpcast ? "checked" : ""}> Mostrar opciones de nivel superior</label>
          <button type="button" class="secondary-button" id="save-spell-settings">Guardar configuración</button>
        </div>
        <div class="spell-slots-grid">
          ${Array.from({ length: 9 }, (_, index) => {
            const level = index + 1;
            const state = character.spellcasting.slots[String(level)] ?? { maximum: 0, used: 0 };
            return `<div class="spell-slot-row" data-spell-slot-level="${level}">
              <strong>N${level}</strong>
              <label>Máx.<input data-slot-field="maximum" type="number" min="0" step="1" value="${state.maximum}"></label>
              <label>Usados<input data-slot-field="used" type="number" min="0" max="${state.maximum}" step="1" value="${state.used}"></label>
              <button type="button" data-save-spell-slots>Guardar</button>
            </div>`;
          }).join("")}
        </div></details>
        ${includeSearchRow ? this.renderSpellDiscoveryTools(character, true, false) : `<div class="spell-discovery spell-property-tools">${this.renderSpellPropertyFilters(character)}</div>`}${this.renderSpellFilterBar(character)}
        <div class="collection-toolbar spell-toolbar">
          <span>${entries.length} conjuros visibles</span>
        </div>
        <datalist id="spell-catalog-names">${this.spellCatalog().map((spell) => `<option value="${escapeHtml(spell.name)}"></option>`).join("")}</datalist>
        <div class="spell-cards">
          ${entries.map(({ spell, known, favorite }) => known
            ? this.renderSpellCard(character, spell)
            : this.renderCatalogSpellEditorCard(spell, favorite)).join("")}
          ${this.spellFilter === "all" ? this.renderSpellCard(character, null) : ""}
        </div>
      </fieldset>`;
  }

  private renderCatalogSpellEditorCard(spell: CharacterSpellV2, favorite: boolean): string {
    const definition = spell.definition;
    return `
      <details class="spell-card collapsible-editor catalog-editor-card" data-spell-card data-spell-name="${escapeHtml(spell.name)}" data-spell-search-value="${escapeHtml(this.spellSearchValue(spell))}">
        <summary class="editor-card-summary">
          <strong>${escapeHtml(spell.name)}</strong>
          <span class="catalog-editor-meta"><span>${spell.level === 0 ? "Truco" : `Nivel ${spell.level}`}</span>${definition?.school ? `<em class="school-badge" data-school-tone="${spellSchoolTone(definition.school)}">${escapeHtml(definition.school)}</em>` : ""}<span class="preparation-toggle catalog-preparation">No conocido</span></span>
        </summary>
        <div class="editor-card-body">
          <div class="spell-name-line"><h3>${escapeHtml(spell.name)}</h3>${definition ? `<span class="spell-inline-facts">${escapeHtml(compactCastingTime(definition.castingTime || "—"))} · ${escapeHtml(definition.range || "—")} · ${escapeHtml(definition.duration || "—")}</span>` : ""}</div>
          ${definition?.description ? this.renderCollapsibleSpellDescription(definition.description, `catalog:${normalizedSearchText(spell.name)}`) : ""}
          <div class="card-buttons">
            <button type="button" class="favorite-toggle ${favorite ? "active" : ""}" data-spell-action="favorite" aria-pressed="${favorite}" title="${favorite ? "Quitar de favoritos" : "Agregar a favoritos"}">${favorite ? "★" : "☆"}</button>
            <button type="button" data-spell-action="learn">Aprender</button>
          </div>
        </div>
      </details>`;
  }

  private renderSpellCard(character: CharacterV2, spell: CharacterSpellV2 | null): string {
    const definition = spell?.definition;
    const projection = projectSpellcasting(character, spell);
    const attackRollMode = projectAdjustedRollMode(
      character,
      "combatStats",
      ["SpellAttackModifier", "SpellAttackandSave"],
      "normal",
    );
    const damage = spell ? projectSpellDamageExpression(character, spell) : "";
    const field = (name: string, value: string | number, attributes = "") =>
      `<input data-spell-field="${name}" value="${escapeHtml(String(value))}" ${(["wizard","cleric","druid"].includes(spell?.casting?.kind ?? "") || spell?.casting?.source.startsWith("builder:warlock:") || spell?.casting?.source.startsWith("builder:rogue") || spell?.casting?.source.startsWith("builder:ranger") || spell?.casting?.source.startsWith("builder:druid") || ["builder:monk","builder:paladin","builder:sorcerer"].includes(spell?.casting?.source ?? "") || spell?.casting?.source === "builder:bard" || spell?.casting?.source === "builder:barbarian") && ["name","level"].includes(name) ? "readonly" : ""} ${attributes}>`;
    const selectedClasses = definition?.classes ?? [];
    const knownClassKeys = new Set(SPELL_CLASS_OPTIONS.map((option) => option.value));
    const classOptions = [
      ...SPELL_CLASS_OPTIONS,
      ...selectedClasses.filter((value) => !knownClassKeys.has(value as typeof SPELL_CLASS_OPTIONS[number]["value"])).map((value) => ({ value, label: spellClassLabel(value) })),
    ].map((option) => `<option value="${escapeHtml(option.value)}" ${selectedClasses.includes(option.value) ? "selected" : ""}>${escapeHtml(option.label)}</option>`).join("");
    const minimumLevel = Math.max(1, spell?.level ?? 1);
    const { ritualAvailable, freeModes, availableSlotLevel, canLaunch } = spell ? spellLaunchState(character, spell) : { ritualAvailable: false, freeModes: [], availableSlotLevel: undefined, canLaunch: false };
    let initialCastLevel: string | number = spell?.level === 0
      ? 0
      : (!!spell && spellReady(spell,character)) && availableSlotLevel !== undefined
        ? availableSlotLevel
        : ritualAvailable
          ? "ritual"
          : minimumLevel;
    const preferredFree = freeModes.find((m) => m.available && m.value !== "shapechanger") ?? (spell && spellReady(spell,character) && availableSlotLevel !== undefined ? undefined : freeModes.find((m) => m.available));
    if (preferredFree) initialCastLevel = preferredFree.value;
    const castingBadges = spell ? spell.casting ? spellCastingBadges(character, spell) : spellPreparationBadge(character, spell) : "";
    const slotOptions = (spell?.casting?.source === "builder:monk" ? "" : spell ? itemSpellOptions(character,spell) ?? druidCastingOptions(character,spell) ?? warlockCastingOptions(character,spell) : null) ?? (spell?.casting?.kind === "innate" && spell.level > 0 ? `<option value="${spell.casting.level}" data-cast-available="${availableSlotLevel !== undefined}">Innato · nivel ${spell.casting.level} · ${availableSlotLevel !== undefined ? "disponible" : "sin usos"}</option>` : spell?.casting?.kind === "ritual" ? `<option value="ritual" data-cast-available="true">Ritual · sin espacio</option>` : spell
      ? spell.level === 0
        ? '<option value="0" data-cast-available="true">Truco</option>'
        : `${Array.from({ length: 10 - minimumLevel }, (_, index) => minimumLevel + index).map((level) => {
            const slot = projectEquipmentSpellSlots(character, level);
            const disabled = !spellReady(spell,character) || slot.used >= slot.maximum;
            return `<option value="${level}" data-cast-available="${!disabled}" ${initialCastLevel === level ? "selected" : ""} ${disabled ? "disabled" : ""}>Nivel ${level} · ${Math.max(0, slot.maximum - slot.used)} disp.</option>`;
          }).join("")}${ritualAvailable ? `<option value="ritual" data-cast-available="true" ${initialCastLevel === "ritual" ? "selected" : ""}>Ritual · sin espacio</option>` : ""}`
      : "");
    return `
      <details class="spell-card collapsible-editor" data-spell-card data-spell-id="${spell?.id ?? ""}" data-spell-search-value="${spell ? escapeHtml(this.spellSearchValue(spell)) : ""}" ${spell ? "" : "open"}>
        <summary class="editor-card-summary"><strong>${escapeHtml(spell?.name ?? "Agregar conjuro")}</strong><span class="spell-editor-meta">${spell ? `<span>${spell.level === 0 ? "Truco" : `Nivel ${spell.level}`}</span>${castingBadges}` : "Nuevo"}${definition?.school ? ` <em class="school-badge" data-school-tone="${spellSchoolTone(definition.school)}">${escapeHtml(definition.school)}</em>` : ""}</span></summary>
        <div class="editor-card-body">
        <div class="spell-card-heading">
          <label>Nombre${field("name", spell?.name ?? "", 'list="spell-catalog-names" placeholder="Nuevo conjuro"')}</label>
          ${spell ? `<span class="spell-editor-meta"><span>Nivel ${spell.level}</span>${castingBadges}</span>` : ""}
        </div>
        <div class="field-grid">
          <label>Nivel${field("level", spell?.level ?? 0, 'type="number" min="0" max="9" step="1"')}</label>
          <label class="checkbox"><input data-spell-field="prepared" type="checkbox" ${(["wizard","cleric","druid"].includes(spell?.casting?.kind ?? "") || spell?.casting?.source.startsWith("builder:warlock:") || spell?.casting?.source.startsWith("builder:rogue") || spell?.casting?.source.startsWith("builder:ranger") || spell?.casting?.source.startsWith("builder:druid") || ["builder:monk","builder:paladin","builder:sorcerer"].includes(spell?.casting?.source ?? "") || spell?.casting?.source === "builder:bard" || spell?.casting?.source === "builder:barbarian") ? 'disabled title="Gestionado por el tutorial y los recursos de clase"' : ""} ${spell?.prepared ? "checked" : ""}> Preparado</label>
          <label>Tiempo${field("castingTime", definition?.castingTime ?? "")}</label>
          <label>Alcance${field("range", definition?.range ?? "")}</label>
          <label>Duración${field("duration", definition?.duration ?? "")}</label>
          <label>Componentes${field("components", definition?.components ?? "")}</label>
          <label>Material${field("material", definition?.material ?? "")}</label>
          <label>Escuela${field("school", definition?.school ?? "")}</label>
          <label>Clases<select data-spell-field="classes" multiple>${classOptions}</select></label>
          <label>Resolución<select data-spell-field="attackType">${[["none", "Sin ataque/CD"], ["attack", "Ataque"], ["save", "Salvación"]].map(([value, label]) => `<option value="${value}" ${definition?.attackType === value ? "selected" : ""}>${label}</option>`).join("")}</select></label>
          <label>Salvación${field("saveAbility", definition?.saveAbility ?? "")}</label>
          <label>Daño base${field("damageExpression", definition?.damageExpression ?? "", 'placeholder="2d6"')}</label>
          <label>Daño por nivel${field("upcastDamageExpression", definition?.upcastDamageExpression ?? "", 'placeholder="1d6"')}</label>
          <label>Tipo de daño${field("damageType", definition?.damageType ?? "")}</label>
          <label>Año/reglas${field("year", definition?.year ?? "2014")}</label>
          <label class="checkbox"><input data-spell-field="ritual" type="checkbox" ${definition?.ritual ? "checked" : ""}> Ritual</label>
          <label class="checkbox"><input data-spell-field="concentration" type="checkbox" ${definition?.concentration ? "checked" : ""}> Concentración</label>
          <label class="checkbox"><input data-spell-field="addAbilityModifier" type="checkbox" ${definition?.addAbilityModifier ? "checked" : ""}> Suma característica al daño</label>
        </div>
        <label>Descripción<textarea data-spell-field="description">${escapeHtml(definition?.description ?? "")}</textarea></label>
        <label>A niveles superiores<textarea data-spell-field="higherLevels">${escapeHtml(definition?.higherLevels ?? "")}</textarea></label>
        <div class="effect-editor"><label>Efecto breve<input data-spell-field="effectDescription" value="${escapeHtml(spell?.effect.description ?? "")}" placeholder="Ej.: +2 CA mientras mantenga concentración"></label><label>Estado<select data-spell-field="effectActive"><option value="off" ${spell?.effect.active ? "" : "selected"}>Inactivo</option><option value="on" ${spell?.effect.active ? "selected" : ""}>Activo</option></select></label></div>
        ${spell ? `<div class="spell-readout"><span>${definition?.attackType === "attack" ? `Ataque ${projection.attackModifier >= 0 ? "+" : ""}${projection.attackModifier}` : definition?.attackType === "save" ? renderSaveDifficulty(definition.saveAbility, projection.saveDc) : ""}</span><span>${damage ? `Daño ${escapeHtml(damage)}${definition?.damageType ? ` <em class="damage-badge">${renderDamageTypes(definition.damageType)}</em>` : ""}` : ""}</span></div>` : ""}
        <div class="card-buttons">
          ${spell && definition?.attackType === "attack" ? `<button type="button" class="roll-button" data-roll-name="Ataque de conjuro: ${escapeHtml(spell.name)}" data-roll-expression="1d20${projection.attackModifier >= 0 ? "+" : ""}${projection.attackModifier}" data-roll-mode="${attackRollMode}">Tirar ataque</button>` : ""}
          ${spell && damage ? `<button type="button" class="roll-button" data-roll-name="Daño de ${escapeHtml(spell.name)}" data-roll-expression="${escapeHtml(damage)}" data-roll-mode="normal">Tirar daño</button>` : ""}
          ${spell ? `<label>Nivel de lanzamiento<select data-cast-slot-level size="1">${slotOptions}${wizardFreeOptions(character,spell,initialCastLevel)}</select></label><button type="button" data-spell-cast-control data-spell-action="cast" ${canLaunch ? "" : "disabled"}>Lanzar</button>${sorcererSpellExtras(character,spell)}${wizardSpellExtras(character,spell)}${warlockSpellExtras(character,spell)}${spell.casting ? "" : `<button type="button" data-spell-action="prepare">${spell.prepared ? "Despreparar" : "Preparar"}</button>`}` : ""}
          <button type="button" data-load-spell-catalog>Cargar datos del catálogo</button>
          <button type="button" data-save-spell>${spell ? "Guardar conjuro" : "Agregar conjuro"}</button>
          ${spell ? '<button type="button" class="danger" data-spell-action="delete">Eliminar</button>' : ""}
        </div>
        </div>
      </details>`;
  }

  private renderTraits(character: CharacterV2): string {
    return `<fieldset><legend>Rasgos y características</legend>
      <div class="content-groups">
        ${character.traits.map((group) => `<section class="content-group" data-trait-group data-group-id="${group.id}">
          <div class="content-group-heading">
            <label>Grupo<input data-group-field="title" value="${escapeHtml(group.title)}"></label>
            <label>Orden<input data-group-field="order" type="number" min="0" value="${group.order}"></label>
            <label class="checkbox"><input data-group-field="collapsed" type="checkbox" ${group.collapsed ? "checked" : ""}> Colapsado</label>
            <button type="button" data-save-trait-group>Guardar grupo</button>
            <button type="button" class="danger" data-delete-trait-group>Eliminar grupo</button>
          </div>
          <div class="trait-cards">
            ${group.traits.map((trait) => this.renderTraitCard(group.id, trait)).join("")}
            ${this.renderTraitCard(group.id, null)}
          </div>
        </section>`).join("")}
        <section class="content-group" data-trait-group data-group-id="">
          <div class="content-group-heading">
            <label>Nuevo grupo<input data-group-field="title" value="" placeholder="Nombre del grupo"></label>
            <label>Orden<input data-group-field="order" type="number" min="0" value="${character.traits.length}"></label>
            <label class="checkbox"><input data-group-field="collapsed" type="checkbox"> Colapsado</label>
            <button type="button" data-save-trait-group>Agregar grupo</button>
          </div>
        </section>
      </div>
    </fieldset>`;
  }

  private renderTraitCard(groupId: string, trait: CharacterV2["traits"][number]["traits"][number] | null): string {
    const adjustment = trait?.adjustment;
    return `<details class="content-card collapsible-editor" data-trait-card data-group-id="${groupId}" data-trait-id="${trait?.id ?? ""}" ${trait ? "" : "open"}>
      <summary class="editor-card-summary"><strong>${escapeHtml(trait?.name ?? "Agregar rasgo")}</strong><span>${trait?.uses.maximum ? `${Math.max(0, trait.uses.maximum - trait.uses.used)}/${trait.uses.maximum} usos` : trait ? "Sin usos" : "Nuevo"}</span></summary><div class="editor-card-body">
      <div class="field-grid">
        <label>Nombre<input data-trait-field="name" value="${escapeHtml(trait?.name ?? "")}" placeholder="Nuevo rasgo"></label>
        <label>Orden<input data-trait-field="order" type="number" min="0" value="${trait?.order ?? 0}"></label>
        <label>Usos máximos<input data-trait-field="maximum" type="number" min="0" value="${trait?.uses.maximum ?? 0}"></label>
        <label>Usos gastados<input data-trait-field="used" type="number" min="0" max="${trait?.uses.maximum ?? 0}" value="${trait?.uses.used ?? 0}"></label>
        <label>Recuperación<select data-trait-field="reset">${[["none", "Ninguna"], ["short-rest", "Descanso corto"], ["long-rest", "Descanso largo"]].map(([value, label]) => `<option value="${value}" ${trait?.uses.reset === value ? "selected" : ""}>${label}</option>`).join("")}</select></label>
        <label class="checkbox"><input data-trait-field="collapsed" type="checkbox" ${trait?.collapsed ? "checked" : ""}> Colapsado</label>
      </div>
      <label>Descripción<textarea data-trait-field="description">${escapeHtml(trait?.description ?? "")}</textarea></label>
      <div class="effect-editor"><label>Efecto breve<input data-trait-field="effectDescription" value="${escapeHtml(trait?.effect.description ?? "")}" placeholder="Se mostrará en el resumen cuando esté activo"></label><label>Estado<select data-trait-field="effectActive"><option value="off" ${trait?.effect.active ? "" : "selected"}>Inactivo</option><option value="on" ${trait?.effect.active ? "selected" : ""}>Activo</option></select></label></div>
      <details class="item-details" ${adjustment ? "open" : ""}><summary>Ajuste de estadísticas</summary><div class="field-grid item-detail-grid">
        <label class="checkbox"><input data-trait-field="hasAdjustment" type="checkbox" ${adjustment ? "checked" : ""}> Tiene ajuste</label>
        <label>Categoría<input data-trait-field="adjustmentCategory" value="${escapeHtml(adjustment?.category ?? "")}"></label>
        <label>Subcategoría<input data-trait-field="adjustmentSubcategory" value="${escapeHtml(adjustment?.subcategory ?? "")}"></label>
        <label>Característica<input data-trait-field="adjustmentAbility" value="${escapeHtml(adjustment?.ability ?? "")}"></label>
        <label>Valor<input data-trait-field="adjustmentValue" type="number" step="any" value="${adjustment?.value ?? 0}"></label>
        <label class="checkbox"><input data-trait-field="advantage" type="checkbox" ${adjustment?.advantage ? "checked" : ""}> Ventaja</label>
        <label class="checkbox"><input data-trait-field="disadvantage" type="checkbox" ${adjustment?.disadvantage ? "checked" : ""}> Desventaja</label>
        <label class="checkbox"><input data-trait-field="applyToDerived" type="checkbox" ${adjustment?.applyToDerived ? "checked" : ""}> Aplicar a valores derivados</label>
      </div></details>
      <div class="card-buttons">
        ${trait ? '<button type="button" data-trait-use="-1">Recuperar uso</button><button type="button" data-trait-use="1">Gastar uso</button>' : ""}
        <button type="button" data-save-trait>${trait ? "Guardar rasgo" : "Agregar rasgo"}</button>
        ${trait ? '<button type="button" class="danger" data-delete-trait>Eliminar</button>' : ""}
      </div>
      </div>
    </details>`;
  }

  private renderNotes(character: CharacterV2): string {
    return `<fieldset><legend>Notas</legend><div class="content-groups">
      ${character.notes.map((group) => `<section class="content-group" data-note-group data-group-id="${group.id}">
        <div class="content-group-heading">
          <label>Grupo<input data-group-field="title" value="${escapeHtml(group.title)}"></label>
          <label>Orden<input data-group-field="order" type="number" min="0" value="${group.order}"></label>
          <label class="checkbox"><input data-group-field="collapsed" type="checkbox" ${group.collapsed ? "checked" : ""}> Colapsado</label>
          <button type="button" data-save-note-group>Guardar grupo</button>
          <button type="button" class="danger" data-delete-note-group>Eliminar grupo</button>
        </div>
        ${group.notes.map((note) => this.renderNoteCard(group.id, note)).join("")}
        ${this.renderNoteCard(group.id, null)}
      </section>`).join("")}
      <section class="content-group" data-note-group data-group-id=""><div class="content-group-heading">
        <label>Nuevo grupo<input data-group-field="title" value="" placeholder="Nombre del grupo"></label>
        <label>Orden<input data-group-field="order" type="number" min="0" value="${character.notes.length}"></label>
        <label class="checkbox"><input data-group-field="collapsed" type="checkbox"> Colapsado</label>
        <button type="button" data-save-note-group>Agregar grupo</button>
      </div></section>
    </div></fieldset>`;
  }

  private renderNoteCard(groupId: string, note: CharacterV2["notes"][number]["notes"][number] | null): string {
    return `<article class="content-card" data-note-card data-group-id="${groupId}" data-note-id="${note?.id ?? ""}">
      <div class="field-grid">
        <label>Título<input data-note-field="title" value="${escapeHtml(note?.title ?? "")}" placeholder="Nueva nota"></label>
        <label>Orden<input data-note-field="order" type="number" min="0" value="${note?.order ?? 0}"></label>
        <label>Etiquetas<input data-note-field="tags" value="${escapeHtml(note?.tags.join(", ") ?? "")}"></label>
      </div>
      <label>Contenido<textarea data-note-field="content">${escapeHtml(note?.content ?? "")}</textarea></label>
      <div class="card-buttons"><button type="button" data-save-note>${note ? "Guardar nota" : "Agregar nota"}</button>${note ? '<button type="button" class="danger" data-delete-note>Eliminar</button>' : ""}</div>
    </article>`;
  }

  private renderExtras(character: CharacterV2): string {
    return `<fieldset aria-label="Extras, mascotas y formas">
      <datalist id="monster-catalog-names">${this.monsterCatalogNames().map((name) => `<option value="${escapeHtml(name)}"></option>`).join("")}</datalist>
      <div class="extra-cards">
      ${character.extras.map((extra) => this.renderExtraCard(extra)).join("")}
      ${this.renderExtraCard(null)}
    </div></fieldset>`;
  }

  private renderExtraCard(extra: CharacterV2["extras"][number] | null): string {
    return `<article class="content-card" data-extra-card data-extra-id="${extra?.id ?? ""}">
      <div class="field-grid">
        <label>Nombre<input data-extra-field="name" list="monster-catalog-names" value="${escapeHtml(extra?.name ?? "")}" placeholder="Nueva criatura o forma"></label>
        <label>Orden<input data-extra-field="order" type="number" min="0" value="${extra?.order ?? 0}"></label>
        <label>PG actuales<input data-extra-field="current" type="number" value="${extra?.hitPoints.current ?? 0}"></label>
        <label>PG máximos<input data-extra-field="maximum" type="number" min="0" value="${extra?.hitPoints.maximum ?? 0}"></label>
        <label>PG temporales<input data-extra-field="temporary" type="number" min="0" value="${extra?.hitPoints.temporary ?? 0}"></label>
      </div>
      ${extra ? `<div class="condition-pills">${extra.conditions.length ? extra.conditions.map((condition) => `<span class="condition-pill">${escapeHtml(condition.label)}<button type="button" data-remove-extra-condition="${condition.id}">×</button></span>`).join("") : '<span class="muted">Sin condiciones</span>'}</div>
      <div class="resource-actions"><label>Condición<select data-extra-condition-select>${playerConditions.map(([key, label]) => `<option value="${key}">${label}</option>`).join("")}</select></label><button type="button" data-add-extra-condition>Agregar condición</button></div>` : ""}
      <label>Stat block JSON<textarea data-extra-field="statBlock">${escapeHtml(JSON.stringify(extra?.statBlock ?? {}, null, 2))}</textarea></label>
      <div class="card-buttons">
        ${extra ? '<label>Cantidad<input data-extra-amount type="number" min="1" value="1"></label><button type="button" data-extra-hp="damage">Daño</button><button type="button" data-extra-hp="heal">Curar</button><button type="button" data-extra-hp="temporary">PG temp.</button>' : ""}
        <button type="button" data-load-extra-catalog>Cargar del bestiario</button>
        <button type="button" data-save-extra>${extra ? "Guardar extra" : "Agregar extra"}</button>
        ${extra ? '<button type="button" class="danger" data-delete-extra>Eliminar</button>' : ""}
      </div>
    </article>`;
  }

  private renderInventoryCard(
    character: CharacterV2,
    item: CharacterInventoryItemV2 | null,
  ): string {
    if (item && !itemIsIdentified(item) && !this.runtime.canManageCharacters) return this.renderInventoryPlayCard(character, item);
    const charges = item?.charges;
    const armor = item?.armor;
    const weapon = item?.weapon;
    const field = (name: string, value: string | number, attributes = "") =>
      `<input data-inventory-field="${name}" value="${escapeHtml(String(value))}" ${attributes}>`;
    return `
      <details class="inventory-card collapsible-editor" data-inventory-card data-inventory-id="${item?.id ?? ""}" ${item ? "" : "open"}>
        <summary class="editor-card-summary"><strong>${escapeHtml(item?.name ?? "Agregar objeto")}</strong><span>${item ? `${item.quantity}× · ${escapeHtml(item.category)} · ${item.equipped ? "equipado" : "guardado"}` : "Nuevo"}</span></summary>
        <div class="editor-card-body">
        <div class="inventory-card-heading">
          ${this.runtime.canManageCharacters ? `<fieldset><legend>Identificación · GM</legend><label><input data-inventory-field="identified" type="checkbox" ${itemIsIdentified(item ?? {}) ? "checked" : ""}> Identificado</label><label>Nombre sin identificar${field("unidentifiedName", item?.identification?.name ?? "Objeto sin identificar")}</label><label>Apariencia visible${field("unidentifiedAppearance", item?.identification?.appearance ?? "")}</label></fieldset>` : ""}
          <label>Nombre${field("name", item?.name ?? "", 'list="equipment-catalog-names" placeholder="Nuevo objeto"')}</label>
          ${item ? `<span>${item.equipped ? "Equipado" : "Guardado"}${item.attuned ? " · Sintonizado" : ""}</span>` : ""}
        </div>
        <div class="field-grid">
          <label>Grupo${field("group", item?.group ?? "backpack")}</label>
          <label>Categoría${field("category", item?.category ?? "adventuring-gear", 'placeholder="weapon, armor, potion…"')}</label>
          <label>Orden${field("order", item?.order ?? character.inventory.length, 'type="number" min="0" step="1"')}</label>
          <label>Cantidad${field("quantity", item?.quantity ?? 1, 'type="number" min="0" step="1"')}</label>
          <label>Peso unitario (lb)${field("unitWeight", item?.unitWeight ?? 0, 'type="number" min="0" step="any"')}</label>
          <label>Precio${field("costQuantity", item?.cost.quantity ?? 0, 'type="number" min="0" step="any"')}</label>
          <label>Moneda/unidad${field("costUnit", item?.cost.unit ?? "gp")}</label>
          <label>Propiedades${field("properties", item?.properties.join(", ") ?? "")}</label>
          <label class="checkbox"><input data-inventory-field="requiresAttunement" type="checkbox" ${item?.requiresAttunement ? "checked" : ""}> Requiere sintonización</label>
          <label class="checkbox"><input data-inventory-field="usable" type="checkbox" ${item?.usable ? "checked" : ""}> Se puede usar</label>
          <label class="checkbox"><input data-inventory-field="consumable" type="checkbox" ${item?.consumable ? "checked" : ""}> Consume cantidad</label>
        </div>
        <label>Descripción<textarea data-inventory-field="description">${escapeHtml(item?.description ?? "")}</textarea></label>
        <div class="effect-editor"><label>Efecto breve<input data-inventory-field="effectDescription" value="${escapeHtml(item?.effect.description ?? "")}" placeholder="Se mostrará en el resumen cuando esté activo"></label><label>Estado<select data-inventory-field="effectActive"><option value="off" ${item?.effect.active ? "" : "selected"}>Inactivo</option><option value="on" ${item?.effect.active ? "selected" : ""}>Activo</option></select></label></div>
        <fieldset class="structured-bonus-fieldset"><legend>Bonificaciones permanentes del objeto</legend><p class="field-help">Se aplican mientras el objeto esté equipado y, si corresponde, sintonizado.</p><div data-inventory-top-bonuses-container>${renderInventoryBonusEditor(item?.bonuses ?? [], true)}</div></fieldset>
        <fieldset class="structured-feature-fieldset"><legend>Capacidades y efectos</legend><p class="field-help">Organizá cada regla por separado, agregá tiradas directas y definí sus cargas o usos.</p><div data-inventory-features-container>${renderInventoryFeatureEditor(item?.features ?? [])}</div></fieldset>
        <details class="item-details" ${weapon || armor || charges ? "open" : ""}>
          <summary>Arma, armadura y cargas</summary>
          <div class="field-grid item-detail-grid">
            <label class="checkbox"><input data-inventory-field="hasWeapon" type="checkbox" ${weapon ? "checked" : ""}> Es arma</label>
            <label>Clase de arma${field("weaponCategory", weapon?.category ?? "")}</label>
            <label>Tipo de alcance${field("weaponRange", weapon?.range ?? "")}</label>
            <label>Alcance normal${field("normalRange", weapon?.normalRange ?? "", 'type="number" min="0" step="1"')}</label>
            <label>Alcance largo${field("longRange", weapon?.longRange ?? "", 'type="number" min="0" step="1"')}</label>
            <label>Dados de daño${field("damageExpression", weapon?.damageExpression ?? "", 'placeholder="1d8"')}</label>
            <label>Daño versátil${field("versatileDamageExpression", weapon?.versatileDamageExpression ?? "")}</label>
            <label>Tipo de daño${field("damageType", weapon?.damageType ?? "")}</label>
            <label>Bono de ataque${field("weaponAttackBonus", weapon?.attackBonus ?? 0, 'type="number" step="1"')}</label>
            <label>Bono de daño${field("weaponDamageBonus", weapon?.damageBonus ?? 0, 'type="number" step="1"')}</label>
            <label class="checkbox"><input data-inventory-field="hasArmor" type="checkbox" ${armor ? "checked" : ""}> Es armadura/escudo</label>
            <label>CA base/bono${field("armorBase", armor?.base ?? (item?.category === "shield" ? 2 : 10), 'type="number" step="1"')}</label>
            <label>Clase de armadura${field("armorCategory", armor?.armorCategory ?? "")}</label>
            <label class="checkbox"><input data-inventory-field="armorDexterityBonus" type="checkbox" ${armor?.dexterityBonus ? "checked" : ""}> Suma DES</label>
            <label>Tope de DES${field("maximumDexterityBonus", armor?.maximumDexterityBonus ?? "", 'type="number" min="0" step="1"')}</label>
            <label>Fuerza mínima${field("strengthRequirement", armor?.strengthRequirement ?? "", 'type="number" min="0" step="1"')}</label>
            <label class="checkbox"><input data-inventory-field="stealthDisadvantage" type="checkbox" ${armor?.stealthDisadvantage ? "checked" : ""}> Desventaja en sigilo</label>
            <label class="checkbox"><input data-inventory-field="hasCharges" type="checkbox" ${charges ? "checked" : ""}> Tiene cargas</label>
            <label>Cargas actuales${field("currentCharges", charges?.current ?? 0, 'type="number" min="0" step="1"')}</label>
            <label>Cargas máximas${field("maximumCharges", charges?.maximum ?? 0, 'type="number" min="0" step="1"')}</label>
            <label>Recuperación${field("chargeReset", charges?.reset ?? "long-rest", 'placeholder="long-rest"')}</label>
          </div>
        </details>
        <div class="card-buttons">
          <button type="button" data-load-inventory-catalog>Cargar del catálogo</button>
          ${item?.usable ? '<button type="button" data-inventory-action="use">Usar</button>' : ""}
          ${item ? `<button type="button" data-inventory-action="equip">${item.equipped ? "Desequipar" : "Equipar"}</button>` : ""}
          ${item?.requiresAttunement && item.equipped ? `<button type="button" data-inventory-action="attune">${item.attuned ? "Romper sintonización" : "Sintonizar"}</button>` : ""}
          <button type="button" data-save-inventory>${item ? "Guardar objeto" : "Agregar objeto"}</button>
          ${item ? '<button type="button" class="danger" data-inventory-action="delete">Eliminar</button>' : ""}
        </div>
        </div>
      </details>`;
  }

  private renderChecks(
    character: CharacterV2,
    projection: CharacterStatisticsProjection,
  ): string {
    const signed = (value: number): string => value >= 0 ? `+${value}` : String(value);
    const rankOptions = (current: number, save = false): string =>
      (save
        ? [[0, "No competente"], [1, "Competente"]]
        : [[0, "No competente"], [0.5, "Media competencia"], [1, "Competente"], [2, "Pericia"]])
        .map(([value, label]) => `<option value="${value}" ${value === current ? "selected" : ""}>${label}</option>`)
        .join("");
    const modeOptions = (current: string): string => [
      ["normal", "Normal"],
      ["advantage", "Ventaja"],
      ["disadvantage", "Desventaja"],
    ].map(([value, label]) => `<option value="${value}" ${value === current ? "selected" : ""}>${label}</option>`).join("");

    return `
      <fieldset><legend>Habilidades y salvaciones</legend>
        <div class="checks-layout">
          <div><h3>Habilidades</h3><div class="check-table">
            ${(Object.keys(SKILL_DEFINITIONS) as SkillKey[]).map((key) => {
              const definition = SKILL_DEFINITIONS[key];
              const state = character.checks.skills[key];
              const effectiveMode = projectAdjustedRollMode(
                character,
                "skills",
                [key, definition.label],
                state.rollMode,
              );
              return `<div class="check-row">
                <span><strong>${definition.label}</strong><small>${definition.ability}</small></span>
                <button type="button" class="roll-button" data-roll-name="${escapeHtml(definition.label)}" data-roll-expression="1d20${signed(projection.skills[key])}" data-roll-mode="${effectiveMode}">${signed(projection.skills[key])}</button>
                <select name="skill_${key}_rank" aria-label="Competencia en ${definition.label}">${rankOptions(state.proficiency)}</select>
                <input name="skill_${key}_bonus" type="number" step="1" value="${state.bonus}" aria-label="Bono adicional de ${definition.label}">
                <select name="skill_${key}_mode" aria-label="Modo de tirada de ${definition.label}">${modeOptions(state.rollMode)}</select>
              </div>`;
            }).join("")}
          </div></div>
          <div><h3>Salvaciones</h3><div class="check-table">
            ${(Object.keys(SAVE_DEFINITIONS) as SaveKey[]).map((key) => {
              const definition = SAVE_DEFINITIONS[key];
              const state = character.checks.savingThrows[key];
              const effectiveMode = projectAdjustedRollMode(
                character,
                "saves",
                [key, key.slice(0, 3)],
                state.rollMode,
              );
              return `<div class="check-row save-row">
                <span><strong>Sal. de ${ABILITY_ABBREVIATIONS[key]}</strong></span>
                <button type="button" class="roll-button" data-roll-name="Salvación de ${escapeHtml(definition.label)}" data-roll-expression="1d20${signed(projection.savingThrows[key])}" data-roll-mode="${effectiveMode}">${signed(projection.savingThrows[key])}</button>
                <select name="save_${key}_rank">${rankOptions(state.proficiency, true)}</select>
                <input name="save_${key}_bonus" type="number" step="1" value="${state.bonus}" aria-label="Bono adicional de salvación de ${definition.label}">
                <select name="save_${key}_mode">${modeOptions(state.rollMode)}</select>
              </div>`;
            }).join("")}
          </div>
          <h3>Pasivas</h3>
          <div class="passive-grid">
            <label>Percepción <strong>${projection.passives.perception}</strong><input name="passive_perception_bonus" type="number" value="${character.checks.passiveBonuses.perception}" title="Bono adicional"></label>
            <label>Investigación <strong>${projection.passives.investigation}</strong><input name="passive_investigation_bonus" type="number" value="${character.checks.passiveBonuses.investigation}" title="Bono adicional"></label>
            <label>Perspicacia <strong>${projection.passives.insight}</strong><input name="passive_insight_bonus" type="number" value="${character.checks.passiveBonuses.insight}" title="Bono adicional"></label>
          </div>
          <h3>Iniciativa</h3>
          <div class="field-grid">
            ${numberInput("initiativeBonus", "Bono adicional", character.checks.initiative.bonus)}
            <label>Modo de tirada<select name="initiativeMode">${modeOptions(character.checks.initiative.rollMode)}</select></label>
          </div></div>
        </div>
      </fieldset>`;
  }

  private renderLevelProgress(character: CharacterV2): string {
    const progress = experienceProgress(character.identity.level, character.identity.experience);
    const current = progress.current.toLocaleString("es-AR");
    const remaining = progress.next === null ? null : Math.max(0, progress.next - progress.current);
    const target = remaining === null ? "nivel máximo" : `faltan ${remaining.toLocaleString("es-AR")} PX para el nivel ${progress.level + 1}`;
    const tooltip = `${current} PX actuales · ${target}`;
    const ready = progress.next !== null && progress.current >= progress.next;
    return `<details class="level-progress-card${ready ? " level-up-ready" : ""}">
      <summary class="level-progress-ring has-tooltip" data-tooltip="${tooltip}" aria-label="Nivel ${progress.level}. ${tooltip}" style="--level-progress:${progress.percent * 3.6}deg"><div><small>Nivel</small><strong>${progress.level}</strong></div>${ready ? `<button type="button" data-guided-level-up ${character.builder ? "" : "disabled"} title="${character.builder ? `Subir a nivel ${progress.level + 1} con el tutorial` : "Requiere un personaje creado con el tutorial"}">Subir de nivel</button>` : ""}</summary>
      <form data-gain-experience><label>Experiencia ganada<input name="amount" type="number" min="1" step="1" value="100" required></label><button type="submit">Agregar</button></form>
    </details>`;
  }

  private renderCharacterFacts(character: CharacterV2): string {
    const fact = (placeholder: string, value: string): string => `<span class="character-fact${value ? "" : " placeholder"}" aria-label="${placeholder}: ${escapeHtml(value || "sin configurar")}">${escapeHtml(value || placeholder)}</span>`;
    const row = (left: string, right?: string): string => `<div>${left}${right ? `<i aria-hidden="true">·</i>${right}` : ""}</div>`;
    return `<section class="character-facts" aria-label="Características del personaje">
      ${row(fact("Clase", character.identity.className), fact("Subclase", character.identity.subclass))}
      ${row(fact("Raza", character.identity.species), fact("Subraza", character.identity.subrace))}
      ${row(fact("Trasfondo", character.identity.background), fact("Alineamiento", character.identity.alignment))}
      ${row(fact("Velocidad", character.combat.speed))}
    </section>`;
  }

  private renderResourcePanel(character: CharacterV2): string {
    const combat = character.combat;
    const hitPointRatio = combat.hitPoints.maximum > 0
      ? Math.min(1, Math.max(0, combat.hitPoints.current / combat.hitPoints.maximum))
      : 0;
    const hitPointLevel = Math.round(hitPointRatio * 100);
    const temporaryHitPointLevel = combat.hitPoints.maximum > 0
      ? Math.min(100, Math.round(combat.hitPoints.temporary / combat.hitPoints.maximum * 100))
      : 0;
    const temporaryHitPointBottom = Math.min(hitPointLevel, 100 - temporaryHitPointLevel);
    const hitPointHue = Math.round(hitPointRatio * 112);
    const deathSavesResolved = combat.hitPoints.current > 0 || combat.deathSaves.successes >= 3 || combat.deathSaves.failures >= 3;
    const successDeathSaveMarks = [3, 2, 1]
      .map((threshold) => `<i class="death-save-mark success ${combat.deathSaves.successes >= threshold ? "achieved" : "pending"}" aria-hidden="true"></i>`)
      .join("");
    const failureDeathSaveMarks = [1, 2, 3]
      .map((threshold) => `<i class="death-save-mark failure ${combat.deathSaves.failures >= threshold ? "achieved" : "pending"}" aria-hidden="true"></i>`)
      .join("");
    return `
      <section class="resource-panel" aria-label="Recursos de combate">
        <div class="combat-resource-strip">
          ${this.renderLevelProgress(character)}
          <div class="health-control"><div class="hp-readout" style="--hp-level:${hitPointLevel}%;--hp-temp-level:${temporaryHitPointLevel}%;--hp-temp-bottom:${temporaryHitPointBottom}%;--hp-tone:hsl(${hitPointHue} 38% 43%)" role="meter" aria-label="Puntos de golpe" aria-valuemin="0" aria-valuemax="${combat.hitPoints.maximum}" aria-valuenow="${combat.hitPoints.current}" aria-valuetext="${combat.hitPoints.current} más ${combat.hitPoints.temporary} temporales de ${combat.hitPoints.maximum}"><span>Puntos de golpe</span><strong>${combat.hitPoints.current}${combat.hitPoints.temporary ? `<b> + ${combat.hitPoints.temporary}</b>` : ""}<small> / ${combat.hitPoints.maximum}</small></strong><em>${combat.hitPoints.temporary ? "Temp. en azul" : "PG actuales"}</em></div>
          <div class="hp-action-stack">
            <button type="button" data-hit-point-button data-resource-action="temporary">PG temp.</button>
            <button type="button" data-hit-point-button data-resource-action="heal">Curar</button>
            <label><span>Cantidad</span><input id="resource-amount" data-hit-point-amount aria-label="Cantidad de puntos de golpe" type="number" min="1" step="1" value="1"></label>
            <button type="button" class="damage-button" data-hit-point-button data-resource-action="damage">Daño</button>
          </div></div>
          <div class="death-save-control">
            <div class="death-save-meter" role="img" aria-label="Salvaciones de muerte: ${combat.deathSaves.successes} éxitos y ${combat.deathSaves.failures} fallos"><div class="death-save-track successes">${successDeathSaveMarks}</div><span class="death-save-midline"></span><div class="death-save-track failures">${failureDeathSaveMarks}</div></div>
            <div class="death-save-actions"><span class="death-save-title">Salv. muerte</span><button type="button" data-add-death-save="success" ${deathSavesResolved ? "disabled" : ""}>+ Éxito</button><button type="button" data-add-death-save="failure" ${deathSavesResolved ? "disabled" : ""}>+ Fallo</button><button type="button" class="death-save-reset" data-reset-death-saves ${combat.deathSaves.successes === 0 && combat.deathSaves.failures === 0 ? "disabled" : ""}>Reiniciar</button></div>
          </div>
          ${this.renderCharacterFacts(character)}
        </div>
        <details class="equipment-damage-options"><summary>Aplicar defensas de objetos al daño</summary><label>Tipo de daño<select data-incoming-damage-type aria-label="Tipo de daño para aplicar defensas de objetos"><option value="">Daño ya calculado</option>${DAMAGE_TYPES.map((type)=>`<option value="${type}">${({acid:"Ácido",bludgeoning:"Contundente",cold:"Frío",fire:"Fuego",force:"Fuerza",lightning:"Relámpago",necrotic:"Necrótico",piercing:"Perforante",poison:"Veneno",psychic:"Psíquico",radiant:"Radiante",slashing:"Cortante",thunder:"Trueno"})[type]}</option>`).join("")}</select></label><label><input type="checkbox" data-incoming-magical>Daño mágico</label><small>Elegí el tipo para aplicar las defensas de objetos implementadas al pulsar Daño. Si ya ajustaste resistencias o vulnerabilidades, dejá «Daño ya calculado».</small></details>
      </section>`;
  }

  private availableCharacterSheetTabs(): typeof characterSheetTabs {
    return characterSheetTabs.filter((tab) => tab.id !== "lore" || this.loreBrowser !== null);
  }

  private async gainExperience(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    const form = event.currentTarget;
    const character = this.snapshot && this.selectedCharacterId
      ? this.snapshot.campaign.characters[this.selectedCharacterId]
      : undefined;
    if (!(form instanceof HTMLFormElement) || !character || !this.snapshot) return;
    const amount = Number(new FormData(form).get("amount"));
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      this.message = { kind: "error", text: "Ingresá una cantidad positiva de experiencia." };
      this.render();
      return;
    }
    try {
      const experience = character.identity.experience + amount;
      const snapshot = await this.application.editCharacter({
        characterId: character.id,
        expectedCharacterRevision: character.revision,
        expectedCampaignChecksum: this.snapshot.checksum,
        patch: { identity: { experience } },
      });
      this.acceptCharacterSnapshot(snapshot, `Ganar ${amount.toLocaleString("es-AR")} PX`);
      await this.refreshStorageUsage();
      this.message = { kind: "success", text: `Ganaste ${amount.toLocaleString("es-AR")} PX. Podés subir de nivel cuando quieras.` };
      this.render();
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
      await this.reload();
    }
  }

  private bindEvents(): void {
    this.root.querySelector<HTMLSelectElement>('[data-character-panel-tab]')?.addEventListener('change',event=>{
      const select=event.currentTarget as HTMLSelectElement,tab=select.value as CharacterSheetTab;
      if(!this.availableCharacterSheetTabs().some(candidate=>candidate.id===tab)&&tab!=='initiative')return;
      void this.changeCharacterPanel(tab,this.sheetMode).then(()=>{if(select.isConnected)select.value=this.activeSheetTab;});
    });
    this.root.querySelector<HTMLButtonElement>('[data-report-issue]')?.addEventListener('click', () => {
      if (this.runtime.issueReporter) openIssueReportDialog(this.runtime.issueReporter, this.issueUiContext());
    });
    bindInventoryStructuredEditors(this.root);
    this.loreBrowser?.bind(this.root);
    bindViewportConstrainedDetails(this.root, ".level-progress-card", ":scope > form");
    bindViewportConstrainedDetails(this.root, ".player-filter-group", ":scope > div");
    this.root.querySelector<HTMLButtonElement>("[data-open-persistence]")?.addEventListener("click", openPersistencePanel);
    this.root.querySelector<HTMLFormElement>("[data-gain-experience]")?.addEventListener("submit", (event) => void this.gainExperience(event));
    this.root.querySelectorAll<HTMLDetailsElement>(".notification-center").forEach((center) => {
      center.addEventListener("toggle", () => {
        if (!center.open) return;
        this.unreadImportantNotifications = 0;
        center.classList.remove("has-unread");
        center.querySelector(".notification-badge")?.remove();
        center.querySelector("summary")?.setAttribute("aria-label", "Mensajes");
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-sheet-mode-choice]").forEach((button) => {
      button.addEventListener("click", () => {
        const mode = button.dataset.sheetModeChoice;
        if (mode !== "play" && mode !== "edit") return;
        if(this.panelPresentation){void this.changeCharacterPanel(this.activeSheetTab,mode);return;}
        this.sheetMode = mode;
        this.storeSheetPreference("sheet-mode", mode);
        this.message = null;
        this.renderAfterSavingSummaryEditor();
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-sheet-tab]").forEach((button) => {
      button.addEventListener("click", () => {
        const tab = button.dataset.sheetTab;
        if (!this.availableCharacterSheetTabs().some((candidate) => candidate.id === tab)) return;
        this.activeSheetTab = tab as CharacterSheetTab;
        this.storeSheetPreference("sheet-tab", this.activeSheetTab);
        this.message = null;
        this.renderAfterSavingSummaryEditor();
        if (tab === "lore") void this.loreBrowser?.load();
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-manual-roll-mode]").forEach((button) => {
      button.addEventListener("click", () => {
        if (!this.selectedCharacterId) return;
        const mode = button.dataset.manualRollMode;
        if (mode !== "advantage" && mode !== "disadvantage") return;
        const next = toggleManualRollMode(this.manualRollModes.get(this.selectedCharacterId) ?? null, mode);
        if (next) this.manualRollModes.set(this.selectedCharacterId, next);
        else this.manualRollModes.delete(this.selectedCharacterId);
        this.message = null;
        this.render();
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-manual-roll-lock]").forEach((button) => {
      button.addEventListener("click", () => {
        if (!this.selectedCharacterId) return;
        const mode = button.dataset.manualRollLock;
        if (mode !== "advantage" && mode !== "disadvantage") return;
        const next = toggleManualRollModeLock(this.manualRollModes.get(this.selectedCharacterId) ?? null, mode);
        if (next) this.manualRollModes.set(this.selectedCharacterId, next);
        this.message = null;
        this.render();
      });
    });
    this.root.querySelectorAll<HTMLSelectElement>("#theme").forEach((select) => {
      select.addEventListener("change", () => this.updatePreferences());
    });
    this.root.querySelector<HTMLSelectElement>("#character-title-select")?.addEventListener("change", (event) => {
      this.clearSpellPersonalFilters();
      this.selectedCharacterId = (event.currentTarget as HTMLSelectElement).value;
      this.rememberSelectedCharacter();
      this.message = null;
      this.renderAfterSavingSummaryEditor();
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-character-color-value]").forEach((button) => {
      button.addEventListener("click", () => this.applyCharacterColor(button.dataset.characterColorValue ?? ""));
    });
    const characterColorInput = this.root.querySelector<HTMLInputElement>("#character-color");
    this.root.querySelector<HTMLButtonElement>("#apply-character-color")?.addEventListener("click", () => {
      this.applyCharacterColor(characterColorInput?.value ?? "");
    });
    characterColorInput?.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      this.applyCharacterColor(characterColorInput.value);
    });
    const currencyInputs = [...this.root.querySelectorAll<HTMLInputElement>("[data-currency-amount]")];
    const currencyTarget = this.root.querySelector<HTMLSelectElement>("[data-currency-batch-target]");
    const currencyBatchButtons = [...this.root.querySelectorAll<HTMLButtonElement>("[data-currency-batch-action]")];
    const currencyAmounts = (): Record<CurrencyDenomination, number> => Object.fromEntries(
      CURRENCY_DENOMINATIONS.map((denomination) => [
        denomination.key,
        Number(this.root.querySelector<HTMLInputElement>(`[data-currency-amount="${denomination.key}"]`)?.value),
      ]),
    ) as Record<CurrencyDenomination, number>;
    const updateCurrencyBatchButtons = () => {
      const amounts = currencyAmounts();
      const validAmounts = CURRENCY_DENOMINATIONS.every((denomination) => Number.isSafeInteger(amounts[denomination.key]) && amounts[denomination.key] >= 0);
      const requested = validAmounts ? CURRENCY_DENOMINATIONS.reduce(
        (total, denomination) => total + amounts[denomination.key] * denomination.copperValue,
        0,
      ) : Number.NaN;
      const character = this.snapshot && this.selectedCharacterId
        ? this.snapshot.campaign.characters[this.selectedCharacterId]
        : null;
      const available = character ? currencyTotalInCopper(character.currency) : 0;
      currencyBatchButtons.forEach((button) => {
        const action = button.dataset.currencyBatchAction;
        button.disabled = !validAmounts || requested <= 0 ||
          ((action === "remove" || action === "transfer") && requested > available) ||
          (action === "transfer" && !currencyTarget?.value);
      });
    };
    currencyInputs.forEach((input) => input.addEventListener("input", updateCurrencyBatchButtons));
    currencyTarget?.addEventListener("change", updateCurrencyBatchButtons);
    updateCurrencyBatchButtons();
    currencyBatchButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const action = button.dataset.currencyBatchAction;
        if (action === "add" || action === "remove") void this.adjustCharacterCurrencyBatch(action, currencyAmounts());
        if (action === "transfer") void this.transferCurrencyBatch(currencyTarget?.value ?? "", currencyAmounts());
      });
    });
    this.root.querySelector<HTMLButtonElement>("[data-reset-currency-controls]")?.addEventListener("click", () => {
      currencyInputs.forEach((input) => { input.value = "0"; });
      updateCurrencyBatchButtons();
    });
    this.root.querySelector<HTMLButtonElement>("[data-close-currency-manager]")?.addEventListener("click", (event) => {
      const manager = (event.currentTarget as HTMLButtonElement).closest<HTMLDetailsElement>(".currency-manager");
      if (manager) manager.open = false;
    });
    this.root.querySelectorAll<HTMLElement>("[data-select-character]").forEach((button) => {
      button.addEventListener("click", () => {
        this.clearSpellPersonalFilters();
        this.selectedCharacterId = button.dataset.selectCharacter ?? null;
        this.rememberSelectedCharacter();
        this.message = null;
        this.renderAfterSavingSummaryEditor();
      });
    });
    this.root.querySelector<HTMLButtonElement>("#create-empty-campaign")
      ?.addEventListener("click", () => void this.createEmptyCampaign());
    const characterForm = this.root.querySelector<HTMLFormElement>("#character-form");
    if (characterForm && this.selectedCharacterId && this.snapshot?.campaign.characters[this.selectedCharacterId]?.builder) {
      for (const name of ["className", "subclass", "species", "subrace", "background", "level", "strength", "dexterity", "constitution", "intelligence", "wisdom", "charisma"]) {
        const control = characterForm.querySelector<HTMLInputElement>(`[name="${name}"]`);
        if (control) { control.readOnly = true; control.title = "Gestionado por el tutorial de creación y subida de nivel"; }
      }
      characterForm.querySelectorAll<HTMLOptionElement>('[name="hitDieSize"] option').forEach((option) => { option.disabled = option.value !== String(this.snapshot!.campaign.characters[this.selectedCharacterId!]!.builder!.classKey === "barbarian" ? 12 : ["wizard","sorcerer"].includes(this.snapshot!.campaign.characters[this.selectedCharacterId!]!.builder!.classKey) ? 6 : ["warlock","cleric","rogue","bard","druid","monk"].includes(this.snapshot!.campaign.characters[this.selectedCharacterId!]!.builder!.classKey) ? 8 : 10); });
    }
    this.characterFormDirty = false;
    characterForm?.addEventListener("submit", (event) => void this.saveCharacter(event));
    characterForm?.addEventListener("input", (event) => {
      const target = event.target;
      if (target instanceof HTMLElement && target.matches("input[name], select[name], textarea[name]")) {
        this.characterFormDirty = true;
      }
    });
    characterForm?.addEventListener("change", (event) => {
      const target = event.target;
      if (target instanceof HTMLElement && target.matches("input[name], select[name], textarea[name]")) {
        this.characterFormDirty = true;
      }
    });
    characterForm?.addEventListener("focusout", (event) => {
        const target = event.target;
        if (
          !this.characterFormDirty || !(target instanceof HTMLElement) ||
          !target.matches("input[name], select[name], textarea[name]")
        ) return;
        if (this.autoSaveTimer !== null) window.clearTimeout(this.autoSaveTimer);
        this.autoSaveTimer = window.setTimeout(() => {
          this.autoSaveTimer = null;
          if (characterForm.isConnected) characterForm.requestSubmit();
        }, 250);
      });
    this.root.querySelector<HTMLButtonElement>("#create-character")
      ?.addEventListener("click", () => void this.createCharacter());
    this.root.querySelector<HTMLButtonElement>("#create-guided-character")
      ?.addEventListener("click", () => void this.openGuidedBuilder(false));
    this.root.querySelector<HTMLButtonElement>("#guided-level-up")
      ?.addEventListener("click", () => void this.openGuidedBuilder(true));
    this.root.querySelectorAll<HTMLButtonElement>("[data-guided-level-up]").forEach(button => button.addEventListener("click", event => { event.preventDefault(); event.stopPropagation(); void this.openGuidedBuilder(true); }));
    this.root.querySelector<HTMLButtonElement>("#delete-character")
      ?.addEventListener("click", () => void this.deleteCharacter());
    this.root.querySelector<HTMLButtonElement>("#request-initiative-list")
      ?.addEventListener("click", () => void this.requestInitiativeList());
    this.root.querySelector<HTMLButtonElement>("#send-character-summary")
      ?.addEventListener("click", () => void this.sendCharacterSummary());
    this.root.querySelector<HTMLButtonElement>("#run-sync-probe")
      ?.addEventListener("click", () => void this.runSyncTransportProbe());
    this.root.querySelector<HTMLButtonElement>("#refresh-sync-peers")
      ?.addEventListener("click", () => void this.refreshSyncPeers());
    this.root.querySelector<HTMLButtonElement>("#roll-initiative")
      ?.addEventListener("click", () => void this.rollInitiative());
    this.root.querySelector<HTMLButtonElement>("#send-initiative")
      ?.addEventListener("click", () => void this.sendInitiative());
    this.root.querySelectorAll<HTMLButtonElement>("[data-resource-action]").forEach((button) => {
      button.addEventListener("click", () => void this.handleResourceAction(button.dataset.resourceAction ?? ""));
    });
    const hitPointAmount = this.root.querySelector<HTMLInputElement>("[data-hit-point-amount]");
    const updateHitPointButtons = (): void => {
      const enabled = isValidHitPointAmount(hitPointAmount?.value ?? "");
      this.root.querySelectorAll<HTMLButtonElement>("[data-hit-point-button]").forEach((button) => {
        button.disabled = !enabled;
      });
    };
    hitPointAmount?.addEventListener("input", updateHitPointButtons);
    updateHitPointButtons();
    this.root.querySelectorAll<HTMLButtonElement>("[data-add-death-save]").forEach((button) => {
      button.addEventListener("click", () => void this.addDeathSave(button.dataset.addDeathSave));
    });
    this.root.querySelector<HTMLButtonElement>("[data-reset-death-saves]")?.addEventListener("click", () => {
      void this.applyResourceAction({ kind: "set-death-saves", successes: 0, failures: 0 }, "Salvaciones de muerte reiniciadas.");
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-toggle-condition]").forEach((button) => {
      button.addEventListener("click", () => {
        const conditionId = button.dataset.conditionId;
        const key = button.dataset.toggleCondition;
        const label = button.dataset.conditionLabel;
        if (conditionId) {
          void this.applyResourceAction({ kind: "remove-condition", conditionId }, `${label ?? "Condición"} desactivada.`);
        } else if (key && label) {
          void this.applyResourceAction({ kind: "add-condition", key, label, level: null }, `${label} activada.`);
        }
      });
    });
    this.root.querySelector<HTMLSelectElement>("#action-filter")
      ?.addEventListener("change", (event) => {
        this.actionFilter = (event.currentTarget as HTMLSelectElement).value;
        this.render();
      });
    this.root.querySelectorAll<HTMLButtonElement>("[data-action-filter]").forEach((button) => {
      button.addEventListener("click", () => {
        this.actionFilter = button.dataset.actionFilter ?? "all";
        this.render();
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-save-action]").forEach((button) => {
      button.addEventListener("click", () => void this.saveAction(button));
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-delete-action]").forEach((button) => {
      button.addEventListener("click", () => void this.deleteAction(button));
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-save-inventory]").forEach((button) => {
      button.addEventListener("click", () => void this.saveInventoryItem(button));
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-load-inventory-catalog]").forEach((button) => {
      button.addEventListener("click", () => this.loadInventoryCardFromCatalog(button));
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-inventory-action]").forEach((button) => {
      button.addEventListener("click", () => void this.handleInventoryAction(button));
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-inventory-feature-action]").forEach((button) => {
      button.addEventListener("click", () => void this.handleInventoryFeatureAction(button));
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-recover-equipment]").forEach((button) => button.addEventListener("click", () => void this.recoverEquipment(button)));
    this.root.querySelectorAll<HTMLButtonElement>("[data-equipment-study]").forEach((button) => button.addEventListener("click", () => void this.handleEquipmentStudy(button)));
    this.root.querySelectorAll<HTMLButtonElement>("[data-equipment-channel-use]").forEach((button) => button.addEventListener("click", () => void this.handleEquipmentChannelUse(button)));
    this.root.querySelectorAll<HTMLButtonElement>("[data-equipment-flight]").forEach((button) => button.addEventListener("click", () => void this.handleEquipmentFlight(button)));
    this.root.querySelectorAll<HTMLButtonElement>("[data-equipment-last-charge]").forEach((button) => button.addEventListener("click", () => void this.handleEquipmentLastCharge(button)));
    this.root.querySelectorAll<HTMLButtonElement>("[data-equipment-unpack]").forEach(button => button.addEventListener("click", () => void this.handleEquipmentUnpack(button)));
    this.root.querySelectorAll<HTMLButtonElement>("[data-equipment-food]").forEach(button=>button.addEventListener("click",()=>void this.handleEquipmentFood(button)));
    this.root.querySelectorAll<HTMLButtonElement>("[data-equipment-consumable]").forEach(button=>button.addEventListener("click",()=>void this.handleEquipmentConsumable(button)));
    this.root.querySelectorAll<HTMLButtonElement>("[data-equipment-effect-action]").forEach(button=>button.addEventListener("click",()=>void this.handleEquipmentEffectAction(button)));
    this.root.querySelectorAll<HTMLButtonElement>("[data-lucent-core-action]").forEach((button) => button.addEventListener("click", () => void this.handleLucentCore(button)));
    this.root.querySelectorAll<HTMLButtonElement>("[data-equipment-self-healing]").forEach((button) => button.addEventListener("click", () => void this.handleEquipmentHealing(button)));
    this.root.querySelectorAll<HTMLButtonElement>("[data-equipment-administer-healing]").forEach((button) => button.addEventListener("click", () => void this.handleEquipmentHealing(button)));
    this.root.querySelectorAll<HTMLButtonElement>("[data-store-equipment-spell], [data-cast-stored-spell]").forEach((button) => button.addEventListener("click", () => void this.handleEquipmentSpellStorage(button)));
    this.root.querySelectorAll<HTMLButtonElement>("[data-equipment-assisted-cost]").forEach((button) => button.addEventListener("click", () => void this.handleAssistedEquipmentCost(button)));
    this.root.querySelectorAll<HTMLButtonElement>("[data-reset-inventory-charges]").forEach((button) => {
      button.addEventListener("click", () => void this.resetInventoryCharges(button));
    });
    this.root.querySelectorAll<HTMLElement>(".inventory-filter-bar").forEach((filterBar) => {
      filterBar.addEventListener("click", (event) => {
        const button = (event.target as HTMLElement).closest<HTMLButtonElement>("button");
        if (!button || !filterBar.contains(button)) return;
        const filter = button.dataset.inventoryFilter;
        const tag = button.dataset.inventoryTagFilter;
        const rarity = button.dataset.inventoryRarityFilter;
        if (filter) {
          if (this.inventoryFilters.has(filter)) this.inventoryFilters.delete(filter); else this.inventoryFilters.add(filter);
        } else if (tag) {
          if (this.inventoryTagFilters.has(tag)) this.inventoryTagFilters.delete(tag); else this.inventoryTagFilters.add(tag);
        } else if (rarity) {
          if (this.inventoryRarityFilters.has(rarity)) this.inventoryRarityFilters.delete(rarity); else this.inventoryRarityFilters.add(rarity);
        } else if (button.hasAttribute("data-clear-inventory-filters")) {
          this.inventoryFilters.clear();
          this.inventoryTagFilters.clear();
          this.inventoryRarityFilters.clear();
          this.inventorySearch = "";
          this.includeUnownedInventory = false;
        } else if (button.hasAttribute("data-include-unowned-inventory")) {
          this.includeUnownedInventory = !this.includeUnownedInventory;
        } else return;
        this.render();
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-merchant-card] button[data-merchant-action]').forEach((button) => {
      button.addEventListener("click", () => void this.handleMerchantButton(button));
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-merchant-mode]").forEach((button) => {
      button.addEventListener("click", () => {
        this.merchantMode = button.dataset.merchantMode === "sell" ? "sell" : "buy";
        this.preparedMerchantRoll = null;
        this.render();
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-merchant-quantity-step]").forEach((button) => {
      button.addEventListener("click", () => {
        const row = button.closest<HTMLElement>("[data-merchant-commerce-item]");
        const input = row?.querySelector<HTMLInputElement>("[data-merchant-select-quantity]");
        const shop = this.merchantFromElement(button);
        const character = this.snapshot && this.selectedCharacterId ? this.snapshot.campaign.characters[this.selectedCharacterId] : null;
        if (!input || !row || !shop || !character || !row.dataset.merchantCommerceItem) return;
        const maximum = Number(input.max);
        const step = Number(button.dataset.merchantQuantityStep);
        this.setMerchantCartQuantity(character, shop, this.merchantMode, row.dataset.merchantCommerceItem, Number(input.value) + step, maximum);
        this.render();
      });
    });
    this.root.querySelectorAll<HTMLInputElement>("[data-merchant-select-quantity]").forEach((input) => {
      const normalize = (): void => {
        const row = input.closest<HTMLElement>("[data-merchant-commerce-item]");
        const shop = this.merchantFromElement(input);
        const character = this.snapshot && this.selectedCharacterId ? this.snapshot.campaign.characters[this.selectedCharacterId] : null;
        const itemId = row?.dataset.merchantCommerceItem;
        if (!shop || !character || !itemId) return;
        this.setMerchantCartQuantity(character, shop, this.merchantMode, itemId, Number(input.value), Number(input.max));
        this.render();
        const replacement = [...this.root.querySelectorAll<HTMLElement>("[data-merchant-commerce-item]")]
          .find((candidate) => candidate.dataset.merchantCommerceItem === itemId)
          ?.querySelector<HTMLInputElement>("[data-merchant-select-quantity]");
        replacement?.focus();
        replacement?.select();
      };
      input.addEventListener("input", normalize);
      input.addEventListener("change", normalize);
    });
    this.root.querySelectorAll<HTMLInputElement>("[data-merchant-difficulty], [data-merchant-roll-item-id]").forEach((input) => {
      input.addEventListener("input", () => this.updatePreparedMerchantRollUi());
      input.addEventListener("change", () => this.updatePreparedMerchantRollUi());
    });
    this.updateMerchantSelectionUi();
    this.root.querySelector<HTMLButtonElement>("[data-toggle-inventory-descriptions]")?.addEventListener("click", () => {
      this.showInventoryDescriptions = !this.showInventoryDescriptions;
      try {
        window.localStorage.setItem(
          "talespire-5e-toolset:v2:inventory-descriptions",
          this.showInventoryDescriptions ? "shown" : "hidden",
        );
      } catch { /* La preferencia sigue activa durante la sesión. */ }
      this.render();
    });
    this.root.querySelector<HTMLInputElement>("#inventory-search")?.addEventListener("input", (event) => {
      const input = event.currentTarget as HTMLInputElement;
      this.inventorySearch = input.value;
      const selection = input.selectionStart ?? input.value.length;
      this.render();
      const replacement = this.root.querySelector<HTMLInputElement>("#inventory-search");
      replacement?.focus();
      replacement?.setSelectionRange(selection, selection);
    });
    this.root.querySelector<HTMLButtonElement>("[data-clear-inventory-search]")?.addEventListener("click", () => {
      this.inventoryFilters.clear();
      this.inventoryTagFilters.clear();
      this.inventoryRarityFilters.clear();
      this.inventorySearch = "";
      this.render();
    });
    bindInventoryDescriptions(this.root, this.expandedInventoryDescriptions);
    this.root.querySelectorAll<HTMLButtonElement>("[data-inventory-quantity]").forEach((button) => {
      button.addEventListener("click", () => void this.adjustInventoryQuantity(button));
    });
    this.root.querySelectorAll<HTMLInputElement>("[data-inventory-quantity-input]").forEach((input) => {
      input.addEventListener("change", () => void this.setInventoryQuantity(input));
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          input.blur();
        }
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-add-catalog-inventory]").forEach((button) => {
      button.addEventListener("click", () => void this.addCatalogInventoryItem(button.dataset.addCatalogInventory ?? ""));
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-transfer-inventory-item]").forEach((button) => {
      const card = button.closest<HTMLElement>("[data-inventory-card]");
      const target = card?.querySelector<HTMLSelectElement>("[data-item-transfer-target]");
      const quantity = card?.querySelector<HTMLInputElement>("[data-item-transfer-quantity]");
      const update = () => {
        const amount = Number(quantity?.value);
        const maximum = Number(quantity?.max);
        button.disabled = !target?.value || !Number.isSafeInteger(amount) || amount <= 0 || amount > maximum;
      };
      target?.addEventListener("change", update);
      quantity?.addEventListener("input", update);
      update();
      button.addEventListener("click", () => void this.transferInventoryItemFromCard(button));
    });
    this.root.querySelector<HTMLButtonElement>("#save-spell-settings")
      ?.addEventListener("click", () => void this.saveSpellcastingSettings());
    this.root.querySelectorAll<HTMLButtonElement>("[data-save-spell-slots]").forEach((button) => {
      button.addEventListener("click", () => void this.saveSpellSlots(button));
    });
    this.root.querySelector<HTMLSelectElement>("#spell-filter")
      ?.addEventListener("change", (event) => {
        this.spellFilter = (event.currentTarget as HTMLSelectElement).value;
        this.render();
      });
    this.root.querySelectorAll<HTMLButtonElement>("[data-spell-filter]").forEach((button) => {
      button.addEventListener("click", () => {
        this.spellFilter = button.dataset.spellFilter ?? "all";
        this.render();
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-spell-property-filter]").forEach((button) => {
      button.addEventListener("click", () => {
        const filter = button.dataset.spellPropertyFilter;
        if (!filter) return;
        if (this.spellPropertyFilters.has(filter)) this.spellPropertyFilters.delete(filter);
        else this.spellPropertyFilters.add(filter);
        this.render();
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-spell-tag-filter]").forEach((button) => {
      button.addEventListener("click", () => {
        const tag = button.dataset.spellTagFilter;
        if (!tag) return;
        if (this.spellTagFilters.has(tag)) this.spellTagFilters.delete(tag); else this.spellTagFilters.add(tag);
        this.render();
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-spell-class-filter]").forEach((button) => {
      button.addEventListener("click", () => {
        const spellClass = button.dataset.spellClassFilter;
        if (!spellClass) return;
        if (this.spellClassFilters.has(spellClass)) this.spellClassFilters.delete(spellClass); else this.spellClassFilters.add(spellClass);
        this.render();
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-spell-personal-filter], [data-clear-spell-personal-filter]").forEach((button) => {
      button.addEventListener("click", () => {
        const facet = (button.dataset.spellPersonalFilter ?? button.dataset.clearSpellPersonalFilter) as SpellPersonalFacet;
        const selected = this.spellPersonalFilters[facet];
        if (!selected) return;
        const value = button.dataset.spellFacetValue;
        const wasSelected = value ? selected.has(value) : false;
        if (!value || facet === "availability") selected.clear();
        if (value) { if (wasSelected) selected.delete(value); else selected.add(value); }
        this.render();
        this.root.querySelectorAll<HTMLDetailsElement>(`[data-spell-facet-menu="${facet}"]`).forEach((menu) => { menu.open = true; });
      });
    });
    this.root.querySelector<HTMLButtonElement>("[data-clear-spell-properties]")?.addEventListener("click", () => {
      this.spellPropertyFilters.clear();
      this.spellTagFilters.clear();
      this.spellClassFilters.clear();
      this.clearSpellPersonalFilters();
      this.render();
    });
    this.root.querySelector<HTMLButtonElement>("[data-include-unknown-spells]")?.addEventListener("click", () => {
      this.includeUnknownSpells = !this.includeUnknownSpells;
      this.render();
    });
    this.root.querySelector<HTMLButtonElement>("[data-toggle-spell-descriptions]")?.addEventListener("click", () => {
      this.showSpellDescriptions = !this.showSpellDescriptions;
      try {
        window.localStorage.setItem(
          "talespire-5e-toolset:v2:spell-descriptions",
          this.showSpellDescriptions ? "shown" : "hidden",
        );
      } catch { /* The preference remains active for the current session. */ }
      this.render();
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-toggle-spell-description]").forEach((button) => {
      const container = button.closest<HTMLElement>("[data-spell-description]");
      const description = container?.querySelector<HTMLElement>(".card-description");
      if (!container || !description) return;
      const key = container.dataset.spellDescription;
      if (!container.classList.contains("expanded") && description.clientHeight > 0 && description.scrollHeight <= description.clientHeight + 1) {
        button.hidden = true;
      }
      button.addEventListener("click", () => {
        const expanded = !container.classList.contains("expanded");
        container.classList.toggle("expanded", expanded);
        button.textContent = expanded ? "Leer menos" : "Leer más";
        button.setAttribute("aria-expanded", String(expanded));
        if (key) {
          if (expanded) this.expandedSpellDescriptions.add(key);
          else this.expandedSpellDescriptions.delete(key);
        }
      });
    });
    this.root.querySelector<HTMLButtonElement>("[data-clear-spell-filters]")?.addEventListener("click", () => {
      this.spellFilter = "all";
      this.spellPropertyFilters.clear();
      this.spellTagFilters.clear();
      this.spellClassFilters.clear();
      this.clearSpellPersonalFilters();
      this.spellSearch = "";
      this.render();
    });
    this.root.querySelector<HTMLInputElement>("#spell-search")?.addEventListener("input", (event) => {
      const input = event.currentTarget as HTMLInputElement;
      this.spellSearch = input.value;
      const selection = input.selectionStart ?? input.value.length;
      this.render();
      const replacement = this.root.querySelector<HTMLInputElement>("#spell-search");
      replacement?.focus();
      replacement?.setSelectionRange(selection, selection);
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-save-spell]").forEach((button) => {
      button.addEventListener("click", () => void this.saveSpell(button));
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-spell-action]").forEach((button) => {
      button.addEventListener("click", () => void this.handleSpellAction(button));
    });
    const wizardCharacter = this.selectedCharacterId ? this.snapshot?.campaign.characters[this.selectedCharacterId] : null;
    if (wizardCharacter) bindWizardPanel(this.root,wizardCharacter,{ diceRoller: this.runtime.diceRoller, error: (message) => this.contentFailure(new Error(message)), dispatch: (action,label) => this.trackClassCommand(async () => {
      const operationId = await createRandomId("wizard");
      const snapshot = await this.application.wizardAction({ ...this.contentCommand(wizardCharacter),operationId,action });
      this.finishContent(snapshot,label);
    }) });
    if (wizardCharacter) bindBarbarianPanel(this.root,wizardCharacter,{ error: (message) => this.contentFailure(new Error(message)),dispatch: (action,label) => this.trackClassCommand(async () => {
      const operationId = await createRandomId("barbarian");
      this.finishContent(await this.application.barbarianAction({ ...this.contentCommand(wizardCharacter),operationId,action }),label);
    }) });
    if (wizardCharacter) bindBardPanel(this.root,wizardCharacter,{ error: (message) => this.contentFailure(new Error(message)),dispatch: (action,label) => this.trackClassCommand(async () => {
      const operationId = await createRandomId("bard");
      this.finishContent(await this.application.bardAction({ ...this.contentCommand(wizardCharacter),operationId,action }),label);
    }) });
    if (wizardCharacter) bindMartialPanel(this.root,wizardCharacter,{ error: (message) => this.contentFailure(new Error(message)),dispatch: (action,label) => this.trackClassCommand(async () => {
      const operationId = await createRandomId("martial");
      this.finishContent(await this.application.martialAction({ ...this.contentCommand(wizardCharacter),operationId,action }),label);
    }) });
    if (wizardCharacter) bindSorcererPanel(this.root,wizardCharacter,{ diceRoller: this.runtime.diceRoller, error: (message) => this.contentFailure(new Error(message)),dispatch: (action,label) => this.trackClassCommand(async () => {
      const operationId = await createRandomId("sorcerer");
      this.finishContent(await this.application.sorcererAction({ ...this.contentCommand(wizardCharacter),operationId,action }),label);
    }) });
    if (wizardCharacter) bindRangerPanel(this.root,wizardCharacter,{ error: (message) => this.contentFailure(new Error(message)),dispatch: (action,label) => this.trackClassCommand(async () => {
      const operationId = await createRandomId("ranger");
      this.finishContent(await this.application.rangerAction({ ...this.contentCommand(wizardCharacter),operationId,action }),label);
    }) });
    if (wizardCharacter) bindDruidPanel(this.root,wizardCharacter,{ error: (message) => this.contentFailure(new Error(message)),dispatch: (action,label) => this.trackClassCommand(async () => {
      const operationId = await createRandomId("druid");
      this.finishContent(await this.application.druidAction({ ...this.contentCommand(wizardCharacter),operationId,action }),label);
    }) });
    if (wizardCharacter) bindRoguePanel(this.root,wizardCharacter,{ error: (message) => this.contentFailure(new Error(message)),dispatch: (action,label) => this.trackClassCommand(async () => {
      const operationId = await createRandomId("rogue");
      this.finishContent(await this.application.rogueAction({ ...this.contentCommand(wizardCharacter),operationId,action }),label);
    }) });
    if (wizardCharacter) bindClericPanel(this.root,wizardCharacter,{ error: (message) => this.contentFailure(new Error(message)),dispatch: (action,label) => this.trackClassCommand(async () => {
      const operationId = await createRandomId("build");
      this.finishContent(await this.application.clericAction({ ...this.contentCommand(wizardCharacter),operationId,action }),label);
    }) });
    if (wizardCharacter) bindWarlockPanel(this.root,wizardCharacter,{ error: (message) => this.contentFailure(new Error(message)),dispatch: (action,label) => this.trackClassCommand(async () => {
      const operationId = await createRandomId("warlock");
      this.finishContent(await this.application.warlockAction({ ...this.contentCommand(wizardCharacter),operationId,action }),label);
    }) });
    this.root.querySelectorAll<HTMLSelectElement>("[data-cast-slot-level]").forEach((select) => {
      const selected = select.querySelector<HTMLOptionElement>("option[selected]");
      if (selected) select.value = selected.value;
      select.addEventListener("change", () => this.updateSpellCastPreview(select));
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-load-spell-catalog]").forEach((button) => {
      button.addEventListener("click", () => this.loadSpellCardFromCatalog(button));
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-save-trait-group]").forEach((button) => button.addEventListener("click", () => void this.saveTraitGroup(button)));
    this.root.querySelectorAll<HTMLButtonElement>("[data-delete-trait-group]").forEach((button) => button.addEventListener("click", () => void this.deleteTraitGroup(button)));
    this.root.querySelectorAll<HTMLButtonElement>("[data-save-trait]").forEach((button) => button.addEventListener("click", () => void this.saveTrait(button)));
    this.root.querySelectorAll<HTMLButtonElement>("[data-delete-trait]").forEach((button) => button.addEventListener("click", () => void this.deleteTrait(button)));
    this.root.querySelectorAll<HTMLButtonElement>("[data-trait-use]").forEach((button) => button.addEventListener("click", () => void this.changeTraitUse(button)));
    this.root.querySelectorAll<HTMLButtonElement>("[data-save-note-group]").forEach((button) => button.addEventListener("click", () => void this.saveNoteGroup(button)));
    this.root.querySelectorAll<HTMLButtonElement>("[data-delete-note-group]").forEach((button) => button.addEventListener("click", () => void this.deleteNoteGroup(button)));
    this.root.querySelectorAll<HTMLButtonElement>("[data-save-note]").forEach((button) => button.addEventListener("click", () => void this.saveNote(button)));
    this.root.querySelectorAll<HTMLButtonElement>("[data-delete-note]").forEach((button) => button.addEventListener("click", () => void this.deleteNote(button)));
    this.root.querySelectorAll<HTMLButtonElement>("[data-save-extra]").forEach((button) => button.addEventListener("click", () => void this.saveExtra(button)));
    this.root.querySelectorAll<HTMLButtonElement>("[data-delete-extra]").forEach((button) => button.addEventListener("click", () => void this.deleteExtra(button)));
    this.root.querySelectorAll<HTMLButtonElement>("[data-extra-hp]").forEach((button) => button.addEventListener("click", () => void this.applyExtraHp(button)));
    this.root.querySelectorAll<HTMLButtonElement>("[data-load-extra-catalog]").forEach((button) => button.addEventListener("click", () => this.loadExtraFromCatalog(button)));
    this.root.querySelectorAll<HTMLButtonElement>("[data-add-extra-condition]").forEach((button) => button.addEventListener("click", () => void this.addExtraCondition(button)));
    this.root.querySelectorAll<HTMLButtonElement>("[data-remove-extra-condition]").forEach((button) => button.addEventListener("click", () => void this.removeExtraCondition(button)));
    this.root.querySelectorAll<HTMLSelectElement>("[data-effect-toggle]").forEach((select) => {
      select.addEventListener("change", () => void this.toggleActiveEffect(select));
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-arm-combat-action]").forEach((button) => {
      button.addEventListener("click", () => this.armCombatExecution(button));
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-history-action]").forEach((button) => {
      button.addEventListener("click", () => {
        if (button.dataset.historyAction === "undo") void this.undoLastAction();
        if (button.dataset.historyAction === "redo") void this.redoLastAction();
      });
    });
    bindEquipmentToolChecks(this.root, () => this.snapshot?.campaign.characters[this.selectedCharacterId ?? ""]);
    this.root.querySelectorAll<HTMLButtonElement>("[data-roll-expression]").forEach((button) => {
      button.addEventListener("click", () => void this.rollDice(button));
    });
    this.progressionPanel.bind(this.root);
  }

  private merchantFromElement(element: HTMLElement): GmShop | null {
    const key = element.closest<HTMLElement>("[data-merchant-card]")?.dataset.merchantCard;
    return key ? this.customShops.find((shop) => shop.name === key) ?? null : null;
  }

  private merchantDifficultyFromElement(element: HTMLElement): number {
    const value = Number(element.closest<HTMLElement>("[data-merchant-card]")?.querySelector<HTMLInputElement>("[data-merchant-difficulty]")?.value ?? 0);
    return Number.isSafeInteger(value) ? value : 0;
  }

  private async persistMerchantShop(shop: GmShop, previousKey = shop.name): Promise<void> {
    if (!this.runtime.saveShop) throw new Error("El comerciante no admite cambios desde este entorno.");
    const previous = this.customShops.find((entry) => entry.name === previousKey) ?? null;
    await this.runtime.saveShop(shop, previousKey);
    this.customShops = this.customShops.map((entry) => entry.name === previousKey ? shop : entry);
    const before = normalizeMerchantInteraction(previous?.interactions);
    const after = normalizeMerchantInteraction(shop.interactions);
    if (before.commissionPercent !== after.commissionPercent) this.appendActionLog(`${shop.name} · Comisión: ${before.commissionPercent}% → ${after.commissionPercent}%`);
    if (before.reputation !== after.reputation) this.appendActionLog(`${shop.name} · Reputación: ${before.reputation} → ${after.reputation}`);
    if (before.theftsThisInteraction !== after.theftsThisInteraction) this.appendActionLog(`${shop.name} · Intentos sospechosos: ${before.theftsThisInteraction} → ${after.theftsThisInteraction} (penalización CD +${merchantSuspicionDifficulty(after)})`);
    if (before.fundsCopper !== after.fundsCopper) this.appendActionLog(`${shop.name} · Fondos: ${before.fundsCopper} PC → ${after.fundsCopper} PC`);
  }

  private async persistMerchantSuspicion(shop: GmShop, attempts: number): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) throw new Error("No hay un personaje seleccionado.");
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    if (!character) throw new Error("El personaje ya no está disponible.");
    const key = this.merchantSuspicionKey(shop);
    const previous = character.commerce.suspicionByMerchant[key] ?? 0;
    const updatedCharacter: CharacterV2 = {
      ...character,
      commerce: {
        ...character.commerce,
        suspicionByMerchant: { ...character.commerce.suspicionByMerchant, [key]: Math.max(0, Math.trunc(attempts)) },
      },
    };
    this.acceptCharacterSnapshot(await this.application.restoreCharacterState({
      characterId: character.id,
      expectedCharacterRevision: character.revision,
      expectedCampaignChecksum: this.snapshot.checksum,
      character: updatedCharacter,
    }), `${shop.name} · Sospecha: ${previous} → ${Math.max(0, Math.trunc(attempts))}`);
  }

  private async persistMerchantInventory(shop: GmShop, inventory: CharacterInventoryItemV2[]): Promise<void> {
    if (!this.runtime.saveMonster) throw new Error("El inventario del NPC no admite cambios desde este entorno.");
    const npc = this.linkedMerchantNpc(shop);
    if (!npc) throw new Error("El comerciante no tiene un NPC asociado válido.");
    const updated = { ...npc, inventory: inventory.map((item, order) => ({ ...item, order })) };
    await this.runtime.saveMonster(updated, npc.name);
    this.customMonsters = this.customMonsters.map((entry) => entry.name === npc.name ? updated : entry);
    const quantities = (items: readonly CharacterInventoryItemV2[]): Map<string, { name: string; quantity: number }> => {
      const values = new Map<string, { name: string; quantity: number }>();
      for (const item of items) {
        const key = normalizedSearchText(item.name);
        const current = values.get(key);
        if (current) current.quantity += item.quantity; else values.set(key, { name: item.name, quantity: item.quantity });
      }
      return values;
    };
    const before = quantities(npc.inventory);
    const after = quantities(updated.inventory);
    for (const key of new Set([...before.keys(), ...after.keys()])) {
      const oldEntry = before.get(key);
      const newEntry = after.get(key);
      const oldQuantity = oldEntry?.quantity ?? 0;
      const newQuantity = newEntry?.quantity ?? 0;
      if (oldQuantity !== newQuantity) this.appendActionLog(`${shop.name} · Inventario: ${newEntry?.name ?? oldEntry?.name ?? key} ×${oldQuantity} → ×${newQuantity}`);
    }
  }

  private merchantSelection(): MerchantTradeSelection[] {
    const shop = this.activeMerchantName ? this.customShops.find((entry) => entry.name === this.activeMerchantName) : null;
    if (!shop || !this.snapshot || !this.selectedCharacterId) return [];
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    if (!character) return [];
    const interaction = this.merchantInteractionForCharacter(shop, character);
    const cart = this.merchantCartSelection(shop, character);
    return (this.merchantMode === "buy" ? cart.buy : cart.sell).map((entry) => ({
      ...entry,
      unitPriceCopper: merchantUnitPriceInCopper(entry.item.cost, this.merchantMode, interaction.commissionPercent),
    }));
  }

  private merchantItemSelection(element: HTMLElement): MerchantTradeSelection | null {
    const shop = this.merchantFromElement(element);
    const character = this.snapshot && this.selectedCharacterId ? this.snapshot.campaign.characters[this.selectedCharacterId] : null;
    const source = shop ? (this.merchantMode === "buy" ? this.merchantInventory(shop) : character?.inventory ?? []) : [];
    const row = element.closest<HTMLElement>("[data-merchant-commerce-item]");
    const item = row ? source.find((entry) => entry.id === row.dataset.merchantCommerceItem) : null;
    if (!shop || !character || !item) return null;
    const quantity = this.merchantCartQuantity(character, shop, this.merchantMode, item);
    if (quantity < 1) return null;
    const interaction = character ? this.merchantInteractionForCharacter(shop, character) : normalizeMerchantInteraction(shop.interactions);
    return { item, quantity, unitPriceCopper: merchantUnitPriceInCopper(item.cost, "buy", interaction.commissionPercent) };
  }

  private updateMerchantSelectionUi(): void {
    const selection = this.merchantSelection();
    const character = this.snapshot && this.selectedCharacterId ? this.snapshot.campaign.characters[this.selectedCharacterId] : null;
    const shop = this.activeMerchantName ? this.customShops.find((entry) => entry.name === this.activeMerchantName) : null;
    const interaction = character && shop ? this.merchantInteractionForCharacter(shop, character) : normalizeMerchantInteraction(shop?.interactions);
    this.root.querySelectorAll<HTMLElement>("[data-merchant-commerce-item]").forEach((row) => {
      const input = row.querySelector<HTMLInputElement>("[data-merchant-select-quantity]");
      const quantity = Number(input?.value ?? 0);
      const maximum = Number(input?.max ?? 0);
      const decrease = row.querySelector<HTMLButtonElement>('[data-merchant-quantity-step="-1"]');
      const increase = row.querySelector<HTMLButtonElement>('[data-merchant-quantity-step="1"]');
      if (decrease) decrease.disabled = !input || input.disabled || quantity <= 0;
      if (increase) increase.disabled = !input || input.disabled || quantity >= maximum;
    });
    const npc = shop ? this.linkedMerchantNpc(shop) : null;
    if (shop && npc) {
      const perception = merchantNpcStatistics(npc).perception;
      this.root.querySelectorAll<HTMLButtonElement>('[data-merchant-action="pilfer-item"], [data-merchant-action="plant-item"]').forEach((itemButton) => {
        const entry = this.merchantItemSelection(itemButton);
        itemButton.disabled = !entry || interaction.state !== "active";
        if (!entry) return;
        const dc = merchantPilferTarget(interaction, perception, entry.item, entry.quantity);
        const label = itemButton.dataset.merchantAction === "plant-item" ? "Implantar" : "Hurtar";
        itemButton.innerHTML = `<span>${label}</span><strong>CD ${dc}</strong>`;
      });
      const assaultButton = this.root.querySelector<HTMLButtonElement>('[data-merchant-action="assault-selected"]');
      if (assaultButton) assaultButton.disabled = this.merchantMode !== "buy" || !merchantAssaultSelectionAllowed(interaction, selection);
      const lootButton = this.root.querySelector<HTMLButtonElement>('[data-merchant-action="loot-selected"]');
      if (lootButton) lootButton.disabled = this.merchantMode !== "buy" || !selection.length || !merchantCanBeLooted(interaction);
    }
  }

  private updatePreparedMerchantRollUi(): void {
    const prepared = this.preparedMerchantRoll;
    if (!prepared) return;
    const shop = this.customShops.find((entry) => entry.name === prepared.shopName);
    const dialog = this.root.querySelector<HTMLElement>(".merchant-roll-dialog");
    if (!shop || !dialog) return;
    const rawDifficulty = Number(dialog.querySelector<HTMLInputElement>("[data-merchant-difficulty]")?.value ?? 0);
    const difficulty = Number.isSafeInteger(rawDifficulty) ? rawDifficulty : 0;
    let valid = Number.isSafeInteger(rawDifficulty);
    const selections = prepared.selections.map((selection) => {
      const input = [...dialog.querySelectorAll<HTMLInputElement>("[data-merchant-roll-item-id]")]
        .find((candidate) => candidate.dataset.merchantRollItemId === selection.item.id);
      const quantity = Number(input?.value ?? selection.quantity);
      if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > selection.item.quantity) valid = false;
      return { ...selection, quantity };
    });
    try {
      const interaction = this.snapshot && this.selectedCharacterId
        ? this.merchantInteractionForCharacter(shop, this.snapshot.campaign.characters[this.selectedCharacterId]!)
        : normalizeMerchantInteraction(shop.interactions);
      if (prepared.challenge === "assault" && !merchantAssaultSelectionAllowed(interaction, selections)) valid = false;
      const preview = this.merchantChallengePreview(shop, prepared.challenge, difficulty, selections[0]);
      prepared.difficulty = difficulty;
      prepared.selections = selections;
      prepared.breakdown = preview.breakdown;
      prepared.rollExpression = preview.rollExpression;
      const equation = dialog.querySelector<HTMLElement>("[data-merchant-roll-equation]");
      const breakdown = dialog.querySelector<HTMLElement>("[data-merchant-roll-breakdown]");
      const expression = dialog.querySelector<HTMLElement>("[data-merchant-roll-expression]");
      const dc = dialog.querySelector<HTMLElement>("[data-merchant-roll-dc]");
      if (equation) equation.innerHTML = `${preview.breakdown.parts.map((part, index) => `${index ? " + " : ""}(${part.value})`).join("")} = <strong>CD ${preview.breakdown.total}</strong>`;
      if (breakdown) breakdown.innerHTML = preview.breakdown.parts.map((part) => `<span><b>${escapeHtml(part.label)}</b><strong>${part.value >= 0 ? "+" : ""}${part.value}</strong><small>${escapeHtml(part.explanation)}</small></span>`).join("");
      if (expression) expression.textContent = preview.rollExpression;
      if (dc) dc.textContent = `CD ${preview.breakdown.total}`;
    } catch {
      valid = false;
    }
    const rollButton = dialog.querySelector<HTMLButtonElement>('[data-merchant-action="roll-prepared"]');
    if (rollButton) rollButton.disabled = !valid;
  }

  private async adjustSelectedCharacterCopper(quantity: number, label: string): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) throw new Error("No hay un personaje seleccionado.");
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    if (!character) throw new Error("El personaje ya no está disponible.");
    const result = await this.application.applyCharacterResource({
      characterId: character.id, expectedCharacterRevision: character.revision, expectedCampaignChecksum: this.snapshot.checksum,
      action: { kind: "adjust-currency", denomination: "copper", quantity },
    });
    this.acceptCharacterSnapshot(result.snapshot, label);
  }

  private async addMerchantItemToCharacter(source: CharacterInventoryItemV2, quantity: number): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) throw new Error("No hay un personaje seleccionado.");
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    if (!character) throw new Error("El personaje ya no está disponible.");
    const transferable = { ...source, equipped: false, attuned: false };
    const existing = character.inventory.find((item) => inventoryItemsCanStack({ ...transferable, group: item.group }, item));
    const { id: _id, order: _order, group: _group, ...draft } = source;
    const snapshot = await this.application.upsertInventoryItem({
      characterId: character.id,
      ...(existing ? { itemId: existing.id } : {}),
      expectedCharacterRevision: character.revision,
      expectedCampaignChecksum: this.snapshot.checksum,
      item: existing ? { ...existing, quantity: existing.quantity + quantity } : { ...draft, quantity, order: character.inventory.length, group: "backpack", equipped: false, attuned: false },
    });
    this.acceptCharacterSnapshot(snapshot, `Recibir de comerciante: ${source.name} ×${quantity}`);
  }

  private async removeMerchantItemFromCharacter(itemId: string, quantity: number): Promise<CharacterInventoryItemV2> {
    if (!this.snapshot || !this.selectedCharacterId) throw new Error("No hay un personaje seleccionado.");
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    const item = character?.inventory.find((entry) => entry.id === itemId);
    if (!character || !item || item.equipped) throw new Error("El objeto ofrecido ya no está disponible o está equipado.");
    if (quantity > item.quantity) throw new Error(`Sólo hay ${item.quantity} unidad(es) de ${item.name}.`);
    const command = { characterId: character.id, itemId: item.id, expectedCharacterRevision: character.revision, expectedCampaignChecksum: this.snapshot.checksum };
    const snapshot = quantity === item.quantity
      ? await this.application.removeInventoryItem(command)
      : await this.application.upsertInventoryItem({ ...command, item: { ...item, quantity: item.quantity - quantity } });
    this.acceptCharacterSnapshot(snapshot, `Entregar a comerciante: ${item.name} ×${quantity}`);
    return item;
  }

  private adjustMerchantInventory(shop: GmShop, selections: readonly { item: CharacterInventoryItemV2; quantity: number }[], direction: "remove" | "add"): CharacterInventoryItemV2[] {
    const inventory = this.merchantInventory(shop).map((item) => structuredClone(item));
    if (direction === "remove") {
      for (const selection of selections) {
        const item = inventory.find((entry) => entry.id === selection.item.id);
        if (!item || selection.quantity > item.quantity) throw new Error(`${selection.item.name} ya no tiene stock suficiente.`);
        item.quantity -= selection.quantity;
      }
      return inventory.filter((item) => item.quantity > 0).map((item, order) => ({ ...item, order }));
    }
    for (const selection of selections) {
      const transferable = { ...selection.item, equipped: false, attuned: false };
      const stack = inventory.find((entry) => inventoryItemsCanStack({ ...transferable, group: entry.group }, entry));
      if (stack) stack.quantity += selection.quantity;
      else inventory.push({ ...structuredClone(selection.item), id: `inv_${crypto.randomUUID().replaceAll("-", "")}`, order: inventory.length, quantity: selection.quantity, equipped: false, attuned: false });
    }
    return inventory;
  }

  private clearMerchantCart(shop: GmShop, character: CharacterV2): void {
    const prefix = JSON.stringify([character.id, shop.name]).slice(0, -1);
    for (const key of this.merchantCartQuantities.keys()) {
      if (key.startsWith(prefix)) this.merchantCartQuantities.delete(key);
    }
  }

  private merchantCartValidationSignature(shop: GmShop, character: CharacterV2, cart: MerchantCartSelection): string {
    const interaction = this.merchantInteractionForCharacter(shop, character);
    const line = (entry: MerchantTradeSelection) => [entry.item.id, entry.item.quantity, entry.quantity, inventoryCostInCopper(entry.item.cost)];
    return JSON.stringify({
      buy: cart.buy.map(line),
      sell: cart.sell.map(line),
      commissionPercent: interaction.commissionPercent,
      merchantFunds: interaction.fundsCopper,
      characterFunds: currencyTotalInCopper(character.currency),
    });
  }

  private async executeMerchantCartTransaction(shop: GmShop): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) throw new Error("No hay un personaje seleccionado.");
    const beforeCharacter = this.snapshot.campaign.characters[this.selectedCharacterId];
    if (!beforeCharacter) throw new Error("El personaje ya no está disponible.");
    const beforeCart = this.merchantCartSelection(shop, beforeCharacter);
    const beforeSignature = this.merchantCartValidationSignature(shop, beforeCharacter, beforeCart);
    await this.refreshCustomContent(false);
    const currentShop = this.customShops.find((entry) => entry.name === shop.name) ?? shop;
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    if (!character) throw new Error("El personaje ya no está disponible.");
    const cart = this.merchantCartSelection(currentShop, character);
    if (beforeSignature !== this.merchantCartValidationSignature(currentShop, character, cart)) {
      this.merchantCartReviewShopName = currentShop.name;
      throw new Error("El inventario, los precios o los fondos cambiaron. El carrito fue actualizado; revisalo nuevamente.");
    }
    const interaction = this.merchantInteractionForCharacter(currentShop, character);
    if (!interaction.barter || interaction.state !== "active") throw new Error("El comerciante no está disponible para comerciar.");
    if (!cart.buy.length && !cart.sell.length) throw new Error("El carrito está vacío.");
    const playerFunds = currencyTotalInCopper(character.currency);
    const projectedPlayerFunds = playerFunds + cart.totals.characterCurrencyDeltaCopper;
    const projectedMerchantFunds = interaction.fundsCopper + cart.totals.merchantCurrencyDeltaCopper;
    if (projectedPlayerFunds < 0) throw new Error("No tenés fondos suficientes para completar el intercambio.");
    if (projectedMerchantFunds < 0) throw new Error("El comerciante no tiene fondos suficientes para completar el intercambio.");

    const originalNpc = this.linkedMerchantNpc(currentShop);
    if (!originalNpc) throw new Error("El comerciante no tiene un NPC asociado válido.");

    if (this.runtime.executeMerchantTrade) {
      try {
        await this.runtime.executeMerchantTrade({
          expectedCampaignRevision: this.snapshot.campaign.revision,
          characterId: character.id,
          expectedCharacterRevision: character.revision,
          shopName: currentShop.name,
          merchantNpcId: originalNpc.id,
          buys: cart.buy.map((entry) => ({ itemId: entry.item.id, quantity: entry.quantity })),
          sells: cart.sell.map((entry) => ({ itemId: entry.item.id, quantity: entry.quantity })),
        });
        const [snapshot] = await Promise.all([
          this.application.reconcileInventorySpells(character.id),
          this.refreshCustomContent(false),
        ]);
        if (!snapshot) throw new Error("La campaña ya no está disponible.");
        this.acceptCharacterSnapshot(snapshot, `Intercambio con ${currentShop.name}`);
      } catch (error) {
        this.merchantCartReviewShopName = currentShop.name;
        throw error;
      }
    } else {
      const originalMerchantInventory = this.merchantInventory(currentShop).map((item) => structuredClone(item));
      const afterBuys = this.adjustMerchantInventory(currentShop, cart.buy, "remove");
      const merchantInventoryAfterCart = (() => {
        const inventory = afterBuys.map((item) => structuredClone(item));
        for (const selection of cart.sell) {
          const transferable = { ...selection.item, equipped: false, attuned: false };
          const stack = inventory.find((entry) => inventoryItemsCanStack({ ...transferable, group: entry.group }, entry));
          if (stack) stack.quantity += selection.quantity;
          else inventory.push({ ...structuredClone(transferable), id: `inv_${crypto.randomUUID().replaceAll("-", "")}`, order: inventory.length, quantity: selection.quantity });
        }
        return inventory.map((item, order) => ({ ...item, order }));
      })();
      const projectedCharacter = this.projectedMerchantCartCharacter(character, cart);
      const finalizedCharacter: CharacterV2 = {
        ...projectedCharacter,
        currency: currencyFromCopper(projectedPlayerFunds),
        inventory: projectedCharacter.inventory.map((item, order) => ({
          ...item,
          id: item.id.startsWith("cart:") ? `inv_${crypto.randomUUID().replaceAll("-", "")}` : item.id,
          order,
        })),
      };

      let characterUpdated = false;
      await this.persistMerchantInventory(currentShop, merchantInventoryAfterCart);
      try {
        this.acceptCharacterSnapshot(await this.application.restoreCharacterState({
          characterId: character.id,
          expectedCharacterRevision: character.revision,
          expectedCampaignChecksum: this.snapshot.checksum,
          character: finalizedCharacter,
        }), `Intercambio con ${currentShop.name}`);
        characterUpdated = true;
        await this.persistMerchantShop({
          ...currentShop,
          interactions: { ...interaction, fundsCopper: projectedMerchantFunds },
        });
      } catch (error) {
        this.customMonsters = this.customMonsters.map((entry) => entry.name === originalNpc.name ? originalNpc : entry);
        await this.persistMerchantInventory(currentShop, originalMerchantInventory).catch(() => undefined);
        if (characterUpdated && this.snapshot) {
          const changedCharacter = this.snapshot.campaign.characters[character.id];
          if (changedCharacter) {
            await this.application.restoreCharacterState({
              characterId: changedCharacter.id,
              expectedCharacterRevision: changedCharacter.revision,
              expectedCampaignChecksum: this.snapshot.checksum,
              character,
            }).then((snapshot) => { this.snapshot = snapshot; }).catch(() => undefined);
          }
        }
        throw error;
      }
    }
    const units = [...cart.buy, ...cart.sell].reduce((sum, entry) => sum + entry.quantity, 0);
    this.clearMerchantCart(currentShop, character);
    this.merchantCartReviewShopName = null;
    this.appendActionLog(`Intercambio con ${currentShop.name}: ${units} objeto(s) · comisión neta ${this.formatCopper(cart.totals.commissionCopper)}`);
  }

  private async executeMerchantTransaction(
    shop: GmShop,
    selection = this.merchantSelection(),
    operation: "trade" | "loot" | "pilfer" | "assault" = "trade",
  ): Promise<void> {
    if (!selection.length) throw new Error("Seleccioná al menos un objeto y una cantidad válida.");
    const total = selection.reduce((sum, entry) => sum + entry.unitPriceCopper * entry.quantity, 0);
    const chargeCurrency = operation === "trade";
    const currentShop = this.customShops.find((entry) => entry.name === shop.name) ?? shop;
    const interaction = normalizeMerchantInteraction(currentShop.interactions);
    if (operation === "trade" && (!interaction.barter || interaction.state !== "active")) {
      throw new Error("El comerciante no está disponible para comerciar.");
    }
    if (operation === "loot" && !merchantCanBeLooted(interaction)) {
      throw new Error("El comerciante no puede ser saqueado en su estado actual.");
    }
    if (operation === "loot" && this.runtime.executeMerchantTrade) {
      const character = this.snapshot && this.selectedCharacterId ? this.snapshot.campaign.characters[this.selectedCharacterId] : null;
      const npc = this.linkedMerchantNpc(currentShop);
      if (!this.snapshot || !character || !npc) throw new Error("El personaje o el comerciante ya no están disponibles.");
      await this.runtime.executeMerchantTrade({ operation: "loot", expectedCampaignRevision: this.snapshot.campaign.revision,
        characterId: character.id, expectedCharacterRevision: character.revision, shopName: currentShop.name, merchantNpcId: npc.id,
        buys: selection.map(entry => ({ itemId: entry.item.id, quantity: entry.quantity })), sells: [] });
      const [snapshot] = await Promise.all([this.application.reconcileInventorySpells(character.id), this.refreshCustomContent(false)]);
      if (!snapshot) throw new Error("La campaña ya no está disponible.");
      this.acceptCharacterSnapshot(snapshot, `Saquear en ${currentShop.name}`);
      this.clearMerchantCart(currentShop, character);
      return;
    }
    if (operation === "pilfer" && (!interaction.steal || interaction.state !== "active")) {
      throw new Error("No se puede hurtar al comerciante en su estado actual.");
    }
    if (operation === "assault" && (!interaction.assault || interaction.state !== "active" || !merchantAssaultSelectionAllowed(interaction, selection))) {
      throw new Error(`El asalto admite hasta ${interaction.assaultMaxItems} objetos y ${interaction.assaultMaxWeight} lb.`);
    }
    if (this.merchantMode === "buy") {
      const character = this.snapshot && this.selectedCharacterId ? this.snapshot.campaign.characters[this.selectedCharacterId] : null;
      if (!character || (chargeCurrency && currencyTotalInCopper(character.currency) < total)) throw new Error("El personaje no tiene suficientes monedas.");
      const originalInventory = this.merchantInventory(shop).map((item) => structuredClone(item));
      const updatedInventory = this.adjustMerchantInventory(shop, selection, "remove");
      await this.persistMerchantInventory(shop, updatedInventory);
      try {
        if (chargeCurrency && total) await this.adjustSelectedCharacterCopper(-total, `Comprar en ${shop.name}: ${this.formatCopper(total)}`);
        for (const entry of selection) await this.addMerchantItemToCharacter(entry.item, entry.quantity);
        if (chargeCurrency && total) await this.persistMerchantShop({ ...currentShop, interactions: { ...interaction, fundsCopper: merchantFundsAfterTrade(interaction, "buy", total) } });
      } catch (error) {
        await this.persistMerchantInventory(shop, originalInventory).catch(() => undefined);
        throw error;
      }
    } else {
      if (chargeCurrency && !merchantCanPay(interaction, total)) throw new Error(`El comerciante sólo dispone de ${this.formatCopper(interaction.fundsCopper)}.`);
      const originalInventory = this.merchantInventory(shop).map((item) => structuredClone(item));
      const updatedInventory = this.adjustMerchantInventory(shop, selection, "add");
      await this.persistMerchantInventory(shop, updatedInventory);
      try {
        for (const entry of selection) await this.removeMerchantItemFromCharacter(entry.item.id, entry.quantity);
        if (chargeCurrency && total) await this.adjustSelectedCharacterCopper(total, `Vender a ${shop.name}: ${this.formatCopper(total)}`);
        if (chargeCurrency && total) await this.persistMerchantShop({ ...currentShop, interactions: { ...interaction, fundsCopper: merchantFundsAfterTrade(interaction, "sell", total) } });
      } catch (error) {
        await this.persistMerchantInventory(shop, originalInventory).catch(() => undefined);
        throw error;
      }
    }
    const units = selection.reduce((sum, entry) => sum + entry.quantity, 0);
    const freeOperationLabel = operation === "loot" ? "Saquear" : operation === "pilfer" ? "Hurtar" : "Asaltar";
    this.appendActionLog(operation === "trade"
      ? `${this.merchantMode === "buy" ? "Comprar" : "Vender"} en ${shop.name}: ${this.formatCopper(total)}`
      : `${freeOperationLabel} en ${shop.name}: ${units} objeto(s), sin transferencia de dinero`);
  }

  private async resolveMerchantChallenge(name: string, total: number): Promise<void> {
    const pending = this.pendingMerchantChallenges.get(name);
    if (!pending) return;
    this.pendingMerchantChallenges.delete(name);
    const success = total >= pending.dc;
    this.appendActionLog(`${pending.label}: ${total} contra CD ${pending.dc} · ${success ? "éxito" : "fallo"}`, "roll");
    try {
      const detail = await pending.onResolved?.(success);
      if (success) await pending.onSuccess?.();
      this.message = { kind: "success", text: `${pending.label}: ${total} contra CD ${pending.dc} · ${success ? "éxito" : "fallo"}.${detail ? ` ${detail}` : ""}` };
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
    }
    await this.refreshStorageUsage();
    this.render();
  }

  private merchantChallengePreview(
    shop: GmShop,
    challenge: MerchantChallenge,
    difficulty: number,
    itemSelection?: { item: CharacterInventoryItemV2; quantity: number },
  ): { breakdown: MerchantDifficultyBreakdown; modifier: number; rollExpression: string } {
    if (!this.snapshot || !this.selectedCharacterId) throw new Error("No hay un personaje seleccionado.");
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    if (!character) throw new Error("El personaje ya no está disponible.");
    const interaction = this.merchantInteractionForCharacter(shop, character);
    const npc = this.linkedMerchantNpc(shop);
    if (!npc) throw new Error("El comerciante no tiene un NPC asociado válido.");
    const statistics = merchantNpcStatistics(npc);
    const discrete = challenge === "pilfer" || challenge === "plant-evidence";
    const breakdown = discrete && itemSelection
      ? merchantPilferBreakdown(interaction, statistics.perception, itemSelection.item, itemSelection.quantity, difficulty)
      : merchantChallengeBreakdown(interaction, discrete ? statistics.perception : statistics.charisma, difficulty);
    const projection = projectCharacterStatistics(character);
    const skill: SkillKey = challenge === "persuasion" ? "persuasion"
      : challenge === "intimidation" || challenge === "assault" ? "intimidation" : "sleightOfHand";
    const modifier = challenge === "assault" ? strengthBasedIntimidationModifier(projection) : projection.skills[skill];
    return { breakdown, modifier, rollExpression: `1d20${modifier >= 0 ? "+" : ""}${modifier}` };
  }

  private async rollMerchantChallenge(
    shop: GmShop,
    challenge: MerchantChallenge,
    difficulty: number,
    onSuccess?: () => Promise<void>,
    onResolved?: (success: boolean) => Promise<string | void>,
    pilferSelection?: { item: CharacterInventoryItemV2; quantity: number },
  ): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    if (!character) return;
    const preview = this.merchantChallengePreview(shop, challenge, difficulty, pilferSelection);
    const dc = preview.breakdown.total;
    const projection = projectCharacterStatistics(character);
    const skill: SkillKey = challenge === "persuasion" ? "persuasion"
      : challenge === "intimidation" || challenge === "assault" ? "intimidation" : "sleightOfHand";
    const modifier = preview.modifier;
    const label = challenge === "persuasion" ? "Persuadir" : challenge === "intimidation" ? "Intimidar" : challenge === "pilfer" ? "Hurtar" : challenge === "assault" ? "Asaltar" : "Implantar pruebas";
    const rollName = `${label}: ${character.name} vs ${shop.name} · ${this.nextHistoryId++}`;
    const baseMode = projectAdjustedRollMode(character, "skills", [skill, SKILL_DEFINITIONS[skill].label], character.checks.skills[skill].rollMode);
    const useInspiration = character.combat.inspiration && this.armedInspirationCharacterIds.has(character.id);
    const manualState = this.manualRollModes.get(character.id) ?? null;
    const manualMode = manualState?.mode ?? "normal";
    const mode = combineRollModes(baseMode, manualMode, useInspiration ? "advantage" : "normal");
    this.pendingMerchantChallenges.set(rollName, { dc, label, ...(onSuccess ? { onSuccess } : {}), ...(onResolved ? { onResolved } : {}) });
    try {
      const result = await this.runtime.diceRoller.roll({ name: rollName, expressions: [preview.rollExpression], mode });
      const nextManualState = consumeManualRollMode(manualState);
      if (nextManualState) this.manualRollModes.set(character.id, nextManualState);
      else this.manualRollModes.delete(character.id);
      if (useInspiration) await this.consumeInspiration(character.id);
      const total = result.totals[0];
      if (total !== undefined) await this.resolveMerchantChallenge(rollName, total);
      else {
        this.appendActionLog(`${label} con ${shop.name}: tirada enviada contra CD ${dc}`, "roll");
        this.message = { kind: "success", text: `${label}: tirada enviada contra CD ${dc}.` };
        this.render();
      }
    } catch (error) {
      this.pendingMerchantChallenges.delete(rollName);
      this.message = { kind: "error", text: formatError(error) };
      this.render();
    }
  }

  private async handleMerchantButton(button: HTMLButtonElement): Promise<void> {
    const shop = this.merchantFromElement(button);
    const action = button.dataset.merchantAction;
    if (!shop || !action) return;
    const character = this.snapshot && this.selectedCharacterId ? this.snapshot.campaign.characters[this.selectedCharacterId] : null;
    const interaction = character ? this.merchantInteractionForCharacter(shop, character) : normalizeMerchantInteraction(shop.interactions);
    const difficulty = this.merchantDifficultyFromElement(button);
    try {
      if (action === "roll-prepared") {
        const prepared = this.preparedMerchantRoll;
        if (!prepared || prepared.shopName !== shop.name) return;
        this.updatePreparedMerchantRollUi();
        this.preparedMerchantRoll = null;
        await prepared.execute(prepared.difficulty, prepared.selections);
        return;
      }
      if (action === "cancel-roll") {
        this.preparedMerchantRoll = null;
        this.render();
        return;
      }
      if (action === "interact") {
        this.activeMerchantName = shop.name;
        this.preparedMerchantRoll = null;
        this.merchantMode = "buy";
        this.appendActionLog(`Abrir comerciante: ${shop.name}`);
        this.message = null;
        this.render();
        return;
      }
      if (action === "back") {
        this.activeMerchantName = null;
        this.preparedMerchantRoll = null;
        this.merchantCartReviewShopName = null;
        this.render();
        return;
      }
      if (action === "open-cart-review" || action === "transact") {
        this.merchantCartReviewShopName = shop.name;
        this.render();
        return;
      }
      if (action === "close-cart-review") {
        this.merchantCartReviewShopName = null;
        this.render();
        return;
      }
      if (action === "remove-cart-entry" && character) {
        const mode = button.dataset.cartMode === "sell" ? "sell" : "buy";
        const itemId = button.dataset.cartItemId;
        if (itemId) this.setMerchantCartQuantity(character, shop, mode, itemId, 0, 0);
        this.render();
        return;
      }
      if (action === "clear-cart" && character) {
        this.clearMerchantCart(shop, character);
        this.merchantCartReviewShopName = null;
        this.render();
        return;
      }
      if (action === "confirm-cart") {
        await this.executeMerchantCartTransaction(shop);
        this.message = { kind: "success", text: "Intercambio completado." };
        this.render();
        return;
      }
      if ((action === "persuade" || action === "negotiate") && interaction.negotiation && interaction.state === "active") {
        const preview = this.merchantChallengePreview(shop, "persuasion", difficulty);
        this.preparedMerchantRoll = { shopName: shop.name, label: "Persuadir", challenge: "persuasion", difficulty, selections: [], rollExpression: preview.rollExpression, breakdown: preview.breakdown, execute: (nextDifficulty) => this.rollMerchantChallenge(shop, "persuasion", nextDifficulty, undefined, async (success) => {
          const current = this.customShops.find((entry) => entry.name === shop.name) ?? shop;
          const settings = normalizeMerchantInteraction(current.interactions);
          const updated = merchantAfterPersuasion(settings, success);
          await this.persistMerchantShop({ ...current, interactions: updated });
          return success
            ? `Comisión reducida de ${settings.commissionPercent}% a ${updated.commissionPercent}%.`
            : `La comisión permanece en ${settings.commissionPercent}%.`;
        }) };
        this.render();
        return;
      }
      if (action === "intimidate" && interaction.intimidation && interaction.state === "active") {
        const preview = this.merchantChallengePreview(shop, "intimidation", difficulty);
        this.preparedMerchantRoll = { shopName: shop.name, label: "Intimidar", challenge: "intimidation", difficulty, selections: [], rollExpression: preview.rollExpression, breakdown: preview.breakdown, execute: (nextDifficulty) => this.rollMerchantChallenge(shop, "intimidation", nextDifficulty, undefined, async (success) => {
          const current = this.customShops.find((entry) => entry.name === shop.name) ?? shop;
          const settings = normalizeMerchantInteraction(current.interactions);
          const updated = merchantAfterIntimidation(settings, success);
          await this.persistMerchantShop({ ...current, interactions: updated });
          return success
            ? `Comisión reducida de ${settings.commissionPercent}% a ${updated.commissionPercent}%; reputación ${settings.reputation} → ${updated.reputation}.`
            : `La comisión permanece en ${settings.commissionPercent}%; reputación ${settings.reputation} → ${updated.reputation}.`;
        }) };
        this.render();
        return;
      }
      if (action === "loot-selected" && merchantCanBeLooted(interaction)) {
        if (this.merchantMode !== "buy") throw new Error("Cambiá a Comprar para seleccionar objetos del NPC.");
        await this.executeMerchantTransaction(shop, this.merchantSelection(), "loot");
        this.message = { kind: "success", text: "Objetos saqueados y agregados al inventario." };
        this.render();
        return;
      }
      if (action === "pilfer-item" && interaction.steal && interaction.state === "active") {
        if (this.merchantMode !== "buy") throw new Error("Cambiá a Comprar para seleccionar objetos del NPC.");
        const selected = this.merchantItemSelection(button);
        if (!selected) throw new Error("Elegí una cantidad válida para hurtar.");
        const preview = this.merchantChallengePreview(shop, "pilfer", difficulty, selected);
        this.preparedMerchantRoll = { shopName: shop.name, label: `Hurtar ${selected.item.name}`, challenge: "pilfer", difficulty, selections: [selected], rollExpression: preview.rollExpression, breakdown: preview.breakdown, execute: async (nextDifficulty, selections) => {
          const currentSelection = selections[0];
          if (!currentSelection) throw new Error("Elegí una cantidad válida para hurtar.");
          await this.rollMerchantChallenge(shop, "pilfer", nextDifficulty, async () => {
          const current = this.customShops.find((entry) => entry.name === shop.name) ?? shop;
          await this.executeMerchantTransaction(current, [currentSelection], "pilfer");
        }, async () => {
          const current = this.customShops.find((entry) => entry.name === shop.name) ?? shop;
          const liveCharacter = this.snapshot && this.selectedCharacterId ? this.snapshot.campaign.characters[this.selectedCharacterId] : null;
          const settings = liveCharacter ? this.merchantInteractionForCharacter(current, liveCharacter) : normalizeMerchantInteraction(current.interactions);
          const updated = merchantAfterPilferAttempt(settings);
          await this.persistMerchantShop({ ...current, interactions: { ...updated, theftsThisInteraction: 0 } });
          await this.persistMerchantSuspicion(current, updated.theftsThisInteraction);
        }, currentSelection);
        } };
        this.render();
        return;
      }
      if (action === "assault-selected" && interaction.assault && interaction.state === "active") {
        if (this.merchantMode !== "buy") throw new Error("Cambiá a Comprar para seleccionar objetos del NPC.");
        const selection = this.merchantSelection();
        if (!merchantAssaultSelectionAllowed(interaction, selection)) throw new Error(`El asalto admite hasta ${interaction.assaultMaxItems} objetos y ${interaction.assaultMaxWeight} lb.`);
        const preview = this.merchantChallengePreview(shop, "assault", difficulty);
        this.preparedMerchantRoll = { shopName: shop.name, label: "Asaltar selección", challenge: "assault", difficulty, selections: selection, rollExpression: preview.rollExpression, breakdown: preview.breakdown, execute: (nextDifficulty, selections) => this.rollMerchantChallenge(shop, "assault", nextDifficulty, async () => {
          const current = this.customShops.find((entry) => entry.name === shop.name) ?? shop;
          const liveCharacter = this.snapshot && this.selectedCharacterId ? this.snapshot.campaign.characters[this.selectedCharacterId] : null;
          const settings = liveCharacter ? this.merchantInteractionForCharacter(current, liveCharacter) : normalizeMerchantInteraction(current.interactions);
          if (!merchantAssaultSelectionAllowed(settings, selections)) throw new Error(`El asalto admite hasta ${settings.assaultMaxItems} objetos y ${settings.assaultMaxWeight} lb.`);
          await this.executeMerchantTransaction(current, selections, "assault");
        }, async () => {
          const current = this.customShops.find((entry) => entry.name === shop.name) ?? shop;
          const settings = normalizeMerchantInteraction(current.interactions);
          await this.persistMerchantShop({ ...current, interactions: merchantAfterAssaultAttempt(settings) });
        }) };
        this.render();
        return;
      }
      if (action === "plant-item" && interaction.plantEvidence && interaction.state === "active") {
        if (this.merchantMode !== "sell") throw new Error("Cambiá a Vender para seleccionar objetos del personaje.");
        const selected = this.merchantItemSelection(button);
        if (!selected) throw new Error("Elegí una cantidad válida para implantar.");
        const preview = this.merchantChallengePreview(shop, "plant-evidence", difficulty, selected);
        this.preparedMerchantRoll = { shopName: shop.name, label: `Implantar ${selected.item.name}`, challenge: "plant-evidence", difficulty, selections: [selected], rollExpression: preview.rollExpression, breakdown: preview.breakdown, execute: async (nextDifficulty, selections) => {
          const currentSelection = selections[0];
          if (!currentSelection) throw new Error("Elegí una cantidad válida para implantar.");
          await this.rollMerchantChallenge(shop, "plant-evidence", nextDifficulty, async () => {
          const updatedInventory = this.adjustMerchantInventory(shop, [currentSelection], "add");
          await this.persistMerchantInventory(shop, updatedInventory);
          await this.removeMerchantItemFromCharacter(currentSelection.item.id, currentSelection.quantity);
        }, async () => {
          const current = this.customShops.find((entry) => entry.name === shop.name) ?? shop;
          const liveCharacter = this.snapshot && this.selectedCharacterId ? this.snapshot.campaign.characters[this.selectedCharacterId] : null;
          const settings = liveCharacter ? this.merchantInteractionForCharacter(current, liveCharacter) : normalizeMerchantInteraction(current.interactions);
          const updated = merchantAfterPlantAttempt(settings);
          await this.persistMerchantShop({ ...current, interactions: { ...updated, theftsThisInteraction: 0 } });
          await this.persistMerchantSuspicion(current, updated.theftsThisInteraction);
        }, currentSelection);
        } };
        this.render();
      }
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
      this.render();
    }
  }

  private inventoryDisplayName(item: { name: string; identification?: { identified: boolean; name: string; appearance: string } }): string {
    return !this.runtime.canManageCharacters && !itemIsIdentified(item) ? unidentifiedItemName(item.name) : item.name;
  }

  private visibleItemNames(text: string): string {
    if (this.runtime.canManageCharacters) return text;
    const items = [...Object.values(this.snapshot?.campaign.characters ?? {}).flatMap(c => c.inventory), ...this.customMonsters.flatMap(npc => npc.inventory)];
    for (const item of items) if (!itemIsIdentified(item)) text = text.replaceAll(item.name, unidentifiedItemView(item).name);
    return text;
  }

  private appendActionLog(
    label: string,
    kind: SessionActionLogEntry["kind"] = "action",
    characterId: string | null = this.selectedCharacterId,
  ): void {
    if (!characterId) return;
    const actionLog = this.actionLogs.get(characterId) ?? [];
    actionLog.push({ id: this.nextHistoryId++, label: this.visibleItemNames(label), occurredAt: new Date().toISOString(), kind });
    if (actionLog.length > 100) actionLog.splice(0, actionLog.length - 100);
    this.actionLogs.set(characterId, actionLog);
  }

  private acceptCharacterSnapshot(
    snapshot: CampaignSnapshot,
    label: string,
    relatedCharacterIds: string[] = [],
    ownerId: string | null = this.selectedCharacterId,
  ): void {
    const characterId = ownerId;
    const before = this.snapshot && characterId ? this.snapshot.campaign.characters[characterId] : undefined;
    const after = characterId ? snapshot.campaign.characters[characterId] : undefined;
    const relatedCharacters = characterId && this.snapshot
      ? [...new Set(relatedCharacterIds)]
        .filter((id) => id !== characterId)
        .flatMap((id) => {
          const relatedBefore = this.snapshot?.campaign.characters[id];
          const relatedAfter = snapshot.campaign.characters[id];
          return relatedBefore && relatedAfter
            ? [{ characterId: id, before: structuredClone(relatedBefore), after: structuredClone(relatedAfter) }]
            : [];
        })
      : [];
    this.snapshot = snapshot;
    if (!characterId || !before || !after) {
      this.appendActionLog(label, "action", characterId);
      return;
    }
    const details = describeCharacterChanges(before, after);
    const detailedLabel = details.length ? `${label} · ${details.join(" · ")}` : label;
    const undoStack = this.undoStacks.get(characterId) ?? [];
    undoStack.push({
      type: "character",
      id: this.nextHistoryId++,
      label: detailedLabel,
      characterId,
      before: structuredClone(before),
      after: structuredClone(after),
      relatedCharacters,
      occurredAt: new Date().toISOString(),
    });
    if (undoStack.length > 30) undoStack.shift();
    this.undoStacks.set(characterId, undoStack);
    this.redoStacks.set(characterId, []);
    this.appendActionLog(detailedLabel, "action", characterId);
  }

  private armCombatExecution(button: HTMLButtonElement): void {
    const card = button.closest<HTMLElement>("[data-combat-execution-key]");
    if (!card) return;
    const key = card.dataset.combatExecutionKey;
    if (!key) return;
    const before = [...(this.combatExecutions.get(key) ?? [])];
    const beforeDamage = this.combatExecutionDamage.get(key) ?? null;
    this.armCombatExecutionCard(card);
    const label = `Lanzar ${card.dataset.combatName || "acción"}`;
    this.recordCombatAction(label, key, before, beforeDamage);
    this.message = { kind: "success", text: `${card.dataset.combatName || "Acción"}: ataque y daño habilitados.` };
    this.render();
  }

  private armCombatExecutionCard(card: HTMLElement): void {
    const key = card.dataset.combatExecutionKey;
    if (!key) return;
    const available = new Set<CombatResolutionKind>();
    card.querySelectorAll<HTMLButtonElement>("[data-combat-roll]").forEach((button) => {
      if (button.dataset.combatRoll === "attack" || button.dataset.combatRoll === "damage") {
        available.add(button.dataset.combatRoll);
      }
    });
    if (available.size) this.combatExecutions.set(key, available);
    const damage = card.querySelector<HTMLSelectElement>('[data-cast-slot-level]')?.selectedOptions[0]?.dataset.spellDamage
      ?? card.querySelector<HTMLButtonElement>('[data-combat-roll="damage"]')?.dataset.rollExpression;
    if (damage) this.combatExecutionDamage.set(key, damage);
  }

  private consumeCombatResolution(button: HTMLButtonElement): void {
    const card = button.closest<HTMLElement>("[data-combat-execution-key]");
    const key = card?.dataset.combatExecutionKey;
    const kind = button.dataset.combatRoll;
    if (!key || (kind !== "attack" && kind !== "damage")) return;
    const before = [...(this.combatExecutions.get(key) ?? [])];
    const beforeDamage = this.combatExecutionDamage.get(key) ?? null;
    const pending = this.combatExecutions.get(key);
    pending?.delete(kind);
    if (!pending?.size) {
      this.combatExecutions.delete(key);
      this.combatExecutionDamage.delete(key);
    }
    this.recordCombatAction(
      `${kind === "attack" ? "Resolver ataque" : "Resolver daño"}: ${card?.dataset.combatName || "acción"}`,
      key,
      before,
      beforeDamage,
    );
  }

  private recordCombatAction(
    label: string,
    executionKey: string,
    before: CombatResolutionKind[],
    beforeDamage: string | null,
  ): void {
    const characterId = this.selectedCharacterId;
    if (!characterId) return;
    const undoStack = this.undoStacks.get(characterId) ?? [];
    undoStack.push({
      type: "combat",
      id: this.nextHistoryId++,
      label,
      characterId,
      executionKey,
      before,
      after: [...(this.combatExecutions.get(executionKey) ?? [])],
      beforeDamage,
      afterDamage: this.combatExecutionDamage.get(executionKey) ?? null,
      occurredAt: new Date().toISOString(),
    });
    if (undoStack.length > 30) undoStack.shift();
    this.undoStacks.set(characterId, undoStack);
    this.redoStacks.set(characterId, []);
    this.appendActionLog(label, "action", characterId);
  }

  private restoreCombatAction(entry: ReversibleCombatAction, state: "before" | "after"): void {
    const kinds = entry[state];
    const damage = state === "before" ? entry.beforeDamage : entry.afterDamage;
    if (kinds.length) this.combatExecutions.set(entry.executionKey, new Set(kinds));
    else this.combatExecutions.delete(entry.executionKey);
    if (damage) this.combatExecutionDamage.set(entry.executionKey, damage);
    else this.combatExecutionDamage.delete(entry.executionKey);
  }

  private clearCombatForCharacters(characterIds: string[]): void {
    const ids = new Set(characterIds);
    for (const key of this.combatExecutions.keys()) {
      if ([...ids].some((id) => key.includes(`:${id}:`))) this.combatExecutions.delete(key);
    }
    for (const key of this.combatExecutionDamage.keys()) {
      if ([...ids].some((id) => key.includes(`:${id}:`))) this.combatExecutionDamage.delete(key);
    }
  }

  private async undoLastAction(): Promise<void> {
    const characterId = this.selectedCharacterId;
    if (!this.snapshot || !characterId) return;
    const undoStack = this.undoStacks.get(characterId) ?? [];
    const entry = undoStack.pop();
    if (!entry) return;
    this.undoStacks.set(characterId, undoStack);
    const redoStack = this.redoStacks.get(characterId) ?? [];
    if (entry.type === "combat") {
      this.restoreCombatAction(entry, "before");
      redoStack.push(entry);
      this.redoStacks.set(characterId, redoStack);
      this.appendActionLog(`Deshacer: ${entry.label}`, "undo", characterId);
      this.message = { kind: "success", text: `Deshecho: ${entry.label}` };
      this.render();
      return;
    }
    const changes = [
      { characterId: entry.characterId, before: entry.before, after: entry.after },
      ...entry.relatedCharacters,
    ];
    try {
      this.snapshot = await this.application.restoreCharacterStates({
        expectedCampaignChecksum: this.snapshot.checksum,
        characters: changes.map((change) => {
          const current = this.snapshot!.campaign.characters[change.characterId];
          if (!current) throw new Error("Uno de los personajes de la acción ya no está disponible.");
          return {
            characterId: change.characterId,
            character: change.before,
            expectedCharacterRevision: current.revision,
          };
        }),
      });
      redoStack.push(entry);
      this.redoStacks.set(characterId, redoStack);
      this.clearCombatForCharacters(changes.map((change) => change.characterId));
      this.appendActionLog(`Deshacer: ${entry.label}`, "undo", characterId);
      for (const related of entry.relatedCharacters) {
        this.appendActionLog(`Transferencia revertida: ${entry.label}`, "undo", related.characterId);
      }
      this.message = { kind: "success", text: `Deshecho: ${entry.label}` };
      await this.refreshStorageUsage();
      this.render();
    } catch (error) {
      undoStack.push(entry);
      this.undoStacks.set(characterId, undoStack);
      this.message = { kind: "error", text: formatError(error) };
      await this.reload();
    }
  }

  private async redoLastAction(): Promise<void> {
    const characterId = this.selectedCharacterId;
    if (!this.snapshot || !characterId) return;
    const redoStack = this.redoStacks.get(characterId) ?? [];
    const entry = redoStack.pop();
    if (!entry) return;
    this.redoStacks.set(characterId, redoStack);
    const undoStack = this.undoStacks.get(characterId) ?? [];
    if (entry.type === "combat") {
      this.restoreCombatAction(entry, "after");
      undoStack.push(entry);
      this.undoStacks.set(characterId, undoStack);
      this.appendActionLog(`Rehacer: ${entry.label}`, "redo", characterId);
      this.message = { kind: "success", text: `Rehecho: ${entry.label}` };
      this.render();
      return;
    }
    const changes = [
      { characterId: entry.characterId, before: entry.before, after: entry.after },
      ...entry.relatedCharacters,
    ];
    try {
      this.snapshot = await this.application.restoreCharacterStates({
        expectedCampaignChecksum: this.snapshot.checksum,
        characters: changes.map((change) => {
          const current = this.snapshot!.campaign.characters[change.characterId];
          if (!current) throw new Error("Uno de los personajes de la acción ya no está disponible.");
          return {
            characterId: change.characterId,
            character: change.after,
            expectedCharacterRevision: current.revision,
          };
        }),
      });
      undoStack.push(entry);
      this.undoStacks.set(characterId, undoStack);
      this.clearCombatForCharacters(changes.map((change) => change.characterId));
      this.appendActionLog(`Rehacer: ${entry.label}`, "redo", characterId);
      for (const related of entry.relatedCharacters) {
        this.appendActionLog(`Transferencia reaplicada: ${entry.label}`, "redo", related.characterId);
      }
      this.message = { kind: "success", text: `Rehecho: ${entry.label}` };
      await this.refreshStorageUsage();
      this.render();
    } catch (error) {
      redoStack.push(entry);
      this.redoStacks.set(characterId, redoStack);
      this.message = { kind: "error", text: formatError(error) };
      await this.reload();
    }
  }

  private storeSheetPreference(key: "sheet-mode" | "sheet-tab", value: string): void {
    if(this.panelPresentation)return;
    try { window.localStorage.setItem(`talespire-5e-toolset:v2:${key}`, value); }
    catch { /* The selected view remains active for the current session. */ }
  }

  private changeCharacterPanel(tab: CharacterSheetTab, mode: CharacterSheetMode): Promise<void> {
    this.panelNavigation = this.panelNavigation.then(async () => {
      // Commit before changing context; failed saves retain the original section and draft.
      if (!await this.savePendingChanges()) return;
      const previousTab = this.activeSheetTab;
      this.activeSheetTab = tab;
      this.sheetMode = mode;
      this.panelPurpose = '';
      this.message = null;
      this.render();
      this.root.querySelector<HTMLElement>(previousTab === tab ? `[data-sheet-mode-choice="${mode}"]` : '[data-character-panel-tab]')?.focus({ preventScroll: true });
      if (tab === 'lore') void this.loreBrowser?.load();
    });
    return this.panelNavigation;
  }

  private renderAfterSavingSummaryEditor(): void {
    const form = this.root.querySelector<HTMLFormElement>("#character-form");
    if (!form) {
      this.render();
      return;
    }
    if (this.autoSaveTimer !== null) {
      window.clearTimeout(this.autoSaveTimer);
      this.autoSaveTimer = null;
    }
    if (this.characterFormDirty) form.requestSubmit();
    else this.render();
  }

  private updatePreferences(): void {
    const theme = this.root.querySelector<HTMLSelectElement>("#theme")?.value;
    if (this.panelPresentation) {
      void (async () => {
        if (!await this.savePendingChanges()) {
          const select = this.root.querySelector<HTMLSelectElement>('#theme');
          if (select) select.value = this.theme;
          return;
        }
        this.applyThemePreference(theme);
      })();
      return;
    }
    this.applyThemePreference(theme);
  }

  private applyThemePreference(theme: string | undefined): void {
    if (theme === "dark" || theme === "light") this.theme = theme;
    try {
      window.localStorage.setItem("talespire-5e-toolset:v2:theme", this.theme);
    } catch { /* Preferences remain active for the current session. */ }
    this.render();
  }

  private async saveCharacterColor(color: string): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    if (!character) return;
    try {
      this.acceptCharacterSnapshot(await this.application.editCharacter({
        characterId: character.id,
        expectedCharacterRevision: character.revision,
        expectedCampaignChecksum: this.snapshot.checksum,
        patch: { color },
      }), "Cambiar color del personaje");
      this.message = { kind: "success", text: "Color del personaje actualizado." };
      this.render();
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
      await this.reload();
    }
  }

  private applyCharacterColor(rawColor: string): void {
    const color = normalizeUiHexColor(rawColor);
    if (!color) {
      this.message = { kind: "error", text: "Ingresá un color hexadecimal válido, por ejemplo #6f96c4." };
      this.render();
      return;
    }
    void this.saveCharacterColor(color);
  }

  private rememberSelectedCharacter(): void {
    if (!this.snapshot) return;
    this.preferences.rememberCharacter(this.snapshot.campaign.id, this.selectedCharacterId);
  }

  private async rollDice(button: HTMLButtonElement, metadata?: {correlationId:string;characterId:string}): Promise<DiceRollResult | void> {
    if (button.classList.contains("hero-initiative")) return this.rollInitiative();
    if (button.disabled) return;
    try {
      const rawExpression = button.dataset.rollExpression;
      if (!rawExpression) throw new Error("La tirada no tiene una expresión de dados.");
      const character = button.dataset.rollOwner !== "companion" && this.snapshot && this.selectedCharacterId
        ? this.snapshot.campaign.characters[this.selectedCharacterId]
        : undefined;
      const conditionKeys = new Set(
        character?.combat.conditions.map((condition) => condition.key) ?? [],
      );
      const abilityCheck = button.dataset.rollCheckModifier === undefined ? undefined : { modifier: Number(button.dataset.rollCheckModifier), minimum: Number(button.dataset.rollCheckMinimum) };
      let expressions = abilityCheck ? ["1d20", ...(conditionKeys.has("guidance") ? ["1d4"] : [])] : rawExpression.split("/").map((expression) => {
        if (!expression.toLowerCase().includes("d20")) return expression;
        let adjusted = expression;
        adjusted = applyCheckConditionDice(adjusted, conditionKeys);
        return adjusted;
      });
      const weaponCard=button.dataset.combatRoll==="damage"?button.closest<HTMLElement>("[data-weapon-action-id]"):null;
      const weaponAction=character?.actions.find(a=>a.id===weaponCard?.dataset.weaponActionId);
      const weaponComponents=character&&weaponAction?projectWeaponHitDamage(character,weaponAction,(weaponCard?.querySelector<HTMLSelectElement>("[data-weapon-hit-outcome]")?.value??"hit") as WeaponHitOutcome,weaponCard?.querySelector<HTMLInputElement>("[data-weapon-phase-blade]")?.checked!==false):null;
      if(weaponComponents)expressions=weaponComponents.map(c=>c.expression);
      const baseMode = button.dataset.rollMode === "advantage"
        ? "advantage"
        : button.dataset.rollMode === "disadvantage"
          ? "disadvantage"
          : "normal";
      const useInspiration = !!character &&
        character.combat.inspiration &&
        this.armedInspirationCharacterIds.has(character.id) &&
        expressions.some((expression) => expression.toLowerCase().includes("d20"));
      const usesD20 = expressions.some((expression) => expression.toLowerCase().includes("d20"));
      const manualState = character && usesD20 ? this.manualRollModes.get(character.id) ?? null : null;
      const manualMode = manualState?.mode ?? "normal";
      const mode = combineRollModes(baseMode, manualMode, useInspiration ? "advantage" : "normal");
      const result = await this.runtime.diceRoller.roll({
        name: `${button.dataset.rollName ?? "Tirada"}${weaponComponents?` · ${weaponComponents.map(c=>`${c.name} (${spellDamageTypeName(c.damageType)||c.damageType})`).join(" + ")}`:""}`,
        expressions,
        mode,
        ...metadata,
        ...(abilityCheck ? { abilityCheck } : {}),
      });
      if (manualState && character) {
        const nextManualState = consumeManualRollMode(manualState);
        if (nextManualState) this.manualRollModes.set(character.id, nextManualState);
        else this.manualRollModes.delete(character.id);
      }
      if (useInspiration && character) await this.consumeInspiration(character.id);
      this.consumeCombatResolution(button);
      this.appendActionLog(`${button.dataset.rollName ?? "Tirada"}: ${result.summary}`, "roll");
      this.message = { kind: "success", text: `${result.summary}${useInspiration ? " · Inspiración usada." : ""}` };
      this.render();
      return result;
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
      this.render();
      if (metadata) throw error;
    }
  }

  private async consumeInspiration(characterId: string): Promise<void> {
    if (!this.snapshot) return;
    const character = this.snapshot.campaign.characters[characterId];
    if (!character?.combat.inspiration) {
      this.armedInspirationCharacterIds.delete(characterId);
      return;
    }
    const consumed = await this.application.applyCharacterResource({
      characterId,
      expectedCharacterRevision: character.revision,
      expectedCampaignChecksum: this.snapshot.checksum,
      action: { kind: "toggle-inspiration" },
    });
    this.acceptCharacterSnapshot(consumed.snapshot, "Inspiración usada");
    this.armedInspirationCharacterIds.delete(characterId);
    await this.refreshStorageUsage();
  }

  private async requestInitiativeList(): Promise<void> {
    try {
      await this.runtime.requestInitiativeList?.();
      this.message = { kind: "success", text: "Lista de iniciativa solicitada al GM." };
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
    }
    this.render();
  }

  private async runSyncTransportProbe(): Promise<void> {
    const size = Number(this.root.querySelector<HTMLSelectElement>("#sync-probe-size")?.value);
    try {
      if (!Number.isSafeInteger(size)) throw new Error("Seleccioná un tamaño de prueba válido.");
      await this.runtime.runSyncTransportProbe?.(size);
      this.message = { kind: "success", text: "Prueba enviada. Los resultados se actualizarán al recibir las confirmaciones." };
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
    }
    this.render();
  }

  private async refreshSyncPeers(): Promise<void> {
    try {
      await this.runtime.refreshSyncPeers?.();
      this.message = { kind: "success", text: "Lista de clientes de TaleSpire actualizada." };
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
    }
    this.render();
  }

  private async sendCharacterSummary(): Promise<void> {
    const character = this.snapshot && this.selectedCharacterId
      ? this.snapshot.campaign.characters[this.selectedCharacterId]
      : undefined;
    if (!character) return;
    try {
      await this.runtime.sendCharacterSummary?.(character);
      this.message = { kind: "success", text: "Estadísticas enviadas al GM." };
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
    }
    this.render();
  }

  private async respondToCharacterSummaryRequest(request: CharacterSummaryRequest): Promise<void> {
    const character = this.snapshot && this.selectedCharacterId
      ? this.snapshot.campaign.characters[this.selectedCharacterId]
      : undefined;
    if (!character) return;
    try {
      await this.runtime.respondToCharacterSummaryRequest?.(character, request);
      this.message = { kind: "success", text: "El GM actualizó las estadísticas del personaje." };
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
    }
    this.render();
  }

  private async saveRolledInitiative(characterId: string, initiative: number, context: { encounterId: string; epoch: number; rollId: string }): Promise<void> {
    try {
      const saved = await this.application.recordCharacterInitiative({ characterId, initiative, ...context });
      if (saved) this.handleRemoteCampaignChange(saved);
      const combat = saved?.campaign.encounters[context.encounterId];
      const participant = combat?.combatants.find(c => c.kind === "player" && c.characterId === characterId);
      this.message = { kind: "success", text: combat?.initiativeEpoch !== context.epoch || !participant ? "La tirada se completó, pero el combate o su asociación cambiaron." : participant.initiative === null ? "La tirada se completó; no se modificó la iniciativa." : `Iniciativa de combate: ${participant.initiative}. Se conserva cualquier resultado ya asignado.` };
    } catch (error) { this.message = { kind: "error", text: `No se pudo guardar la iniciativa: ${formatError(error)}` }; }
    this.render();
  }

  private async rollInitiative(): Promise<void> {
    const character = this.snapshot && this.selectedCharacterId
      ? this.snapshot.campaign.characters[this.selectedCharacterId]
      : undefined;
    if (!character) return;
    try {
      const modifier = projectCharacterStatistics(character).initiativeModifier;
      const baseMode = projectAdjustedRollMode(character, "skills", ["Initiative"], character.checks.initiative.rollMode);
      const useInspiration = character.combat.inspiration && this.armedInspirationCharacterIds.has(character.id);
      const manualState = this.manualRollModes.get(character.id) ?? null;
      const manualMode = manualState?.mode ?? "normal";
      const combat = Object.values(this.snapshot?.campaign.encounters ?? {}).find(e => e.combatants.some(c => c.kind === "player" && c.characterId === character.id));
      const context = { rollId: globalThis.crypto.randomUUID(), ...(combat ? { encounterId: combat.id, epoch: combat.initiativeEpoch } : {}) };
      const result = await this.runtime.diceRoller.roll({
        name: `Iniciativa: ${character.name}`,
        characterId: character.id,
        purpose: "initiative", correlationId: context.rollId,
        ...(combat ? { encounterId: combat.id, initiativeEpoch: combat.initiativeEpoch } : {}),
        expressions: [`1d20${modifier >= 0 ? "+" : ""}${modifier}`],
        mode: combineRollModes(baseMode, manualMode, useInspiration ? "advantage" : "normal"),
      });
      const nextManualState = consumeManualRollMode(manualState);
      if (nextManualState) this.manualRollModes.set(character.id, nextManualState);
      else this.manualRollModes.delete(character.id);
      if (useInspiration) await this.consumeInspiration(character.id);
      this.appendActionLog(`Iniciativa: ${character.name}: ${result.summary}`, "roll");
      const total = result.totals[0];
      if (total !== undefined) {
        if (combat) await this.saveRolledInitiative(character.id, total, { ...context, encounterId: combat.id, epoch: combat.initiativeEpoch });
        else this.message = { kind: "success", text: `${result.summary}.${useInspiration ? " Inspiración usada." : ""}` };
      } else {
        this.message = { kind: "success", text: `${result.summary}${useInspiration ? " · Inspiración usada." : ""}${combat ? " Al terminar se guardará directamente en el combate si la iniciativa sigue pendiente." : ""}` };
      }
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
    }
    this.render();
  }

  private async sendInitiative(): Promise<void> {
    const input = this.root.querySelector<HTMLInputElement>("#initiative-result");
    const value = Number(input?.value);
    try {
      if (!Number.isInteger(value)) throw new Error("Ingresá un resultado entero de iniciativa.");
      const characterId = this.selectedCharacterId ?? undefined;
      await this.runtime.sendInitiative?.(value, characterId);
      this.appendActionLog(`Enviar iniciativa: ${value}`);
      this.message = { kind: "success", text: `Iniciativa ${value} enviada al GM.` };
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
    }
    this.render();
  }

  private actionCardField<T extends HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
    card: HTMLElement,
    field: string,
  ): T {
    const element = card.querySelector<T>(`[data-field="${field}"]`);
    if (!element) throw new Error(`Falta el campo de acción ${field}.`);
    return element;
  }

  private async saveAction(button: HTMLButtonElement): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const card = button.closest<HTMLElement>("[data-action-card]");
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    if (!card || !character) return;
    try {
      const categories = [...card.querySelectorAll<HTMLInputElement>("[data-category]:checked")]
        .map((input) => input.dataset.category)
        .filter((value): value is CharacterActionDraft["categories"][number] =>
          value === "attack" || value === "action" || value === "bonus-action" || value === "reaction" || value === "other",
        );
      const orderInput = card.querySelector<HTMLInputElement>('input[name="unused"]');
      const abilityValue = this.actionCardField<HTMLSelectElement>(card, "ability").value;
      const draft: CharacterActionDraft = {
        order: Number(orderInput?.value),
        name: this.actionCardField<HTMLInputElement>(card, "name").value,
        categories,
        activation: this.actionCardField<HTMLInputElement>(card, "activation").value,
        reach: this.actionCardField<HTMLInputElement>(card, "reach").value,
        ability: abilityValue as CharacterActionDraft["ability"],
        proficient: this.actionCardField<HTMLInputElement>(card, "proficient").checked,
        attackBonus: Number(this.actionCardField<HTMLInputElement>(card, "attackBonus").value),
        damageExpression: this.actionCardField<HTMLInputElement>(card, "damageExpression").value,
        damageBonus: Number(this.actionCardField<HTMLInputElement>(card, "damageBonus").value),
        damageType: this.actionCardField<HTMLInputElement>(card, "damageType").value,
        weaponType: this.actionCardField<HTMLInputElement>(card, "weaponType").value,
        properties: this.actionCardField<HTMLInputElement>(card, "properties").value,
        description: this.actionCardField<HTMLTextAreaElement>(card, "description").value,
        inventoryItemId: this.actionCardField<HTMLInputElement>(card, "inventoryItemId").value || null,
        rollMode: this.actionCardField<HTMLSelectElement>(card, "rollMode").value as CharacterActionDraft["rollMode"],
      };
      this.acceptCharacterSnapshot(await this.application.upsertCharacterAction({
        characterId: character.id,
        ...(card.dataset.actionId ? { actionId: card.dataset.actionId } : {}),
        expectedCharacterRevision: character.revision,
        expectedCampaignChecksum: this.snapshot.checksum,
        action: draft,
      }), `Guardar acción: ${draft.name}`);
      this.message = { kind: "success", text: "Acción guardada correctamente." };
      this.render();
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
      this.render();
    }
  }

  private async deleteAction(button: HTMLButtonElement): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const card = button.closest<HTMLElement>("[data-action-card]");
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    const actionId = card?.dataset.actionId;
    if (!character || !actionId) return;
    try {
      const removed = character.actions.find((action) => action.id === actionId);
      this.acceptCharacterSnapshot(await this.application.removeCharacterAction({
        characterId: character.id,
        actionId,
        expectedCharacterRevision: character.revision,
        expectedCampaignChecksum: this.snapshot.checksum,
      }), `Eliminar acción: ${removed?.name ?? actionId}`);
      this.message = { kind: "success", text: "Acción eliminada." };
      this.render();
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
      this.render();
    }
  }

  private spellCardField<T extends HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
    card: HTMLElement,
    field: string,
  ): T {
    const element = card.querySelector<T>(`[data-spell-field="${field}"]`);
    if (!element) throw new Error(`Falta el campo de conjuro ${field}.`);
    return element;
  }

  private spellInteger(card: HTMLElement, field: string): number {
    const value = Number(this.spellCardField<HTMLInputElement>(card, field).value);
    if (!Number.isInteger(value)) throw new Error(`${field}: se requiere un entero.`);
    return value;
  }

  private readSpellDraft(
    card: HTMLElement,
    existing: CharacterSpellV2 | undefined,
  ): CharacterSpellDraft {
    const name = this.spellCardField<HTMLInputElement>(card, "name").value.trim();
    const catalog = this.findSpell(name);
    const checkbox = (field: string) =>
      this.spellCardField<HTMLInputElement>(card, field).checked;
    const definition: SpellDefinition = {
      name,
      level: this.spellInteger(card, "level"),
      description: this.spellCardField<HTMLTextAreaElement>(card, "description").value,
      higherLevels: this.spellCardField<HTMLTextAreaElement>(card, "higherLevels").value,
      range: this.spellCardField<HTMLInputElement>(card, "range").value,
      components: this.spellCardField<HTMLInputElement>(card, "components").value,
      material: this.spellCardField<HTMLInputElement>(card, "material").value,
      ritual: checkbox("ritual"),
      duration: this.spellCardField<HTMLInputElement>(card, "duration").value,
      concentration: checkbox("concentration"),
      castingTime: this.spellCardField<HTMLInputElement>(card, "castingTime").value,
      school: this.spellCardField<HTMLInputElement>(card, "school").value,
      classes: [...this.spellCardField<HTMLSelectElement>(card, "classes").selectedOptions].map((option) => option.value),
      attackType: this.spellCardField<HTMLSelectElement>(card, "attackType").value as SpellDefinition["attackType"],
      saveAbility: this.spellCardField<HTMLInputElement>(card, "saveAbility").value,
      damageExpression: this.spellCardField<HTMLInputElement>(card, "damageExpression").value,
      upcastDamageExpression: this.spellCardField<HTMLInputElement>(card, "upcastDamageExpression").value,
      addAbilityModifier: checkbox("addAbilityModifier"),
      damageType: this.spellCardField<HTMLInputElement>(card, "damageType").value,
      year: this.spellCardField<HTMLInputElement>(card, "year").value,
      catalog: catalog?.catalog ?? null,
    };
    return {
      order: existing?.order ?? this.snapshot?.campaign.characters[this.selectedCharacterId ?? ""]?.spellcasting.spells.length ?? 0,
      name,
      level: definition.level,
      prepared: checkbox("prepared"),
      casting: existing?.casting ?? null,
      definition,
      effect: {
        description: this.spellCardField<HTMLInputElement>(card, "effectDescription").value,
        active: this.spellCardField<HTMLSelectElement>(card, "effectActive").value === "on",
      },
    };
  }

  private loadSpellCardFromCatalog(button: HTMLButtonElement): void {
    try {
      const card = button.closest<HTMLElement>("[data-spell-card]");
      if (!card) return;
      const name = this.spellCardField<HTMLInputElement>(card, "name").value;
      const definition = this.findSpell(name);
      if (!definition) throw new Error(`No se encontró “${name}” en el catálogo cargado.`);
      const value = (field: string, next: string | number) => {
        this.spellCardField<HTMLInputElement | HTMLTextAreaElement>(card, field).value = String(next);
      };
      const checked = (field: string, next: boolean) => {
        this.spellCardField<HTMLInputElement>(card, field).checked = next;
      };
      value("level", definition.level);
      value("castingTime", definition.castingTime);
      value("range", definition.range);
      value("duration", definition.duration);
      value("components", definition.components);
      value("material", definition.material);
      value("school", definition.school);
      const classSelect = this.spellCardField<HTMLSelectElement>(card, "classes");
      for (const option of classSelect.options) option.selected = definition.classes.includes(option.value);
      value("saveAbility", definition.saveAbility);
      value("damageExpression", definition.damageExpression);
      value("upcastDamageExpression", definition.upcastDamageExpression);
      value("damageType", definition.damageType);
      value("year", definition.year);
      value("description", definition.description);
      value("higherLevels", definition.higherLevels);
      this.spellCardField<HTMLSelectElement>(card, "attackType").value = definition.attackType;
      checked("ritual", definition.ritual);
      checked("concentration", definition.concentration);
      checked("addAbilityModifier", definition.addAbilityModifier);
      this.message = { kind: "success", text: `Datos de ${definition.name} cargados; guardá el conjuro para persistirlos.` };
      const message = this.root.querySelector<HTMLElement>(".message");
      if (message) message.textContent = this.message.text;
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
      this.render();
    }
  }

  private async saveSpell(button: HTMLButtonElement): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const card = button.closest<HTMLElement>("[data-spell-card]");
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    if (!card || !character) return;
    try {
      const existing = character.spellcasting.spells.find((spell) => spell.id === card.dataset.spellId);
      const draft = this.readSpellDraft(card, existing);
      const snapshot = await this.application.upsertCharacterSpell({
        characterId: character.id,
        ...(existing ? { spellId: existing.id } : {}),
        expectedCharacterRevision: character.revision,
        expectedCampaignChecksum: this.snapshot.checksum,
        spell: draft,
      });
      this.acceptCharacterSnapshot(snapshot, `Guardar conjuro: ${draft.name}`);
      if (draft.definition?.catalog?.origin !== "official" && draft.definition && !isOldSpell(draft.definition) && this.runtime.saveCustomSpell) {
        await this.runtime.saveCustomSpell(draft.definition);
        this.customSpells = [
          ...this.customSpells.filter((spell) => spell.name.toLocaleLowerCase() !== draft.name.toLocaleLowerCase()),
          draft.definition,
        ];
      }
      await this.refreshStorageUsage();
      this.message = { kind: "success", text: "Conjuro guardado correctamente." };
      this.render();
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
      this.render();
    }
  }

  private async handleSpellAction(button: HTMLButtonElement): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const card = button.closest<HTMLElement>("[data-spell-card]");
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    const action = button.dataset.spellAction;
    const spellName = card?.dataset.spellName?.trim() ?? "";
    if (!character || !card || !action) return;
    if (action === "favorite") {
      if (!spellName) return;
      try {
        const favorite = !this.isFavoriteSpell(character, spellName);
        const snapshot = await this.application.setCharacterSpellFavorite({
          characterId: character.id,
          spellName,
          favorite,
          expectedCharacterRevision: character.revision,
          expectedCampaignChecksum: this.snapshot.checksum,
        });
        this.acceptCharacterSnapshot(snapshot, `${favorite ? "Agregar" : "Quitar"} favorito: ${spellName}`);
        this.message = { kind: "success", text: favorite ? `${spellName} agregado a favoritos.` : `${spellName} quitado de favoritos.` };
        this.render();
      } catch (error) {
        this.message = { kind: "error", text: formatError(error) };
        this.render();
      }
      return;
    }
    if (action === "learn") {
      if (this.sheetMode !== "edit") return;
      const definition = this.findSpell(spellName);
      if (!definition) return;
      try {
        const snapshot = await this.application.upsertCharacterSpell({
          characterId: character.id,
          expectedCharacterRevision: character.revision,
          expectedCampaignChecksum: this.snapshot.checksum,
          spell: {
            order: character.spellcasting.spells.length,
            name: definition.name,
            level: definition.level,
            prepared: false,
            casting: null,
            definition,
            effect: { description: "", active: false },
          },
        });
        this.acceptCharacterSnapshot(snapshot, `Aprender conjuro: ${definition.name}`);
        this.message = { kind: "success", text: `${definition.name} agregado a los conjuros conocidos.` };
        this.render();
      } catch (error) {
        this.message = { kind: "error", text: formatError(error) };
        this.render();
      }
      return;
    }
    const spell = character.spellcasting.spells.find((entry) => entry.id === card.dataset.spellId);
    if (!spell) return;
    const command = {
      characterId: character.id,
      spellId: spell.id,
      expectedCharacterRevision: character.revision,
      expectedCampaignChecksum: this.snapshot.checksum,
    };
    try {
      if (action === "delete") {
        const snapshot = await this.application.removeCharacterSpell(command);
        this.acceptCharacterSnapshot(snapshot, `Eliminar conjuro: ${spell.name}`);
      } else if (action === "prepare") {
        const snapshot = await this.application.setCharacterSpellPrepared({
          ...command,
          prepared: !spell.prepared,
        });
        this.acceptCharacterSnapshot(snapshot, `${spell.prepared ? "Despreparar" : "Preparar"} conjuro: ${spell.name}`);
      } else if (action === "cast") {
        const plan = spellCastPlan(character,spell,card);
        const slot = card.querySelector<HTMLSelectElement>('[data-cast-slot-level]');
        if (slot?.selectedOptions[0]) slot.selectedOptions[0].dataset.spellDamage = plan.damage;
        if (plan.ritualWithoutResource) {
          const key = card.dataset.combatExecutionKey;
          const before = key ? [...(this.combatExecutions.get(key) ?? [])] : [];
          const beforeDamage = key ? this.combatExecutionDamage.get(key) ?? null : null;
          this.armCombatExecutionCard(card);
          if (key) this.recordCombatAction(`Lanzar ritual: ${spell.name}`, key, before, beforeDamage);
          this.message = {kind:'success',text:`${spell.name} lanzado como ritual, sin gastar espacio.`};
          this.render(); return;
        }
        const snapshot = await this.application.castCharacterSpell({
          ...command,
          ...plan.options,
        });
        this.acceptCharacterSnapshot(snapshot, `Lanzar conjuro: ${spell.name}`);
        this.armCombatExecutionCard(card);
      } else {
        throw new Error(`Acción de conjuro desconocida: ${action}`);
      }
      await this.refreshStorageUsage();
      this.message = { kind: "success", text: action === "cast" ? spell.casting?.kind === "innate" ? "Lanzamiento innato registrado." : "Lanzamiento registrado." : "Conjuro actualizado." };
      this.render();
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
      this.render();
    }
  }

  private updateSpellCastPreview(select: HTMLSelectElement): void {
    const card = select.closest<HTMLElement>("[data-spell-card]");
    const option = select.selectedOptions[0];
    if (!card || !option) return;
    const damage = option.dataset.spellDamage ?? "";
    const castAvailable = option.dataset.castAvailable !== "false";
    if (card.classList.contains("spell-play-card")) {
      card.classList.toggle("spell-disabled", !castAvailable);
    }
    card.querySelectorAll<HTMLButtonElement>("[data-spell-cast-control]").forEach((button) => {
      button.disabled = !castAvailable;
    });
    const executionKey = card.dataset.combatExecutionKey;
    const pending = executionKey ? this.combatExecutions.get(executionKey) : undefined;
    const displayedDamage = executionKey && pending?.has("damage")
      ? this.combatExecutionDamage.get(executionKey) ?? damage
      : damage;
    card.querySelectorAll<HTMLButtonElement>("[data-combat-roll]").forEach((button) => {
      const kind = button.dataset.combatRoll;
      button.disabled = !executionKey ||
        (kind !== "attack" && kind !== "damage") ||
        !pending?.has(kind);
    });
    const damageReadout = card.querySelector<HTMLElement>("[data-spell-damage-readout]");
    const damageButton = card.querySelector<HTMLButtonElement>("[data-spell-damage-button]");
    if (damageReadout) damageReadout.textContent = displayedDamage || "—";
    if (damageButton) {
      damageButton.dataset.rollExpression = displayedDamage;
      damageButton.disabled = displayedDamage.length === 0 || !executionKey || !pending?.has("damage");
    }
  }

  private async saveSpellSlots(button: HTMLButtonElement): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const row = button.closest<HTMLElement>("[data-spell-slot-level]");
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    if (!row || !character) return;
    try {
      const read = (field: string) => Number(row.querySelector<HTMLInputElement>(`[data-slot-field="${field}"]`)?.value);
      this.acceptCharacterSnapshot(await this.application.setSpellSlots({
        characterId: character.id,
        level: Number(row.dataset.spellSlotLevel),
        maximum: read("maximum"),
        used: read("used"),
        expectedCharacterRevision: character.revision,
        expectedCampaignChecksum: this.snapshot.checksum,
      }), `Actualizar espacios de conjuro nivel ${row.dataset.spellSlotLevel}`);
      this.message = { kind: "success", text: "Espacios de conjuro actualizados." };
      this.render();
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
      this.render();
    }
  }

  private async saveSpellcastingSettings(): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    if (!character) return;
    try {
      const ability = this.root.querySelector<HTMLSelectElement>("#spellcasting-ability")?.value ?? "intelligence";
      const selectedLevel = this.root.querySelector<HTMLSelectElement>("#spell-visible-level")?.value ?? "";
      this.acceptCharacterSnapshot(await this.application.setSpellcastingSettings({
        characterId: character.id,
        settings: {
          ability,
          selectedLevel: selectedLevel || null,
          showUpcast: this.root.querySelector<HTMLInputElement>("#spell-show-upcast")?.checked ?? false,
          attackBonus: Number(this.root.querySelector<HTMLInputElement>("#spell-attack-bonus")?.value),
          saveDcBonus: Number(this.root.querySelector<HTMLInputElement>("#spell-save-bonus")?.value),
        },
        expectedCharacterRevision: character.revision,
        expectedCampaignChecksum: this.snapshot.checksum,
      }), "Actualizar configuración de conjuros");
      this.message = { kind: "success", text: "Configuración de conjuros guardada." };
      this.render();
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
      this.render();
    }
  }

  private contentField<T extends HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
    card: HTMLElement,
    selector: string,
  ): T {
    const field = card.querySelector<T>(selector);
    if (!field) throw new Error(`Falta un campo de contenido: ${selector}`);
    return field;
  }

  private contentCommand(character: CharacterV2): {
    characterId: string;
    expectedCharacterRevision: number;
    expectedCampaignChecksum: string;
  } {
    if (!this.snapshot) throw new Error("No hay campaña cargada.");
    return {
      characterId: character.id,
      expectedCharacterRevision: character.revision,
      expectedCampaignChecksum: this.snapshot.checksum,
    };
  }

  private finishContent(snapshot: CampaignSnapshot, text: string): void {
    this.acceptCharacterSnapshot(snapshot, text.replace(/\.$/, ""));
    this.message = { kind: "success", text };
    void this.refreshStorageUsage();
    this.render();
  }

  private contentFailure(error: unknown): void {
    this.message = { kind: "error", text: formatError(error) };
    this.render();
  }

  private async toggleActiveEffect(select: HTMLSelectElement): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    if (!character) return;
    const active = select.value === "on";
    const kind = select.dataset.effectToggle;
    try {
      if (kind === "spell") {
        const card = select.closest<HTMLElement>("[data-spell-card]");
        const spell = character.spellcasting.spells.find((entry) => entry.id === card?.dataset.spellId);
        if (!spell) return;
        this.finishContent(await this.application.upsertCharacterSpell({
          ...this.contentCommand(character), spellId: spell.id,
          spell: { ...spell, effect: { ...spell.effect, active } },
        }), "Efecto del conjuro actualizado.");
        return;
      }
      if (kind === "inventory") {
        const card = select.closest<HTMLElement>("[data-inventory-card]");
        const item = character.inventory.find((entry) => entry.id === card?.dataset.inventoryId);
        if (!item) return;
        if (active && (!item.equipped || (item.requiresAttunement && !item.attuned))) {
          throw new Error("El objeto debe estar equipado y, cuando corresponda, sintonizado para activar su efecto.");
        }
        this.finishContent(await this.application.upsertInventoryItem({
          ...this.contentCommand(character), itemId: item.id,
          item: { ...item, effect: { ...item.effect, active } },
        }), "Efecto del objeto actualizado.");
        return;
      }
      if (kind === "trait") {
        const card = select.closest<HTMLElement>("[data-trait-card]");
        const groupId = card?.dataset.groupId;
        const trait = character.traits.find((group) => group.id === groupId)?.traits.find((entry) => entry.id === card?.dataset.traitId);
        if (!groupId || !trait) return;
        this.finishContent(await this.application.upsertTrait({
          ...this.contentCommand(character), groupId, traitId: trait.id,
          trait: { ...trait, effect: { ...trait.effect, active } },
        }), "Efecto del rasgo actualizado.");
      }
    } catch (error) {
      this.contentFailure(error);
    }
  }

  private async saveTraitGroup(button: HTMLButtonElement): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const container = button.closest<HTMLElement>("[data-trait-group]");
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    if (!container || !character) return;
    try {
      const existing = character.traits.find((group) => group.id === container.dataset.groupId);
      const title = this.contentField<HTMLInputElement>(container, '[data-group-field="title"]').value;
      const order = Number(this.contentField<HTMLInputElement>(container, '[data-group-field="order"]').value);
      const collapsed = this.contentField<HTMLInputElement>(container, '[data-group-field="collapsed"]').checked;
      const snapshot = await this.application.upsertTraitGroup({
        ...this.contentCommand(character),
        ...(existing ? { groupId: existing.id } : {}),
        group: { title, order, collapsed },
      });
      this.finishContent(snapshot, "Grupo de rasgos guardado.");
    } catch (error) { this.contentFailure(error); }
  }

  private async deleteTraitGroup(button: HTMLButtonElement): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const container = button.closest<HTMLElement>("[data-trait-group]");
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    const groupId = container?.dataset.groupId;
    if (!character || !groupId) return;
    try {
      this.finishContent(await this.application.removeTraitGroup({ ...this.contentCommand(character), groupId }), "Grupo de rasgos eliminado.");
    } catch (error) { this.contentFailure(error); }
  }

  private async saveTrait(button: HTMLButtonElement): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const card = button.closest<HTMLElement>("[data-trait-card]");
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    const groupId = card?.dataset.groupId;
    if (!card || !character || !groupId) return;
    try {
      const group = character.traits.find((entry) => entry.id === groupId);
      const existing = group?.traits.find((trait) => trait.id === card.dataset.traitId);
      const input = (name: string) => this.contentField<HTMLInputElement>(card, `[data-trait-field="${name}"]`);
      const select = (name: string) => this.contentField<HTMLSelectElement>(card, `[data-trait-field="${name}"]`);
      const hasAdjustment = input("hasAdjustment").checked;
      const trait: CharacterTraitDraft = {
        order: Number(input("order").value),
        name: input("name").value,
        description: this.contentField<HTMLTextAreaElement>(card, '[data-trait-field="description"]').value,
        collapsed: input("collapsed").checked,
        uses: {
          maximum: Number(input("maximum").value),
          used: Number(input("used").value),
          reset: select("reset").value as CharacterTraitDraft["uses"]["reset"],
        },
        adjustment: hasAdjustment ? {
          category: input("adjustmentCategory").value,
          subcategory: input("adjustmentSubcategory").value,
          ability: input("adjustmentAbility").value,
          value: Number(input("adjustmentValue").value),
          advantage: input("advantage").checked,
          disadvantage: input("disadvantage").checked,
          applyToDerived: input("applyToDerived").checked,
        } : null,
        effect: {
          description: input("effectDescription").value,
          active: select("effectActive").value === "on",
        },
      };
      const snapshot = await this.application.upsertTrait({
        ...this.contentCommand(character), groupId,
        ...(existing ? { traitId: existing.id } : {}), trait,
      });
      this.finishContent(snapshot, "Rasgo guardado.");
    } catch (error) { this.contentFailure(error); }
  }

  private async deleteTrait(button: HTMLButtonElement): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const card = button.closest<HTMLElement>("[data-trait-card]");
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    const groupId = card?.dataset.groupId;
    const traitId = card?.dataset.traitId;
    if (!character || !groupId || !traitId) return;
    try {
      this.finishContent(await this.application.removeTrait({ ...this.contentCommand(character), groupId, traitId }), "Rasgo eliminado.");
    } catch (error) { this.contentFailure(error); }
  }

  private async changeTraitUse(button: HTMLButtonElement): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const card = button.closest<HTMLElement>("[data-trait-card]");
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    const groupId = card?.dataset.groupId;
    const traitId = card?.dataset.traitId;
    const trait = character?.traits.find((group) => group.id === groupId)?.traits.find((entry) => entry.id === traitId);
    if (!character || !groupId || !traitId || !trait) return;
    try {
      const used = Math.max(0, Math.min(trait.uses.maximum, trait.uses.used + Number(button.dataset.traitUse)));
      this.finishContent(await this.application.setTraitUsed({ ...this.contentCommand(character), groupId, traitId, used }), "Usos del rasgo actualizados.");
    } catch (error) { this.contentFailure(error); }
  }

  private async saveNoteGroup(button: HTMLButtonElement): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const container = button.closest<HTMLElement>("[data-note-group]");
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    if (!container || !character) return;
    try {
      const existing = character.notes.find((group) => group.id === container.dataset.groupId);
      const snapshot = await this.application.upsertNoteGroup({
        ...this.contentCommand(character), ...(existing ? { groupId: existing.id } : {}),
        group: {
          title: this.contentField<HTMLInputElement>(container, '[data-group-field="title"]').value,
          order: Number(this.contentField<HTMLInputElement>(container, '[data-group-field="order"]').value),
          collapsed: this.contentField<HTMLInputElement>(container, '[data-group-field="collapsed"]').checked,
        },
      });
      this.finishContent(snapshot, "Grupo de notas guardado.");
    } catch (error) { this.contentFailure(error); }
  }

  private async deleteNoteGroup(button: HTMLButtonElement): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const container = button.closest<HTMLElement>("[data-note-group]");
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    const groupId = container?.dataset.groupId;
    if (!character || !groupId) return;
    try { this.finishContent(await this.application.removeNoteGroup({ ...this.contentCommand(character), groupId }), "Grupo de notas eliminado."); }
    catch (error) { this.contentFailure(error); }
  }

  private async saveNote(button: HTMLButtonElement): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const card = button.closest<HTMLElement>("[data-note-card]");
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    const groupId = card?.dataset.groupId;
    if (!card || !character || !groupId) return;
    try {
      const existing = character.notes.find((group) => group.id === groupId)?.notes.find((note) => note.id === card.dataset.noteId);
      const input = (name: string) => this.contentField<HTMLInputElement>(card, `[data-note-field="${name}"]`);
      const note: CharacterNoteDraft = {
        order: Number(input("order").value), title: input("title").value,
        content: this.contentField<HTMLTextAreaElement>(card, '[data-note-field="content"]').value,
        tags: input("tags").value.split(",").map((tag) => tag.trim()).filter(Boolean),
      };
      const snapshot = await this.application.upsertNote({ ...this.contentCommand(character), groupId, ...(existing ? { noteId: existing.id } : {}), note });
      this.finishContent(snapshot, "Nota guardada.");
    } catch (error) { this.contentFailure(error); }
  }

  private async deleteNote(button: HTMLButtonElement): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const card = button.closest<HTMLElement>("[data-note-card]");
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    const groupId = card?.dataset.groupId;
    const noteId = card?.dataset.noteId;
    if (!character || !groupId || !noteId) return;
    try { this.finishContent(await this.application.removeNote({ ...this.contentCommand(character), groupId, noteId }), "Nota eliminada."); }
    catch (error) { this.contentFailure(error); }
  }

  private async saveExtra(button: HTMLButtonElement): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const card = button.closest<HTMLElement>("[data-extra-card]");
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    if (!card || !character) return;
    try {
      const existing = character.extras.find((extra) => extra.id === card.dataset.extraId);
      const input = (name: string) => this.contentField<HTMLInputElement>(card, `[data-extra-field="${name}"]`);
      const statBlock = JSON.parse(this.contentField<HTMLTextAreaElement>(card, '[data-extra-field="statBlock"]').value) as unknown;
      if (statBlock === null || Array.isArray(statBlock) || typeof statBlock !== "object") throw new Error("El stat block debe ser un objeto JSON.");
      const extra: CharacterExtraDraft = {
        order: Number(input("order").value), name: input("name").value,
        hitPoints: { current: Number(input("current").value), maximum: Number(input("maximum").value), temporary: Number(input("temporary").value) },
        conditions: existing?.conditions ?? [], statBlock: statBlock as CharacterExtraDraft["statBlock"],
      };
      const snapshot = await this.application.upsertExtra({ ...this.contentCommand(character), ...(existing ? { extraId: existing.id } : {}), extra });
      this.finishContent(snapshot, "Extra guardado.");
    } catch (error) { this.contentFailure(error); }
  }

  private loadExtraFromCatalog(button: HTMLButtonElement): void {
    try {
      const card = button.closest<HTMLElement>("[data-extra-card]");
      if (!card) return;
      const input = (name: string) => this.contentField<HTMLInputElement>(card, `[data-extra-field="${name}"]`);
      const monster = this.findMonster(input("name").value);
      if (!monster) throw new Error(`No se encontró “${input("name").value}” en el bestiario.`);
      input("maximum").value = String(monster.hitPoints);
      input("current").value = input("maximum").value;
      this.contentField<HTMLTextAreaElement>(card, '[data-extra-field="statBlock"]').value = JSON.stringify(monster, null, 2);
    } catch (error) {
      this.contentFailure(error);
    }
  }

  private async deleteExtra(button: HTMLButtonElement): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const card = button.closest<HTMLElement>("[data-extra-card]");
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    const extraId = card?.dataset.extraId;
    if (!character || !extraId) return;
    try { this.finishContent(await this.application.removeExtra({ ...this.contentCommand(character), extraId }), "Extra eliminado."); }
    catch (error) { this.contentFailure(error); }
  }

  private async applyExtraHp(button: HTMLButtonElement): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const card = button.closest<HTMLElement>("[data-extra-card]");
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    const extraId = card?.dataset.extraId;
    const kind = button.dataset.extraHp;
    if (!character || !extraId || (kind !== "damage" && kind !== "heal" && kind !== "temporary")) return;
    try {
      const amount = Number(this.contentField<HTMLInputElement>(card!, "[data-extra-amount]").value);
      this.finishContent(await this.application.applyExtraHitPoints({ ...this.contentCommand(character), extraId, action: { kind, amount } }), "Puntos de golpe del extra actualizados.");
    } catch (error) { this.contentFailure(error); }
  }

  private async addExtraCondition(button: HTMLButtonElement): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const card = button.closest<HTMLElement>("[data-extra-card]");
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    const extraId = card?.dataset.extraId;
    const select = card?.querySelector<HTMLSelectElement>("[data-extra-condition-select]");
    const option = select?.selectedOptions[0];
    if (!character || !extraId || !select || !option) return;
    try {
      this.finishContent(await this.application.addExtraCondition({
        ...this.contentCommand(character), extraId,
        key: select.value, label: option.textContent || select.value, level: null,
      }), "Condición agregada al extra.");
    } catch (error) { this.contentFailure(error); }
  }

  private async removeExtraCondition(button: HTMLButtonElement): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const card = button.closest<HTMLElement>("[data-extra-card]");
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    const extraId = card?.dataset.extraId;
    const conditionId = button.dataset.removeExtraCondition;
    if (!character || !extraId || !conditionId) return;
    try {
      this.finishContent(await this.application.removeExtraCondition({
        ...this.contentCommand(character), extraId, conditionId,
      }), "Condición quitada del extra.");
    } catch (error) { this.contentFailure(error); }
  }

  private inventoryCardField<T extends HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
    card: HTMLElement,
    field: string,
  ): T {
    const element = card.querySelector<T>(`[data-inventory-field="${field}"]`);
    if (!element) throw new Error(`Falta el campo de inventario ${field}.`);
    return element;
  }

  private inventoryNumber(card: HTMLElement, field: string): number {
    const value = Number(this.inventoryCardField<HTMLInputElement>(card, field).value);
    if (!Number.isFinite(value)) {
      throw new Error(`${field}: se requiere un número válido.`);
    }
    return value;
  }

  private inventoryOptionalInteger(card: HTMLElement, field: string): number | null {
    const raw = this.inventoryCardField<HTMLInputElement>(card, field).value.trim();
    if (raw === "") return null;
    const value = Number(raw);
    if (!Number.isInteger(value)) throw new Error(`${field}: se requiere un entero.`);
    return value;
  }

  private loadInventoryCardFromCatalog(button: HTMLButtonElement): void {
    try {
      const card = button.closest<HTMLElement>("[data-inventory-card]");
      if (!card) return;
      const name = this.inventoryCardField<HTMLInputElement>(card, "name").value;
      const definition = this.findEquipment(name);
      if (!definition) throw new Error(`No se encontró “${name}” en el catálogo de equipo.`);
      const value = (field: string, next: string | number | null) => {
        this.inventoryCardField<HTMLInputElement | HTMLTextAreaElement>(card, field).value = next === null ? "" : String(next);
      };
      const checked = (field: string, next: boolean) => {
        this.inventoryCardField<HTMLInputElement>(card, field).checked = next;
      };
      value("name", definition.name);
      value("category", definition.category);
      value("quantity", definition.quantity);
      value("unitWeight", definition.unitWeight);
      value("costQuantity", definition.cost.quantity);
      value("costUnit", definition.cost.unit);
      value("properties", definition.properties.join(", "));
      value("description", definition.description);
      replaceInventoryStructuredEditors(card, definition.bonuses, definition.features);
      checked("requiresAttunement", definition.requiresAttunement);
      checked("usable", definition.usable);
      checked("consumable", definition.consumable);
      checked("hasCharges", definition.charges !== null);
      value("currentCharges", definition.charges?.current ?? 0);
      value("maximumCharges", definition.charges?.maximum ?? 0);
      value("chargeReset", definition.charges?.reset ?? "long-rest");
      checked("hasArmor", definition.armor !== null);
      value("armorBase", definition.armor?.base ?? 10);
      value("armorCategory", definition.armor?.armorCategory ?? "");
      checked("armorDexterityBonus", definition.armor?.dexterityBonus ?? false);
      value("maximumDexterityBonus", definition.armor?.maximumDexterityBonus ?? null);
      value("strengthRequirement", definition.armor?.strengthRequirement ?? null);
      checked("stealthDisadvantage", definition.armor?.stealthDisadvantage ?? false);
      checked("hasWeapon", definition.weapon !== null);
      value("weaponCategory", definition.weapon?.category ?? "");
      value("weaponRange", definition.weapon?.range ?? "");
      value("normalRange", definition.weapon?.normalRange ?? null);
      value("longRange", definition.weapon?.longRange ?? null);
      value("damageExpression", definition.weapon?.damageExpression ?? "");
      value("versatileDamageExpression", definition.weapon?.versatileDamageExpression ?? "");
      value("damageType", definition.weapon?.damageType ?? "");
      value("weaponAttackBonus", definition.weapon?.attackBonus ?? 0);
      value("weaponDamageBonus", definition.weapon?.damageBonus ?? 0);
      const details = card.querySelector<HTMLDetailsElement>("details");
      if (details && (definition.weapon || definition.armor || definition.charges)) details.open = true;
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
      this.render();
    }
  }

  private async saveInventoryItem(button: HTMLButtonElement): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const card = button.closest<HTMLElement>("[data-inventory-card]");
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    if (!card || !character) return;
    try {
      const existing = character.inventory.find((item) => item.id === card.dataset.inventoryId);
      const checkbox = (field: string) =>
        this.inventoryCardField<HTMLInputElement>(card, field).checked;
      const integer = (field: string) => {
        const value = this.inventoryNumber(card, field);
        if (!Number.isInteger(value)) throw new Error(`${field}: se requiere un entero.`);
        return value;
      };
      const hasCharges = checkbox("hasCharges");
      const hasArmor = checkbox("hasArmor");
      const hasWeapon = checkbox("hasWeapon");
      if (existing && !itemIsIdentified(existing) && !this.runtime.canManageCharacters) throw new Error("Sólo el GM puede editar un objeto sin identificar.");
      const identification = this.runtime.canManageCharacters ? { identified: checkbox("identified"), name: this.inventoryCardField<HTMLInputElement>(card,"unidentifiedName").value, appearance: this.inventoryCardField<HTMLInputElement>(card,"unidentifiedAppearance").value } : existing?.identification;
      const draft: CharacterInventoryItemDraft = {
        ...(existing?.rules ? { rules: existing.rules } : {}),
        ...(identification ? { identification } : {}),
        order: integer("order"),
        group: this.inventoryCardField<HTMLInputElement>(card, "group").value,
        name: this.inventoryCardField<HTMLInputElement>(card, "name").value,
        quantity: integer("quantity"),
        unitWeight: this.inventoryNumber(card, "unitWeight"),
        cost: {
          quantity: this.inventoryNumber(card, "costQuantity"),
          unit: this.inventoryCardField<HTMLInputElement>(card, "costUnit").value,
        },
        category: this.inventoryCardField<HTMLInputElement>(card, "category").value,
        description: this.inventoryCardField<HTMLTextAreaElement>(card, "description").value,
        properties: this.inventoryCardField<HTMLInputElement>(card, "properties").value
          .split(",").map((value) => value.trim()).filter(Boolean),
        equipped: identification?.identified === false ? false : existing?.equipped ?? false,
        attuned: identification?.identified === false ? false : existing?.attuned ?? false,
        requiresAttunement: checkbox("requiresAttunement"),
        usable: checkbox("usable"),
        consumable: checkbox("consumable"),
        charges: hasCharges ? {
          current: integer("currentCharges"),
          maximum: integer("maximumCharges"),
          reset: this.inventoryCardField<HTMLInputElement>(card, "chargeReset").value,
        } : null,
        armor: hasArmor ? {
          base: integer("armorBase"),
          dexterityBonus: checkbox("armorDexterityBonus"),
          maximumDexterityBonus: this.inventoryOptionalInteger(card, "maximumDexterityBonus"),
          armorCategory: this.inventoryCardField<HTMLInputElement>(card, "armorCategory").value,
          stealthDisadvantage: checkbox("stealthDisadvantage"),
          strengthRequirement: this.inventoryOptionalInteger(card, "strengthRequirement"),
        } : null,
        weapon: hasWeapon ? {
          category: this.inventoryCardField<HTMLInputElement>(card, "weaponCategory").value,
          range: this.inventoryCardField<HTMLInputElement>(card, "weaponRange").value,
          normalRange: this.inventoryOptionalInteger(card, "normalRange"),
          longRange: this.inventoryOptionalInteger(card, "longRange"),
          damageExpression: this.inventoryCardField<HTMLInputElement>(card, "damageExpression").value,
          versatileDamageExpression: this.inventoryCardField<HTMLInputElement>(card, "versatileDamageExpression").value,
          damageType: this.inventoryCardField<HTMLInputElement>(card, "damageType").value,
          attackBonus: integer("weaponAttackBonus"),
          damageBonus: integer("weaponDamageBonus"),
        } : null,
        bonuses: readTopLevelInventoryBonuses(card),
        features: await readInventoryFeatures(card),
        effect: {
          description: this.inventoryCardField<HTMLInputElement>(card, "effectDescription").value,
          active: this.inventoryCardField<HTMLSelectElement>(card, "effectActive").value === "on",
        },
        catalog: existing?.catalog ?? null,
      };
      this.acceptCharacterSnapshot(await this.application.upsertInventoryItem({
        characterId: character.id,
        ...(existing ? { itemId: existing.id } : {}),
        expectedCharacterRevision: character.revision,
        expectedCampaignChecksum: this.snapshot.checksum,
        item: draft,
      }), `Guardar objeto: ${draft.name}`);
      if (!this.findEquipment(draft.name) && this.runtime.saveCustomEquipment) {
        const { order: _order, group: _group, ...definition } = draft;
        const catalogDefinition: EquipmentCatalogDraft = { ...definition, rarity: "none" };
        await this.runtime.saveCustomEquipment(catalogDefinition);
        this.customEquipment = [
          ...this.customEquipment.filter((item) => item.name.toLocaleLowerCase() !== draft.name.toLocaleLowerCase()),
          catalogDefinition,
        ];
      }
      await this.refreshStorageUsage();
      this.message = { kind: "success", text: "Objeto guardado correctamente." };
      this.render();
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
      this.render();
    }
  }

  private async addCatalogInventoryItem(name: string, quantity = 1): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    if (!character) return;
    try {
      if (!name) throw new Error("Ingresá el nombre del objeto.");
      if (!Number.isSafeInteger(quantity) || quantity <= 0) {
        throw new Error("La cantidad debe ser un entero positivo.");
      }
      const definition = this.findEquipment(name);
      if (!definition) throw new Error("El objeto seleccionado ya no está disponible en el catálogo.");
      const existingStack = character.inventory.find((item) =>
        !item.equipped && normalizedSearchText(item.name) === normalizedSearchText(name));
      this.acceptCharacterSnapshot(await this.application.upsertInventoryItem({
        characterId: character.id,
        ...(existingStack ? { itemId: existingStack.id } : {}),
        expectedCharacterRevision: character.revision,
        expectedCampaignChecksum: this.snapshot.checksum,
        item: existingStack ? {
          ...existingStack,
          quantity: existingStack.quantity + quantity,
        } : {
          ...definition,
          name,
          quantity,
          order: character.inventory.length,
          group: "backpack",
        },
      }), `Agregar objeto: ${name} ×${quantity}`);
      await this.refreshStorageUsage();
      this.message = { kind: "success", text: `${name} agregado al inventario.` };
      this.render();
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
      this.render();
    }
  }

  private async adjustInventoryQuantity(button: HTMLButtonElement): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const card = button.closest<HTMLElement>("[data-inventory-card]");
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    const item = character?.inventory.find((entry) => entry.id === card?.dataset.inventoryId);
    const delta = Number(button.dataset.inventoryQuantity);
    if (!character || !item || (delta !== -1 && delta !== 1)) return;
    try {
      this.acceptCharacterSnapshot(await this.application.adjustInventoryItemQuantity({
        characterId: character.id,
        itemId: item.id,
        delta,
        expectedCharacterRevision: character.revision,
        expectedCampaignChecksum: this.snapshot.checksum,
      }), `${delta > 0 ? "Agregar" : "Quitar"} unidad: ${item.name}`);
      await this.refreshStorageUsage();
      this.message = { kind: "success", text: "Cantidad actualizada." };
      this.render();
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
      this.render();
    }
  }

  private async setInventoryQuantity(input: HTMLInputElement): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const card = input.closest<HTMLElement>("[data-inventory-card]");
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    const item = character?.inventory.find((entry) => entry.id === card?.dataset.inventoryId);
    const quantity = Number(input.value);
    if (!character || !item || quantity === item.quantity) return;
    if (!Number.isSafeInteger(quantity) || quantity < 1 || (item.equipped && quantity !== 1)) {
      this.message = { kind: "error", text: item.equipped ? "Un objeto equipado debe tener cantidad 1." : "La cantidad debe ser un entero mayor que cero." };
      this.render();
      return;
    }
    try {
      this.acceptCharacterSnapshot(await this.application.upsertInventoryItem({
        characterId: character.id,
        itemId: item.id,
        expectedCharacterRevision: character.revision,
        expectedCampaignChecksum: this.snapshot.checksum,
        item: { ...item, quantity },
      }), `Cambiar cantidad de ${item.name}: ${item.quantity} → ${quantity}`);
      await this.refreshStorageUsage();
      this.message = { kind: "success", text: "Cantidad actualizada." };
      this.render();
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
      this.render();
    }
  }

  private async transferInventoryItemFromCard(button: HTMLButtonElement): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const card = button.closest<HTMLElement>("[data-inventory-card]");
    const source = this.snapshot.campaign.characters[this.selectedCharacterId];
    const item = source?.inventory.find((entry) => entry.id === card?.dataset.inventoryId);
    const targetId = card?.querySelector<HTMLSelectElement>("[data-item-transfer-target]")?.value;
    const quantity = Number(card?.querySelector<HTMLInputElement>("[data-item-transfer-quantity]")?.value);
    const target = targetId ? this.snapshot.campaign.characters[targetId] : undefined;
    if (!source || !item) return;
    try {
      if (!target) throw new Error("Seleccioná el personaje de destino.");
      if (!Number.isSafeInteger(quantity) || quantity <= 0 || quantity > item.quantity) {
        throw new Error(`La cantidad debe estar entre 1 y ${item.quantity}.`);
      }
      const snapshot = await this.application.transferInventoryItem({
        sourceCharacterId: source.id,
        targetCharacterId: target.id,
        itemId: item.id,
        quantity,
        expectedSourceRevision: source.revision,
        expectedTargetRevision: target.revision,
        expectedCampaignChecksum: this.snapshot.checksum,
      });
      this.acceptCharacterSnapshot(snapshot, `Transferir ${item.name} ×${quantity} a ${target.name}`, [target.id]);
      this.appendActionLog(`Recibir ${item.name} ×${quantity} de ${source.name}`, "action", target.id);
      await this.refreshStorageUsage();
      this.message = { kind: "success", text: `${item.name} transferido a ${target.name}.` };
      this.render();
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
      await this.reload();
    }
  }

  private currencyBatchTotalInCopper(amounts: Record<CurrencyDenomination, number>): number {
    if (!CURRENCY_DENOMINATIONS.every((denomination) => Number.isSafeInteger(amounts[denomination.key]) && amounts[denomination.key] >= 0)) return Number.NaN;
    return CURRENCY_DENOMINATIONS.reduce(
      (total, denomination) => total + amounts[denomination.key] * denomination.copperValue,
      0,
    );
  }

  private currencyBatchLabel(amounts: Record<CurrencyDenomination, number>): string {
    return CURRENCY_DENOMINATIONS
      .filter((denomination) => amounts[denomination.key] > 0)
      .map((denomination) => `${amounts[denomination.key]} ${denomination.abbreviation}`)
      .join(" · ");
  }

  private async transferCurrencyBatch(
    targetId: string,
    amounts: Record<CurrencyDenomination, number>,
  ): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const source = this.snapshot.campaign.characters[this.selectedCharacterId];
    const target = targetId ? this.snapshot.campaign.characters[targetId] : undefined;
    if (!source) return;
    try {
      if (!target) throw new Error("Seleccioná el personaje de destino.");
      const quantity = this.currencyBatchTotalInCopper(amounts);
      if (!Number.isSafeInteger(quantity) || quantity <= 0) throw new Error("Ingresá al menos una cantidad válida.");
      const batchLabel = this.currencyBatchLabel(amounts);
      const label = `Transferir ${batchLabel} a ${target.name}`;
      const receivedLabel = `Recibir ${batchLabel} de ${source.name}`;
      const successText = `${batchLabel} transferidas a ${target.name}.`;
      const snapshot = await this.application.transferCurrency({
        sourceCharacterId: source.id,
        targetCharacterId: target.id,
        denomination: "copper",
        quantity,
        expectedSourceRevision: source.revision,
        expectedTargetRevision: target.revision,
        expectedCampaignChecksum: this.snapshot.checksum,
      });
      this.acceptCharacterSnapshot(snapshot, label, [target.id]);
      this.appendActionLog(receivedLabel, "action", target.id);
      await this.refreshStorageUsage();
      this.message = { kind: "success", text: successText };
      this.render();
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
      await this.reload();
    }
  }

  private async handleInventoryAction(button: HTMLButtonElement): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const card = button.closest<HTMLElement>("[data-inventory-card]");
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    const item = character?.inventory.find((entry) => entry.id === card?.dataset.inventoryId);
    const action = button.dataset.inventoryAction;
    if (!character || !item || !action) return;
    const command = {
      characterId: character.id,
      itemId: item.id,
      expectedCharacterRevision: character.revision,
      expectedCampaignChecksum: this.snapshot.checksum,
    };
    try {
      if (action === "delete") {
        this.acceptCharacterSnapshot(await this.application.removeInventoryItem(command), `Eliminar objeto: ${item.name}`);
      } else if (action === "equip") {
        this.acceptCharacterSnapshot(await this.application.setInventoryItemEquipped({
          ...command,
          value: !item.equipped,
        }), `${item.equipped ? "Quitar" : "Equipar"} objeto: ${item.name}`);
      } else if (action === "attune") {
        this.acceptCharacterSnapshot(await this.application.setInventoryItemAttuned({
          ...command,
          value: !item.attuned,
        }), `${item.attuned ? "Desintonizar" : "Sintonizar"} objeto: ${item.name}`);
      } else if (action === "use") {
        this.acceptCharacterSnapshot(await this.application.useInventoryItem(command), `Usar objeto: ${item.name}`);
      } else {
        throw new Error(`Acción de inventario desconocida: ${action}`);
      }
      await this.refreshStorageUsage();
      this.message = { kind: "success", text: "Inventario actualizado." };
      this.render();
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
      this.render();
    }
  }

  private async handleInventoryFeatureAction(button: HTMLButtonElement): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const card = button.closest<HTMLElement>("[data-inventory-card]");
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    const item = character?.inventory.find((entry) => entry.id === card?.dataset.inventoryId);
    const feature = item?.features.find((entry) => entry.id === button.dataset.featureId);
    const action = button.dataset.inventoryFeatureAction;
    if (!character || !item || !feature || !action) return;
    const command = {
      characterId: character.id,
      itemId: item.id,
      featureId: feature.id,
      expectedCharacterRevision: character.revision,
      expectedCampaignChecksum: this.snapshot.checksum,
    };
    try {
      const spells = character.spellcasting.spells.filter((s) => s.casting?.kind === "item" && s.casting.source === `inventory:${item.id}:${feature.id}`);
      if (action !== "deactivate" && spells.length > 1) throw new Error("Elegí el conjuro que quieras lanzar desde la pestaña Conjuros.");
      const snapshot = action === "deactivate"
        ? await this.application.setInventoryFeatureActive({ ...command, value: false })
        : spells.length === 1
          ? await this.application.castCharacterSpell({ ...command, spellId: spells[0]!.id, slotLevel: spells[0]!.casting!.level })
          : await this.application.useInventoryFeature({ ...command, ...(inventorySlotRecovery(item, feature.id) === null ? {} : { recoveredSpellSlotLevel: Number(button.closest<HTMLElement>(".inventory-feature-capability")?.querySelector<HTMLSelectElement>("[data-equipment-recover-slot]")?.value) }) });
      this.acceptCharacterSnapshot(snapshot, `${action === "deactivate" ? "Desactivar" : "Usar"} ${item.name}: ${feature.name}`);
      await this.refreshStorageUsage();
      this.message = { kind: "success", text: action === "deactivate" ? "Capacidad desactivada." : "Capacidad usada." };
      this.render();
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
      this.render();
    }
  }

  private async resetInventoryCharges(button: HTMLButtonElement): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    const reset = button.dataset.resetInventoryCharges;
    if (!character || !reset) return;
    try {
      this.acceptCharacterSnapshot(await this.application.resetInventoryCharges({
        characterId: character.id,
        reset,
        expectedCharacterRevision: character.revision,
        expectedCampaignChecksum: this.snapshot.checksum,
      }), `Recuperar cargas: ${reset}`);
      await this.refreshStorageUsage();
      this.message = { kind: "success", text: "Cargas recuperadas." };
      this.render();
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
      this.render();
    }
  }

  private async handleEquipmentUnpack(button: HTMLButtonElement): Promise<void> {
    const c = this.snapshot?.campaign.characters[this.selectedCharacterId ?? ""], id = button.closest<HTMLElement>("[data-inventory-id]")?.dataset.inventoryId;
    if (!c || !id || !this.snapshot) return;
    button.disabled = true;
    try {
      this.acceptCharacterSnapshot(await this.application.unpackInventoryPack({ characterId: c.id, itemId: id, catalog: this.equipmentCatalog(), expectedCharacterRevision: c.revision, expectedCampaignChecksum: this.snapshot.checksum }), "Desembalar paquete");
      this.message = { kind: "success", text: "Paquete desembalado; sus componentes están en el inventario." };
    } catch (error) { this.message = { kind: "error", text: formatError(error) }; }
    this.render();
  }

  private async handleEquipmentFood(button:HTMLButtonElement):Promise<void>{
    const c=this.snapshot?.campaign.characters[this.selectedCharacterId??""],id=button.closest<HTMLElement>("[data-inventory-id]")?.dataset.inventoryId;
    if(!c||!id||!this.snapshot)return;button.disabled=true;
    try{
      const value=button.closest<HTMLElement>(".equipment-food")?.querySelector<HTMLInputElement>("[data-food-day]")?.value;
      if(!value?.trim())throw new Error("Ingresá el día de campaña.");const day=Number(value);
      this.acceptCharacterSnapshot(await this.application.eatInventoryFood({characterId:c.id,itemId:id,day,expectedCharacterRevision:c.revision,expectedCampaignChecksum:this.snapshot.checksum}),"Comer ración");this.message={kind:"success",text:`Ración consumida y registrada para el día ${day}.`};
    }catch(error){this.message={kind:"error",text:formatError(error)};}this.render();
  }

  private async equipmentFormRoll(panel: HTMLElement, key: string, expression: string, name: string, mode: "normal" | "advantage" | "disadvantage" = "normal"): Promise<number | undefined> {
    const input = panel.querySelector<HTMLInputElement>(`[data-consumable-${key}]`);
    if (input?.value.trim()) return Number(input.value);
    const roll = await this.runtime.diceRoller.roll({ name, expressions: [expression], mode });
    if (roll.totals[0] !== undefined && input) input.value = String(roll.totals[0]);
    if (roll.totals[0] === undefined) { const status=panel.querySelector<HTMLElement>("[data-consumable-status]");if(status)status.textContent="Tirada enviada. Ingresá su resultado; todavía no se guardó ningún cambio."; }
    return roll.totals[0];
  }

  private async handleEquipmentConsumable(button: HTMLButtonElement): Promise<void> {
    const c=this.snapshot?.campaign.characters[this.selectedCharacterId??""],panel=button.closest<HTMLElement>(".equipment-consumable-use"),id=button.closest<HTMLElement>("[data-inventory-id]")?.dataset.inventoryId;
    if(!c||!panel||!id||!this.snapshot)return;
    const target=this.snapshot.campaign.characters[panel.querySelector<HTMLSelectElement>("[data-consumable-target]")?.value??""];
    const item=c.inventory.find(i=>i.id===id),rule=item&&equipmentConsumableRule(item),status=panel.querySelector<HTMLElement>("[data-consumable-status]");
    if(!target||!item||!rule){if(status)status.textContent="Elegí el objetivo del consumible.";return;}
    button.disabled=true;
    try {
      const selected=panel.querySelector<HTMLSelectElement>("[data-consumable-mode]")?.value;
      const mode=selected==="advantage"||selected==="disadvantage"?selected:"normal";
      const confirmed=panel.querySelector<HTMLInputElement>("[data-consumable-confirm]")?.checked===true;
      if(!confirmed)throw new Error("Confirmá el uso y los requisitos del objetivo antes de tirar.");
      let action:EquipmentConsumableAction;
      if(rule.rule==="potion-poison"){
        const rolled=await this.equipmentFormRoll(panel,"damage","3d6",`${item.name}: daño inicial`);if(rolled===undefined)return;
        const bonus=projectCharacterStatistics(target).savingThrows.constitution;
        const save=await this.equipmentFormRoll(panel,"save",`1d20${bonus>=0?"+":""}${bonus}`,`${target.name}: salvación contra veneno`,mode);if(save===undefined)return;
        action={kind:"potion-poison",damageRoll:rolled,saveTotal:save,ingested:confirmed};
      }else{
        const delivery=panel.querySelector<HTMLSelectElement>("[data-consumable-delivery]")?.value === "splash" ? "splash" : "throw";
        const distanceText=panel.querySelector<HTMLInputElement>("[data-consumable-distance]")?.value.trim(),distance=Number(distanceText),range=rule.rule==="acid"&&delivery==="splash"?5:20;
        if(!distanceText||!Number.isFinite(distance)||distance<0||distance>range)throw new Error(`Ingresá una distancia de 0 a ${range} pies.`);
        const attack=await this.equipmentFormRoll(panel,"attack","1d20",`${item.name}: ataque improvisado`,mode);if(attack===undefined)return;
        if(rule.rule==="acid"){
          const result=equipmentImprovisedRangedAttack(c,target,attack);
          const damage=result.hit?await this.equipmentFormRoll(panel,"damage",result.critical?"4d6":"2d6",`${item.name}: dados de daño de ácido`):undefined;
          if(result.hit&&damage===undefined)return;
          action={kind:"acid",attackRoll:attack,distanceFeet:distance,targetConfirmed:confirmed,delivery,...(damage===undefined?{}:{damageRoll:damage})};
        }else action={kind:"alchemist-fire",attackRoll:attack,distanceFeet:distance,targetConfirmed:confirmed};
      }
      this.acceptCharacterSnapshot(await this.application.useEquipmentConsumable({characterId:c.id,itemId:id,targetCharacterId:target.id,expectedTargetRevision:target.revision,action,expectedCharacterRevision:c.revision,expectedCampaignChecksum:this.snapshot.checksum}),`Usar ${item.name}`);
      this.message={kind:"success",text:`${item.name}: unidad consumida y resultado registrado en ${target.name}.`};this.render();
    }catch(error){if(status)status.textContent=formatError(error);}finally{button.disabled=false;}
  }

  private async handleEquipmentEffectAction(button:HTMLButtonElement):Promise<void>{
    const c=this.snapshot?.campaign.characters[this.selectedCharacterId??""],panel=button.closest<HTMLElement>("[data-equipment-effect-id]");
    if(!c||!panel||!this.snapshot)return;const effect=c.equipmentEffects.find(e=>e.id===panel.dataset.equipmentEffectId);if(!effect)return;
    button.disabled=true;
    try{
      let action:EquipmentEffectAction;const kind=button.dataset.equipmentEffectAction;
      const helper=kind==="extinguish"?this.snapshot.campaign.characters[panel.querySelector<HTMLSelectElement>("[data-equipment-effect-helper]")?.value??c.id]:undefined;
      if(kind==="damage"){
        const roll=await this.equipmentFormRoll(panel,"tick",effect.kind==="potion-poison"?`${effect.dice}d6`:"1d4",`${effect.sourceName}: daño del turno`);if(roll===undefined)return;
        action={kind,damageRoll:roll};
      }else if(kind==="extinguish"){
        const bonus=abilityModifier(projectAbilityScore(helper??c,"dexterity"));const roll=await this.equipmentFormRoll(panel,"extinguish",`1d20${bonus>=0?"+":""}${bonus}`,"Extinguir fuego de alquimista");if(roll===undefined)return;
        action={kind,checkTotal:roll};
      }else if(kind==="concentration"||kind==="end-turn"){
        let save:number|undefined;
        if(kind==="concentration"||effect.kind==="potion-poison"){
          const bonus=projectCharacterStatistics(c).savingThrows.constitution;
          save=await this.equipmentFormRoll(panel,kind==="concentration"?"concentration":"save",`1d20${bonus>=0?"+":""}${bonus}`,`${effect.sourceName}: salvación de Constitución`);if(save===undefined)return;
        }
        action=kind==="concentration"?{kind,saveTotal:save!}:{kind,...(save===undefined?{}:{saveTotal:save})};
      }else return;
      this.acceptCharacterSnapshot(await this.application.equipmentEffectAction({characterId:c.id,effectId:effect.id,action,...(helper?{actorCharacterId:helper.id}:{}),expectedCharacterRevision:c.revision,expectedCampaignChecksum:this.snapshot.checksum}),`${effect.sourceName}: ${kind}`);
      this.message={kind:"success",text:"Efecto y recursos actualizados."};this.render();
    }catch(error){const status=panel.querySelector<HTMLElement>("[data-consumable-status]");if(status)status.textContent=formatError(error);}finally{button.disabled=false;}
  }

  private async handleEquipmentLastCharge(button: HTMLButtonElement): Promise<void> {
    const c = this.snapshot?.campaign.characters[this.selectedCharacterId ?? ""], card = button.closest<HTMLElement>("[data-inventory-id]"), item = c?.inventory.find(i => i.id === card?.dataset.inventoryId);
    const panel = button.closest<HTMLElement>(".inventory-last-charge");
    if (!c || !item || !this.snapshot || !panel) return;
    const rule = equipmentLastChargeRule(item);
    if (!rule) return;
    button.disabled = true;
    const status = panel.querySelector<HTMLElement>("[data-equipment-last-charge-status]");
    try {
      const readRoll = async (selector: string, expression: string): Promise<number | undefined> => {
        const input = panel.querySelector<HTMLInputElement>(selector);
        if (input?.value.trim()) return Number(input.value);
        const result = await this.runtime.diceRoller.roll({ name: `Última carga: ${item.name}`, expressions: [expression], mode: "normal" });
        const total = result.totals[0];
        if (total !== undefined && input) input.value = String(total);
        return total;
      };
      const roll = rule.sides === null ? null : await readRoll("[data-equipment-last-charge-roll]", `1d${rule.sides}`);
      if (roll === undefined) {
        if (status) status.textContent = "Tirada enviada. Ingresá su resultado para continuar.";
        return;
      }
      const recoveryRoll = rule.refillOnMaximum && roll === rule.sides
        ? await readRoll("[data-equipment-last-charge-recovery]", rule.refillOnMaximum) : undefined;
      if (rule.refillOnMaximum && roll === rule.sides && recoveryRoll === undefined) {
        if (status) status.textContent = `Ingresá el resultado de ${rule.refillOnMaximum}. El d${rule.sides} ya está registrado en este formulario.`;
        return;
      }
      const replacement = rule.outcome === "replace" && (roll === null || roll <= rule.threshold)
        ? this.equipmentCatalog().find(d => d.catalog?.contentKey === rule.replacementKey) : undefined;
      const next = await this.application.resolveInventoryLastCharge({
        characterId: c.id, itemId: item.id, roll,
        ...(replacement ? { replacement: { ...replacement, order: item.order, group: item.group } } : {}),
        ...(recoveryRoll === undefined ? {} : { recoveryRoll }),
        expectedCharacterRevision: c.revision, expectedCampaignChecksum: this.snapshot.checksum,
      });
      this.acceptCharacterSnapshot(next, `Última carga: ${item.name}`);
      const remaining = next.campaign.characters[c.id]?.inventory.find(i => i.id === item.id);
      this.message = { kind: "success", text: !remaining ? `${item.name} se destruye.` : remaining.rules?.definition.id !== item.rules?.definition.id ? `El ejemplar ahora es ${remaining.name}.` : recoveryRoll !== undefined ? `${item.name}: ${remaining.charges?.current ?? 0} cargas disponibles.` : `${item.name} conserva sus propiedades y permanece sin cargas hasta recuperarlas.` };
      this.render();
    } catch (error) {
      // Keep both entered rolls in the form, including a d20 already resolved in TaleSpire.
      if (status) status.textContent = formatError(error);
    } finally {
      button.disabled = false;
    }
  }

  private async handleEquipmentFlight(button:HTMLButtonElement):Promise<void>{
    const c=this.snapshot?.campaign.characters[this.selectedCharacterId??""],card=button.closest<HTMLElement>("[data-inventory-id]"),item=c?.inventory.find(i=>i.id===card?.dataset.inventoryId),panel=button.closest<HTMLElement>(".inventory-flight");
    if(!c||!item||!this.snapshot||!panel)return;button.disabled=true;
    try{
      const kind=button.dataset.equipmentFlight;
      const action:EquipmentFlightAction=kind==="start"||kind==="altitude"?{kind,altitudeFeet:Number(panel.querySelector<HTMLInputElement>("[data-flight-altitude]")?.value)}:kind==="land"?{kind}:{kind:"elapsed",seconds:Number(panel.querySelector<HTMLInputElement>("[data-flight-time]")?.value)*Number(panel.querySelector<HTMLSelectElement>("[data-flight-time-unit]")?.value)};
      this.acceptCharacterSnapshot(await this.application.equipmentFlightAction({characterId:c.id,itemId:item.id,action,expectedCharacterRevision:c.revision,expectedCampaignChecksum:this.snapshot.checksum}),`${item.name}: vuelo`);
      this.message={kind:"success",text:"Vuelo, tiempo y reserva actualizados."};
    }catch(error){this.message={kind:"error",text:formatError(error)};}
    this.render();
  }

  private async handleEquipmentChannelUse(button:HTMLButtonElement):Promise<void>{
    const c=this.snapshot?.campaign.characters[this.selectedCharacterId??""],card=button.closest<HTMLElement>("[data-inventory-card]"),item=c?.inventory.find(i=>i.id===card?.dataset.inventoryId),panel=button.closest<HTMLElement>(".inventory-channel-use");
    if(!c||!item||!this.snapshot||!panel)return;button.disabled=true;
    try{
      const choice=equipmentChannelChoices(c).find(v=>v.key===panel.querySelector<HTMLSelectElement>("[data-equipment-channel-choice]")?.value);
      if(!choice)throw new Error("Elegí una opción disponible de Canalizar Divinidad.");
      if(!panel.querySelector<HTMLInputElement>("[data-equipment-channel-confirm]")?.checked)throw new Error("Confirmá los requisitos del poder elegido.");
      const command={characterId:c.id,operationId:await createRandomId("class"),expectedCharacterRevision:c.revision,expectedCampaignChecksum:this.snapshot.checksum};
      const next=choice.classKey==="cleric"?await this.application.clericAction({...command,action:{kind:"channel",key:choice.key,channelItemId:item.id}}):await this.application.martialAction({...command,action:{kind:"feature",key:choice.key,channelItemId:item.id,requirementsConfirmed:true,target:panel.querySelector<HTMLInputElement>("[data-equipment-channel-target]")?.value??""}});
      this.acceptCharacterSnapshot(next,`${item.name}: ${choice.name}`);this.message={kind:"success",text:`${choice.name}: uso del amuleto gastado; usos de clase conservados.`};
    }catch(error){this.message={kind:"error",text:formatError(error)};}
    this.render();
  }

  private async handleEquipmentStudy(button: HTMLButtonElement): Promise<void> {
    const character=this.snapshot?.campaign.characters[this.selectedCharacterId??""],card=button.closest<HTMLElement>("[data-inventory-id]");
    const item=character?.inventory.find(i=>i.id===card?.dataset.inventoryId);
    if(!character||!item||!this.snapshot)return;
    button.disabled=true;
    try{
      const day=Number(card?.querySelector<HTMLInputElement>("[data-study-day]")?.value),hours=Number(card?.querySelector<HTMLInputElement>("[data-study-hours]")?.value);
      const next=await this.application.studyInventoryBook({characterId:character.id,itemId:item.id,day,hours,expectedCharacterRevision:character.revision,expectedCampaignChecksum:this.snapshot.checksum});
      this.acceptCharacterSnapshot(next,`Estudiar ${item.name}`);
      const completed=next.campaign.characters[character.id]!.equipmentBenefits.length>character.equipmentBenefits.length;
      this.message={kind:"success",text:completed?"Lectura completada. Aumento de atributo y máximo permanente aplicado; magia del libro consumida.":"Sesión de estudio registrada."};
    }catch(error){this.message={kind:"error",text:formatError(error)};}
    this.render();
  }

  private async recoverEquipment(button: HTMLButtonElement): Promise<void> {
    const character = this.snapshot?.campaign.characters[this.selectedCharacterId ?? ""];
    const card = button.closest<HTMLElement>("[data-inventory-id]");
    const item = character?.inventory.find((entry) => entry.id === card?.dataset.inventoryId);
    if (!character || !item || !this.snapshot) return;
    const resource = inventoryEquipmentDefinition(item)?.resources.find((r) => r.kind !== "spell-storage");
    if (!resource || resource.recovery.kind !== "event") return;
    const recovery = resource.recovery, input = card?.querySelector<HTMLInputElement>("[data-equipment-recovery-roll]");
    button.disabled = true;
    try {
      let rolled: number | undefined;
      if (recovery.amount.kind === "roll") {
        if (input?.value.trim()) rolled = Number(input.value);
        else {
          const result = await this.runtime.diceRoller.roll({ name: `Recuperar ${item.name}`, expressions: [recovery.amount.expression], mode: "normal" });
          rolled = result.totals[0];
          if (rolled === undefined) { this.message = { kind: "success", text: "Tirada enviada. Ingresá el resultado para confirmar la recuperación; todavía no se cambiaron los usos." }; this.render(); return; }
        }
      }
      this.acceptCharacterSnapshot(await this.application.recoverInventoryItem({ characterId: character.id, itemId: item.id, event: recovery.event, conditionConfirmed:card?.querySelector<HTMLInputElement>("[data-equipment-recovery-condition]")?.checked===true, ...(rolled === undefined ? {} : { rolled }), expectedCharacterRevision: character.revision, expectedCampaignChecksum: this.snapshot.checksum }), `Recuperar usos: ${item.name}`);
      this.message = { kind: "success", text: "Recuperación aplicada según la regla del objeto." }; this.render();
    } catch (error) { this.message = { kind: "error", text: formatError(error) }; this.render(); }
    finally { button.disabled = false; }
  }

  private async handleLucentCore(button: HTMLButtonElement): Promise<void> {
    const character = this.snapshot?.campaign.characters[this.selectedCharacterId ?? ""], card = button.closest<HTMLElement>("[data-inventory-id]");
    const item = character?.inventory.find((entry) => entry.id === card?.dataset.inventoryId);
    if (!character || !item || !card || !this.snapshot) return;
    button.disabled = true;
    try {
      const kind = button.dataset.lucentCoreAction;
      let action: LucentCoreAction;
      if (kind === "configure" || kind === "wear") {
        const input = card.querySelector<HTMLInputElement>("[data-core-d20]");
        let d20 = Number(input?.value);
        if (!input?.value.trim()) {
          const roll = await this.runtime.diceRoller.roll({ name: `${item.name}: ${kind === "wear" ? "desgaste" : "reconfiguración"}`, expressions: ["1d20"], mode: "normal" });
          if (roll.totals[0] === undefined) { this.message = { kind: "success", text: "Tirada enviada. Ingresá el d20 para confirmar; todavía no se cambió el núcleo." }; this.render(); return; }
          d20 = roll.totals[0];
        }
        action = kind === "wear" ? { kind, d20 } : { kind, d20, resonance: card.querySelector<HTMLSelectElement>("[data-core-resonance]")!.value as CoreResonance };
      } else if (kind === "recover") action = { kind, longRestCompleted: card.querySelector<HTMLInputElement>("[data-core-rest]")!.checked, crystalInserted: card.querySelector<HTMLInputElement>("[data-core-crystal]")!.checked };
      else if (kind === "repair") action = { kind, longRestCompleted: card.querySelector<HTMLInputElement>("[data-core-rest]")!.checked, crystalConfirmed: card.querySelector<HTMLInputElement>("[data-core-crystal]")!.checked, materialsConfirmed: card.querySelector<HTMLInputElement>("[data-core-materials]")!.checked };
      else if (kind === "round" || kind === "minute") action = { kind: "elapsed", rounds: kind === "round" ? 1 : 10 };
      else if (kind === "end") action = { kind };
      else return;
      this.acceptCharacterSnapshot(await this.application.performLucentCoreAction({ characterId: character.id, itemId: item.id, action, expectedCharacterRevision: character.revision, expectedCampaignChecksum: this.snapshot.checksum }), `Núcleo: ${kind}`);
      this.message = { kind: "success", text: "Estado del núcleo registrado." }; this.render();
    } catch (error) { this.message = { kind: "error", text: formatError(error) }; this.render(); }
    finally { button.disabled = false; }
  }

  private async handleEquipmentHealing(button: HTMLButtonElement): Promise<void> {
    const character=this.snapshot?.campaign.characters[this.selectedCharacterId ?? ""], card=button.closest<HTMLElement>("[data-inventory-id]");
    const item=character?.inventory.find((entry)=>entry.id===card?.dataset.inventoryId), featureId=button.dataset.equipmentSelfHealing ?? button.dataset.equipmentAdministerHealing;
    if (!character || !item || !card || !featureId || !this.snapshot) return;
    const expression=inventoryHealingExpression(item,featureId);if (!expression) return;
    button.disabled=true;
    try {
      const capability = button.closest<HTMLElement>(".inventory-feature-capability");
      const input=capability?.querySelector<HTMLInputElement>("[data-equipment-healing-result]");
      const targetId = capability?.querySelector<HTMLSelectElement>("[data-equipment-healing-recipient]")?.value;
      const target = button.dataset.equipmentAdministerHealing ? this.snapshot.campaign.characters[targetId ?? ""] : null;
      if (button.dataset.equipmentAdministerHealing && !target) throw new Error("Elegí el personaje al que le administrás la poción.");
      let healing=Number(input?.value);
      if (!input?.value.trim()) {
        const roll=await this.runtime.diceRoller.roll({name:target ? `${item.name}: curar a ${target.name}` : `Beber ${item.name}`,expressions:[expression],mode:"normal"});
        if (roll.totals[0] === undefined) { this.message={kind:"success",text:"Tirada enviada. Ingresá el resultado para consumir y aplicar la curación; todavía no se gastó la poción."};this.render();return; }
        healing=roll.totals[0];
      }
      const command = {characterId:character.id,itemId:item.id,featureId,healing,expectedCharacterRevision:character.revision,expectedCampaignChecksum:this.snapshot.checksum};
      this.acceptCharacterSnapshot(target ? await this.application.administerInventoryHealingFeature({...command,targetCharacterId:target.id,expectedTargetRevision:target.revision}) : await this.application.useInventoryHealingFeature(command), target ? `Administrar ${item.name}` : `Beber ${item.name}`);
      this.message={kind:"success",text:"Poción consumida y curación aplicada."};this.render();
    } catch(error) { this.message={kind:"error",text:formatError(error)};this.render(); }
    finally { button.disabled=false; }
  }

  private async handleEquipmentSpellStorage(button: HTMLButtonElement): Promise<void> {
    const character = this.snapshot?.campaign.characters[this.selectedCharacterId ?? ""];
    const card = button.closest<HTMLElement>("[data-inventory-id]");
    const item = character?.inventory.find((i) => i.id === card?.dataset.inventoryId);
    if (!character || !item || !card || !this.snapshot) return;
    button.disabled = true;
    try {
      const base = { characterId: character.id, itemId: item.id, expectedCharacterRevision: character.revision, expectedCampaignChecksum: this.snapshot.checksum };
      if (button.dataset.castStoredSpell) {
        this.acceptCharacterSnapshot(await this.application.castEquipmentStoredSpell({ ...base, storedId: button.dataset.castStoredSpell }), `Lanzar desde ${item.name}`);
      } else {
        const value = (key: string) => card.querySelector<HTMLInputElement | HTMLSelectElement>(`[data-storage-${key}]`)?.value ?? "";
        const definition = this.findSpell(value("spell"));
        if (!definition) throw new Error("Seleccioná el conjuro cargado.");
        if (!value("dc").trim() || !value("attack").trim() || !value("modifier").trim()) throw new Error("Completá la CD, el ataque y el modificador originales del lanzador.");
        const ability = value("ability");
        if (ability !== "intelligence" && ability !== "wisdom" && ability !== "charisma") throw new Error("Característica inválida.");
        this.acceptCharacterSnapshot(await this.application.storeEquipmentSpell({ ...base, spell: { id: await createRandomId("spl"), definition, slotLevel: Number(value("level")), ability, saveDc: Number(value("dc")), attackBonus: Number(value("attack")), abilityModifier: Number(value("modifier")), expenditureConfirmed: !!card.querySelector<HTMLInputElement>("[data-storage-confirm]")?.checked } }), `Cargar ${item.name}`);
      }
      this.message = { kind: "success", text: "Contenido del objeto actualizado." }; this.render();
    } catch (error) { this.message = { kind: "error", text: formatError(error) }; this.render(); }
    finally { button.disabled = false; }
  }

  private async handleAssistedEquipmentCost(button: HTMLButtonElement): Promise<void> {
    const character = this.snapshot?.campaign.characters[this.selectedCharacterId ?? ""];
    const card = button.closest<HTMLElement>("[data-inventory-id]");
    const item = character?.inventory.find((i) => i.id === card?.dataset.inventoryId);
    if (!character || !item || !card || !this.snapshot) return;
    button.disabled = true;
    try {
      const command = { characterId: character.id, itemId: item.id, expectedCharacterRevision: character.revision, expectedCampaignChecksum: this.snapshot.checksum };
      const snapshot = button.dataset.equipmentAssistedCost === "unit"
        ? await this.application.consumeInventoryUnit(command)
        : await this.application.spendInventoryItemCharges({ ...command, amount: Number(card.querySelector<HTMLInputElement>("[data-equipment-spend-amount]")?.value) });
      this.acceptCharacterSnapshot(snapshot, `Registrar coste: ${item.name}`);
      this.message = { kind: "success", text: "Coste registrado. Resolvé los efectos y consecuencias según la descripción del objeto." }; this.render();
    } catch (error) { this.message = { kind: "error", text: formatError(error) }; this.render(); }
    finally { button.disabled = false; }
  }

  private resourceInteger(id: string): number {
    const input = this.root.querySelector<HTMLInputElement>(`#${id}`);
    const value = Number(input?.value);
    if (!Number.isInteger(value)) throw new Error(`${id}: se requiere un número entero`);
    return value;
  }

  private async handleResourceAction(action: string): Promise<void> {
    try {
      if (action === "inspiration") {
        await this.handleInspirationAction();
        return;
      }
      let resourceAction: CharacterResourceAction;
      switch (action) {
        case "heal":
          resourceAction = { kind: "heal", amount: this.resourceInteger("resource-amount") };
          break;
        case "damage":
          { const damageType=this.root.querySelector<HTMLSelectElement>("[data-incoming-damage-type]")?.value;
            resourceAction = { kind: "damage", amount: this.resourceInteger("resource-amount"), ...(DAMAGE_TYPES.includes(damageType as typeof DAMAGE_TYPES[number]) ? { damageType: damageType as typeof DAMAGE_TYPES[number], magical: this.root.querySelector<HTMLInputElement>("[data-incoming-magical]")?.checked ?? false } : {}) }; }
          break;
        case "temporary":
          resourceAction = { kind: "grant-temporary-hit-points", amount: this.resourceInteger("resource-amount") };
          break;
        case "death-saves":
          resourceAction = {
            kind: "set-death-saves",
            successes: this.resourceInteger("death-successes"),
            failures: this.resourceInteger("death-failures"),
          };
          break;
        case "exhaustion":
          resourceAction = { kind: "set-exhaustion", level: this.resourceInteger("exhaustion-level") };
          break;
        case "hit-dice":
          resourceAction = {
            kind: "spend-hit-dice",
            dice: this.resourceInteger("hit-dice-count"),
            healing: this.resourceInteger("hit-dice-healing"),
          };
          break;
        case "long-rest":
          resourceAction = { kind: "long-rest" };
          break;
        case "short-rest":
          resourceAction = { kind: "short-rest" };
          break;
        case "add-condition": {
          const select = this.root.querySelector<HTMLSelectElement>("#condition-select");
          const option = select?.selectedOptions[0];
          if (!select || !option) throw new Error("Seleccioná una condición.");
          resourceAction = {
            kind: "add-condition",
            key: select.value,
            label: option.textContent || select.value,
            level: null,
          };
          break;
        }
        default:
          throw new Error(`Acción de recurso desconocida: ${action}`);
      }
      await this.applyResourceAction(resourceAction);
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
      this.render();
    }
  }

  private async handleInspirationAction(): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId) return;
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    if (!character) return;
    if (!character.combat.inspiration) {
      this.armedInspirationCharacterIds.delete(character.id);
      await this.applyResourceAction({ kind: "toggle-inspiration" }, "Inspiración activada.");
      return;
    }
    if (!this.armedInspirationCharacterIds.has(character.id)) {
      this.armedInspirationCharacterIds.add(character.id);
      this.message = { kind: "success", text: "Inspiración preparada para la próxima tirada d20 compatible." };
      this.render();
      return;
    }
    this.armedInspirationCharacterIds.delete(character.id);
    await this.applyResourceAction({ kind: "toggle-inspiration" }, "Inspiración desactivada.");
  }

  private async addDeathSave(kind: string | undefined): Promise<void> {
    if (!this.snapshot || !this.selectedCharacterId || (kind !== "success" && kind !== "failure")) return;
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    if (!character) return;
    const current = character.combat.deathSaves;
    if (current.successes >= 3 || current.failures >= 3) return;
    await this.applyResourceAction({
      kind: "record-death-save",
      outcome: kind,
    }, kind === "success" ? "Salvación de muerte agregada." : "Fallo de muerte agregado.");
  }

  private async applyResourceAction(action: CharacterResourceAction, successText?: string): Promise<void> {
    if (this.snapshot === null || this.selectedCharacterId === null) return;
    const summaryForm = this.root.querySelector<HTMLFormElement>("#character-form");
    if (summaryForm && this.characterFormDirty) {
      if (this.autoSaveTimer !== null) {
        window.clearTimeout(this.autoSaveTimer);
        this.autoSaveTimer = null;
      }
      if (!await this.persistCharacterForm(summaryForm, false)) return;
    }
    const character = this.snapshot.campaign.characters[this.selectedCharacterId];
    if (!character) return;
    try {
      const result = await this.application.applyCharacterResource({
        characterId: character.id,
        expectedCharacterRevision: character.revision,
        expectedCampaignChecksum: this.snapshot.checksum,
        action,
      });
      const historyLabel = result.effects.concentrationCheckDc === null
        ? successText ?? "Recurso actualizado"
        : `Daño aplicado · salvación de Constitución CD ${result.effects.concentrationCheckDc}`;
      this.acceptCharacterSnapshot(result.snapshot, historyLabel.replace(/\.$/, ""));
      await this.refreshStorageUsage();
      this.message = result.effects.concentrationCheckDc === null
        ? { kind: "success", text: successText ?? "Recurso actualizado correctamente." }
        : { kind: "success", text: `Daño aplicado. Se requiere una salvación de Constitución CD ${result.effects.concentrationCheckDc}.` };
      this.render();
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
      await this.reload();
    }
  }

  private async adjustCharacterCurrencyBatch(
    direction: "add" | "remove",
    amounts: Record<CurrencyDenomination, number>,
  ): Promise<void> {
    const amount = this.currencyBatchTotalInCopper(amounts);
    if (!Number.isSafeInteger(amount) || amount <= 0) return;
    const quantity = direction === "add" ? amount : -amount;
    const label = this.currencyBatchLabel(amounts);
    await this.applyResourceAction(
      { kind: "adjust-currency", denomination: "copper", quantity },
      `${label} ${direction === "add" ? "agregadas" : "quitadas"}. Patrimonio recalculado.`,
    );
  }

  private async createEmptyCampaign(): Promise<void> {
    try {
      this.snapshot = await this.application.createCampaign();
      this.selectedCharacterId = null;
      this.message = { kind: "success", text: "Campaña creada. Ya podés agregar el primer personaje." };
      this.render();
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
      this.render();
    }
  }

  private async saveCharacter(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    const form = event.currentTarget;
    if (!(form instanceof HTMLFormElement)) return;
    await this.persistCharacterForm(form);
  }

  private async persistCharacterForm(form: HTMLFormElement, renderAfterSave = true): Promise<boolean> {
    if(this.workspaceConflict)return false;
    if (this.snapshot === null) return false;
    const data = new FormData(form);
    try {
      const characterId = form.dataset.characterId ?? "";
      const editedCharacter = this.snapshot.campaign.characters[characterId];
      if (!editedCharacter) throw new Error("El personaje ya no está disponible.");
      const patch = {
        name: readText(data, "name"),
        color: readText(data, "color"),
        identity: {
          className: readText(data, "className"),
          subclass: readText(data, "subclass"),
          species: readText(data, "species"),
          subrace: readText(data, "subrace"),
          background: readText(data, "background"),
          level: readInteger(data, "level"),
          experience: readInteger(data, "experience"),
          alignment: readText(data, "alignment"),
        },
        abilities: {
          strength: readInteger(data, "strength"),
          dexterity: readInteger(data, "dexterity"),
          constitution: readInteger(data, "constitution"),
          intelligence: readInteger(data, "intelligence"),
          wisdom: readInteger(data, "wisdom"),
          charisma: readInteger(data, "charisma"),
        },
        checks: this.readChecks(data, editedCharacter.checks),
        proficiencies: {
          weapons: this.readStringList(data, "proficiencyWeapons"),
          armor: this.readStringList(data, "proficiencyArmor"),
          languages: this.readStringList(data, "proficiencyLanguages"),
          tools: this.readStringList(data, "proficiencyTools"),
        },
        combat: {
          armorClass: readInteger(data, "armorClass"),
          speed: readText(data, "speed"),
          initiative: readText(data, "initiative"),
          hitPoints: {
            current: readInteger(data, "hpCurrent"),
            maximum: readInteger(data, "hpMaximum"),
            temporary: readInteger(data, "hpTemporary"),
          },
          hitDice: {
            current: String(readInteger(data, "hitDiceRemaining")),
            formula: `${readInteger(data, "hitDiceRemaining")}d${readInteger(data, "hitDieSize")}`,
            remaining: readInteger(data, "hitDiceRemaining"),
            dieSize: readInteger(data, "hitDieSize") as 4 | 6 | 8 | 10 | 12 | 20,
          },
          inspiration: data.get("inspiration") === "on",
          exhaustion: readInteger(data, "exhaustion"),
        },
      };
      const preview = editCharacterCore(editedCharacter, patch, {
        expectedRevision: editedCharacter.revision,
        updatedAt: editedCharacter.metadata.updatedAt,
      });
      const comparablePreview = {
        ...preview,
        revision: editedCharacter.revision,
        metadata: editedCharacter.metadata,
      };
      if (
        canonicalJsonStringify(comparablePreview as unknown as JsonValue) ===
        canonicalJsonStringify(editedCharacter as unknown as JsonValue)
      ) {
        this.characterFormDirty = false;
        return true;
      }
      this.acceptCharacterSnapshot(await this.application.editCharacter({
        characterId,
        expectedCharacterRevision: Number(form.dataset.characterRevision),
        expectedCampaignChecksum: this.snapshot.checksum,
        patch,
      }), `Guardar personaje: ${editedCharacter.name}`);
      this.characterFormDirty = false;
      await this.refreshStorageUsage();
      this.message = { kind: "success", text: "Personaje guardado correctamente." };
      if (renderAfterSave) this.render();
      return true;
    } catch (error) {
      this.message = { kind: "error", text: formatError(error) };
      if(this.workspaceGuardInstalled)this.showWorkspaceSaveError(form,error);else await this.reload();
      return false;
    }
  }

  private showWorkspaceSaveError(form:HTMLFormElement,error:unknown):void {
    let alert=form.querySelector<HTMLElement>('[data-workspace-save-error]');
    if(!alert){alert=document.createElement('div');alert.dataset.workspaceSaveError='true';alert.setAttribute('role','alert');form.prepend(alert);}
    alert.replaceChildren();
    const text=document.createElement('p');text.textContent=formatError(error);
    const discard=document.createElement('button');discard.type='button';discard.dataset.workspaceDiscard='true';discard.textContent='Descartar cambios y recargar';
    discard.addEventListener('click',()=>{void (async()=>{if(!await confirmAction('Descartar borrador','Los cambios sin guardar se descartarán y se cargará la ficha actual.','Descartar'))return;this.workspaceConflict=false;this.characterFormDirty=false;await this.reload();})();});
    alert.append(text,discard);
  }

  private readStringList(data: FormData, field: string): string[] {
    return readText(data, field)
      .split(/[\n,]/)
      .map((value) => value.trim())
      .filter((value, index, values) => value.length > 0 && values.indexOf(value) === index);
  }

  private readChecks(data: FormData, current: CharacterChecks): CharacterChecks {
    const checks = structuredClone(current);
    (Object.keys(SKILL_DEFINITIONS) as SkillKey[]).forEach((key) => {
      checks.skills[key] = {
        proficiency: Number(readText(data, `skill_${key}_rank`)) as 0 | 0.5 | 1 | 2,
        bonus: readInteger(data, `skill_${key}_bonus`),
        rollMode: readText(data, `skill_${key}_mode`) as CharacterChecks["skills"][SkillKey]["rollMode"],
      };
    });
    (Object.keys(SAVE_DEFINITIONS) as SaveKey[]).forEach((key) => {
      checks.savingThrows[key] = {
        proficiency: Number(readText(data, `save_${key}_rank`)) as 0 | 1,
        bonus: readInteger(data, `save_${key}_bonus`),
        rollMode: readText(data, `save_${key}_mode`) as CharacterChecks["savingThrows"][SaveKey]["rollMode"],
      };
    });
    checks.initiative = {
      bonus: readInteger(data, "initiativeBonus"),
      rollMode: readText(data, "initiativeMode") as CharacterChecks["initiative"]["rollMode"],
    };
    checks.passiveBonuses = {
      perception: readInteger(data, "passive_perception_bonus"),
      investigation: readInteger(data, "passive_investigation_bonus"),
      insight: readInteger(data, "passive_insight_bonus"),
    };
    return checks;
  }
}
