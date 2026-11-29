import { syncMonkActions } from "../../domain/character/martial-builder";
import {PetApplication} from './pet-application';
import {isPet,petReference} from '../../domain/character/pets';
import { EncounterApplication } from "../encounter/encounter-application";
import { bindGuidedEquipmentCatalog } from "../../domain/equipment/guided-equipment-catalog";
import type { EquipmentCatalogDraft } from "../../domain/equipment/equipment-catalog";
import { storeEquipmentSpell, castEquipmentStoredSpell } from "../../domain/equipment/equipment-spell-storage";
import { syncInventorySpellGrants } from "../../domain/character/item-spells";
import { setInventoryPersonalSettings, spendInventoryItemCharges, consumeInventoryUnit, performLucentCoreAction, useInventoryHealingFeature, administerInventoryHealingFeature, unpackInventoryPack, eatInventoryFood, type LucentCoreAction } from "../../domain/character/character-inventory";
import { equipmentPackContents } from "../../domain/equipment/equipment-packs";
import { useEquipmentConsumable, performEquipmentEffectAction, type EquipmentConsumableAction, type EquipmentEffectAction } from "../../domain/equipment/equipment-consumables";
import { reconcileEquipmentActiveEffects } from "../../domain/equipment/equipment-active-effects";
import { performMartialAction,martialRuntime,syncMartialEffects } from "../../domain/character/martial-play";
import type { MartialAction } from "../../domain/character/martial-model";
import { performSorcererAction } from "../../domain/character/sorcerer-play";
import type { SorcererAction } from "../../domain/character/sorcerer-model";
import { performRangerAction } from "../../domain/character/ranger-play";
import type { RangerAction } from "../../domain/character/ranger-model";
import { performDruidAction } from "../../domain/character/druid-play";
import type { DruidAction } from "../../domain/character/druid-model";
import { performBardAction } from "../../domain/character/bard-play";
import type { BardAction } from "../../domain/character/bard-model";
import { performBarbarianAction } from "../../domain/character/barbarian-play";
import type { BarbarianAction } from "../../domain/character/barbarian-model";
import { performRogueAction } from "../../domain/character/rogue-play";
import type { RogueAction } from "../../domain/character/rogue-model";
import { performClericAction } from "../../domain/character/cleric-play";
import type { ClericAction } from "../../domain/character/cleric-model";
import {
  CampaignV2Schema,
  CharacterV2Schema,
  StableIdSchema,
  type CampaignV2,
  type CharacterV2,
} from "../../domain/character/character-v2";
import {
  CharacterCorePatchSchema,
  CharacterRevisionConflictError,
  editCharacterCore,
  type CharacterCorePatch,
} from "../../domain/character/edit-character";
import {
  applyCharacterResourceCommand,
  type CharacterResourceCommand,
  type ResourceCommandEffects,
} from "../../domain/character/character-resources";
import { createRandomId } from "../../shared/id";
import { createDeterministicId } from "../../shared/id";
import { buildGuidedCharacter, advanceGuidedCharacter, validateGuidedCreation } from "../../domain/character/guided-character-builder";
import { applyWizardAction, type WizardCastOptions } from "../../domain/character/wizard-play";
import { applyWarlockAction } from "../../domain/character/warlock-play";
import type { WarlockAction } from "../../domain/character/warlock-model";
import type { WizardAction } from "../../domain/character/wizard-model";
import { FighterLevelChoiceSchema, type FighterCreationInput, type FighterLevelChoiceInput } from "../../domain/character/character-builder-model";
import {
  CharacterActionDraftSchema,
  removeCharacterAction,
  upsertCharacterAction,
  setCharacterActionSettings,
  type CharacterActionSettings,
  type CharacterActionDraft,
} from "../../domain/character/character-actions";
import {
  CharacterInventoryItemDraftSchema,
  inventoryItemsCanStack,
  removeInventoryItem,
  resetInventoryCharges,
  setInventoryFeatureActive,
  setInventoryItemAttuned,
  setInventoryItemEquipped,
  upsertInventoryItem,
  useInventoryFeature,
  studyInventoryBook,
  performEquipmentFlightAction,
  resolveInventoryLastCharge,
  recoverInventoryItem,
  useInventoryItem,
  type CharacterInventoryItemDraft,
  type CharacterInventoryItemV2,
} from "../../domain/character/character-inventory";
import { abilityModifier, projectInventory, projectUpdatedBuilderSpeed } from "../../domain/character/character-projection";
import { inventoryWeaponAction } from "../../domain/equipment/equipment-weapon-actions";
import {
  adjustCurrency,
  type CurrencyDenomination,
} from "../../domain/character/character-currency";
import { createCharacter } from "../../domain/character/create-character";
import { cloneJson, canonicalJsonStringify, type JsonValue } from "../../shared/json";
import {
  CharacterSpellDraftSchema,
  castCharacterSpell,
  removeCharacterSpell,
  setCharacterSpellFavorite,
  setCharacterSpellPrepared,
  setSpellcastingSettings,
  setSpellcastingProfile,
  type SpellcastingProfile,
  setSpellSlots,
  upsertCharacterSpell,
  type CharacterSpellDraft,
} from "../../domain/character/character-spells";
import {
  CharacterExtraDraftSchema,
  CharacterNoteDraftSchema,
  CharacterNoteGroupDraftSchema,
  CharacterTraitDraftSchema,
  CharacterTraitGroupDraftSchema,
  applyExtraHitPoints,
  addExtraCondition,
  removeExtra,
  removeExtraCondition,
  removeNote,
  removeNoteGroup,
  removeTrait,
  removeTraitGroup,
  setTraitUsed,
  upsertExtra,
  upsertNote,
  upsertNoteGroup,
  upsertTrait,
  upsertTraitGroup,
  type CharacterExtraDraft,
  type CharacterNoteDraft,
  type CharacterNoteGroupDraft,
  type CharacterTraitDraft,
  type CharacterTraitGroupDraft,
} from "../../domain/character/character-content";
import type {
  CampaignRepository,
  CampaignSnapshot,
} from "../ports/campaign-repository";
import { CampaignRepositoryConflictError, loadCampaignVersion } from "../ports/campaign-repository";

export class CampaignNotFoundError extends Error {
  constructor() {
    super("No campaign is currently stored");
    this.name = "CampaignNotFoundError";
  }
}

export class CharacterNotFoundError extends Error {
  constructor(readonly characterId: string) {
    super(`Character ${characterId} was not found`);
    this.name = "CharacterNotFoundError";
  }
}

export class CampaignAlreadyExistsError extends Error {
  constructor() {
    super("A campaign already exists; replacement must be explicit");
    this.name = "CampaignAlreadyExistsError";
  }
}

export interface EditCharacterCommand {
  characterId: string;
  expectedCharacterRevision: number;
  expectedCampaignChecksum: string;
  patch: CharacterCorePatch;
  updatedAt?: string;
}

export interface RestoreCharacterStateCommand {
  characterId: string;
  expectedCharacterRevision: number;
  expectedCampaignChecksum: string;
  character: CharacterV2;
  updatedAt?: string;
}

export interface RestoreCharacterStatesCommand {
  expectedCampaignChecksum: string;
  characters: {
    characterId: string;
    expectedCharacterRevision: number;
    character: CharacterV2;
  }[];
  updatedAt?: string;
}

export type CharacterResourceAction =
  | Exclude<CharacterResourceCommand, { kind: "add-condition" }>
  | {
      kind: "add-condition";
      key: string;
      label: string;
      level: number | null;
    };

export interface ApplyCharacterResourceCommand {
  characterId: string;
  expectedCharacterRevision: number;
  expectedCampaignChecksum: string;
  action: CharacterResourceAction;
  updatedAt?: string;
}

export interface ApplyCharacterResourceResult {
  snapshot: CampaignSnapshot;
  effects: ResourceCommandEffects;
}

export interface UpsertCharacterActionCommand {
  characterId: string;
  actionId?: string;
  expectedCharacterRevision: number;
  expectedCampaignChecksum: string;
  action: CharacterActionDraft;
  updatedAt?: string;
}

export interface RemoveCharacterActionCommand {
  characterId: string;
  actionId: string;
  expectedCharacterRevision: number;
  expectedCampaignChecksum: string;
  updatedAt?: string;
}

export interface UpsertInventoryItemCommand {
  characterId: string;
  itemId?: string;
  expectedCharacterRevision: number;
  expectedCampaignChecksum: string;
  item: CharacterInventoryItemDraft;
  updatedAt?: string;
}

export interface InventoryItemCommand {
  characterId: string;
  itemId: string;
  expectedCharacterRevision: number;
  expectedCampaignChecksum: string;
  updatedAt?: string;
}

export interface InventoryFeatureCommand extends InventoryItemCommand {
  featureId: string;
}
export interface RecoverInventoryItemCommand extends InventoryItemCommand {
  event: string;
  rolled?: number;
  conditionConfirmed?: boolean;
}

export interface StoreEquipmentSpellCommand extends InventoryItemCommand {
  spell: import("../../domain/equipment/equipment-spell-storage").StoreSpellInput;
}

export interface SetInventoryFeatureStateCommand extends InventoryFeatureCommand {
  value: boolean;
}

export interface SetInventoryItemStateCommand extends InventoryItemCommand {
  value: boolean;
}

export interface AdjustInventoryItemQuantityCommand extends InventoryItemCommand {
  delta: -1 | 1;
}

export interface ResetInventoryChargesCommand {
  characterId: string;
  reset: string;
  expectedCharacterRevision: number;
  expectedCampaignChecksum: string;
  updatedAt?: string;
}

export interface TransferCurrencyCommand {
  sourceCharacterId: string;
  targetCharacterId: string;
  denomination: CurrencyDenomination;
  quantity: number;
  expectedSourceRevision: number;
  expectedTargetRevision: number;
  expectedCampaignChecksum: string;
  updatedAt?: string;
}

export interface TransferInventoryItemCommand {
  sourceCharacterId: string;
  targetCharacterId: string;
  itemId: string;
  quantity: number;
  expectedSourceRevision: number;
  expectedTargetRevision: number;
  expectedCampaignChecksum: string;
  updatedAt?: string;
}

export interface UpsertCharacterSpellCommand {
  characterId: string;
  spellId?: string;
  expectedCharacterRevision: number;
  expectedCampaignChecksum: string;
  spell: CharacterSpellDraft;
  updatedAt?: string;
}

export interface CharacterSpellCommand {
  characterId: string;
  spellId: string;
  expectedCharacterRevision: number;
  expectedCampaignChecksum: string;
  updatedAt?: string;
}

export interface SetCharacterSpellPreparedCommand extends CharacterSpellCommand {
  prepared: boolean;
}

export interface SetCharacterSpellFavoriteCommand {
  characterId: string;
  spellName: string;
  favorite: boolean;
  expectedCharacterRevision: number;
  expectedCampaignChecksum: string;
  updatedAt?: string;
}

export interface SetSpellSlotsCommand {
  characterId: string;
  level: number;
  maximum: number;
  used: number;
  expectedCharacterRevision: number;
  expectedCampaignChecksum: string;
  updatedAt?: string;
}

export interface CastCharacterSpellCommand extends CharacterSpellCommand, WizardCastOptions {
  slotLevel: number;
}

export interface SetSpellcastingSettingsCommand {
  characterId: string;
  settings: Pick<CampaignV2["characters"][string]["spellcasting"], "ability" | "selectedLevel" | "showUpcast" | "attackBonus" | "saveDcBonus">;
  expectedCharacterRevision: number;
  expectedCampaignChecksum: string;
  updatedAt?: string;
}
export interface SetSpellcastingProfileCommand extends CharacterContentCommandBase { profile: SpellcastingProfile; }

export interface CharacterContentCommandBase {
  characterId: string;
  expectedCharacterRevision: number;
  expectedCampaignChecksum: string;
  updatedAt?: string;
}

export interface UpsertTraitGroupCommand extends CharacterContentCommandBase {
  groupId?: string;
  group: CharacterTraitGroupDraft;
}
export interface TraitGroupCommand extends CharacterContentCommandBase { groupId: string }
export interface UpsertTraitCommand extends TraitGroupCommand { traitId?: string; trait: CharacterTraitDraft }
export interface TraitCommand extends TraitGroupCommand { traitId: string }
export interface SetTraitUsedCommand extends TraitCommand { used: number }
export interface UpsertNoteGroupCommand extends CharacterContentCommandBase { groupId?: string; group: CharacterNoteGroupDraft }
export interface NoteGroupCommand extends CharacterContentCommandBase { groupId: string }
export interface UpsertNoteCommand extends NoteGroupCommand { noteId?: string; note: CharacterNoteDraft }
export interface NoteCommand extends NoteGroupCommand { noteId: string }
export interface UpsertExtraCommand extends CharacterContentCommandBase { extraId?: string; extra: CharacterExtraDraft }
export interface ExtraCommand extends CharacterContentCommandBase { extraId: string }
export interface ApplyExtraHitPointsCommand extends ExtraCommand { action: { kind: "damage" | "heal" | "temporary"; amount: number } }
export interface AddExtraConditionCommand extends ExtraCommand { key: string; label: string; level: number | null }
export interface RemoveExtraConditionCommand extends ExtraCommand { conditionId: string }

export interface CreateCharacterCommand {
  name: string;
  expectedCampaignChecksum: string;
  createdAt?: string;
}

export interface DeleteCharacterCommand {
  characterId: string;
  expectedCampaignChecksum: string;
  updatedAt?: string;
}

export interface LinkCharacterMiniatureCommand extends CharacterContentCommandBase {
  miniature: CampaignV2["characters"][string]["taleSpire"];
}

export class CampaignApplication {
  readonly pets:PetApplication;
  constructor(private readonly repository: CampaignRepository) {this.pets=new PetApplication(repository);}

  loadCampaign(): Promise<CampaignSnapshot | null> {
    return this.repository.load();
  }

  async reconcileInventorySpells(characterId: string): Promise<CampaignSnapshot | null> {
    const current = await this.repository.load();
    const original = current?.campaign.characters[characterId];
    if (!current || !original) return current;
    const character = structuredClone(original);
    await syncInventorySpellGrants(character);
    if (JSON.stringify(character.spellcasting.spells) === JSON.stringify(original.spellcasting.spells)) return current;
    character.revision += 1;
    return this.persistUpdatedCharacter(current, character, current.checksum, new Date().toISOString());
  }

  async createCampaign(createdAt = new Date().toISOString()): Promise<CampaignSnapshot> {
    if (await this.repository.load()) throw new CampaignAlreadyExistsError();
    const campaign = CampaignV2Schema.parse({
      schemaVersion: 2,
      id: await createRandomId("cmp"),
      revision: 0,
      characters: {},
      metadata: { createdAt, updatedAt: createdAt },
    });
    return this.repository.save(campaign, { kind: "empty" });
  }

  async createCharacter(command: CreateCharacterCommand): Promise<CampaignSnapshot> {
    const current = await loadCampaignVersion(this.repository, command.expectedCampaignChecksum);
    if (!current) throw new CampaignNotFoundError();
    this.assertCurrentChecksum(current, command.expectedCampaignChecksum);
    const createdAt = command.createdAt ?? new Date().toISOString();
    const character = createCharacter(await createRandomId("chr"), command.name, createdAt);
    return this.persistUpdatedCharacter(current, character, command.expectedCampaignChecksum, createdAt);
  }

  async createGuidedCharacter(command: { operationId: string; creation: FighterCreationInput; initialLevels?: FighterLevelChoiceInput[]; expectedCampaignChecksum: string; expectedCampaignId?: string; createdAt?: string; equipmentCatalog?: readonly EquipmentCatalogDraft[] }): Promise<CampaignSnapshot> {
    const operationId = StableIdSchema.parse(command.operationId);
    const creation = validateGuidedCreation(command.creation);
    const initialLevels = (command.initialLevels ?? []).map((step) => FighterLevelChoiceSchema.parse(step));
    let current = await this.repository.load();
    if (!current) throw new CampaignNotFoundError();
    const campaignId = command.expectedCampaignId ?? current.campaign.id;
    if (current.campaign.id !== campaignId) throw new Error("La campaña cambió. Abrí el tutorial en la campaña correcta.");
    const id = await createDeterministicId("chr", current.campaign.id, operationId);
    const timestamp = command.createdAt ?? new Date().toISOString();
    let character: CharacterV2 | undefined;
    for (let attempt = 0; attempt < 4; attempt++) {
      if (current.campaign.id !== campaignId) throw new Error("La campaña cambió. Abrí el tutorial en la campaña correcta.");
      const previous = current.campaign.characters[id];
      if (previous) {
        if (!previous.builder || canonicalJsonStringify(previous.builder.creation as unknown as JsonValue) !== canonicalJsonStringify(creation as unknown as JsonValue)) throw new Error("Esta operación ya creó un personaje con otras elecciones.");
        if (canonicalJsonStringify(previous.builder.levels.slice(0, creation.startingLevel - 1) as unknown as JsonValue) !== canonicalJsonStringify(initialLevels as unknown as JsonValue)) throw new Error("La operación ya se confirmó con otras elecciones de niveles iniciales.");
        return current;
      }
      character ??= bindGuidedEquipmentCatalog(await buildGuidedCharacter(id, operationId, creation, timestamp, initialLevels), command.equipmentCatalog ?? []);
      try {
        // Creation adds a new identity; unrelated campaign edits during the tutorial
        // must survive. The write still compares the latest checksum atomically.
        return await this.persistUpdatedCharacter(current, character, current.checksum, timestamp);
      } catch (error) {
        if (!(error instanceof CampaignRepositoryConflictError)) throw error;
        if (attempt === 3) throw new Error("La campaña está recibiendo cambios continuos. Tus elecciones siguen guardadas; volvé a pulsar Crear personaje.", { cause: error });
        const latest = await this.repository.load();
        if (!latest) throw new CampaignNotFoundError();
        current = latest;
      }
    }
    throw new Error("No se pudo confirmar la creación del personaje.");
  }

  async advanceGuidedCharacter(command: { characterId: string; choice: FighterLevelChoiceInput; expectedCharacterRevision: number; expectedCampaignChecksum: string; expectedCampaignId?: string; updatedAt?: string }): Promise<CampaignSnapshot> {
    const choice = FighterLevelChoiceSchema.parse(command.choice);
    let current = await this.repository.load();
    if (!current) throw new CampaignNotFoundError();
    const campaignId = command.expectedCampaignId ?? current.campaign.id;
    const timestamp = command.updatedAt ?? new Date().toISOString();
    for (let attempt = 0; attempt < 4; attempt++) {
      if (current.campaign.id !== campaignId) throw new Error("La campaña cambió. Abrí el tutorial en la campaña correcta.");
      const character = current.campaign.characters[command.characterId];
      if (!character) throw new CharacterNotFoundError(command.characterId);
      if (character.builder?.levels.some((step) => step.operationId === choice.operationId)) {
        await advanceGuidedCharacter(character, choice, command.updatedAt ?? character.metadata.updatedAt);
        return current;
      }
      // Other players and combat can change the campaign while the wizard is open.
      // Only an unchanged character can accept these reviewed choices; each write
      // still compares the latest campaign checksum atomically.
      if (character.revision !== command.expectedCharacterRevision) throw new CharacterRevisionConflictError(command.expectedCharacterRevision, character.revision);
      const updated = await advanceGuidedCharacter(character, choice, timestamp);
      try {
        return await this.persistUpdatedCharacter(current, updated, current.checksum, timestamp);
      } catch (error) {
        if (!(error instanceof CampaignRepositoryConflictError)) throw error;
        if (attempt === 3) throw new Error("La campaña está recibiendo cambios continuos. Tus elecciones siguen guardadas; volvé a pulsar Confirmar nivel.", { cause: error });
        const latest = await this.repository.load();
        if (!latest) throw new CampaignNotFoundError();
        current = latest;
      }
    }
    throw new Error("No se pudo confirmar la subida de nivel.");
  }

  async deleteCharacter(command: DeleteCharacterCommand): Promise<CampaignSnapshot> {
    const current = await loadCampaignVersion(this.repository, command.expectedCampaignChecksum);
    if (!current) throw new CampaignNotFoundError();
    this.assertCurrentChecksum(current, command.expectedCampaignChecksum);
    const character = current.campaign.characters[command.characterId];
    if (!character) throw new CharacterNotFoundError(command.characterId);
    return this.administerCharacter({ characterId: character.id, expectedCharacterRevision: character.revision, expectedCampaignId: current.campaign.id, action: "delete" });
  }

  /** Server persistence additionally enforces GM permission for archive/delete. */
  async administerCharacter(command: { characterId: string; expectedCharacterRevision: number; expectedCampaignId: string; action: "archive" | "restore" | "delete" | "rename" | "unlink"; name?: string }): Promise<CampaignSnapshot> {
    for (let attempt = 0; attempt < 4; attempt++) {
      const current = await this.repository.load();
      if (!current || current.campaign.id !== command.expectedCampaignId) throw new Error("La campaña cambió.");
      const character = current.campaign.characters[command.characterId];
      if (!character) {
        if (command.action === "delete") return current;
        throw new CharacterNotFoundError(command.characterId);
      }
      if (character.revision !== command.expectedCharacterRevision) throw new Error("La hoja cambió. Revisá la versión actual antes de administrarla.");
      const campaign = structuredClone(current.campaign), now = new Date().toISOString();
      if (command.action === "delete") {
        if(Object.values(current.campaign.encounters).some(e=>e.combatants.some(c=>c.kind==='monster'&&petReference(c.monsterDefinitionId)?.characterId===character.id)))throw new Error('Retirá las mascotas del combate antes de eliminar su personaje.');
        delete campaign.characters[character.id];
        for (const group of campaign.gm.characterGroups ?? []) {
          if (!group.characterIds.includes(character.id)) continue;
          group.characterIds = group.characterIds.filter(id => id !== character.id);
          group.revision++;
        }
      }
      else {
        const next = campaign.characters[character.id]!;
        if (command.action === "rename") {
          const name = command.name?.trim();
          if (!name) throw new Error("Ingresá el nombre del personaje.");
          next.name = name;
        } else if (command.action === "unlink") next.taleSpire = null;
        else next.archived = command.action === "archive";
        next.revision++; next.metadata.updatedAt = now;
      }
      if (command.action === "delete" || command.action === "unlink") {
        for (const [miniature, association] of Object.entries(campaign.gm.miniatureAssociations ?? {})) {
          if (association.characterId === character.id||command.action==='delete'&&petReference(association.monster?.definitionId??'')?.characterId===character.id) campaign.gm.miniatureAssociations![miniature] = { ...association, characterId: null, monster: null, updatedAt: now };
        }
        for (const encounter of Object.values(campaign.encounters)) {
          let changed = false;
          encounter.combatants = encounter.combatants.map(c => {
            if (c.kind !== "player" || c.characterId !== character.id) return c;
            changed = true;
            const { characterId: _id, taleSpireClientId: _client, ...base } = c;
            return { ...base, kind: "custom" as const, name: c.taleSpireDisplayName || c.name, initiative: null, armorClass: null, hitPoints: { current: 1, maximum: 1, temporary: 0 }, conditions: [] };
          });
          if (changed) { encounter.revision++; encounter.initiativeEpoch++; encounter.metadata.updatedAt = now; }
        }
      }
      campaign.revision++; campaign.metadata.updatedAt = now;
      try { return await this.repository.save(CampaignV2Schema.parse(campaign), { kind: "checksum", checksum: current.checksum }); }
      catch (error) { if (!(error instanceof CampaignRepositoryConflictError) || attempt === 3) throw error; }
    }
    throw new Error("No se pudo administrar el personaje.");
  }

  async recordCharacterInitiative(command: { characterId: string; initiative: number; encounterId: string; epoch: number; rollId: string }): Promise<CampaignSnapshot | null> {
    if (!Number.isSafeInteger(command.initiative)) throw new Error("La iniciativa debe ser un entero.");
    const current = await this.repository.load();
    const encounter = current?.campaign.encounters[command.encounterId];
    if (!current || !encounter || encounter.initiativeEpoch !== command.epoch) return current;
    const combatant = encounter.combatants.find(c => c.kind === "player" && c.characterId === command.characterId);
    if (!combatant || combatant.initiative !== null) return current;
    return (await new EncounterApplication(this.repository).apply({
      encounterId: encounter.id, expectedEncounterRevision: encounter.revision, expectedCampaignChecksum: current.checksum,
      operationId: command.rollId,
      action: { kind: "set-initiative", combatantId: combatant.id, initiative: command.initiative, onlyIfMissing: true, epoch: command.epoch },
    })).snapshot;
  }

  async linkCharacterMiniature(command: LinkCharacterMiniatureCommand): Promise<CampaignSnapshot> {
    const original = await loadCampaignVersion(this.repository, command.expectedCampaignChecksum);
    if (!original) throw new CampaignNotFoundError();
    for (let attempt = 0; attempt < 4; attempt++) {
      const current = await this.repository.load();
      if (!current || current.campaign.id !== original.campaign.id) throw new Error("La campaña cambió.");
      const character = current.campaign.characters[command.characterId];
      if (!character) throw new CharacterNotFoundError(command.characterId);
      if (character.revision !== command.expectedCharacterRevision) throw new CharacterRevisionConflictError(command.expectedCharacterRevision, character.revision);
      const campaign = structuredClone(current.campaign), updatedAt = command.updatedAt ?? new Date().toISOString();
      const linked = campaign.characters[character.id]!;
      linked.taleSpire = command.miniature; linked.revision++; linked.metadata.updatedAt = updatedAt;
      const associations = campaign.gm.miniatureAssociations ??= {};
      for (const [id, association] of Object.entries(associations)) if (association.characterId === character.id) associations[id] = { ...association, characterId: null, monster: null, updatedAt };
      if (command.miniature) {
        const mini = command.miniature;
        associations[mini.creatureId] = { combatantName: character.name, displayName: mini.displayName, boardAssetId: mini.boardAssetId, characterId: character.id, monster: null, updatedAt };
        for (const other of Object.values(campaign.characters)) if (other.id !== character.id && other.taleSpire?.creatureId === mini.creatureId) { other.taleSpire = null; other.revision++; other.metadata.updatedAt = updatedAt; }
      }
      for (const encounter of Object.values(campaign.encounters)) {
        let changed = false;
        encounter.combatants = encounter.combatants.map(c => {
          if (command.miniature && c.taleSpireCreatureId === command.miniature.creatureId) {
            changed = true;
            return { ...c, kind: "player" as const, characterId: character.id, taleSpireClientId: null, name: character.name,
              initiative: c.kind === "player" && c.characterId === character.id ? c.initiative : null,
              armorClass: character.combat.armorClass, hitPoints: structuredClone(character.combat.hitPoints), conditions: structuredClone(character.combat.conditions) };
          }
          if (c.kind !== "player" || c.characterId !== character.id) return c;
          changed = true;
          const { characterId: _id, taleSpireClientId: _client, ...base } = c;
          return { ...base, kind: "custom" as const, name: c.taleSpireDisplayName || c.name, initiative: null, armorClass: null, hitPoints: { current: 1, maximum: 1, temporary: 0 }, conditions: [] };
        });
        if (changed) { encounter.revision++; encounter.initiativeEpoch++; encounter.nativeQueueKey = null; encounter.metadata.updatedAt = updatedAt; }
      }
      campaign.revision++; campaign.metadata.updatedAt = updatedAt;
      try { return await this.repository.save(CampaignV2Schema.parse(campaign), { kind: "checksum", checksum: current.checksum }); }
      catch (error) { if (!(error instanceof CampaignRepositoryConflictError) || attempt === 3) throw error; }
    }
    throw new Error("No se pudo vincular la miniatura.");
  }

  async editCharacter(
    command: EditCharacterCommand,
  ): Promise<CampaignSnapshot> {
    const current = await loadCampaignVersion(this.repository, command.expectedCampaignChecksum);
    if (current === null) {
      throw new CampaignNotFoundError();
    }

    // The repository repeats this check during save. Checking here avoids doing
    // domain work against a snapshot that is already known to be obsolete.
    if (current.checksum !== command.expectedCampaignChecksum) {
      throw new CampaignRepositoryConflictError(
        command.expectedCampaignChecksum,
        current.checksum,
      );
    }

    const character = current.campaign.characters[command.characterId];
    if (character === undefined) {
      throw new CharacterNotFoundError(command.characterId);
    }

    const patch = CharacterCorePatchSchema.parse(command.patch);
    const updatedAt = command.updatedAt ?? new Date().toISOString();
    const updatedCharacter = editCharacterCore(character, patch, {
      expectedRevision: command.expectedCharacterRevision,
      updatedAt,
    });
    const campaign: CampaignV2 = CampaignV2Schema.parse({
      ...current.campaign,
      revision: current.campaign.revision + 1,
      characters: {
        ...current.campaign.characters,
        [updatedCharacter.id]: updatedCharacter,
      },
      metadata: {
        ...current.campaign.metadata,
        updatedAt,
      },
    });

    return this.repository.save(campaign, {
      kind: "checksum",
      checksum: command.expectedCampaignChecksum,
    });
  }

  async applyCharacterResource(
    command: ApplyCharacterResourceCommand,
  ): Promise<ApplyCharacterResourceResult> {
    const current = await loadCampaignVersion(this.repository, command.expectedCampaignChecksum);
    if (current === null) throw new CampaignNotFoundError();
    if (current.checksum !== command.expectedCampaignChecksum) {
      throw new CampaignRepositoryConflictError(
        command.expectedCampaignChecksum,
        current.checksum,
      );
    }

    const character = current.campaign.characters[command.characterId];
    if (character === undefined) {
      throw new CharacterNotFoundError(command.characterId);
    }

    const updatedAt = command.updatedAt ?? new Date().toISOString();
    const resourceCommand: CharacterResourceCommand =
      command.action.kind === "add-condition"
        ? {
            ...command.action,
            conditionId: await createRandomId("cnd"),
            addedAt: updatedAt,
          }
        : command.action;
    const result = applyCharacterResourceCommand(character, resourceCommand, {
      expectedRevision: command.expectedCharacterRevision,
      updatedAt,
    });
    const campaign = CampaignV2Schema.parse({
      ...current.campaign,
      revision: current.campaign.revision + 1,
      characters: {
        ...current.campaign.characters,
        [result.character.id]: result.character,
      },
      metadata: { ...current.campaign.metadata, updatedAt },
    });
    const snapshot = await this.repository.save(campaign, {
      kind: "checksum",
      checksum: command.expectedCampaignChecksum,
    });
    return { snapshot, effects: result.effects };
  }

  async restoreCharacterState(command: RestoreCharacterStateCommand): Promise<CampaignSnapshot> {
    const current = await loadCampaignVersion(this.repository, command.expectedCampaignChecksum);
    if (current === null) throw new CampaignNotFoundError();
    this.assertCurrentChecksum(current, command.expectedCampaignChecksum);
    const currentCharacter = current.campaign.characters[command.characterId];
    if (!currentCharacter) throw new CharacterNotFoundError(command.characterId);
    if (currentCharacter.revision !== command.expectedCharacterRevision) {
      throw new CharacterRevisionConflictError(command.expectedCharacterRevision, currentCharacter.revision);
    }
    if (command.character.id !== command.characterId) {
      throw new Error("The restored character id does not match the target character");
    }
    const updatedAt = command.updatedAt ?? new Date().toISOString();
    const restoredCharacter = CharacterV2Schema.parse({
      ...cloneJson(command.character),
      revision: currentCharacter.revision + 1,
      metadata: { ...command.character.metadata, updatedAt },
    });
    return this.persistUpdatedCharacter(
      current,
      restoredCharacter,
      command.expectedCampaignChecksum,
      updatedAt,
    );
  }

  async restoreCharacterStates(command: RestoreCharacterStatesCommand): Promise<CampaignSnapshot> {
    const current = await loadCampaignVersion(this.repository, command.expectedCampaignChecksum);
    if (current === null) throw new CampaignNotFoundError();
    this.assertCurrentChecksum(current, command.expectedCampaignChecksum);
    if (!command.characters.length) throw new Error("At least one character state is required");
    const uniqueIds = new Set(command.characters.map((entry) => entry.characterId));
    if (uniqueIds.size !== command.characters.length) throw new Error("Character states must be unique");
    const updatedAt = command.updatedAt ?? new Date().toISOString();
    const restored = command.characters.map((entry) => {
      const currentCharacter = current.campaign.characters[entry.characterId];
      if (!currentCharacter) throw new CharacterNotFoundError(entry.characterId);
      if (currentCharacter.revision !== entry.expectedCharacterRevision) {
        throw new CharacterRevisionConflictError(entry.expectedCharacterRevision, currentCharacter.revision);
      }
      if (entry.character.id !== entry.characterId) {
        throw new Error("The restored character id does not match the target character");
      }
      return CharacterV2Schema.parse({
        ...cloneJson(entry.character),
        revision: currentCharacter.revision + 1,
        metadata: { ...entry.character.metadata, updatedAt },
      });
    });
    return this.persistUpdatedCharacters(
      current,
      restored,
      command.expectedCampaignChecksum,
      updatedAt,
    );
  }

  async upsertCharacterAction(
    command: UpsertCharacterActionCommand,
  ): Promise<CampaignSnapshot> {
    const current = await loadCampaignVersion(this.repository, command.expectedCampaignChecksum);
    if (current === null) throw new CampaignNotFoundError();
    this.assertCurrentChecksum(current, command.expectedCampaignChecksum);
    const character = current.campaign.characters[command.characterId];
    if (!character) throw new CharacterNotFoundError(command.characterId);
    const updatedAt = command.updatedAt ?? new Date().toISOString();
    const draft = CharacterActionDraftSchema.parse(command.action);
    const updatedCharacter = upsertCharacterAction(
      character,
      {
        ...draft,
        id: command.actionId ?? await createRandomId("act"),
      },
      { expectedRevision: command.expectedCharacterRevision, updatedAt },
    );
    return this.persistUpdatedCharacter(
      current,
      updatedCharacter,
      command.expectedCampaignChecksum,
      updatedAt,
    );
  }

  async removeCharacterAction(
    command: RemoveCharacterActionCommand,
  ): Promise<CampaignSnapshot> {
    const current = await loadCampaignVersion(this.repository, command.expectedCampaignChecksum);
    if (current === null) throw new CampaignNotFoundError();
    this.assertCurrentChecksum(current, command.expectedCampaignChecksum);
    const character = current.campaign.characters[command.characterId];
    if (!character) throw new CharacterNotFoundError(command.characterId);
    const updatedAt = command.updatedAt ?? new Date().toISOString();
    const updatedCharacter = removeCharacterAction(
      character,
      command.actionId,
      { expectedRevision: command.expectedCharacterRevision, updatedAt },
    );
    return this.persistUpdatedCharacter(
      current,
      updatedCharacter,
      command.expectedCampaignChecksum,
      updatedAt,
    );
  }

  async setCharacterActionSettings(command:RemoveCharacterActionCommand & {settings:CharacterActionSettings}):Promise<CampaignSnapshot>{
    return this.applyCharacterMutation(command,(character,updatedAt)=>setCharacterActionSettings(character,command.actionId,command.settings,{
      expectedRevision:command.expectedCharacterRevision,updatedAt,
    }));
  }

  async upsertInventoryItem(
    command: UpsertInventoryItemCommand,
  ): Promise<CampaignSnapshot> {
    const current = await this.loadCurrentForCharacter(
      command.characterId,
      command.expectedCampaignChecksum,
    );
    const character = current.campaign.characters[command.characterId]!;
    const updatedAt = command.updatedAt ?? new Date().toISOString();
    const draft = CharacterInventoryItemDraftSchema.parse(command.item);
    let inventoryCharacter = upsertInventoryItem(
      character,
      { ...draft, id: command.itemId ?? await createRandomId("inv") },
      { expectedRevision: command.expectedCharacterRevision, updatedAt },
    );
    const savedItem = inventoryCharacter.inventory.find((item) => item.id === command.itemId);
    const linkedAction = command.itemId
      ? inventoryCharacter.actions.find((action) => action.inventoryItemId === command.itemId)
      : undefined;
    if (savedItem && linkedAction) {
      inventoryCharacter = CharacterV2Schema.parse({
        ...inventoryCharacter,
        actions: savedItem.weapon === null
          ? inventoryCharacter.actions.filter((action) => action.inventoryItemId !== savedItem.id)
          : inventoryCharacter.actions.map((action) => action.id !== linkedAction.id ? action : {
              ...this.actionFromInventoryItem(inventoryCharacter, savedItem, linkedAction.id),
              order: linkedAction.order,
              rollMode: linkedAction.rollMode,
            }),
      });
    }
    const updatedCharacter = inventoryCharacter;
    return this.persistUpdatedCharacter(
      current,
      updatedCharacter,
      command.expectedCampaignChecksum,
      updatedAt,
    );
  }

  async removeInventoryItem(
    command: InventoryItemCommand,
  ): Promise<CampaignSnapshot> {
    const current = await this.loadCurrentForCharacter(
      command.characterId,
      command.expectedCampaignChecksum,
    );
    const character = current.campaign.characters[command.characterId]!;
    const updatedAt = command.updatedAt ?? new Date().toISOString();
    const inventoryCharacter = removeInventoryItem(character, command.itemId, {
      expectedRevision: command.expectedCharacterRevision,
      updatedAt,
    });
    const updatedCharacter = inventoryCharacter;
    return this.persistUpdatedCharacter(
      current,
      updatedCharacter,
      command.expectedCampaignChecksum,
      updatedAt,
    );
  }

  async setInventoryItemEquipped(
    command: SetInventoryItemStateCommand,
  ): Promise<CampaignSnapshot> {
    const current = await this.loadCurrentForCharacter(
      command.characterId,
      command.expectedCampaignChecksum,
    );
    const character = current.campaign.characters[command.characterId]!;
    const item = character.inventory.find((entry) => entry.id === command.itemId);
    const updatedAt = command.updatedAt ?? new Date().toISOString();
    let updatedCharacter = setInventoryItemEquipped(
      character,
      command.itemId,
      command.value,
      {
        expectedRevision: command.expectedCharacterRevision,
        updatedAt,
        ...(command.value && item && item.quantity > 1 ? { splitItemId: await createRandomId("inv") } : {}),
      },
    );
    if (
      command.value &&
      item?.weapon !== null && item?.weapon !== undefined &&
      !updatedCharacter.actions.some((action) => action.inventoryItemId === item.id)
    ) {
      updatedCharacter = upsertCharacterAction(
        updatedCharacter,
        this.actionFromInventoryItem(
          updatedCharacter,
          item,
          await createRandomId("act"),
        ),
        { expectedRevision: updatedCharacter.revision, updatedAt },
      );
    }
    updatedCharacter = this.withProjectedArmorClass(updatedCharacter);
    return this.persistUpdatedCharacter(
      current,
      updatedCharacter,
      command.expectedCampaignChecksum,
      updatedAt,
    );
  }

  async setInventoryItemAttuned(
    command: SetInventoryItemStateCommand,
  ): Promise<CampaignSnapshot> {
    return this.applyCharacterMutation(command, (character, updatedAt) => {
      const updated = setInventoryItemAttuned(character, command.itemId, command.value, {
        expectedRevision: command.expectedCharacterRevision,
        updatedAt,
      });
      return updated;
    });
  }

  async useInventoryItem(
    command: InventoryItemCommand,
  ): Promise<CampaignSnapshot> {
    return this.applyCharacterMutation(command, (character, updatedAt) =>
      useInventoryItem(character, command.itemId, {
        expectedRevision: command.expectedCharacterRevision,
        updatedAt,
      }),
    );
  }

  async setInventoryPersonalSettings(command: InventoryItemCommand & {settings: import('../../domain/character/character-inventory-model').InventoryPersonalSettings}): Promise<CampaignSnapshot> {
    return this.applyCharacterMutation(command,(character,updatedAt)=>setInventoryPersonalSettings(character,command.itemId,command.settings,{expectedRevision:command.expectedCharacterRevision,updatedAt}));
  }

  async useInventoryFeature(
    command: InventoryFeatureCommand & { recoveredSpellSlotLevel?: number },
  ): Promise<CampaignSnapshot> {
    return this.applyCharacterMutation(command, (character, updatedAt) => {
      const updated = useInventoryFeature(character, command.itemId, command.featureId, {
        expectedRevision: command.expectedCharacterRevision,
        updatedAt,
        ...(command.recoveredSpellSlotLevel === undefined ? {} : { recoveredSpellSlotLevel: command.recoveredSpellSlotLevel }),
      });
      return updated;
    });
  }

  async recoverInventoryItem(command: RecoverInventoryItemCommand): Promise<CampaignSnapshot> {
    return this.applyCharacterMutation(command, (character, updatedAt) => recoverInventoryItem(character, command.itemId, command.event, command.rolled, { expectedRevision: command.expectedCharacterRevision, updatedAt, ...(command.conditionConfirmed===undefined?{}:{conditionConfirmed:command.conditionConfirmed}) }));
  }

  async unpackInventoryPack(command: InventoryItemCommand & { catalog: readonly EquipmentCatalogDraft[] }): Promise<CampaignSnapshot> {
    const current = await this.loadCurrentForCharacter(command.characterId, command.expectedCampaignChecksum);
    const character = current.campaign.characters[command.characterId]!, item = character.inventory.find(i => i.id === command.itemId);
    if (!item) throw new Error("El paquete ya no está en el inventario.");
    const contents = equipmentPackContents(item);
    if (!contents) throw new Error("Este objeto no es un paquete de equipo.");
    const components: CharacterInventoryItemV2[] = [];
    for (const part of contents) {
      const candidates = command.catalog.filter(i => i.catalog?.contentKey === part.contentKey);
      if (candidates.length !== 1) throw new Error("Cargá el catálogo completo para obtener cada componente del paquete.");
      components.push({ ...candidates[0]!, id: await createRandomId("inv"), order: 0, group: item.group, quantity: part.quantity });
    }
    const updatedAt = command.updatedAt ?? new Date().toISOString();
    const next = unpackInventoryPack(character, item.id, components, { expectedRevision: command.expectedCharacterRevision, updatedAt });
    return this.persistUpdatedCharacter(current, next, command.expectedCampaignChecksum, updatedAt);
  }

  async useEquipmentConsumable(command: InventoryItemCommand & { targetCharacterId: string; expectedTargetRevision: number; action: EquipmentConsumableAction }): Promise<CampaignSnapshot> {
    const current = await this.loadCurrentForCharacter(command.characterId, command.expectedCampaignChecksum), target = current.campaign.characters[command.targetCharacterId];
    if (!target) throw new CharacterNotFoundError(command.targetCharacterId);
    const updatedAt = command.updatedAt ?? new Date().toISOString();
    const next = useEquipmentConsumable(current.campaign.characters[command.characterId]!, target, command.itemId, command.action, {
      expectedSourceRevision: command.expectedCharacterRevision, expectedTargetRevision: command.expectedTargetRevision, updatedAt, effectId: await createRandomId("ite"),
    });
    return this.persistUpdatedCharacters(current, next.source.id === next.target.id ? [next.source] : [next.source, next.target], command.expectedCampaignChecksum, updatedAt);
  }

  async equipmentEffectAction(command: { characterId: string; effectId: string; action: EquipmentEffectAction; actorCharacterId?: string; expectedCharacterRevision: number; expectedCampaignChecksum: string; updatedAt?: string }): Promise<CampaignSnapshot> {
    const current=await this.loadCurrentForCharacter(command.characterId,command.expectedCampaignChecksum);
    const actor=current.campaign.characters[command.actorCharacterId??command.characterId];
    if(!actor)throw new CharacterNotFoundError(command.actorCharacterId??command.characterId);
    if(command.actorCharacterId&&command.action.kind!=="extinguish")throw new Error("La otra criatura solo puede ayudar a extinguir las llamas.");
    const updatedAt=command.updatedAt??new Date().toISOString();
    const next=performEquipmentEffectAction(current.campaign.characters[command.characterId]!,command.effectId,command.action,{expectedRevision:command.expectedCharacterRevision,updatedAt,actor});
    return this.persistUpdatedCharacter(current,next,command.expectedCampaignChecksum,updatedAt);
  }

  async studyInventoryBook(command: InventoryItemCommand & { day: number; hours: number }): Promise<CampaignSnapshot> {
    return this.applyCharacterMutation(command,(character,updatedAt)=>studyInventoryBook(character,command.itemId,command.day,command.hours,{expectedRevision:command.expectedCharacterRevision,updatedAt}));
  }

  async equipmentFlightAction(command:InventoryItemCommand&{action:import("../../domain/equipment/equipment-flight").EquipmentFlightAction}):Promise<CampaignSnapshot>{
    return this.applyCharacterMutation(command,(character,updatedAt)=>performEquipmentFlightAction(character,command.itemId,command.action,{expectedRevision:command.expectedCharacterRevision,updatedAt}));
  }

  async resolveInventoryLastCharge(command: InventoryItemCommand & { roll: number | null } & import("../../domain/equipment/equipment-last-charge").EquipmentLastChargeOptions): Promise<CampaignSnapshot> {
    return this.applyCharacterMutation(command, (character, updatedAt) => resolveInventoryLastCharge(character, command.itemId, command.roll, {
      expectedRevision: command.expectedCharacterRevision, updatedAt,
      ...(command.replacement ? { replacement: command.replacement } : {}),
      ...(command.recoveryRoll === undefined ? {} : { recoveryRoll: command.recoveryRoll }),
    }));
  }

  async performLucentCoreAction(command: InventoryItemCommand & { action: LucentCoreAction }): Promise<CampaignSnapshot> {
    return this.applyCharacterMutation(command, (character, updatedAt) => performLucentCoreAction(character, command.itemId, command.action, { expectedRevision: command.expectedCharacterRevision, updatedAt }));
  }

  async useInventoryHealingFeature(command: InventoryFeatureCommand & { healing: number }): Promise<CampaignSnapshot> {
    return this.applyCharacterMutation(command,(character,updatedAt)=>useInventoryHealingFeature(character,command.itemId,command.featureId,command.healing,{expectedRevision:command.expectedCharacterRevision,updatedAt}));
  }

  async administerInventoryHealingFeature(command: InventoryFeatureCommand & { healing: number; targetCharacterId: string; expectedTargetRevision: number }): Promise<CampaignSnapshot> {
    const current = await this.loadCurrentForCharacter(command.characterId, command.expectedCampaignChecksum);
    const target = current.campaign.characters[command.targetCharacterId];
    if (!target) throw new CharacterNotFoundError(command.targetCharacterId);
    const updatedAt = command.updatedAt ?? new Date().toISOString();
    const healed = administerInventoryHealingFeature(current.campaign.characters[command.characterId]!, target, command.itemId, command.featureId, command.healing, { expectedRevision: command.expectedCharacterRevision, expectedTargetRevision: command.expectedTargetRevision, updatedAt });
    return this.persistUpdatedCharacters(current, [healed.source, healed.target], command.expectedCampaignChecksum, updatedAt);
  }

  async spendInventoryItemCharges(command: InventoryItemCommand & { amount: number }): Promise<CampaignSnapshot> {
    return this.applyCharacterMutation(command, (character, updatedAt) => spendInventoryItemCharges(character, command.itemId, command.amount, { expectedRevision: command.expectedCharacterRevision, updatedAt }));
  }

  async consumeInventoryUnit(command: InventoryItemCommand): Promise<CampaignSnapshot> {
    return this.applyCharacterMutation(command, (character, updatedAt) => consumeInventoryUnit(character, command.itemId, { expectedRevision: command.expectedCharacterRevision, updatedAt }));
  }

  async eatInventoryFood(command: InventoryItemCommand & { day: number }): Promise<CampaignSnapshot> {
    return this.applyCharacterMutation(command,(c,updatedAt)=>eatInventoryFood(c,command.itemId,command.day,{expectedRevision:command.expectedCharacterRevision,updatedAt}));
  }

  async storeEquipmentSpell(command: StoreEquipmentSpellCommand): Promise<CampaignSnapshot> {
    return this.applyCharacterMutation(command, (character, updatedAt) => storeEquipmentSpell(character, command.itemId, command.spell, { expectedRevision: command.expectedCharacterRevision, updatedAt }));
  }

  async castEquipmentStoredSpell(command: InventoryItemCommand & { storedId: string }): Promise<CampaignSnapshot> {
    const id = await createRandomId("cnd");
    return this.applyCharacterMutation(command, (character, updatedAt) => castEquipmentStoredSpell(character, command.itemId, command.storedId, { expectedRevision: command.expectedCharacterRevision, updatedAt, concentrationCondition: { id, key: "concentration", label: "Concentración", level: null, addedAt: updatedAt } }));
  }

  async setInventoryFeatureActive(
    command: SetInventoryFeatureStateCommand,
  ): Promise<CampaignSnapshot> {
    return this.applyCharacterMutation(command, (character, updatedAt) => {
      const updated = setInventoryFeatureActive(
        character,
        command.itemId,
        command.featureId,
        command.value,
        { expectedRevision: command.expectedCharacterRevision, updatedAt },
      );
      return updated;
    });
  }

  async adjustInventoryItemQuantity(
    command: AdjustInventoryItemQuantityCommand,
  ): Promise<CampaignSnapshot> {
    const current = await this.loadCurrentForCharacter(
      command.characterId,
      command.expectedCampaignChecksum,
    );
    const character = current.campaign.characters[command.characterId]!;
    const item = character.inventory.find((entry) => entry.id === command.itemId);
    if (!item) throw new Error("El objeto ya no está en el inventario.");
    const updatedAt = command.updatedAt ?? new Date().toISOString();
    let updatedCharacter: CharacterV2;
    if (item.equipped) {
      if (command.delta < 0) throw new Error("Desequipá el objeto antes de quitar esa unidad.");
      const looseItem = { ...item, equipped: false, attuned: false };
      const stack = character.inventory.find((entry) => inventoryItemsCanStack(looseItem, entry));
      updatedCharacter = upsertInventoryItem(
        character,
        stack
          ? { ...stack, quantity: stack.quantity + 1 }
          : { ...looseItem, id: await createRandomId("inv"), order: character.inventory.length, quantity: 1 },
        { expectedRevision: character.revision, updatedAt },
      );
    } else if (item.quantity + command.delta <= 0) {
      updatedCharacter = removeInventoryItem(character, item.id, {
        expectedRevision: character.revision,
        updatedAt,
      });
    } else {
      updatedCharacter = upsertInventoryItem(character, {
        ...item,
        quantity: item.quantity + command.delta,
      }, {
        expectedRevision: character.revision,
        updatedAt,
      });
    }
    return this.persistUpdatedCharacter(
      current,
      updatedCharacter,
      command.expectedCampaignChecksum,
      updatedAt,
    );
  }

  async resetInventoryCharges(
    command: ResetInventoryChargesCommand,
  ): Promise<CampaignSnapshot> {
    return this.applyCharacterMutation(command, (character, updatedAt) =>
      resetInventoryCharges(character, command.reset, {
        expectedRevision: command.expectedCharacterRevision,
        updatedAt,
      }),
    );
  }

  async transferCurrency(command: TransferCurrencyCommand): Promise<CampaignSnapshot> {
    const current = await loadCampaignVersion(this.repository, command.expectedCampaignChecksum);
    if (current === null) throw new CampaignNotFoundError();
    this.assertCurrentChecksum(current, command.expectedCampaignChecksum);
    if (command.sourceCharacterId === command.targetCharacterId) {
      throw new Error("El personaje de destino debe ser distinto del personaje de origen.");
    }
    if (!Number.isSafeInteger(command.quantity) || command.quantity <= 0) {
      throw new Error("La cantidad a transferir debe ser un entero positivo.");
    }
    const source = current.campaign.characters[command.sourceCharacterId];
    const target = current.campaign.characters[command.targetCharacterId];
    if (!source) throw new CharacterNotFoundError(command.sourceCharacterId);
    if (!target) throw new CharacterNotFoundError(command.targetCharacterId);
    if (source.revision !== command.expectedSourceRevision) {
      throw new CharacterRevisionConflictError(command.expectedSourceRevision, source.revision);
    }
    if (target.revision !== command.expectedTargetRevision) {
      throw new CharacterRevisionConflictError(command.expectedTargetRevision, target.revision);
    }
    const updatedAt = command.updatedAt ?? new Date().toISOString();
    const sourceUpdated = CharacterV2Schema.parse({
      ...source,
      currency: adjustCurrency(source.currency, command.denomination, -command.quantity),
      revision: source.revision + 1,
      metadata: { ...source.metadata, updatedAt },
    });
    const targetUpdated = CharacterV2Schema.parse({
      ...target,
      currency: adjustCurrency(target.currency, command.denomination, command.quantity),
      revision: target.revision + 1,
      metadata: { ...target.metadata, updatedAt },
    });
    return this.persistUpdatedCharacters(
      current,
      [sourceUpdated, targetUpdated],
      command.expectedCampaignChecksum,
      updatedAt,
    );
  }

  async transferInventoryItem(command: TransferInventoryItemCommand): Promise<CampaignSnapshot> {
    const current = await loadCampaignVersion(this.repository, command.expectedCampaignChecksum);
    if (current === null) throw new CampaignNotFoundError();
    this.assertCurrentChecksum(current, command.expectedCampaignChecksum);
    if (command.sourceCharacterId === command.targetCharacterId) {
      throw new Error("El personaje de destino debe ser distinto del personaje de origen.");
    }
    if (!Number.isSafeInteger(command.quantity) || command.quantity <= 0) {
      throw new Error("La cantidad a transferir debe ser un entero positivo.");
    }
    const source = current.campaign.characters[command.sourceCharacterId];
    const target = current.campaign.characters[command.targetCharacterId];
    if (!source) throw new CharacterNotFoundError(command.sourceCharacterId);
    if (!target) throw new CharacterNotFoundError(command.targetCharacterId);
    if (source.revision !== command.expectedSourceRevision) {
      throw new CharacterRevisionConflictError(command.expectedSourceRevision, source.revision);
    }
    if (target.revision !== command.expectedTargetRevision) {
      throw new CharacterRevisionConflictError(command.expectedTargetRevision, target.revision);
    }
    const item = source.inventory.find((entry) => entry.id === command.itemId);
    if (!item) throw new Error("El objeto a transferir ya no está en el inventario.");
    if (command.quantity > item.quantity) {
      throw new Error(`Sólo hay ${item.quantity} unidad(es) disponibles de ${item.name}.`);
    }
    if(command.quantity<item.quantity&&(item.charges||item.features.some(feature=>feature.uses)||item.rules?.storage||item.effect.active||item.features.some(feature=>feature.active)))throw new Error('Separá las copias con recursos o efectos individuales antes de transferir parte de la pila.');
    const updatedAt = command.updatedAt ?? new Date().toISOString();
    const sourceInventory = command.quantity === item.quantity
      ? removeInventoryItem(source, item.id, {
          expectedRevision: source.revision,
          updatedAt,
        })
      : upsertInventoryItem(source, { ...item, quantity: item.quantity - command.quantity }, {
          expectedRevision: source.revision,
          updatedAt,
        });
    const sourceUpdated = sourceInventory;
    const transferredItem: CharacterInventoryItemV2 = {
      ...cloneJson(item),
      id: item.id,
      order: target.inventory.length,
      quantity: command.quantity,
      equipped: false,
      attuned: false,
      effect: {...item.effect,active:false},
      features:item.features.map(feature=>({...feature,active:false})),
    };
    if(transferredItem.rules?.flight)transferredItem.rules.flight={flying:false,descending:false,prepaidSeconds:0,idleSeconds:0,altitudeFeet:0};
    if(transferredItem.rules?.lucentCore)transferredItem.rules.lucentCore={...transferredItem.rules.lucentCore,active:null,remainingRounds:0};
    const targetStack = target.inventory.find((entry) => inventoryItemsCanStack(transferredItem, entry));
    const targetUpdated = upsertInventoryItem(target, targetStack
      ? { ...targetStack, quantity: targetStack.quantity + command.quantity }
      : { ...transferredItem, id: await createRandomId("inv") }, {
      expectedRevision: target.revision,
      updatedAt,
    });
    return this.persistUpdatedCharacters(
      current,
      [sourceUpdated, targetUpdated],
      command.expectedCampaignChecksum,
      updatedAt,
    );
  }

  async upsertCharacterSpell(
    command: UpsertCharacterSpellCommand,
  ): Promise<CampaignSnapshot> {
    const current = await this.loadCurrentForCharacter(
      command.characterId,
      command.expectedCampaignChecksum,
    );
    const character = current.campaign.characters[command.characterId]!;
    const updatedAt = command.updatedAt ?? new Date().toISOString();
    const draft = CharacterSpellDraftSchema.parse(command.spell);
    const updatedCharacter = upsertCharacterSpell(
      character,
      { ...draft, id: command.spellId ?? await createRandomId("spl") },
      { expectedRevision: command.expectedCharacterRevision, updatedAt },
    );
    return this.persistUpdatedCharacter(
      current,
      updatedCharacter,
      command.expectedCampaignChecksum,
      updatedAt,
    );
  }

  async removeCharacterSpell(
    command: CharacterSpellCommand,
  ): Promise<CampaignSnapshot> {
    return this.applyCharacterMutation(command, (character, updatedAt) =>
      removeCharacterSpell(character, command.spellId, {
        expectedRevision: command.expectedCharacterRevision,
        updatedAt,
      }),
    );
  }

  async setCharacterSpellPrepared(
    command: SetCharacterSpellPreparedCommand,
  ): Promise<CampaignSnapshot> {
    return this.applyCharacterMutation(command, (character, updatedAt) =>
      setCharacterSpellPrepared(character, command.spellId, command.prepared, {
        expectedRevision: command.expectedCharacterRevision,
        updatedAt,
      }),
    );
  }

  async setCharacterSpellFavorite(
    command: SetCharacterSpellFavoriteCommand,
  ): Promise<CampaignSnapshot> {
    return this.applyCharacterMutation(command, (character, updatedAt) =>
      setCharacterSpellFavorite(character, command.spellName, command.favorite, {
        expectedRevision: command.expectedCharacterRevision,
        updatedAt,
      }),
    );
  }

  async setSpellSlots(command: SetSpellSlotsCommand): Promise<CampaignSnapshot> {
    return this.applyCharacterMutation(command, (character, updatedAt) =>
      setSpellSlots(
        character,
        command.level,
        { maximum: command.maximum, used: command.used },
        { expectedRevision: command.expectedCharacterRevision, updatedAt },
      ),
    );
  }

  async castCharacterSpell(
    command: CastCharacterSpellCommand,
  ): Promise<CampaignSnapshot> {
    const concentrationConditionId = await createRandomId("cnd");
    return this.applyCharacterMutation(command, (character, updatedAt) =>
      castCharacterSpell(character, command.spellId, command.slotLevel, {
        metamagic: command.metamagic,metamagicConfirmed: command.metamagicConfirmed,twinnedEligible: command.twinnedEligible,elementalResistance: command.elementalResistance,shadowDarkness: command.shadowDarkness,
        mode: command.mode, recoverSlotLevel: command.recoverSlotLevel, createWard: command.createWard, overchannel: command.overchannel,
        expectedRevision: command.expectedCharacterRevision,
        updatedAt,
        concentrationCondition: {
          id: concentrationConditionId,
          key: "concentration",
          label: "Concentración",
          level: null,
          addedAt: updatedAt,
        },
      }),
    );
  }

  async wizardAction(command: CharacterContentCommandBase & { operationId: string; action: WizardAction }): Promise<CampaignSnapshot> {
    const current = await this.repository.load();
    if (!current) throw new CampaignNotFoundError();
    const character = current.campaign.characters[command.characterId];
    if (!character) throw new CharacterNotFoundError(command.characterId);
    const retry = character.spellcasting.wizard?.actions.some((a) => a.operationId === command.operationId);
    if (!retry) this.assertCurrentChecksum(current,command.expectedCampaignChecksum);
    const updatedAt = command.updatedAt ?? new Date().toISOString();
    const updated = await applyWizardAction(character,command.action,{ operationId: command.operationId, expectedRevision: command.expectedCharacterRevision, updatedAt });
    return retry ? current : this.persistUpdatedCharacter(current,updated,current.checksum,updatedAt);
  }

  async warlockAction(command: CharacterContentCommandBase & { operationId: string; action: WarlockAction }): Promise<CampaignSnapshot> {
    const current = await this.repository.load();
    if (!current) throw new CampaignNotFoundError();
    const character = current.campaign.characters[command.characterId];
    if (!character) throw new CharacterNotFoundError(command.characterId);
    const retry = character.spellcasting.warlock?.actions.some((a) => a.operationId === command.operationId);
    if (!retry) this.assertCurrentChecksum(current,command.expectedCampaignChecksum);
    const updatedAt = command.updatedAt ?? new Date().toISOString();
    const updated = await applyWarlockAction(character,command.action,{ operationId: command.operationId, expectedRevision: command.expectedCharacterRevision, updatedAt });
    return retry ? current : this.persistUpdatedCharacter(current,updated,current.checksum,updatedAt);
  }

  async clericAction(command: CharacterContentCommandBase & { operationId: string; action: ClericAction }): Promise<CampaignSnapshot> {
    const current = await this.repository.load();
    if (!current) throw new CampaignNotFoundError();
    const character = current.campaign.characters[command.characterId];
    if (!character) throw new CharacterNotFoundError(command.characterId);
    const retry = character.spellcasting.cleric?.actions.some((a) => a.operationId === command.operationId);
    if (!retry) this.assertCurrentChecksum(current,command.expectedCampaignChecksum);
    const updatedAt = command.updatedAt ?? new Date().toISOString();
    const updated = await performClericAction(character,command.operationId,command.action,{ expectedRevision: command.expectedCharacterRevision, updatedAt });
    return retry ? current : this.persistUpdatedCharacter(current,updated,current.checksum,updatedAt);
  }
  async rogueAction(command: CharacterContentCommandBase & { operationId: string; action: RogueAction }): Promise<CampaignSnapshot> {
    const current = await this.repository.load();
    if (!current) throw new CampaignNotFoundError();
    const character = current.campaign.characters[command.characterId];
    if (!character) throw new CharacterNotFoundError(command.characterId);
    const retry = character.spellcasting.rogue?.actions.some((a) => a.operationId === command.operationId);
    if (!retry) this.assertCurrentChecksum(current,command.expectedCampaignChecksum);
    const updatedAt = command.updatedAt ?? new Date().toISOString();
    const updated = await performRogueAction(character,command.operationId,command.action,{ expectedRevision: command.expectedCharacterRevision, updatedAt });
    return retry ? current : this.persistUpdatedCharacter(current,updated,current.checksum,updatedAt);
  }
  async barbarianAction(command: CharacterContentCommandBase & { operationId: string; action: BarbarianAction }): Promise<CampaignSnapshot> {
    const current = await this.repository.load();
    if (!current) throw new CampaignNotFoundError();
    const character = current.campaign.characters[command.characterId];
    if (!character) throw new CharacterNotFoundError(command.characterId);
    const retry = character.spellcasting.barbarian?.actions.some((a) => a.operationId === command.operationId);
    if (!retry) this.assertCurrentChecksum(current,command.expectedCampaignChecksum);
    const updatedAt = command.updatedAt ?? new Date().toISOString();
    const updated = await performBarbarianAction(character,command.operationId,command.action,{ expectedRevision: command.expectedCharacterRevision, updatedAt });
    return retry ? current : this.persistUpdatedCharacter(current,updated,current.checksum,updatedAt);
  }

  async bardAction(command: CharacterContentCommandBase & { operationId: string; action: BardAction }): Promise<CampaignSnapshot> {
    const current = await this.repository.load();
    if (!current) throw new CampaignNotFoundError();
    const character = current.campaign.characters[command.characterId];
    if (!character) throw new CharacterNotFoundError(command.characterId);
    const retry = character.spellcasting.bard?.actions.some((a) => a.operationId === command.operationId);
    if (!retry) this.assertCurrentChecksum(current,command.expectedCampaignChecksum);
    const updatedAt = command.updatedAt ?? new Date().toISOString();
    const updated = await performBardAction(character,command.operationId,command.action,{ expectedRevision: command.expectedCharacterRevision, updatedAt });
    return retry ? current : this.persistUpdatedCharacter(current,updated,current.checksum,updatedAt);
  }

  async martialAction(command: CharacterContentCommandBase & { operationId: string; action: MartialAction }): Promise<CampaignSnapshot> {
    const current = await this.repository.load();
    if (!current) throw new CampaignNotFoundError();
    const character = current.campaign.characters[command.characterId];
    if (!character) throw new CharacterNotFoundError(command.characterId);
    const retry = martialRuntime(character)?.actions.some((a) => a.operationId === command.operationId);
    if (!retry) this.assertCurrentChecksum(current,command.expectedCampaignChecksum);
    const updatedAt = command.updatedAt ?? new Date().toISOString();
    const updated = await performMartialAction(character,command.operationId,command.action,{ expectedRevision: command.expectedCharacterRevision, updatedAt });
    return retry ? current : this.persistUpdatedCharacter(current,updated,current.checksum,updatedAt);
  }
  async sorcererAction(command: CharacterContentCommandBase & { operationId: string; action: SorcererAction }): Promise<CampaignSnapshot> {
    const current = await this.repository.load();
    if (!current) throw new CampaignNotFoundError();
    const character = current.campaign.characters[command.characterId];
    if (!character) throw new CharacterNotFoundError(command.characterId);
    const retry = character.spellcasting.sorcerer?.actions.some((a) => a.operationId === command.operationId);
    if (!retry) this.assertCurrentChecksum(current,command.expectedCampaignChecksum);
    const updatedAt = command.updatedAt ?? new Date().toISOString();
    const updated = await performSorcererAction(character,command.operationId,command.action,{ expectedRevision: command.expectedCharacterRevision, updatedAt });
    return retry ? current : this.persistUpdatedCharacter(current,updated,current.checksum,updatedAt);
  }

  async rangerAction(command: CharacterContentCommandBase & { operationId: string; action: RangerAction }): Promise<CampaignSnapshot> {
    const current = await this.repository.load();
    if (!current) throw new CampaignNotFoundError();
    const character = current.campaign.characters[command.characterId];
    if (!character) throw new CharacterNotFoundError(command.characterId);
    const retry = character.spellcasting.ranger?.actions.some((a) => a.operationId === command.operationId);
    if (!retry) this.assertCurrentChecksum(current,command.expectedCampaignChecksum);
    const updatedAt = command.updatedAt ?? new Date().toISOString();
    const updated = await performRangerAction(character,command.operationId,command.action,{ expectedRevision: command.expectedCharacterRevision, updatedAt });
    return retry ? current : this.persistUpdatedCharacter(current,updated,current.checksum,updatedAt);
  }

  async druidAction(command: CharacterContentCommandBase & { operationId: string; action: DruidAction }): Promise<CampaignSnapshot> {
    const current = await this.repository.load();
    if (!current) throw new CampaignNotFoundError();
    const character = current.campaign.characters[command.characterId];
    if (!character) throw new CharacterNotFoundError(command.characterId);
    const retry = character.spellcasting.druid?.actions.some((a) => a.operationId === command.operationId);
    if (!retry) this.assertCurrentChecksum(current,command.expectedCampaignChecksum);
    const updatedAt = command.updatedAt ?? new Date().toISOString();
    const updated = await performDruidAction(character,command.operationId,command.action,{ expectedRevision: command.expectedCharacterRevision, updatedAt });
    return retry ? current : this.persistUpdatedCharacter(current,updated,current.checksum,updatedAt);
  }

  async setSpellcastingSettings(
    command: SetSpellcastingSettingsCommand,
  ): Promise<CampaignSnapshot> {
    return this.applyCharacterMutation(command, (character, updatedAt) =>
      setSpellcastingSettings(character, command.settings, {
        expectedRevision: command.expectedCharacterRevision,
        updatedAt,
      }),
    );
  }

  async setSpellcastingProfile(command: SetSpellcastingProfileCommand): Promise<CampaignSnapshot> {
    return this.applyCharacterMutation(command, (character, updatedAt) => setSpellcastingProfile(character, command.profile, {
      expectedRevision: command.expectedCharacterRevision, updatedAt,
    }));
  }

  async upsertTraitGroup(command: UpsertTraitGroupCommand): Promise<CampaignSnapshot> {
    const groupId = command.groupId ?? await createRandomId("trg");
    return this.applyCharacterMutation(command, (character, updatedAt) => {
      const draft = CharacterTraitGroupDraftSchema.parse(command.group);
      const existingTraits = character.traits.find((group) => group.id === groupId)?.traits ?? [];
      return upsertTraitGroup(character, { ...draft, id: groupId, traits: existingTraits }, {
        expectedRevision: command.expectedCharacterRevision, updatedAt,
      });
    });
  }

  async removeTraitGroup(command: TraitGroupCommand): Promise<CampaignSnapshot> {
    return this.applyCharacterMutation(command, (character, updatedAt) =>
      removeTraitGroup(character, command.groupId, { expectedRevision: command.expectedCharacterRevision, updatedAt }),
    );
  }

  async upsertTrait(command: UpsertTraitCommand): Promise<CampaignSnapshot> {
    const traitId = command.traitId ?? await createRandomId("trt");
    return this.applyCharacterMutation(command, (character, updatedAt) =>
      upsertTrait(character, command.groupId, {
        ...CharacterTraitDraftSchema.parse(command.trait), id: traitId,
      }, { expectedRevision: command.expectedCharacterRevision, updatedAt }),
    );
  }

  async removeTrait(command: TraitCommand): Promise<CampaignSnapshot> {
    return this.applyCharacterMutation(command, (character, updatedAt) =>
      removeTrait(character, command.groupId, command.traitId, { expectedRevision: command.expectedCharacterRevision, updatedAt }),
    );
  }

  async setTraitUsed(command: SetTraitUsedCommand): Promise<CampaignSnapshot> {
    return this.applyCharacterMutation(command, (character, updatedAt) =>
      setTraitUsed(character, command.groupId, command.traitId, command.used, { expectedRevision: command.expectedCharacterRevision, updatedAt }),
    );
  }

  async upsertNoteGroup(command: UpsertNoteGroupCommand): Promise<CampaignSnapshot> {
    const groupId = command.groupId ?? await createRandomId("ntg");
    return this.applyCharacterMutation(command, (character, updatedAt) => {
      const draft = CharacterNoteGroupDraftSchema.parse(command.group);
      const existingNotes = character.notes.find((group) => group.id === groupId)?.notes ?? [];
      return upsertNoteGroup(character, { ...draft, id: groupId, notes: existingNotes }, {
        expectedRevision: command.expectedCharacterRevision, updatedAt,
      });
    });
  }

  async removeNoteGroup(command: NoteGroupCommand): Promise<CampaignSnapshot> {
    return this.applyCharacterMutation(command, (character, updatedAt) =>
      removeNoteGroup(character, command.groupId, { expectedRevision: command.expectedCharacterRevision, updatedAt }),
    );
  }

  async upsertNote(command: UpsertNoteCommand): Promise<CampaignSnapshot> {
    const noteId = command.noteId ?? await createRandomId("not");
    return this.applyCharacterMutation(command, (character, updatedAt) =>
      upsertNote(character, command.groupId, {
        ...CharacterNoteDraftSchema.parse(command.note), id: noteId,
      }, { expectedRevision: command.expectedCharacterRevision, updatedAt }),
    );
  }

  async removeNote(command: NoteCommand): Promise<CampaignSnapshot> {
    return this.applyCharacterMutation(command, (character, updatedAt) =>
      removeNote(character, command.groupId, command.noteId, { expectedRevision: command.expectedCharacterRevision, updatedAt }),
    );
  }

  async upsertExtra(command: UpsertExtraCommand): Promise<CampaignSnapshot> {
    const extraId = command.extraId ?? await createRandomId("ext");
    return this.applyCharacterMutation(command, (character, updatedAt) =>
      upsertExtra(character, { ...CharacterExtraDraftSchema.parse(command.extra), id: extraId }, {
        expectedRevision: command.expectedCharacterRevision, updatedAt,
      }),
    );
  }

  async removeExtra(command: ExtraCommand): Promise<CampaignSnapshot> {
    const current=await loadCampaignVersion(this.repository,command.expectedCampaignChecksum);if(current?.campaign.characters[command.characterId]?.extras.some(e=>e.id===command.extraId&&isPet(e)))return this.pets.remove(command);
    return this.applyCharacterMutation(command, (character, updatedAt) =>
      removeExtra(character, command.extraId, { expectedRevision: command.expectedCharacterRevision, updatedAt }),
    );
  }

  async applyExtraHitPoints(command: ApplyExtraHitPointsCommand): Promise<CampaignSnapshot> {
    const current=await loadCampaignVersion(this.repository,command.expectedCampaignChecksum);if(current?.campaign.characters[command.characterId]?.extras.some(e=>e.id===command.extraId&&isPet(e)))return this.pets.act(command);
    return this.applyCharacterMutation(command, (character, updatedAt) =>
      applyExtraHitPoints(character, command.extraId, command.action, {
        expectedRevision: command.expectedCharacterRevision, updatedAt,
      }),
    );
  }

  async addExtraCondition(command: AddExtraConditionCommand): Promise<CampaignSnapshot> {
    const current=await loadCampaignVersion(this.repository,command.expectedCampaignChecksum);if(current?.campaign.characters[command.characterId]?.extras.some(e=>e.id===command.extraId&&isPet(e)))return this.pets.act({...command,action:{kind:'add-condition',key:command.key,label:command.label}});
    const conditionId = await createRandomId("cnd");
    return this.applyCharacterMutation(command, (character, updatedAt) =>
      addExtraCondition(character, command.extraId, {
        id: conditionId,
        key: command.key,
        label: command.label,
        level: command.level,
        addedAt: updatedAt,
      }, { expectedRevision: command.expectedCharacterRevision, updatedAt }),
    );
  }

  async removeExtraCondition(command: RemoveExtraConditionCommand): Promise<CampaignSnapshot> {
    const current=await loadCampaignVersion(this.repository,command.expectedCampaignChecksum);if(current?.campaign.characters[command.characterId]?.extras.some(e=>e.id===command.extraId&&isPet(e)))return this.pets.act({...command,action:{kind:'remove-condition',conditionId:command.conditionId}});
    return this.applyCharacterMutation(command, (character, updatedAt) =>
      removeExtraCondition(character, command.extraId, command.conditionId, {
        expectedRevision: command.expectedCharacterRevision, updatedAt,
      }),
    );
  }

  private async applyCharacterMutation(
    command: {
      characterId: string;
      expectedCampaignChecksum: string;
      updatedAt?: string;
    },
    mutate: (
      character: CampaignV2["characters"][string],
      updatedAt: string,
    ) => CampaignV2["characters"][string],
  ): Promise<CampaignSnapshot> {
    const current = await this.loadCurrentForCharacter(
      command.characterId,
      command.expectedCampaignChecksum,
    );
    const updatedAt = command.updatedAt ?? new Date().toISOString();
    const updatedCharacter = mutate(
      current.campaign.characters[command.characterId]!,
      updatedAt,
    );
    return this.persistUpdatedCharacter(
      current,
      updatedCharacter,
      command.expectedCampaignChecksum,
      updatedAt,
    );
  }

  private async loadCurrentForCharacter(
    characterId: string,
    expectedChecksum: string,
  ): Promise<CampaignSnapshot> {
    const current = await loadCampaignVersion(this.repository, expectedChecksum);
    if (current === null) throw new CampaignNotFoundError();
    this.assertCurrentChecksum(current, expectedChecksum);
    if (!current.campaign.characters[characterId]) {
      throw new CharacterNotFoundError(characterId);
    }
    return current;
  }

  private actionFromInventoryItem(
    character: CampaignV2["characters"][string],
    item: CharacterInventoryItemV2,
    actionId: string,
  ): CampaignV2["characters"][string]["actions"][number] {
    return inventoryWeaponAction(character,item,actionId);
  }

  private assertCurrentChecksum(
    current: CampaignSnapshot,
    expectedChecksum: string,
  ): void {
    if (current.checksum !== expectedChecksum) {
      throw new CampaignRepositoryConflictError(expectedChecksum, current.checksum);
    }
  }

  private withProjectedArmorClass(
    character: CampaignV2["characters"][string],
  ): CampaignV2["characters"][string] {
    return CharacterV2Schema.parse({
      ...character,
      combat: {
        ...character.combat,
        armorClass: projectInventory(character).calculatedArmorClass,
      },
    });
  }

  private async persistUpdatedCharacter(
    current: CampaignSnapshot,
    character: CampaignV2["characters"][string],
    expectedChecksum: string,
    updatedAt: string,
  ): Promise<CampaignSnapshot> {
    return this.persistUpdatedCharacters(
      current,
      [character],
      expectedChecksum,
      updatedAt,
    );
  }

  private async persistUpdatedCharacters(
    current: CampaignSnapshot,
    charactersToUpdate: CampaignV2["characters"][string][],
    expectedChecksum: string,
    updatedAt: string,
  ): Promise<CampaignSnapshot> {
    const characters = { ...current.campaign.characters };
    for (const character of charactersToUpdate) {
      const previous = current.campaign.characters[character.id];
      reconcileEquipmentActiveEffects(character);
      await syncInventorySpellGrants(character);
      syncMartialEffects(character);
      if (character.builder?.classKey === "monk") await syncMonkActions(character,previous ?? null);
      // Compare results instead of guessing which item fields affect AC. This covers
      // Dexterity, removed bonuses, and consumed or transferred items as well.
      characters[character.id] = previous &&
        projectInventory(previous).calculatedArmorClass !== projectInventory(character).calculatedArmorClass
        ? this.withProjectedArmorClass(character)
        : character;
      if (previous && previous.combat.speed === character.combat.speed) {
        characters[character.id] = CharacterV2Schema.parse({ ...characters[character.id], combat: {
          ...characters[character.id]!.combat, speed: projectUpdatedBuilderSpeed(previous, character),
        } });
      }
    }
    const campaign = CampaignV2Schema.parse({
      ...current.campaign,
      revision: current.campaign.revision + 1,
      characters,
      metadata: { ...current.campaign.metadata, updatedAt },
    });
    return this.repository.save(campaign, {
      kind: "checksum",
      checksum: expectedChecksum,
    });
  }
}
