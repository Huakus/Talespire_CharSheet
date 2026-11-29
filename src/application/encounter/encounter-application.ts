import type { CampaignRepository, CampaignSnapshot } from "../ports/campaign-repository";
import { CampaignRepositoryConflictError, loadCampaignVersion } from "../ports/campaign-repository";
import { CampaignV2Schema } from "../../domain/character/character-v2";
import { EncounterSchema, type Encounter, type EncounterCombatant } from "../../domain/encounter/encounter-model";
import { applyEncounterCommand, type EncounterCommand, type EncounterCommandResult } from "../../domain/encounter/encounter";
import { createRandomId } from "../../shared/id";
import { createDeterministicId } from "../../shared/id";
import { checksumJson } from "../../shared/hash";
import type { JsonValue } from "../../shared/json";
import type { CharacterSummary } from "../../domain/encounter/encounter-protocol";
import { GmWorkspaceSchema, type GmWorkspace, type MiniatureAssociation } from "../../domain/gm/gm-workspace";
import {isPet,petDefinition,petReference,synchronizePetCombatState} from '../../domain/character/pets';

export class EncounterNotFoundError extends Error {
  constructor(readonly encounterId: string) {
    super(`ENCOUNTER_NOT_FOUND:${encounterId}`);
    this.name = "EncounterNotFoundError";
  }
}

export interface EncounterMutationCommand {
  encounterId: string;
  expectedEncounterRevision: number;
  expectedCampaignChecksum: string;
  action: EncounterCommand;
  operationId?: string;
  updatedAt?: string;
}

export interface RestoreGmControlStateCommand {
  expectedCampaignChecksum: string;
  encounters: Record<string, Encounter>;
  workspace: GmWorkspace;
  updatedAt?: string;
}

export interface TaleSpireInitiativeQueueInput {
  items: { id: string; name: string; kind: string }[];
  activeItemIndex: number;
  roundDelta?: number;
  retainUnlisted?: boolean;
}

export interface EncounterMiniatureInput {
  creatureId: string;
  displayName: string;
  boardAssetId: string;
}

export interface EncounterMonsterInput {
  definitionId: string;
  name: string;
  armorClass: number;
  hitPoints: number;
}

type NewEncounterCombatant = EncounterCombatant extends infer Combatant
  ? Combatant extends EncounterCombatant
    ? Omit<Combatant, "id" | "order" | "taleSpireCreatureId" | "taleSpireDisplayName" | "taleSpireBoardAssetId"> & {
        taleSpireCreatureId?: string | null;
        taleSpireDisplayName?: string | null;
        taleSpireBoardAssetId?: string | null;
      }
    : never
  : never;

export class EncounterApplication {
  constructor(private readonly repository: CampaignRepository) {}

  loadCampaign(): Promise<CampaignSnapshot | null> {
    return this.repository.load();
  }

  async createEncounter(name: string, expectedCampaignChecksum: string, createdAt = new Date().toISOString()): Promise<CampaignSnapshot> {
    const current = await this.requireCurrent(expectedCampaignChecksum);
    const encounter = EncounterSchema.parse({
      schemaVersion: 1,
      id: await createRandomId("enc"),
      revision: 0,
      name: name.trim(),
      round: 1,
      activeCombatantId: null,
      combatants: [],
      metadata: { createdAt, updatedAt: createdAt },
    });
    return this.persist(current, { ...current.campaign.encounters, [encounter.id]: encounter }, createdAt);
  }

  async deleteEncounter(encounterId: string, expectedCampaignChecksum: string, updatedAt = new Date().toISOString()): Promise<CampaignSnapshot> {
    const current = await this.requireCurrent(expectedCampaignChecksum);
    if (!current.campaign.encounters[encounterId]) throw new EncounterNotFoundError(encounterId);
    const encounters = { ...current.campaign.encounters };
    delete encounters[encounterId];
    return this.persist(current, encounters, updatedAt);
  }

  async restoreGmControlState(command: RestoreGmControlStateCommand): Promise<CampaignSnapshot> {
    const current = await this.requireCurrent(command.expectedCampaignChecksum);
    const updatedAt = command.updatedAt ?? new Date().toISOString();
    const encounters = Object.fromEntries(
      Object.entries(command.encounters).map(([id, encounter]) => [id, EncounterSchema.parse(encounter)]),
    );
    const campaign = CampaignV2Schema.parse({
      ...current.campaign,
      revision: current.campaign.revision + 1,
      encounters,
      gm: GmWorkspaceSchema.parse(command.workspace),
      metadata: { ...current.campaign.metadata, updatedAt },
    });
    return this.repository.save(synchronizePetCombatState(campaign,updatedAt), { kind: "checksum", checksum: current.checksum });
  }

  async addCombatant(
    command: Omit<EncounterMutationCommand, "action"> & {
      combatant: NewEncounterCombatant;
    },
  ): Promise<CampaignSnapshot> {
    const current = await this.requireCurrent(command.expectedCampaignChecksum);
    const encounter = this.requireEncounter(current, command.encounterId);
    const combatant = {
      ...command.combatant,
      id: await createRandomId("cmb"),
      taleSpireCreatureId: command.combatant.taleSpireCreatureId ?? null,
      taleSpireDisplayName: command.combatant.taleSpireDisplayName ?? null,
      taleSpireBoardAssetId: command.combatant.taleSpireBoardAssetId ?? null,
      order: encounter.combatants.reduce((maximum, entry) => Math.max(maximum, entry.order), -1) + 1,
    } as EncounterCombatant;
    return (await this.apply({ ...command, action: { kind: "add-combatant", combatant } })).snapshot;
  }

  async apply(command: EncounterMutationCommand): Promise<{ snapshot: CampaignSnapshot; effects: EncounterCommandResult["effects"] }> {
    const base = await this.requireCurrent(command.expectedCampaignChecksum);
    const original = this.requireEncounter(base, command.encounterId);
    if (original.revision !== command.expectedEncounterRevision) throw new Error("El combate cambió. Actualizá la vista y revisá la acción.");
    const operationId = command.operationId ?? globalThis.crypto.randomUUID();
    const operation = JSON.stringify([operationId, await checksumJson(command.action as unknown as JsonValue)]);
    const updatedAt = command.updatedAt ?? new Date().toISOString();
    for (let attempt = 0; attempt < 5; attempt++) {
      const current = await this.repository.load();
      if (!current || current.campaign.id !== base.campaign.id) throw new Error("La campaña cambió. Volvé a abrir el combate.");
      const encounter = this.requireEncounter(current, command.encounterId);
      const previous = encounter.appliedOperations.find(value => JSON.parse(value)[0] === operationId);
      if (previous) {
        if (previous !== operation) throw new Error("La operación ya se confirmó con otros datos.");
        return { snapshot: current, effects: { roundChangedBy: 0, hitPointsChangedBy: 0, temporaryHitPointsChangedBy: 0 } };
      }
      const action = command.action;
      if (encounter.revision !== original.revision) {
        const before = "combatantId" in action ? original.combatants.find(c => c.id === action.combatantId) : null;
        const now = "combatantId" in action ? encounter.combatants.find(c => c.id === action.combatantId) : null;
        const safe = action.kind === "damage" || action.kind === "heal" || action.kind === "synchronize-talespire-initiative"
          || action.kind === "rename-combatant" && before?.name === now?.name
          || action.kind === "set-initiative" && (action.onlyIfMissing || before?.initiative === now?.initiative)
          || action.kind === "set-visibility" && before?.visibleToPlayers === now?.visibleToPlayers;
        if (!safe) throw new Error("Otro GM modificó el combate. Se conservaron sus cambios; actualizá y revisá la acción.");
      }
      const result = applyEncounterCommand(encounter, action, { expectedRevision: encounter.revision, updatedAt });
      if (result.encounter === encounter) return { snapshot: current, effects: result.effects };
      result.encounter.appliedOperations = [...encounter.appliedOperations, operation].slice(-1024);
      try {
        let workspace = current.campaign.gm;
        if (action.kind === "rename-combatant") {
          const combatant = result.encounter.combatants.find(c => c.id === action.combatantId)!;
          if (combatant.taleSpireCreatureId) {
            const existing = workspace.miniatureAssociations?.[combatant.taleSpireCreatureId];
            if (existing) workspace = { ...workspace, miniatureAssociations: { ...workspace.miniatureAssociations, [combatant.taleSpireCreatureId]: { ...existing, combatantName: combatant.name, updatedAt } } };
          }
        }
        const snapshot = await this.persistState(current, { ...current.campaign.encounters, [encounter.id]: result.encounter }, workspace, updatedAt);
        return { snapshot, effects: result.effects };
      } catch (error) {
        if (!(error instanceof CampaignRepositoryConflictError) || attempt === 4) throw error;
      }
    }
    throw new Error("El combate sigue recibiendo cambios. Volvé a intentar.");
  }

  async updateConnectedPlayer(
    command: Omit<EncounterMutationCommand, "action"> & { combatantId: string; summary: CharacterSummary; taleSpireClientId?: string },
  ): Promise<CampaignSnapshot> {
    const conditions = await Promise.all(command.summary.conditionKeys.map(async (key) => ({
      id: await createDeterministicId("cnd", command.combatantId, key),
      key,
      label: key,
      level: null,
      addedAt: command.updatedAt ?? new Date().toISOString(),
    })));
    return (await this.apply({
      encounterId: command.encounterId,
      expectedEncounterRevision: command.expectedEncounterRevision,
      expectedCampaignChecksum: command.expectedCampaignChecksum,
      ...(command.updatedAt === undefined ? {} : { updatedAt: command.updatedAt }),
      action: {
        kind: "update-combatant-stats",
        combatantId: command.combatantId,
        name: command.summary.name,
        armorClass: command.summary.armorClass,
        hitPoints: {
          current: Math.max(0, Math.min(command.summary.currentHitPoints, command.summary.maximumHitPoints)),
          maximum: command.summary.maximumHitPoints,
          temporary: command.summary.temporaryHitPoints,
        },
        conditions,
        ...(command.taleSpireClientId ? { taleSpireClientId: command.taleSpireClientId } : {}),
      },
    })).snapshot;
  }

  async addCondition(
    command: Omit<EncounterMutationCommand, "action"> & { combatantId: string; key: string; label: string; level?: number | null },
  ): Promise<CampaignSnapshot> {
    const addedAt = command.updatedAt ?? new Date().toISOString();
    return (await this.apply({
      encounterId: command.encounterId,
      expectedEncounterRevision: command.expectedEncounterRevision,
      expectedCampaignChecksum: command.expectedCampaignChecksum,
      ...(command.updatedAt === undefined ? {} : { updatedAt: command.updatedAt }),
      action: {
        kind: "add-condition",
        combatantId: command.combatantId,
        condition: {
          id: await createRandomId("cnd"),
          key: command.key,
          label: command.label,
          level: command.level ?? null,
          addedAt,
        },
      },
    })).snapshot;
  }

  async associateMiniature(command: Omit<EncounterMutationCommand, "action"> & {
    combatantId: string;
    miniature: EncounterMiniatureInput | null;
  }): Promise<CampaignSnapshot> {
    const current = await this.requireCurrent(command.expectedCampaignChecksum);
    const encounter = this.requireEncounter(current, command.encounterId);
    const updatedAt = command.updatedAt ?? new Date().toISOString();
    const result = applyEncounterCommand(encounter, {
      kind: "set-talespire-creature",
      combatantId: command.combatantId,
      creatureId: command.miniature?.creatureId ?? null,
      displayName: command.miniature?.displayName ?? null,
      boardAssetId: command.miniature?.boardAssetId ?? null,
    }, { expectedRevision: command.expectedEncounterRevision, updatedAt });
    const associations = { ...(current.campaign.gm.miniatureAssociations ?? {}) };
    if (command.miniature) {
      const combatant = result.encounter.combatants.find((entry) => entry.id === command.combatantId)!;
      associations[command.miniature.creatureId] = this.associationForCombatant(
        combatant,
        command.miniature,
        associations[command.miniature.creatureId],
        updatedAt,
      );
    }
    return this.persistState(
      current,
      { ...current.campaign.encounters, [result.encounter.id]: result.encounter },
      { ...current.campaign.gm, miniatureAssociations: associations },
      updatedAt,
    );
  }

  async associateMonster(command: Omit<EncounterMutationCommand, "action"> & {
    combatantId: string;
    monster: EncounterMonsterInput;
  }): Promise<CampaignSnapshot> {
    const current = await this.requireCurrent(command.expectedCampaignChecksum);
    const encounter = this.requireEncounter(current, command.encounterId);
    const updatedAt = command.updatedAt ?? new Date().toISOString();
    const result = applyEncounterCommand(encounter, {
      kind: "set-monster-association",
      combatantId: command.combatantId,
      monster: command.monster,
    }, { expectedRevision: command.expectedEncounterRevision, updatedAt });
    const associations = { ...(current.campaign.gm.miniatureAssociations ?? {}) };
    const combatant = result.encounter.combatants.find((entry) => entry.id === command.combatantId)!;
    if (combatant.taleSpireCreatureId) {
      const existing = associations[combatant.taleSpireCreatureId];
      associations[combatant.taleSpireCreatureId] = this.associationForCombatant(combatant, {
        creatureId: combatant.taleSpireCreatureId,
        displayName: combatant.taleSpireDisplayName ?? existing?.displayName ?? combatant.name,
        boardAssetId: combatant.taleSpireBoardAssetId ?? existing?.boardAssetId ?? "",
      }, existing, updatedAt);
      associations[combatant.taleSpireCreatureId]!.monster = structuredClone(command.monster);
    }
    return this.persistState(
      current,
      { ...current.campaign.encounters, [result.encounter.id]: result.encounter },
      { ...current.campaign.gm, miniatureAssociations: associations },
      updatedAt,
    );
  }

  async forgetMiniatureAssociation(
    creatureId: string,
    expectedCampaignChecksum: string,
    updatedAt = new Date().toISOString(),
  ): Promise<CampaignSnapshot> {
    const current = await this.requireCurrent(expectedCampaignChecksum);
    const associations = { ...(current.campaign.gm.miniatureAssociations ?? {}) };
    if (!associations[creatureId]) return current;
    delete associations[creatureId];
    return this.persistState(
      current,
      current.campaign.encounters,
      { ...current.campaign.gm, miniatureAssociations: associations },
      updatedAt,
    );
  }

  async associateCharacter(command: Omit<EncounterMutationCommand, "action"> & {
    combatantId: string; characterId: string;
  }): Promise<CampaignSnapshot> {
    const current = await this.requireCurrent(command.expectedCampaignChecksum);
    const character = current.campaign.characters[command.characterId];
    if (!character) throw new Error("CHARACTER_NOT_FOUND");
    const encounter = this.requireEncounter(current, command.encounterId);
    const previous = encounter.combatants.find((entry) => entry.id === command.combatantId);
    if (!previous?.taleSpireCreatureId) throw new Error("COMBATANT_MINIATURE_NOT_FOUND");
    const updatedAt = command.updatedAt ?? new Date().toISOString();
    const association: EncounterCombatant = {
      ...previous, kind: "player", characterId: character.id, taleSpireClientId: null,
      name: character.name, armorClass: character.combat.armorClass,
      hitPoints: structuredClone(character.combat.hitPoints), conditions: structuredClone(character.combat.conditions),
    };
    const result = applyEncounterCommand(encounter, {
      kind: "set-combatant-association", combatantId: previous.id, association,
    }, { expectedRevision: command.expectedEncounterRevision, updatedAt });
    const associations = { ...(current.campaign.gm.miniatureAssociations ?? {}) };
    associations[previous.taleSpireCreatureId] = this.associationForCombatant(association, {
      creatureId: previous.taleSpireCreatureId, displayName: previous.taleSpireDisplayName ?? previous.name,
      boardAssetId: previous.taleSpireBoardAssetId ?? "",
    }, associations[previous.taleSpireCreatureId], updatedAt);
    return this.persistState(current, { ...current.campaign.encounters, [encounter.id]: result.encounter },
      { ...current.campaign.gm, miniatureAssociations: associations }, updatedAt);
  }

  async clearCombatantAssociation(command: Omit<EncounterMutationCommand, "action"> & {
    combatantId: string;
  }): Promise<CampaignSnapshot> {
    const current = await this.requireCurrent(command.expectedCampaignChecksum);
    const encounter = this.requireEncounter(current, command.encounterId);
    const previous = encounter.combatants.find((entry) => entry.id === command.combatantId);
    if (!previous?.taleSpireCreatureId) throw new Error("COMBATANT_MINIATURE_NOT_FOUND");
    const updatedAt = command.updatedAt ?? new Date().toISOString();
    const result = applyEncounterCommand(encounter, {
      kind: "set-combatant-association", combatantId: previous.id,
      association: { ...previous, kind: "custom", name: previous.taleSpireDisplayName ?? previous.name,
        armorClass: null, hitPoints: { current: 1, maximum: 1, temporary: 0 }, conditions: [] },
    }, { expectedRevision: command.expectedEncounterRevision, updatedAt });
    const associations = { ...(current.campaign.gm.miniatureAssociations ?? {}) };
    associations[previous.taleSpireCreatureId] = {
      combatantName: null,
      displayName: previous.taleSpireDisplayName ?? previous.name,
      boardAssetId: previous.taleSpireBoardAssetId ?? "", monster: null, characterId: null, updatedAt,
    };
    return this.persistState(current, { ...current.campaign.encounters, [encounter.id]: result.encounter },
      { ...current.campaign.gm, miniatureAssociations: associations }, updatedAt);
  }

  async synchronizeTaleSpireInitiative(
    command: Omit<EncounterMutationCommand, "action"> & { queue: TaleSpireInitiativeQueueInput },
  ): Promise<CampaignSnapshot> {
    const current = await this.requireCurrent(command.expectedCampaignChecksum);
    const items = await Promise.all(command.queue.items
      .filter((item) => item.kind === "creature" && item.id.trim())
      .map(async (item) => {
        const creatureId = item.id.trim();
        const association = current.campaign.gm.miniatureAssociations?.[creatureId];
        const petRef=association?.monster?petReference(association.monster.definitionId):null;
        const petOwner=petRef?current.campaign.characters[petRef.characterId]:null;
        const pet=petOwner?.extras.find(e=>e.id===petRef?.extraId&&isPet(e));
        const petProfile=pet&&petOwner?petDefinition(petOwner.id,pet):null;
        const character = Object.values(current.campaign.characters).find((entry) =>
          association ? association.characterId === entry.id : entry.taleSpire?.creatureId === creatureId
        );
        const associatedCombatant: EncounterCombatant | undefined = character ? {
          kind: "player",
          id: await createRandomId("cmb"),
          taleSpireCreatureId: creatureId,
          taleSpireDisplayName: item.name.trim() || "Miniatura sin nombre",
          taleSpireBoardAssetId: character.taleSpire?.boardAssetId ?? association?.boardAssetId ?? null,
          name: character.name,
          initiative: null,
          order: 0,
          armorClass: character.combat.armorClass,
          hitPoints: {
            current: Math.max(0, Math.min(character.combat.hitPoints.current, character.combat.hitPoints.maximum)),
            maximum: character.combat.hitPoints.maximum,
            temporary: character.combat.hitPoints.temporary,
          },
          conditions: structuredClone(character.combat.conditions),
          visibleToPlayers: true,
          characterId: character.id,
          taleSpireClientId: null,
        } : association?.monster ? {
          kind: "monster",
          id: await createRandomId("cmb"),
          taleSpireCreatureId: creatureId,
          taleSpireDisplayName: item.name.trim() || "Miniatura sin nombre",
          taleSpireBoardAssetId: association.boardAssetId || null,
          name: association.combatantName ?? association.monster.name,
          initiative: null,
          order: 0,
          armorClass: petProfile?.armorClass??association.monster.armorClass,
          hitPoints: pet?structuredClone(pet.hitPoints):{ current: association.monster.hitPoints, maximum: association.monster.hitPoints, temporary: 0 },
          conditions: pet?structuredClone(pet.conditions):[],
          visibleToPlayers: true,
          monsterDefinitionId: association.monster.definitionId,
        } : undefined;
        return {
          creatureId,
          name: item.name.trim() || "Miniatura sin nombre",
          combatantId: await createRandomId("cmb"),
          ...(associatedCombatant ? { associatedCombatant } : {}),
        };
      }));
    const active = command.queue.items[command.queue.activeItemIndex];
    return (await this.apply({
      encounterId: command.encounterId,
      expectedEncounterRevision: command.expectedEncounterRevision,
      expectedCampaignChecksum: command.expectedCampaignChecksum,
      ...(command.updatedAt === undefined ? {} : { updatedAt: command.updatedAt }),
      action: {
        kind: "synchronize-talespire-initiative",
        queueKey: JSON.stringify([command.queue.items.map(item => [item.id, item.name, item.kind]), command.queue.activeItemIndex]),
        items,
        activeCreatureId: active?.kind === "creature" ? active.id : null,
        roundDelta: command.queue.roundDelta ?? 0,
        ...(command.queue.retainUnlisted === undefined ? {} : { retainUnlisted: command.queue.retainUnlisted }),
      },
    })).snapshot;
  }

  async synchronizeCharacters(
    expectedCampaignChecksum: string,
    updatedAt = new Date().toISOString(),
    encounterId?: string,
  ): Promise<CampaignSnapshot> {
    const current = await this.requireCurrent(expectedCampaignChecksum);
    let changed = false;
    const encounters = Object.fromEntries(Object.entries(current.campaign.encounters).map(([id, encounter]) => {
      if (encounterId && id !== encounterId) return [id, encounter];
      let encounterChanged = false;
      const combatants = encounter.combatants.map((combatant) => {
        if (combatant.kind !== "player" || !combatant.characterId) return combatant;
        const character = current.campaign.characters[combatant.characterId];
        if (!character) return combatant;
        const next = {
          ...combatant,
          name: character.name,
          armorClass: character.combat.armorClass,
          hitPoints: {
            current: Math.max(0, Math.min(character.combat.hitPoints.current, character.combat.hitPoints.maximum)),
            maximum: character.combat.hitPoints.maximum,
            temporary: character.combat.hitPoints.temporary,
          },
          conditions: structuredClone(character.combat.conditions),
        };
        if (JSON.stringify(next) !== JSON.stringify(combatant)) {
          changed = true;
          encounterChanged = true;
        }
        return next;
      });
      return [id, encounterChanged ? { ...encounter, revision: encounter.revision + 1, combatants, metadata: { ...encounter.metadata, updatedAt } } : encounter];
    }));
    return changed ? this.persist(current, encounters, updatedAt) : current;
  }

  async refreshMonsterDefinition(
    previousDefinitionId: string,
    monster: EncounterMonsterInput,
    expectedCampaignChecksum: string,
    updatedAt = new Date().toISOString(),
  ): Promise<CampaignSnapshot> {
    const current = await this.requireCurrent(expectedCampaignChecksum);
    let changed = false;
    const encounters = Object.fromEntries(Object.entries(current.campaign.encounters).map(([id, encounter]) => {
      let encounterChanged = false;
      const combatants = encounter.combatants.map((combatant) => {
        if (combatant.kind !== "monster" || combatant.monsterDefinitionId !== previousDefinitionId) return combatant;
        encounterChanged = true;
        changed = true;
        const wasAtMaximum = combatant.hitPoints.current === combatant.hitPoints.maximum;
        return {
          ...combatant,
          name: combatant.name,
          monsterDefinitionId: monster.definitionId,
          armorClass: monster.armorClass,
          hitPoints: {
            ...combatant.hitPoints,
            current: wasAtMaximum ? monster.hitPoints : Math.min(combatant.hitPoints.current, monster.hitPoints),
            maximum: monster.hitPoints,
          },
        };
      });
      return [id, encounterChanged ? { ...encounter, revision: encounter.revision + 1, combatants, metadata: { ...encounter.metadata, updatedAt } } : encounter];
    }));
    const associations = Object.fromEntries(Object.entries(current.campaign.gm.miniatureAssociations ?? {}).map(([id, association]) => [
      id,
      association.monster?.definitionId === previousDefinitionId
        ? { ...association, monster: structuredClone(monster), updatedAt }
        : association,
    ]));
    if (Object.values(current.campaign.gm.miniatureAssociations ?? {}).some((entry) => entry.monster?.definitionId === previousDefinitionId)) changed = true;
    return changed ? this.persistState(current, encounters, { ...current.campaign.gm, miniatureAssociations: associations }, updatedAt) : current;
  }

  private async requireCurrent(expectedChecksum: string): Promise<CampaignSnapshot> {
    const current = await loadCampaignVersion(this.repository, expectedChecksum);
    if (!current) throw new Error("CAMPAIGN_NOT_FOUND");
    if (current.checksum !== expectedChecksum) throw new CampaignRepositoryConflictError(expectedChecksum, current.checksum);
    return current;
  }

  private requireEncounter(snapshot: CampaignSnapshot, encounterId: string): Encounter {
    const encounter = snapshot.campaign.encounters[encounterId];
    if (!encounter) throw new EncounterNotFoundError(encounterId);
    return encounter;
  }

  private async persist(current: CampaignSnapshot, encounters: Record<string, Encounter>, updatedAt: string): Promise<CampaignSnapshot> {
    return this.persistState(current, encounters, current.campaign.gm, updatedAt);
  }

  private associationForCombatant(
    combatant: EncounterCombatant,
    miniature: EncounterMiniatureInput,
    existing: MiniatureAssociation | undefined,
    updatedAt: string,
  ): MiniatureAssociation {
    return {
      combatantName: combatant.name,
      displayName: miniature.displayName,
      boardAssetId: miniature.boardAssetId,
      monster: combatant.kind === "monster" ? {
        definitionId: combatant.monsterDefinitionId,
        name: existing?.monster?.definitionId === combatant.monsterDefinitionId ? existing.monster.name : combatant.name,
        armorClass: combatant.armorClass ?? 0,
        hitPoints: combatant.hitPoints.maximum,
      } : combatant.kind === "player" ? null : existing?.monster ?? null,
      characterId: combatant.kind === "player"
        ? combatant.characterId
        : combatant.kind === "monster" ? null : existing?.characterId ?? null,
      updatedAt,
    };
  }

  private async persistState(
    current: CampaignSnapshot,
    encounters: Record<string, Encounter>,
    gm: GmWorkspace,
    updatedAt: string,
  ): Promise<CampaignSnapshot> {
    const campaign = CampaignV2Schema.parse({
      ...current.campaign,
      revision: current.campaign.revision + 1,
      encounters,
      gm,
      metadata: { ...current.campaign.metadata, updatedAt },
    });
    return this.repository.save(synchronizePetCombatState(campaign,updatedAt), { kind: "checksum", checksum: current.checksum });
  }
}
