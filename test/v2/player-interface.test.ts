import { describe, expect, it } from "vitest";
import { CampaignApplication } from "../../src/application/campaign/campaign-application";
import { createCharacter } from "../../src/domain/character/create-character";
import type { CharacterSpellV2, SpellDefinition } from "../../src/domain/character/character-spell-model";
import { normalizeEquipmentDefinition } from "../../src/domain/equipment/equipment-catalog";
import { normalizeMonsterDefinition } from "../../src/domain/monsters/monster-catalog";
import type { CampaignSnapshot } from "../../src/application/ports/campaign-repository";
import { InMemoryCampaignRepository } from "../../src/infrastructure/persistence/in-memory-campaign-repository";
import { BrowserApp, clampMerchantQuantity, combineRollModes, consumeManualRollMode, describeCharacterChanges, experienceProgress, formatCurrencyInLargestDenominations, inspiredRollMode, isValidHitPointAmount, merchantBalancePreview, strengthBasedIntimidationModifier, toggleManualRollMode, toggleManualRollModeLock, type BrowserAppRuntime, type ManualRollModeState } from "../../src/ui/browser-app";
import type { TaleSpireTransportDiagnostics } from "../../src/infrastructure/talespire/talespire-player-collaboration";
import type { GmShop } from "../../src/domain/gm/gm-global-content";
import type { MerchantDifficultyBreakdown } from "../../src/domain/commerce/merchant-interaction";

interface BrowserAppViewHarness {
  sheetMode: "play" | "edit";
  activeSheetTab: "summary" | "actions" | "spells" | "inventory" | "interactions" | "extras";
  customSpells: SpellDefinition[];
  customEquipment: ReturnType<typeof normalizeEquipmentDefinition>[];
  customShops: GmShop[];
  customMonsters: ReturnType<typeof normalizeMonsterDefinition>[];
  activeMerchantName: string | null;
  merchantMode: "buy" | "sell";
  merchantCartQuantities: Map<string, number>;
  merchantCartReviewShopName: string | null;
  preparedMerchantRoll: { shopName: string; label: string; challenge: "persuasion" | "intimidation" | "pilfer" | "assault" | "plant-evidence"; difficulty: number; rollExpression: string; breakdown: MerchantDifficultyBreakdown; selections: { item: ReturnType<typeof createCharacter>["inventory"][number]; quantity: number; unitPriceCopper: number }[]; execute: (difficulty: number, selections: { item: ReturnType<typeof createCharacter>["inventory"][number]; quantity: number; unitPriceCopper: number }[]) => Promise<void> } | null;
  includeUnknownSpells: boolean;
  spellPropertyFilters: Set<string>;
  spellTagFilters: Set<string>;
  spellClassFilters: Set<string>;
  spellSearch: string;
  showSpellDescriptions: boolean;
  expandedSpellDescriptions: Set<string>;
  inventoryFilters: Set<string>;
  inventoryTagFilters: Set<string>;
  inventoryRarityFilters: Set<string>;
  inventorySearch: string;
  includeUnownedInventory: boolean;
  showInventoryDescriptions: boolean;
  armedInspirationCharacterIds: Set<string>;
  manualRollModes: Map<string, ManualRollModeState>;
  combatExecutions: Map<string, Set<"attack" | "damage">>;
  combatExecutionDamage: Map<string, string>;
  snapshot: CampaignSnapshot | null;
  selectedCharacterId: string | null;
  undoStacks: Map<string, unknown[]>;
  redoStacks: Map<string, unknown[]>;
  actionLogs: Map<string, { id: number; label: string; occurredAt: string; kind: "action" }[]>;
  notifications: { id: number; kind: "success" | "error"; text: string; occurredAt: string }[];
  unreadImportantNotifications: number;
  transportDiagnostics: TaleSpireTransportDiagnostics | null;
  handleRemoteCampaignChange(snapshot: CampaignSnapshot): void;
  renderCharacterForm(character: ReturnType<typeof createCharacter>): string;
  renderNotificationCenter(): string;
}

function spell(id: string, name: string, prepared: boolean, definition: SpellDefinition | null = null, level = definition?.level ?? 1): CharacterSpellV2 {
  return {
    id,
    order: 0,
    name,
    level,
    prepared,
    definition,
    casting: null,
    effect: { description: "", active: false },
  };
}

const ritualDefinition: SpellDefinition = {
  name: "Omega ritual",
  level: 1,
  description: "Una prueba ritual.",
  higherLevels: "",
  range: "30 pies",
  components: "V, S",
  material: "",
  ritual: true,
  duration: "10 minutos",
  concentration: false,
  castingTime: "1 acción",
  school: "Adivinación",
  classes: ["wizard"],
  attackType: "none",
  saveAbility: "",
  damageExpression: "",
  upcastDamageExpression: "",
  addAbilityModifier: false,
  damageType: "",
  year: "2014",
  catalog: null,
};

function harness(runtime: Partial<BrowserAppRuntime> = {}): BrowserAppViewHarness {
  const app = new BrowserApp(
    {} as HTMLElement,
    new CampaignApplication(new InMemoryCampaignRepository()),
    {
      storageLabel: "test",
      diceRoller: {
        roll: async () => ({ kind: "rolled", summary: "ok", totals: [10] }),
      },
      ...runtime,
    },
  );
  return app as unknown as BrowserAppViewHarness;
}

describe("player interface shell", () => {
  it.each([
    ['strength','FUE'], ['dexterity','DES'], ['constitution','CON'],
    ['intelligence','INT'], ['wisdom','SAB'], ['charisma','CAR'],
  ])('shows the save icon, target ability and DC for %s in play and edit', (ability, short) => {
    const view=harness(),character=createCharacter('chr_11111111111111111111111111111111','Conjurador','2026-11-21T12:00:00.000Z');
    character.abilities.intelligence=16;character.spellcasting.ability='intelligence';
    character.spellcasting.spells=[spell('spl_11111111111111111111111111111111','Efecto con salvación',true,{...ritualDefinition,name:'Efecto con salvación',attackType:'save',saveAbility:ability})];
    view.activeSheetTab='spells';
    for(const mode of ['play','edit'] as const){
      view.sheetMode=mode;
      expect(view.renderCharacterForm(character)).toMatch(new RegExp(`class="save-difficulty"[^>]*><svg[^>]*data-next-icon="shield-check"[\\s\\S]*?</svg><span>${short} 13</span>`));
    }
  });

  it("shows effective ability scores in play while keeping editable base scores", () => {
    const view = harness();
    const character = createCharacter(
      "chr_11111111111111111111111111111111", "Hero", "2026-07-26T00:00:00.000Z",
    );
    character.inventory = [{
      ...normalizeEquipmentDefinition({ name: "Ring", bonuses: [
        { category: "attributes", key: "strength", value: 2 },
      ] }),
      id: "inv_22222222222222222222222222222222", order: 0, group: "equipment", equipped: true,
    }];
    const html = view.renderCharacterForm(character);
    expect(html).toContain('<strong>+1</strong><small title="Base: 10">12</small>');
    view.sheetMode = "edit";
    expect(view.renderCharacterForm(character)).toMatch(/name="strength"[^>]*value="10"/);
    expect(character.abilities.strength).toBe(10);
  });

  it("starts as a compact play sheet with stable section navigation", () => {
    const view = harness();
    const character = createCharacter(
      "chr_11111111111111111111111111111111",
      "Hero",
      "2026-07-26T00:00:00.000Z",
    );
    const html = view.renderCharacterForm(character);

    expect(html).toContain('data-sheet-mode="play"');
    expect(html).toContain('id="character-title-select"');
    expect(html).toContain('id="character-color"');
    expect(html).toContain('<details class="color-picker menu-color-picker"><summary title="Cambiar color del personaje"><span>Color</span>');
    expect(html).toContain('data-character-color-value="#6f96c4"');
    expect(html).toContain('id="apply-character-color"');
    expect(html).toContain('aria-label="Color hexadecimal"');
    expect(html).toContain('data-history-action="undo"');
    expect(html).toContain('data-history-action="redo"');
    expect(html).toContain('class="action-log"');
    expect(html).not.toContain("Último log");
    expect(html).toContain('class="connection-indicators"');
    expect(html).toContain('data-tooltip="Comprobando servidor externo…"');
    expect(html).toContain('<svg viewBox="0 0 24 24"');
    expect(html.indexOf('data-report-issue')).toBeLessThan(html.indexOf('<details class="notification-center'));
    expect(html).toContain("data-open-persistence");
    expect(html).toContain('class="notification-center ');
    expect(html).not.toContain('id="miniature-thumbnail"');
    expect(html.indexOf('class="sheet-menu"')).toBeLessThan(html.indexOf('class="mode-switch"'));
    expect(html).toContain('data-active-sheet-tab="summary"');
    expect(html).not.toContain('data-sheet-tab="initiative"');
    for (const tab of ["summary", "actions", "spells", "inventory", "traits", "notes", "extras"]) {
      expect(html).toContain(`data-sheet-tab="${tab}"`);
    }
    expect(html).toContain('<span>Acciones</span>');
    expect(html).toContain('<span>Conjuros</span>');
    expect(html.indexOf('data-sheet-tab="actions"')).toBeLessThan(html.indexOf('data-sheet-tab="spells"'));
    expect(html).toContain('aria-label="Características, habilidades y salvaciones"');
    expect(html).toContain('class="character-facts"');
    expect(html).toContain('class="character-fact placeholder" aria-label="Clase: sin configurar">Clase</span>');
    expect(html).toContain('data-roll-name="Prueba de FUE"');
    expect(html).not.toContain('id="character-form"');

    character.identity.className = "Mago";
    const configured = view.renderCharacterForm(character);
    expect(configured).toContain('class="character-fact" aria-label="Clase: Mago">Mago</span>');
    expect(configured).not.toContain('aria-label="Clase: Mago">Clase</span>');

    view.sheetMode = "edit";
    const editor = view.renderCharacterForm(character);
    for (const field of ["className", "subclass", "species", "subrace", "background", "alignment"]) {
      expect(editor).toContain(`name="${field}"`);
    }
    expect(editor).not.toContain('name="playerName"');
  });

  it("groups additional proficiencies by type instead of rendering one flat bag of tags", () => {
    const view = harness();
    const character = createCharacter(
      "chr_10101010101010101010101010101010",
      "Grouped Hero",
      "2026-08-15T00:00:00.000Z",
    );
    character.proficiencies.weapons = ["Armas simples", "Espadas largas"];
    character.proficiencies.armor = ["Armaduras ligeras"];
    character.proficiencies.tools = ["Herramientas de ladrón"];

    const html = view.renderCharacterForm(character);

    expect(html).toContain('class="play-section proficiency-section"');
    expect(html).toContain('data-proficiency-group="weapons"');
    expect(html).toContain('data-proficiency-group="armor"');
    expect(html).toContain('data-proficiency-group="tools"');
    expect(html).toContain('data-proficiency-group="languages"');
    expect(html).toContain("Espadas largas");
    expect(html).toContain("Herramientas de ladrón");
    expect(html).toContain('<span class="muted">Ninguna</span>');
    expect(html).not.toContain("Arma: Armas simples");
  });

  it("shows every session message but counts only unread errors", () => {
    const view = harness();
    view.notifications = [
      { id: 1, kind: "success", text: "Guardado correctamente", occurredAt: "2026-08-05T12:00:00.000Z" },
      { id: 2, kind: "error", text: "Conflicto remoto", occurredAt: "2026-08-05T12:01:00.000Z" },
    ];
    view.unreadImportantNotifications = 1;

    const html = view.renderNotificationCenter();
    expect(html).toContain("Guardado correctamente");
    expect(html).toContain("Conflicto remoto");
    expect(html).toContain('class="notification-badge">1</strong>');
    expect(html).toContain('class="notification-center has-unread"');
    expect(html).toContain('<svg viewBox="0 0 24 24"');
  });

  it("describes changed fields and their new values for the action log", () => {
    const before = createCharacter("chr_22222222222222222222222222222222", "Hero", "2026-08-05T00:00:00.000Z");
    const after = structuredClone(before);
    after.identity.background = "Soldado";
    after.combat.hitPoints.current = 7;
    expect(describeCharacterChanges(before, after)).toEqual([
      "Identidad › Trasfondo → “Soldado”",
      "Combate › Puntos de golpe › Actual → 7",
    ]);
  });

  it("shows TaleSpire transport diagnostics only when collaboration is available", () => {
    const view = harness({
      runSyncTransportProbe: async () => undefined,
      refreshSyncPeers: async () => undefined,
      subscribeTransportDiagnostics: () => () => undefined,
    });
    view.transportDiagnostics = {
      ownClientId: "local",
      peers: [{ id: "remote", label: "Ana", clientMode: "player" }],
      probes: [{
        probeId: "probe_1",
        targetClientId: "remote",
        targetLabel: "Ana",
        requestedCharacters: 480,
        sentCharacters: 480,
        receivedCharacters: 480,
        roundTripMs: 12,
        status: "received",
        error: null,
        startedAt: "2026-07-26T00:00:00.000Z",
      }],
      updatedAt: "2026-07-26T00:00:00.000Z",
    };
    const html = view.renderCharacterForm(createCharacter(
      "chr_12121212121212121212121212121212",
      "Hero",
      "2026-07-26T00:00:00.000Z",
    ));

    expect(html).toContain("Diagnóstico de sincronización");
    expect(html).toContain("Ana");
    expect(html).toContain('id="sync-probe-size"');
    expect(html).toContain('value="480" selected');
    expect(html).toContain('value="500"');
    expect(html).toContain('id="run-sync-probe"');
    expect(html).toContain('data-probe-status="received"');
    expect(html).toContain("480 car. → 480 car.");
    expect(html).toContain("12 ms");
  });

  it("renders compact hit-point controls and the three inspiration states", () => {
    const view = harness();
    const character = createCharacter(
      "chr_88888888888888888888888888888888",
      "Inspired Hero",
      "2026-07-26T00:00:00.000Z",
    );
    character.combat.hitPoints = { current: 12, maximum: 20, temporary: 3 };
    character.currency = { platinum: 0, gold: 0, electrum: 0, silver: 0, copper: 1_199 };
    character.combat.conditions = [{
      id: "cnd_11111111111111111111111111111111",
      key: "poisoned",
      label: "Envenenado",
      level: null,
      addedAt: "2026-07-26T00:00:00.000Z",
    }];

    const inactive = view.renderCharacterForm(character);
    expect(inactive).toContain('<span>PG total</span><strong>15<small> / 20</small>');
    expect(inactive).toContain("12<b> + 3</b><small> / 20</small>");
    expect(inactive).toContain("--hp-level:60%");
    expect(inactive).toContain("--hp-temp-level:15%;--hp-temp-bottom:60%");
    expect(inactive).toContain('role="meter" aria-label="Puntos de golpe"');
    expect(inactive.indexOf('data-resource-action="temporary"')).toBeLessThan(inactive.indexOf('data-resource-action="heal"'));
    expect(inactive.indexOf('data-resource-action="heal"')).toBeLessThan(inactive.indexOf('id="resource-amount"'));
    expect(inactive.indexOf('id="resource-amount"')).toBeLessThan(inactive.indexOf('data-resource-action="damage"'));
    expect(inactive).toContain('class="inspiration-button hero-inspiration inactive"');
    expect(inactive).toContain("<strong>Activar</strong>");
    expect(inactive).toContain('class="hero-hit-points"');
    expect(inactive).toContain('class="header-stat-button hero-initiative roll-button"');
    expect(inactive).toContain("<span>INIC</span>");
    expect(inactive).toContain('class="hero-currency-indicator"');
    expect(inactive).toContain('class="hero-vitals sheet-hero-secondary"');
    expect(inactive).toContain('aria-label="Ventaja o desventaja manual para tiradas d20"');
    expect(inactive).not.toContain('data-manual-roll-mode="normal"');
    expect(inactive).toContain('data-manual-roll-mode="advantage" class="hero-roll-mode-toggle " aria-pressed="false"');
    expect(inactive).toContain('data-manual-roll-mode="disadvantage" class="hero-roll-mode-toggle " aria-pressed="false"');
    expect(inactive).toContain('data-manual-roll-lock="advantage" class="hero-roll-mode-lock " aria-pressed="false"');
    expect(inactive.indexOf('class="header-stat-button hero-initiative')).toBeLessThan(inactive.indexOf('class="hero-roll-modes"'));
    expect(inactive.indexOf('class="hero-roll-modes"')).toBeLessThan(inactive.indexOf('class="inspiration-button hero-inspiration'));
    expect(inactive).toContain('title="1 PPL, 1 PO, 1 PE, 4 PP, 9 PC"');
    expect(inactive).not.toContain("1199 PC");
    for (const coin of ["platinum", "gold", "electrum", "silver", "copper"]) {
      expect(inactive).toContain(`data-coin-kind="${coin}"`);
    }
    expect(inactive).not.toContain('class="coin-icon"');
    expect(inactive).not.toContain('id="currency-denomination"');
    expect(inactive.indexOf('class="death-save-control"')).toBeLessThan(inactive.indexOf('class="condition-toggle-panel"'));
    expect(inactive.indexOf('class="ability-cards"')).toBeLessThan(inactive.indexOf('class="passive-score-strip"'));
    expect(inactive.indexOf('class="passive-score-strip"')).toBeLessThan(inactive.indexOf('class="checks-roll-layout"'));
    expect(inactive.indexOf('class="checks-roll-layout"')).toBeLessThan(inactive.indexOf('class="condition-toggle-panel"'));
    expect(inactive).toContain('aria-label="Velocidad: 30 ft">30 ft</span>');
    expect(inactive).toContain('<span>Percepción</span><strong>10</strong>');
    expect(inactive).toContain('class="level-progress-card"');
    expect(inactive).toContain('data-gain-experience');
    expect(inactive).toContain('class="level-progress-ring has-tooltip" data-tooltip="0 PX actuales · faltan 300 PX para el nivel 2"');
    expect(inactive).not.toContain('class="level-experience"');
    expect(inactive.indexOf('class="level-progress-card"')).toBeLessThan(inactive.indexOf('class="health-control"'));
    expect(inactive.indexOf('class="health-control"')).toBeLessThan(inactive.indexOf('class="death-save-control"'));
    expect(inactive.indexOf('class="death-save-control"')).toBeLessThan(inactive.indexOf('class="character-facts"'));
    expect(inactive.indexOf('class="death-save-meter"')).toBeLessThan(inactive.indexOf('class="death-save-actions"'));
    expect(inactive.indexOf('class="death-save-title"')).toBeLessThan(inactive.indexOf('data-add-death-save="success"'));
    expect(inactive).toContain('class="condition-toggle active" data-toggle-condition="poisoned"');
    expect(inactive.indexOf('data-toggle-condition="poisoned"')).toBeLessThan(inactive.indexOf('data-toggle-condition="blinded"'));
    expect(inactive.indexOf(">Acelerar</button>")).toBeLessThan(inactive.indexOf(">Agarrado</button>"));
    expect(inactive).toContain("Descanso corto");
    expect(inactive).toContain("Descanso largo");
    expect(inactive).toContain('<span>Descanso</span><strong>corto</strong>');
    expect(inactive).toContain('<span>Descanso</span><strong>largo</strong>');
    expect(inactive.indexOf('class="hero-rest-buttons"')).toBeLessThan(inactive.indexOf('class="sheet-tabs"'));
    expect(inactive).not.toContain("Descansos y recursos secundarios");
    expect(inactive).not.toContain("Dados de golpe");
    expect(inactive).not.toContain("Agotamiento");
    expect(inactive).not.toContain("<h2>Monedas</h2>");
    expect(inactive).not.toContain("<h2>Habilidades</h2>");
    expect(inactive).not.toContain("<h2>Salvaciones</h2>");
    for (const ability of ["FUE", "DES", "CON", "INT", "SAB", "CAR"]) expect(inactive).toContain(`Sal. de ${ability}`);
    expect(inactive).not.toContain("Sal. de Fuerza");

    view.activeSheetTab = "inventory";
    const inventory = view.renderCharacterForm(character);
    expect(inventory).not.toContain('class="inventory-currency-panel"');
    expect(inventory).toContain('class="inventory-resource-row"');
    expect(inventory).toContain('class="spell-search-row inventory-search-row"');
    expect(inventory).toContain('<details class="currency-manager">');
    expect(inventory).toContain('<summary class="inventory-utility-button">Monedas</summary>');
    expect(inventory).toContain('data-reset-currency-controls');
    expect(inventory).toContain('data-close-currency-manager');
    for (const coin of ["platinum", "gold", "electrum", "silver", "copper"]) {
      expect(inventory).toContain(`data-currency-control="${coin}"`);
      expect(inventory).toContain(`data-currency-amount="${coin}" type="number" min="0" step="1" value="0"`);
    }
    expect(inventory).toContain('data-currency-batch-target');
    expect(inventory).toContain('data-currency-batch-action="add" disabled>Agregar</button>');
    expect(inventory).toContain('data-currency-batch-action="remove" disabled>Quitar</button>');
    expect(inventory).toContain('data-currency-batch-action="transfer" disabled>Transferir</button>');
    expect(inventory).not.toContain('PPL · Platino');
    expect(inventory).not.toContain('class="currency-readout"');
    expect(inventory).not.toContain('>Cantidad</span>');
    expect(inventory).not.toContain('class="inventory-quick-control object-quick-add"');
    expect(inventory).not.toContain('<select id="quick-inventory-name"');
    expect(inventory).not.toContain('data-quick-add-inventory');
    expect(inventory).not.toContain('<h3>Agregar objeto</h3>');
    expect(inventory).toContain('class="inventory-weight-meter');
    expect(inventory).toContain('role="meter" aria-label="Peso transportado"');
    expect(inventory).toContain('id="inventory-search"');
    expect(inventory).toContain('data-toggle-inventory-descriptions');
    expect(inventory).toContain('data-include-unowned-inventory');
    expect(inventory).not.toContain("CA calculada por equipo");
    expect(inventory).not.toMatch(/<span>CA /);
    expect(inventory).not.toContain('data-currency-direction');
    expect(inventory).not.toContain('data-transfer-currency=');
    expect(inventory.indexOf('id="inventory-search"')).toBeLessThan(inventory.indexOf('data-toggle-inventory-descriptions'));
    expect(inventory.indexOf('data-toggle-inventory-descriptions')).toBeLessThan(inventory.indexOf('class="inventory-resource-row"'));
    expect(inventory.indexOf('class="currency-manager"')).toBeLessThan(inventory.indexOf('class="inventory-attunement-control"'));
    expect(inventory.indexOf('class="inventory-attunement-control"')).toBeLessThan(inventory.indexOf('class="inventory-weight-meter'));
    view.sheetMode = "edit";
    expect(view.renderCharacterForm(character)).toContain('data-currency-control="platinum"');
    view.sheetMode = "play";
    view.activeSheetTab = "summary";

    character.combat.inspiration = true;
    const available = view.renderCharacterForm(character);
    expect(available).toContain('class="inspiration-button hero-inspiration available"');
    expect(available).toContain("<strong>Usar</strong>");

    view.armedInspirationCharacterIds.add(character.id);
    const armed = view.renderCharacterForm(character);
    expect(armed).toContain('class="inspiration-button hero-inspiration armed"');
    expect(armed).toContain("<strong>Desactivar</strong>");
    expect(armed).toContain("Próxima tirada");
    expect(inspiredRollMode("normal")).toBe("advantage");
    expect(inspiredRollMode("advantage")).toBe("advantage");
    expect(inspiredRollMode("disadvantage")).toBe("normal");
    expect(combineRollModes("normal", "advantage")).toBe("advantage");
    expect(combineRollModes("advantage", "disadvantage")).toBe("normal");
    view.manualRollModes.set(character.id, { mode: "disadvantage", locked: true });
    const manualDisadvantage = view.renderCharacterForm(character);
    expect(manualDisadvantage).toContain('data-manual-roll-mode="disadvantage" class="hero-roll-mode-toggle active" aria-pressed="true"');
    expect(manualDisadvantage).toContain('data-manual-roll-lock="disadvantage" class="hero-roll-mode-lock active" aria-pressed="true"');
    const advantage = toggleManualRollMode(null, "advantage");
    expect(advantage).toEqual({ mode: "advantage", locked: false });
    expect(consumeManualRollMode(advantage)).toBeNull();
    const lockedAdvantage = toggleManualRollModeLock(advantage, "advantage");
    expect(lockedAdvantage).toEqual({ mode: "advantage", locked: true });
    expect(consumeManualRollMode(lockedAdvantage)).toEqual(lockedAdvantage);
    expect(toggleManualRollMode(lockedAdvantage, "disadvantage")).toEqual({ mode: "disadvantage", locked: false });
    expect(toggleManualRollMode(lockedAdvantage, "advantage")).toBeNull();
    expect(strengthBasedIntimidationModifier({
      abilityModifiers: { strength: 4, charisma: 1 },
      skills: { intimidation: 5 },
    })).toBe(8);
    expect(isValidHitPointAmount("1")).toBe(true);
    expect(isValidHitPointAmount("0")).toBe(false);
    expect(isValidHitPointAmount("-2")).toBe(false);
    expect(isValidHitPointAmount("1.5")).toBe(false);
    expect(isValidHitPointAmount("")).toBe(false);

    character.combat.deathSaves = { successes: 2, failures: 1 };
    const deathSaves = view.renderCharacterForm(character);
    expect(deathSaves).toContain('data-add-death-save="success"');
    expect(deathSaves).toContain('data-add-death-save="failure"');
    expect(deathSaves).toContain('data-reset-death-saves');
    expect(deathSaves.match(/death-save-mark success achieved/g)).toHaveLength(2);
    expect(deathSaves.match(/death-save-mark success pending/g)).toHaveLength(1);
    expect(deathSaves.match(/death-save-mark failure achieved/g)).toHaveLength(1);
    expect(deathSaves.match(/death-save-mark failure pending/g)).toHaveLength(2);
    expect(deathSaves).not.toContain("2✓ · 1✕");
  });

  it("formats commerce values with the largest denominations and previews proportional balances", () => {
    expect(formatCurrencyInLargestDenominations(1_299)).toBe("1 PPL · 2 PO · 1 PE · 4 PP · 9 PC");
    expect(formatCurrencyInLargestDenominations(240)).toBe("2 PO · 4 PP");
    expect(formatCurrencyInLargestDenominations(0)).toBe("0 PC");
    expect(merchantBalancePreview(4, 1, "sell")).toEqual({
      currentAmount: 4,
      adjustmentAmount: 1,
      resultingAmount: 5,
      currentShare: 80,
      adjustmentShare: 20,
    });
    expect(merchantBalancePreview(4, 1, "buy")).toEqual({
      currentAmount: 3,
      adjustmentAmount: 1,
      resultingAmount: 3,
      currentShare: 75,
      adjustmentShare: 25,
    });
    expect(merchantBalancePreview(0, 0, "buy")).toMatchObject({ currentShare: 100, adjustmentShare: 0 });
    expect(clampMerchantQuantity(12, 5)).toBe(5);
    expect(clampMerchantQuantity(-3, 5)).toBe(0);
    expect(clampMerchantQuantity(3.8, 5)).toBe(3);
    expect(clampMerchantQuantity(Number.NaN, 5)).toBe(0);
  });

  it("calculates circular experience progress between 5e levels", () => {
    expect(experienceProgress(3, 1_800)).toEqual({ level: 3, current: 1_800, next: 2_700, percent: 50 });
    expect(experienceProgress(20, 355_000)).toEqual({ level: 20, current: 355_000, next: null, percent: 100 });
  });

  it("shows compact object and currency transfers and keeps history scoped by character", () => {
    const view = harness();
    const source = createCharacter(
      "chr_13131313131313131313131313131313",
      "Origen",
      "2026-07-26T00:00:00.000Z",
    );
    const target = createCharacter(
      "chr_14141414141414141414141414141414",
      "Destino",
      "2026-07-26T00:00:00.000Z",
    );
    source.inventory = [{
      ...normalizeEquipmentDefinition({ name: "Cuerda" }),
      id: "inv_13131313131313131313131313131313",
      order: 0,
      group: "backpack",
      quantity: 2,
      unitWeight: 2,
      description: "Una cuerda resistente para trepar.",
    }];
    view.snapshot = {
      checksum: "checksum",
      campaign: {
        schemaVersion: 2,
        id: "cmp_13131313131313131313131313131313",
        revision: 0,
        characters: { [source.id]: source, [target.id]: target },
        encounters: {},
        gm: { noteGroups: [], randomTables: [], googleDocsUrl: "", miniatureAssociations: {} },
        metadata: { createdAt: "2026-07-26T00:00:00.000Z", updatedAt: "2026-07-26T00:00:00.000Z" },
      },
    };
    view.selectedCharacterId = source.id;
    view.activeSheetTab = "inventory";
    view.actionLogs.set(source.id, [{ id: 1, label: "Acción de Origen", occurredAt: "2026-07-26T12:00:00.000Z", kind: "action" }]);
    view.actionLogs.set(target.id, [{ id: 2, label: "Acción de Destino", occurredAt: "2026-07-26T12:01:00.000Z", kind: "action" }]);
    view.undoStacks.set(source.id, [{}]);

    const sourceHtml = view.renderCharacterForm(source);
    expect(sourceHtml).not.toContain('id="inventory-transfer-asset"');
    expect(sourceHtml).toContain('data-currency-control="gold"');
    expect(sourceHtml).toContain('data-currency-amount="gold" type="number" min="0" step="1" value="0"');
    expect(sourceHtml).toContain('data-currency-batch-target');
    expect(sourceHtml).toContain(`value="${target.id}">Destino</option>`);
    expect(sourceHtml).toContain('data-currency-batch-action="transfer" disabled');
    expect(sourceHtml).not.toContain('class="inventory-management-lower"');
    expect(sourceHtml).toContain('class="inventory-attunement-control"');
    expect(sourceHtml).toContain('espacios libres');
    expect(sourceHtml).toContain('class="inventory-weight-composition"');
    expect(sourceHtml).toContain('data-inventory-tone="gear" style="--weight-segment:');
    expect(sourceHtml).toContain('data-item-transfer-target');
    expect(sourceHtml).toContain('data-item-transfer-quantity');
    expect(sourceHtml).toContain('data-transfer-inventory-item disabled');
    expect(sourceHtml).toContain('data-inventory-quantity-input type="number"');
    expect(sourceHtml).toContain('class="inventory-state-toggle " data-inventory-action="equip"');
    expect(sourceHtml).toContain('class="inventory-dense-list"');
    expect(sourceHtml).toContain('class="spell-description inventory-description');
    expect(sourceHtml).toContain('data-inventory-tone="gear"');
    expect(sourceHtml).toContain("Una cuerda resistente para trepar.");
    expect(sourceHtml).toContain("Acción de Origen");
    expect(sourceHtml).not.toContain("Acción de Destino");
    expect(sourceHtml).not.toMatch(/data-history-action="undo"[^>]*disabled/);

    view.selectedCharacterId = target.id;
    const targetHtml = view.renderCharacterForm(target);
    expect(targetHtml).toContain("Acción de Destino");
    expect(targetHtml).not.toContain("Acción de Origen");
    expect(targetHtml).toMatch(/data-history-action="undo"[^>]*disabled/);
  });

  it("applies another player's campaign update without remounting or changing the selected character", () => {
    const view = harness();
    const other = createCharacter(
      "chr_17171717171717171717171717171717",
      "Otro jugador",
      "2026-07-26T00:00:00.000Z",
    );
    const selected = createCharacter(
      "chr_18181818181818181818181818181818",
      "Seleccionado",
      "2026-07-26T00:00:00.000Z",
    );
    const base: CampaignSnapshot = {
      checksum: "base-checksum",
      campaign: {
        schemaVersion: 2,
        id: "cmp_17171717171717171717171717171717",
        revision: 0,
        characters: { [other.id]: other, [selected.id]: selected },
        encounters: {},
        gm: { noteGroups: [], randomTables: [], googleDocsUrl: "", miniatureAssociations: {} },
        metadata: { createdAt: "2026-07-26T00:00:00.000Z", updatedAt: "2026-07-26T00:00:00.000Z" },
      },
    };
    view.snapshot = base;
    view.selectedCharacterId = selected.id;
    view.activeSheetTab = "inventory";
    let renders = 0;
    (view as unknown as { render: () => void }).render = () => { renders += 1; };

    const otherUpdated = structuredClone(base);
    otherUpdated.checksum = "other-updated-checksum";
    otherUpdated.campaign.revision += 1;
    otherUpdated.campaign.characters[other.id]!.revision += 1;
    otherUpdated.campaign.characters[other.id]!.name = "Otro jugador actualizado";
    view.handleRemoteCampaignChange(otherUpdated);

    expect(view.snapshot).toBe(otherUpdated);
    expect(view.selectedCharacterId).toBe(selected.id);
    expect(view.activeSheetTab).toBe("inventory");
    expect(renders).toBe(0);

    const selectedUpdated = structuredClone(otherUpdated);
    selectedUpdated.checksum = "selected-updated-checksum";
    selectedUpdated.campaign.revision += 1;
    selectedUpdated.campaign.characters[selected.id]!.revision += 1;
    selectedUpdated.campaign.characters[selected.id]!.name = "Seleccionado actualizado";
    view.handleRemoteCampaignChange(selectedUpdated);

    expect(view.snapshot).toBe(selectedUpdated);
    expect(view.selectedCharacterId).toBe(selected.id);
    expect(renders).toBe(1);
  });

  it("combines inventory filters with AND and exposes unowned catalog objects as add-only cards", () => {
    const view = harness();
    const character = createCharacter(
      "chr_15151515151515151515151515151515",
      "Catalog Hero",
      "2026-07-26T00:00:00.000Z",
    );
    view.activeSheetTab = "inventory";
    view.customEquipment = [{ ...normalizeEquipmentDefinition({
      name: "Elixir de prueba",
      category: "potion",
      rarity: { index: "rare" },
      description: "Recupera vitalidad temporal.",
    }), catalog: {
      contentKey: "equipment:test-elixir", origin: "gm",
      tags: ["alquimia", "curación"], revision: 0,
    } }];
    const hiddenCatalog = view.renderCharacterForm(character);
    expect(hiddenCatalog).not.toContain('data-add-catalog-inventory="Elixir de prueba"');
    view.includeUnownedInventory = true;
    view.inventorySearch = "elixir";
    view.inventoryFilters = new Set(["consumable", "usable"]);

    const matching = view.renderCharacterForm(character);
    expect(matching).toContain('class="inventory-row  catalog-item inventory-disabled"');
    expect(matching).toContain('data-add-catalog-inventory="Elixir de prueba"');
    expect(matching).toContain("Recupera vitalidad temporal.");
    expect(matching).toContain('data-inventory-tone="consumable"');
    expect(matching).toContain('data-inventory-tag-filter="alquimia"');
    expect(matching).toContain('data-inventory-rarity-filter="rare"');
    expect(matching).toContain('data-rarity="rare">Raro</em>');

    view.inventoryTagFilters.add("alquimia");
    view.inventoryRarityFilters.add("rare");
    expect(view.renderCharacterForm(character)).toContain('data-add-catalog-inventory="Elixir de prueba"');
    view.inventoryTagFilters.clear();
    view.inventoryRarityFilters.clear();

    view.inventoryFilters.add("weapon");
    const excludedByAnd = view.renderCharacterForm(character);
    expect(excludedByAnd).not.toContain('data-add-catalog-inventory="Elixir de prueba"');
    expect(excludedByAnd).toContain("No hay objetos con las características seleccionadas");
  });

  it("only presents item effects while their equipment requirements are active", () => {
    const view = harness();
    const character = createCharacter(
      "chr_15151515151515151515151515151515",
      "Delerion",
      "2026-08-31T00:00:00.000Z",
    );
    const { rarity: _rarity, ...definition } = normalizeEquipmentDefinition({ name: "Daga del Umbral" });
    character.inventory = [{
      ...definition,
      id: "inv_15151515151515151515151515151515",
      order: 0,
      group: "equipment",
      equipped: false,
      attuned: false,
      requiresAttunement: true,
      effect: { description: "Efecto que no debe quedar activo", active: true },
    }];

    const unequipped = view.renderCharacterForm(character);
    expect(unequipped).not.toContain("Efecto que no debe quedar activo");

    character.inventory[0]!.equipped = true;
    const unattuned = view.renderCharacterForm(character);
    expect(unattuned).not.toContain("Efecto que no debe quedar activo");

    character.inventory[0]!.attuned = true;
    const active = view.renderCharacterForm(character);
    expect(active).toContain("Efecto que no debe quedar activo");
    expect(active).toContain("Daga del Umbral");
  });

  it("renders structured item capabilities, inline dice and direct action rolls", () => {
    const view = harness();
    const character = createCharacter(
      "chr_16161616161616161616161616161616",
      "Shadow Hero",
      "2026-08-25T21:00:00.000Z",
    );
    const { rarity: _rarity, ...definition } = normalizeEquipmentDefinition({
      name: "Daga del Umbral",
      equipment_category: { index: "weapon" },
      damage: { damage_dice: "1d6", damage_type: { index: "force" } },
    });
    definition.features = [{
      id: "feature-shadow-passive",
      order: 0,
      kind: "passive",
      name: "Hoja fásica",
      description: "La daga cuenta como mágica.",
      active: false,
      toggleable: false,
      showInActions: false,
      chargeCost: 0,
      uses: null,
      rolls: [],
      bonuses: [],
    }, {
      id: "feature-shadow",
      order: 1,
      kind: "bonus-action",
      name: "Paso entre sombras",
      description: "Inflige 1d6 de daño adicional.\n\nSe teletransporta 15 pies.",
      active: false,
      toggleable: true,
      showInActions: true,
      chargeCost: 1,
      uses: null,
      rolls: [{ label: "Daño adicional", expression: "1d6", mode: "normal" }],
      bonuses: [],
    }];
    character.inventory = [{
      ...definition,
      id: "inv_16161616161616161616161616161616",
      order: 0,
      group: "equipment",
      equipped: true,
      attuned: false,
      charges: { current: 2, maximum: 2, reset: "long-rest" },
    }];
    view.activeSheetTab = "inventory";
    view.showInventoryDescriptions = true;

    const inventory = view.renderCharacterForm(character);
    expect(inventory).toContain("Efectos pasivos");
    expect(inventory).toContain("Capacidades activables");
    expect(inventory).toContain("Paso entre sombras");
    expect(inventory).toContain('class="roll-button inline-dice-roll"');
    expect(inventory).toContain('data-roll-expression="1d6"');
    expect(inventory).toContain('data-inventory-feature-action="use"');
    expect(inventory).toContain('class="roll-button inventory-damage-roll"');

    view.activeSheetTab = "actions";
    const actions = view.renderCharacterForm(character);
    expect(actions).toContain("inventory-feature-action-card");
    expect(actions).toContain("Paso entre sombras");
    expect(actions).toContain("Daño adicional");
  });

  it("keeps action and spell resolution rolls disabled until launch", () => {
    const view = harness();
    const character = createCharacter(
      "chr_12121212121212121212121212121212",
      "Combat Hero",
      "2026-07-26T00:00:00.000Z",
    );
    character.actions = [{
      id: "act_12121212121212121212121212121212",
      order: 0,
      name: "Espadazo",
      categories: ["attack"],
      activation: "1 acción",
      reach: "5 ft",
      ability: "strength",
      proficient: true,
      attackBonus: 0,
      damageExpression: "1d8",
      damageBonus: 0,
      damageType: "Cortante",
      weaponType: "Cuerpo a cuerpo",
      properties: "",
      description: "",
      inventoryItemId: null,
      rollMode: "normal",
    }];
    character.spellcasting.spells = [
      spell("spl_12121212121212121212121212121212", "Chispa", true, null, 0),
    ];
    view.activeSheetTab = "actions";
    const executionKey = `action:${character.id}:${character.actions[0]!.id}`;
    const disabled = view.renderCharacterForm(character);
    expect(disabled).toContain('class="play-section collection-play"');
    expect(disabled).toContain('class="play-card spell-play-card action-play-card"');
    expect(disabled).not.toContain('data-spell-name="Chispa"');
    expect(disabled).not.toContain('id="spell-search"');
    expect(disabled).toContain('data-arm-combat-action>Lanzar</button>');
    expect(disabled).toMatch(/data-combat-roll="attack"[^>]*disabled>Ataque<\/button>/);
    expect(disabled).toMatch(/data-combat-roll="damage"[^>]*disabled>Daño<\/button>/);

    view.activeSheetTab = "spells";
    const spells = view.renderCharacterForm(character);
    expect(spells).toContain('data-spell-name="Chispa"');
    expect(spells).toContain('id="spell-search"');
    expect(spells).not.toContain('data-combat-name="Espadazo"');

    view.activeSheetTab = "actions";
    view.combatExecutions.set(executionKey, new Set(["attack", "damage"]));
    const armed = view.renderCharacterForm(character);
    expect(armed).not.toMatch(/data-combat-roll="attack"[^>]*disabled>Ataque<\/button>/);
    expect(armed).not.toMatch(/data-combat-roll="damage"[^>]*disabled>Daño<\/button>/);
  });

  it("keeps the complete core form in Summary/Edit and collection editors in their tabs", () => {
    const view = harness();
    const character = createCharacter(
      "chr_22222222222222222222222222222222",
      "Editor Hero",
      "2026-07-26T00:00:00.000Z",
    );
    view.sheetMode = "edit";

    const summary = view.renderCharacterForm(character);
    expect(summary).toContain('id="character-form"');
    expect(summary).toContain('name="strength"');
    expect(summary).toContain("Sal. de FUE");
    expect(summary).not.toContain("<strong>Fuerza</strong>");
    expect(summary).not.toContain("<legend>Monedas</legend>");
    expect(summary).not.toContain('name="copper"');
    expect(summary).not.toContain("Agregar acción");

    view.activeSheetTab = "actions";
    const actions = view.renderCharacterForm(character);
    expect(actions).not.toContain('id="character-form"');
    expect(actions).toContain("Agregar acción");
    expect(actions).not.toContain('name="strength"');
  });

  it("does not repeat the active tab title in dense collection views", () => {
    const view = harness();
    const character = createCharacter(
      "chr_77777777777777777777777777777777",
      "Compact Hero",
      "2026-07-26T00:00:00.000Z",
    );
    for (const [tab, title] of [["actions", "Acciones y ataques"], ["spells", "Conjuros"], ["inventory", "Inventario"], ["extras", "Extras, mascotas y formas"]] as const) {
      view.activeSheetTab = tab;
      const play = view.renderCharacterForm(character);
      expect(play).not.toContain(`<h2>${title}</h2>`);
      view.sheetMode = "edit";
      const edit = view.renderCharacterForm(character);
      expect(edit).not.toContain(`<legend>${title}</legend>`);
      view.sheetMode = "play";
    }
  });

  it("renders compact spell controls, prepared-first ordering, slots, search, and ritual availability", () => {
    const view = harness();
    const character = createCharacter(
      "chr_33333333333333333333333333333333",
      "Spell Hero",
      "2026-07-26T00:00:00.000Z",
    );
    character.spellcasting.spells = [
      spell("spl_11111111111111111111111111111111", "Zeta preparado", true),
      spell("spl_22222222222222222222222222222222", "Alpha sin preparar", false),
      spell("spl_33333333333333333333333333333333", "Beta preparado", true),
      spell("spl_44444444444444444444444444444444", "Omega ritual", false, ritualDefinition),
      spell("spl_66666666666666666666666666666666", "Aardvark truco", false, null, 0),
    ];
    character.spellcasting.slots["1"] = { maximum: 3, used: 1 };
    view.activeSheetTab = "spells";

    const html = view.renderCharacterForm(character);
    const betaIndex = html.indexOf("Beta preparado");
    const zetaIndex = html.indexOf("Zeta preparado");
    const alphaIndex = html.indexOf("Alpha sin preparar");
    const ritualIndex = html.indexOf("Omega ritual");
    const cantripIndex = html.indexOf("Aardvark truco");

    expect(cantripIndex).toBeLessThan(betaIndex);
    expect(betaIndex).toBeLessThan(zetaIndex);
    expect(zetaIndex).toBeLessThan(alphaIndex);
    expect(alphaIndex).toBeLessThan(ritualIndex);
    expect(html).toContain('id="spell-search"');
    expect(html).toContain('data-spell-property-filter="ritual"');
    expect(html).toContain('data-spell-personal-filter="availability" data-spell-facet-value="ready"');
    // The other entries have no definition; preparation alone cannot make them usable.
    expect(html).toContain('<span>Listos para usar</span><strong>1</strong>');
    expect(html).toContain('data-spell-property-filter="ritual" class="" aria-pressed="false"><span>Ritual</span><strong>1</strong>');
    expect(html).toContain('data-spell-property-filter="save" class="" aria-pressed="false"><span>Salvación</span><strong>0</strong>');
    expect(html).toContain('<span>Catálogo</span>');
    expect(html).not.toContain("Mostrar catálogo");
    expect(html).not.toContain("Ocultar catálogo");
    expect(html).not.toContain("spell-combat-readout");
    expect(html).toContain(">5/2</strong>");
    expect(html).toContain('<i class="available">O</i><i class="available">O</i><i class="used">X</i>');

    const alphaCard = html.slice(html.lastIndexOf('<article class="play-card', alphaIndex), html.indexOf("</article>", alphaIndex));
    expect(alphaCard).toContain("spell-disabled");
    expect(alphaCard).toContain('<select data-cast-slot-level size="1">');
    expect(alphaCard).toMatch(/<option value="1"[^>]*disabled/);
    expect(alphaCard).toContain('data-spell-action="prepare"');

    const ritualCard = html.slice(html.lastIndexOf('<article class="play-card', ritualIndex), html.indexOf("</article>", ritualIndex));
    expect(ritualCard).not.toContain("spell-disabled");
    expect(ritualCard).toContain('<option value="1"');
    expect(ritualCard).toMatch(/value="1"[^>]*data-cast-available="false"[^>]*disabled/);
    expect(ritualCard).toMatch(/<option value="ritual"[^>]*data-cast-available="true"[^>]*selected>Ritual · sin espacio<\/option>/);
    expect(ritualCard).toContain('data-spell-cast-control data-spell-action="cast" >Lanzar</button>');
    expect(ritualCard).toContain("1A · 30 pies · 10 minutos");
    expect(ritualCard).toContain('data-school-tone="divination"');
    expect(ritualCard).not.toContain("data-cast-level-readout");
    expect(ritualCard.indexOf("Adivinación")).toBeLessThan(ritualCard.indexOf('data-spell-action="prepare"'));
    expect(ritualCard.indexOf('data-spell-action="prepare"')).toBeLessThan(ritualCard.indexOf("<h3>Omega ritual</h3>"));
    expect(ritualCard).toContain('data-toggle-spell-description aria-expanded="false">Leer más</button>');

    view.expandedSpellDescriptions.add("spl_44444444444444444444444444444444");
    const expandedHtml = view.renderCharacterForm(character);
    expect(expandedHtml).toContain('class="spell-description expanded"');
    expect(expandedHtml).toContain('data-toggle-spell-description aria-expanded="true">Leer menos</button>');

    expect(html.indexOf('id="spell-search"')).toBeLessThan(html.indexOf('data-spell-property-filter="ritual"'));
    expect(html.indexOf('data-spell-property-filter="ritual"')).toBeLessThan(html.indexOf('data-spell-filter="all"'));
    expect(html).toContain("Ocultar descripciones");
    view.showSpellDescriptions = false;
    expect(view.renderCharacterForm(character)).not.toContain('<p class="card-description">');
  });

  it("selects the lowest available valid slot and disables every unavailable cast level", () => {
    const view = harness();
    const character = createCharacter(
      "chr_66666666666666666666666666666666",
      "Upcast Mage",
      "2026-07-26T00:00:00.000Z",
    );
    const levelThreeDefinition = {
      ...ritualDefinition,
      name: "Conjuro de nivel tres",
      level: 3,
      ritual: false,
      school: "Nigromancia",
      attackType: "attack" as const,
      damageExpression: "2d6",
      upcastDamageExpression: "1d6",
      damageType: "Rayo/Frío",
    };
    character.spellcasting.spells = [
      spell("spl_77777777777777777777777777777777", levelThreeDefinition.name, true, levelThreeDefinition),
    ];
    character.spellcasting.slots["5"] = { maximum: 1, used: 0 };
    character.spellcasting.slots["6"] = { maximum: 2, used: 1 };
    view.activeSheetTab = "spells";

    const html = view.renderCharacterForm(character);
    const nameIndex = html.indexOf(levelThreeDefinition.name);
    const card = html.slice(html.lastIndexOf('<article class="play-card', nameIndex), html.indexOf("</article>", nameIndex));

    expect(card).toMatch(/<option value="3"[^>]*disabled/);
    expect(card).toMatch(/<option value="4"[^>]*disabled/);
    expect(card).toMatch(/<option value="5"[^>]*selected[^>]*>Nivel 5/);
    expect(card).not.toMatch(/<option value="5"[^>]*disabled/);
    expect(card).not.toMatch(/<option value="6"[^>]*disabled/);
    expect(card).toMatch(/<option value="7"[^>]*disabled/);
    expect(card).toMatch(/<option value="9"[^>]*disabled/);
    expect(card).toContain('data-school-tone="necromancy"');
    expect(card).toContain('data-damage-tone="lightning"');
    expect(card).toContain('data-damage-tone="cold">Frío</span>');
    expect(card).toContain('data-roll-expression="4d6"');
    expect(card).toContain('<strong data-spell-damage-readout>4d6</strong>');
    expect(card).toMatch(/data-combat-roll="attack"[^>]*disabled>Ataque<\/button>/);
    expect(card).toMatch(/data-combat-roll="damage"[^>]*disabled>Daño<\/button>/);

    const executionKey = `spell:${character.id}:${character.spellcasting.spells[0]!.id}`;
    view.combatExecutions.set(executionKey, new Set(["attack", "damage"]));
    view.combatExecutionDamage.set(executionKey, "4d6");
    const armedHtml = view.renderCharacterForm(character);
    const armedNameIndex = armedHtml.indexOf(levelThreeDefinition.name);
    const armedCard = armedHtml.slice(armedHtml.lastIndexOf('<article class="play-card', armedNameIndex), armedHtml.indexOf("</article>", armedNameIndex));
    expect(armedCard).not.toMatch(/data-combat-roll="attack"[^>]*disabled>Ataque<\/button>/);
    expect(armedCard).not.toMatch(/data-combat-roll="damage"[^>]*disabled>Daño<\/button>/);
    expect(armedCard).toContain('data-roll-expression="4d6"');

    character.spellcasting.slots["5"] = { maximum: 1, used: 1 };
    character.spellcasting.slots["6"] = { maximum: 2, used: 2 };
    const exhaustedHtml = view.renderCharacterForm(character);
    const exhaustedNameIndex = exhaustedHtml.indexOf(levelThreeDefinition.name);
    const exhaustedCard = exhaustedHtml.slice(exhaustedHtml.lastIndexOf('<article class="play-card', exhaustedNameIndex), exhaustedHtml.indexOf("</article>", exhaustedNameIndex));
    expect(exhaustedCard).toContain("spell-disabled");
    expect(exhaustedCard).toContain('<select data-cast-slot-level size="1">');
    expect(exhaustedCard).toContain('data-spell-cast-control data-spell-action="cast" disabled');

    character.spellcasting.slots["5"] = { maximum: 1, used: 0 };
    character.spellcasting.slots["6"] = { maximum: 2, used: 1 };

    view.sheetMode = "edit";
    const editHtml = view.renderCharacterForm(character);
    const editNameIndex = editHtml.indexOf(levelThreeDefinition.name);
    const editCard = editHtml.slice(editHtml.lastIndexOf('<details class="spell-card', editNameIndex), editHtml.indexOf("</details>", editNameIndex));
    expect(editHtml).not.toContain("spell-combat-readout");
    expect(editCard).toMatch(/<option value="3"[^>]*disabled/);
    expect(editCard).toMatch(/<option value="5"[^>]*selected/);
    expect(editCard).toMatch(/<option value="7"[^>]*disabled/);
    expect(editCard).toContain('data-school-tone="necromancy"');
    expect(editCard).toContain('data-damage-tone="lightning"');
    expect(editCard).toContain('data-damage-tone="cold">Frío</span>');
  });

  it("combines characteristic filters with AND and shows a clear empty result", () => {
    const view = harness();
    const character = createCharacter(
      "chr_44444444444444444444444444444444",
      "Filtered Mage",
      "2026-07-26T00:00:00.000Z",
    );
    character.spellcasting.spells = [
      spell("spl_55555555555555555555555555555555", "Ritual sin concentración", false, ritualDefinition),
    ];
    view.activeSheetTab = "spells";
    view.spellPropertyFilters.add("ritual");
    view.spellPropertyFilters.add("concentration");

    const filtered = view.renderCharacterForm(character);
    expect(filtered).toContain('data-spell-property-filter="ritual" class="active"');
    expect(filtered).toContain('data-spell-property-filter="concentration" class="active"');
    expect(filtered).toContain("No hay conjuros con las características seleccionadas");

    view.spellPropertyFilters.clear();
    view.spellSearch = "texto que no existe";
    const searched = view.renderCharacterForm(character);
    expect(searched).toContain("No hay conjuros con las características seleccionadas");
    expect(searched).toContain("Limpiar filtros");
  });

  it("shows and applies campaign tags to player spell filters", () => {
    const view = harness();
    const character = createCharacter(
      "chr_45454545454545454545454545454545",
      "Tagged Mage",
      "2026-07-26T00:00:00.000Z",
    );
    const taggedDefinition: SpellDefinition = {
      ...ritualDefinition,
      catalog: { contentKey: "spell:omega-ritual", origin: "gm", tags: ["defensa", "arcano"], revision: 0 },
    };
    character.spellcasting.spells = [spell("spl_56565656565656565656565656565656", taggedDefinition.name, true, taggedDefinition)];
    view.customSpells = [taggedDefinition];
    view.activeSheetTab = "spells";

    const visible = view.renderCharacterForm(character);
    expect(visible).toContain('data-spell-tag-filter="defensa"');
    expect(visible).toContain('data-spell-class-filter="wizard"');
    expect(visible).toContain('>Mago</button>');
    expect(visible).toContain('<span>defensa</span>');

    view.spellTagFilters.add("divino");
    expect(view.renderCharacterForm(character)).toContain("No hay conjuros con las características seleccionadas");
    view.spellTagFilters.clear();
    view.spellTagFilters.add("defensa");
    expect(view.renderCharacterForm(character)).toContain(taggedDefinition.name);
    view.spellClassFilters.add("cleric");
    expect(view.renderCharacterForm(character)).toContain("No hay conjuros con las características seleccionadas");
    view.spellClassFilters.clear();
    view.spellClassFilters.add("wizard");
    expect(view.renderCharacterForm(character)).toContain(taggedDefinition.name);
  });

  it("uses normalized catalog classes instead of stale classes embedded in a known spell", () => {
    const view = harness();
    const character = createCharacter(
      "chr_46464646464646464646464646464646",
      "Catalog Source",
      "2026-08-16T00:00:00.000Z",
    );
    const storedDefinition = { ...ritualDefinition, name: "Mano de mago", classes: ["warlock"] };
    const catalogDefinition = {
      ...storedDefinition,
      classes: ["bard", "sorcerer", "warlock", "wizard"],
      catalog: { contentKey: "official:spell:es:mage-hand", origin: "official" as const, tags: ["official", "es"], revision: 0 },
    };
    character.spellcasting.spells = [
      spell("spl_47474747474747474747474747474747", storedDefinition.name, true, storedDefinition),
    ];
    view.customSpells = [catalogDefinition];
    view.activeSheetTab = "spells";

    const unfiltered = view.renderCharacterForm(character);
    expect(unfiltered).toContain('data-spell-class-filter="bard"');
    expect(unfiltered).toContain('data-spell-class-filter="sorcerer"');
    expect(unfiltered).toContain('data-spell-class-filter="wizard"');

    view.spellClassFilters.add("wizard");
    expect(view.renderCharacterForm(character)).toContain(storedDefinition.name);
  });

  it("offers class filters from known spells even when the campaign catalog is unavailable", () => {
    const view = harness();
    const character = createCharacter(
      "chr_47474747474747474747474747474747",
      "Multiclase",
      "2026-07-26T00:00:00.000Z",
    );
    const wizardSpell = { ...ritualDefinition, name: "Secreto arcano", classes: ["wizard", "sorcerer"] };
    const clericSpell = { ...ritualDefinition, name: "Plegaria", classes: ["cleric"] };
    character.spellcasting.spells = [
      spell("spl_48484848484848484848484848484848", wizardSpell.name, true, wizardSpell),
      spell("spl_49494949494949494949494949494949", clericSpell.name, true, clericSpell),
    ];
    view.activeSheetTab = "spells";

    const unfiltered = view.renderCharacterForm(character);
    expect(unfiltered).toContain('data-spell-class-filter="wizard"');
    expect(unfiltered).toContain('data-spell-class-filter="sorcerer"');
    expect(unfiltered).toContain('data-spell-class-filter="cleric"');

    view.spellClassFilters.add("cleric");
    const filtered = view.renderCharacterForm(character);
    expect(filtered).toContain(clericSpell.name);
    expect(filtered).not.toContain(wizardSpell.name);

    view.spellClassFilters.clear();
    view.spellClassFilters.add("sorcerer");
    const multiclassFiltered = view.renderCharacterForm(character);
    expect(multiclassFiltered).toContain(wizardSpell.name);
    expect(multiclassFiltered).not.toContain(clericSpell.name);
  });

  it("hides every unknown spell by default and preserves catalog favorite state", () => {
    const view = harness();
    const character = createCharacter(
      "chr_55555555555555555555555555555555",
      "Catalog Mage",
      "2026-07-26T00:00:00.000Z",
    );
    const catalogSpell = { ...ritualDefinition, name: "Secreto del catálogo" };
    character.spellcasting.favoriteSpells = [catalogSpell.name];
    view.activeSheetTab = "spells";
    view.customSpells = [catalogSpell];

    const normallyHidden = view.renderCharacterForm(character);
    expect(normallyHidden).not.toContain("Secreto del catálogo");
    expect(normallyHidden).toContain('data-include-unknown-spells aria-pressed="false"');

    view.includeUnknownSpells = true;
    const included = view.renderCharacterForm(character);
    expect(included).toContain("Secreto del catálogo");
    expect(included).not.toContain('data-spell-action="learn"');
    expect(included).toContain('data-spell-action="favorite" aria-pressed="true"');
    expect(included).toContain('class="preparation-toggle catalog-preparation">No conocido</span>');

    view.sheetMode = "edit";
    const editable = view.renderCharacterForm(character);
    expect(editable).toContain("Secreto del catálogo");
    expect(editable).toContain('data-spell-action="learn"');
    expect(editable).toContain('data-spell-action="favorite" aria-pressed="true"');
    expect(editable).toContain('class="preparation-toggle catalog-preparation">No conocido</span>');
  });

  it("renders merchant actions and situational difficulty in the player sheet", () => {
    const view = harness();
    const { rarity: _rarity, ...dagger } = normalizeEquipmentDefinition({
      name: "Daga",
      weight: 1,
      cost: { quantity: 2, unit: "gp" },
      equipment_category: { index: "weapon" },
      damage: { damage_dice: "1d4", damage_type: { index: "piercing" } },
    });
    const character = createCharacter(
      "chr_66666666666666666666666666666666",
      "Silver Tongue",
      "2026-08-08T00:00:00.000Z",
    );
    character.inventory = [{ ...dagger, id: "inv_33333333333333333333333333333333", order: 0, group: "backpack", quantity: 1, equipped: false, attuned: false }];
    character.currency.gold = 10;
    view.activeSheetTab = "interactions";
    view.customShops = [{
      name: "Mirna",
      npcId: "npc_mirna",
      categories: {},
      interactions: { interaction: true, negotiation: true, intimidation: true, barter: true, loot: true, steal: true, assault: true, plantEvidence: true, reputation: 2, difficulty: 1, commissionPercent: 20, negotiationStep: 5, intimidationReputationLoss: 1, fundsCopper: 10_000, theftsThisInteraction: 0, assaultMaxItems: 3, assaultMaxWeight: 20, state: "active" },
    }];
    view.customMonsters = [normalizeMonsterDefinition({
      Id: "npc_mirna",
      Name: "Mirna",
      Abilities: { Cha: 16, Wis: 12 },
      Skills: ["Percepción +4"],
      Inventory: [{ ...dagger, id: "inv_22222222222222222222222222222222", order: 0, group: "backpack", quantity: 2 }],
    })];

    const list = view.renderCharacterForm(character);
    expect(list).toContain('data-active-sheet-tab="interactions"');
    expect(list).toContain('data-merchant-card="Mirna"');
    expect(list).toContain('data-merchant-action="interact"');
    view.activeMerchantName = "Mirna";
    const html = view.renderCharacterForm(character);
    expect(html).toContain("<b>Reputación</b><strong>2</strong>");
    expect(html).toContain('data-balance-owner="character"');
    expect(html).toContain('data-balance-owner="merchant"');
    expect(html).toContain('aria-label="Monedas comerciante: 10 PPL (+0 PC)"');
    expect(html).toContain('data-merchant-weight-preview role="meter"');
    expect(html).toContain("<b>Sospecha</b><strong>+0 CD</strong>");
    expect(html).toContain("<span>Persuadir</span><strong>CD 12</strong>");
    expect(html).toContain("<span>Intimidar</span><strong>CD 12</strong>");
    expect(html).toContain('data-merchant-action="assault-selected"');
    expect(html).toContain("<span>Asaltar</span><strong>CD 12</strong>");
    expect(html).toContain("Asalto (FUE)");
    expect(html).not.toContain("Asaltar transfiere objetos");
    expect(html).toContain('data-merchant-action="pilfer-item"');
    expect(html).toContain("<span>Hurtar</span><strong>CD 15</strong>");
    expect(html).not.toContain('data-merchant-select-item');
    expect(html).toContain('data-merchant-select-quantity min="0" max="2" step="1" value="0"');
    expect(html).toContain('data-merchant-quantity-step="-1"');
    expect(html).toContain('data-merchant-quantity-step="1"');
    expect(html).toContain('<small>de 2</small>');
    expect(html).toContain('class="merchant-price"');
    expect(html).toContain('data-coin-kind="gold"');
    expect(html).toContain('class="merchant-commerce-mode-switch"');
    expect(html).toContain('class="inventory-weight-meter merchant-money-meter primary"');
    expect(html).toContain('class="inventory-weight-meter merchant-money-meter secondary"');
    expect(html.indexOf('merchant-commerce-mode-switch')).toBeLessThan(html.indexOf('merchant-resource-stack'));
    expect(html).toContain('data-merchant-action="open-cart-review" disabled');
    expect(html).not.toContain('data-merchant-action="loot-selected"');
    expect(html).toContain('data-merchant-action="assault-selected" data-merchant-base-dc="12" data-merchant-dc-label="Asaltar" disabled');
    expect(html).toContain('data-merchant-mode="buy" class="buy active"');
    expect(html.indexOf('data-merchant-mode="buy"')).toBeLessThan(html.indexOf('data-merchant-action="persuade"'));
    expect(html).not.toContain('data-merchant-difficulty type="number"');
    expect(html).toContain('id="inventory-search"');
    expect(html).not.toContain('data-include-unowned-inventory');
    view.merchantCartQuantities.set(JSON.stringify([character.id, "Mirna", "buy", "inv_22222222222222222222222222222222"]), 1);
    view.merchantCartQuantities.set(JSON.stringify([character.id, "Mirna", "sell", "inv_33333333333333333333333333333333"]), 1);
    const cartHtml = view.renderCharacterForm(character);
    expect(cartHtml).toContain('data-merchant-select-quantity min="0" max="2" step="1" value="1"');
    expect(cartHtml).toContain('data-merchant-action="open-cart-review" ><span>Revisar intercambio</span><strong>2 objetos</strong>');
    expect(cartHtml).toContain('<small>1 en carrito</small></button><button type="button" data-merchant-mode="sell"');
    view.inventorySearch = "sin coincidencias";
    expect(view.renderCharacterForm(character)).not.toContain('data-merchant-commerce-item="inv_22222222222222222222222222222222"');
    view.inventorySearch = "";
    expect(view.renderCharacterForm(character)).toContain('data-merchant-select-quantity min="0" max="2" step="1" value="1"');
    view.merchantCartReviewShopName = "Mirna";
    const reviewHtml = view.renderCharacterForm(character);
    expect(reviewHtml).toContain('class="merchant-cart-dialog merchant-roll-dialog"');
    expect(reviewHtml).toContain('Comisión 20% sólo sobre la diferencia');
    expect(reviewHtml).toContain('No se intercambian monedas');
    expect(reviewHtml).toContain('Peso del inventario');
    character.commerce.suspicionByMerchant.npc_mirna = 2;
    const suspiciousHtml = view.renderCharacterForm(character);
    expect(suspiciousHtml).toContain("<b>Sospecha</b><strong>+4 CD</strong>");
    expect(suspiciousHtml).toContain("<span>Hurtar</span><strong>CD 19</strong>");
    delete character.commerce.suspicionByMerchant.npc_mirna;
    view.merchantMode = "sell";
    const sellHtml = view.renderCharacterForm(character);
    expect(sellHtml).toContain('data-merchant-action="plant-item"');
    expect(sellHtml).toContain("<span>Implantar</span><strong>CD 15</strong>");
    view.preparedMerchantRoll = {
      shopName: "Mirna",
      label: "Persuadir",
      challenge: "pilfer",
      difficulty: 0,
      rollExpression: "1d20+5",
      selections: [{ item: view.customMonsters[0]!.inventory[0]!, quantity: 1, unitPriceCopper: 240 }],
      breakdown: {
        parts: [
          { label: "Base", value: 10, explanation: "Base de toda interacción" },
          { label: "Reputación", value: -2, explanation: "La confianza reduce la CD" },
          { label: "Defensa del NPC", value: 3, explanation: "CAR del NPC" },
          { label: "Dificultad del comerciante", value: 1, explanation: "Configuración del GM" },
          { label: "Dificultad de este intento", value: 0, explanation: "Modificador puntual" },
        ],
        total: 12,
      },
      execute: async () => undefined,
    };
    const prepared = view.renderCharacterForm(character);
    expect(prepared).toContain('data-merchant-action="roll-prepared"');
    expect(prepared).toContain('class="merchant-roll-dialog" open');
    expect(prepared).toContain('data-merchant-difficulty type="number"');
    expect(prepared).toContain('data-merchant-roll-item-id="inv_22222222222222222222222222222222" type="number" min="1" max="2"');
    expect(prepared).toContain('data-merchant-roll-expression>1d20+5</strong> contra <strong data-merchant-roll-dc>CD 12</strong>');
    expect(prepared).toContain("Reputación");
    expect(prepared).not.toContain("Ningún efecto se aplica antes del resultado");
  });
});
