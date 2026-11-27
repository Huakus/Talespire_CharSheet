import { SAVE_DEFINITIONS, type SaveKey } from "../domain/character/character-checks";
import { nextIcon } from "./next/next-icons";

const abbreviations: Record<SaveKey, string> = {
  strength: "FUE", dexterity: "DES", constitution: "CON",
  intelligence: "INT", wisdom: "SAB", charisma: "CAR",
};
const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();

/** The ability belongs to the target's save, not the caster's spellcasting. */
export function saveDifficulty(ability: string, dc: number | string | null): { text: string; help: string } {
  const key = (Object.keys(SAVE_DEFINITIONS) as SaveKey[]).find(key =>
    [key, key.slice(0, 3), SAVE_DEFINITIONS[key].label, abbreviations[key]]
      .some(alias => normalize(alias) === normalize(ability)),
  );
  const short = key ? abbreviations[key] : ability.trim() || "?";
  const label = key ? SAVE_DEFINITIONS[key].label : ability.trim() || "característica sin registrar";
  const value = dc ?? "pendiente";
  return { text: `${short} ${value}`, help: `Salvación de ${label}: CD ${value}` };
}

const escape = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");

/** Shared by Actual and its bound panels in Nueva, including monster spells. */
export function renderSaveDifficulty(ability: string, dc: number | string | null): string {
  const { text, help } = saveDifficulty(ability, dc);
  return `<span class="save-difficulty" tabindex="0" aria-label="${escape(help)}" title="${escape(help)}">${nextIcon("shield-check")}<span>${escape(text)}</span></span>`;
}
