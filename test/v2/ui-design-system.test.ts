import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  normalizeUiQuantity,
  renderUiButton,
  renderUiEmptyState,
  renderUiField,
  renderUiIconButton,
  renderUiMessage,
  renderUiMeter,
  renderUiQuantityStepper,
  renderUiSelect,
  renderUiSegmentedControl,
  renderUiTextarea,
} from "../../src/ui/design-system/primitives";
import {
  deriveUiAccentTheme,
  normalizeUiHexColor,
  UI_ACCENT_PRESETS,
  uiAccentStyle,
  uiContrastRatio,
} from "../../src/ui/design-system/theme";

describe("UI design system", () => {
  it("keeps damage type text readable on card surfaces in both themes and the offline prototype", () => {
    const [dark,light]=readFileSync('src/ui/design-system/tokens.css','utf8').split(':root[data-v2-theme="light"]');
    for(const [tokens,backgrounds] of [[dark,['#171d16','#1f271e','#20252b']],[light,['#f8faf6','#ffffff']]] as const){
      const colors=[...tokens!.matchAll(/--ui-damage-([a-z]+):\s*(#[0-9a-f]{6});/g)];
      expect(colors).toHaveLength(14);
      for(const [,type,color] of colors)for(const background of backgrounds){
        expect(uiContrastRatio(color!,background),`${type} on ${background}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("normalizes valid accent colors and rejects values that could escape a style attribute", () => {
    expect(normalizeUiHexColor("6F96C4")).toBe("#6f96c4");
    expect(normalizeUiHexColor("#abc")).toBe("#aabbcc");
    expect(normalizeUiHexColor('#fff; background:url("bad")')).toBeNull();
    expect(uiAccentStyle('#fff; background:url("bad")')).not.toContain("url");
  });

  it("derives readable foregrounds for every preset in both themes", () => {
    for (const mode of ["dark", "light"] as const) {
      for (const preset of UI_ACCENT_PRESETS) {
        const theme = deriveUiAccentTheme(preset, mode);
        expect(uiContrastRatio(theme.accent, theme.onAccent)).toBeGreaterThanOrEqual(4.5);
        expect(uiContrastRatio(theme.accentHover, theme.onAccent)).toBeGreaterThanOrEqual(4.5);
        expect(uiContrastRatio(theme.accentActive, theme.onAccent)).toBeGreaterThanOrEqual(4.5);
        expect(uiContrastRatio(theme.accentSecondary, theme.onAccentSecondary)).toBeGreaterThanOrEqual(4.5);
        expect(theme.accentSubtle).not.toBe(theme.accent);
        expect(theme.accentBorder).not.toBe(theme.accentSubtle);
      }
    }
  });

  it("renders shared control states with native and accessible attributes", () => {
    expect(renderUiButton({ label: "Guardar", variant: "primary", disabled: true })).toContain("ui-button--primary");
    expect(renderUiButton({ label: "Guardar", variant: "primary", disabled: true })).toContain("disabled");
    expect(renderUiField({ id: "amount", label: "Cantidad", error: "Valor inválido" })).toContain('aria-invalid="true"');
    expect(renderUiSegmentedControl({ label: "Modo", value: "buy", options: [{ value: "buy", label: "Comprar" }, { value: "sell", label: "Vender" }] })).toContain('aria-pressed="true"');
    expect(renderUiQuantityStepper({ id: "quantity", label: "Cantidad", value: 20, maximum: 5 })).toContain('value="5"');
    expect(renderUiMeter({ label: "Peso", value: 25, maximum: 100, displayValue: "25/100" })).toContain('role="meter"');
    expect(renderUiSelect({ id: "kind", label: "Tipo", value: "b", options: [{ value: "a", label: "A" }, { value: "b", label: "B" }] })).toContain("selected");
    expect(renderUiTextarea({ id: "notes", label: "Notas", value: "<script>" })).toContain("&lt;script&gt;");
    expect(renderUiIconButton({ icon: "×", label: "Cerrar" })).toContain('aria-label="Cerrar"');
    expect(renderUiMessage({ tone: "danger", title: "Error" })).toContain('role="alert"');
    expect(renderUiEmptyState({ title: "Sin resultados" })).toContain("ui-empty-state");
  });

  it("uses one quantity normalization rule", () => {
    expect(normalizeUiQuantity(-3, 0, 5)).toBe(0);
    expect(normalizeUiQuantity(9, 0, 5)).toBe(5);
    expect(normalizeUiQuantity(3.8, 0, 5)).toBe(3);
    expect(normalizeUiQuantity(Number.NaN, 1, 5)).toBe(1);
    expect(normalizeUiQuantity(3, Number.NaN, Number.NaN)).toBe(0);
  });
});
