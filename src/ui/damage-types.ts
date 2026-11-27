import { DAMAGE_TYPES } from "../domain/equipment/equipment-constants";
import { spellDamageTypeKeys, spellDamageTypeName } from "../domain/spells/spell-catalog";

const tones = new Set<string>([...DAMAGE_TYPES, "healing"]);
const escape = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");

/** Keep each damage type's own label and color, including mixed damage. */
export function renderDamageTypes(value: string): string {
  return spellDamageTypeName(value).split("/").filter(Boolean).map(label => {
    const key = spellDamageTypeKeys(label)[0] ?? "";
    const tone = tones.has(key) ? key : /^rel[aá]mpago(s)?$/i.test(label) ? "lightning" : "neutral";
    return `<span class="damage-type" data-damage-tone="${tone}">${escape(label)}</span>`;
  }).join(" / ");
}
