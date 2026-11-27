import type { CharacterV2 } from '../domain/character/character-v2';
import type { CharacterSpellV2 } from '../domain/character/character-spell-model';
import { projectEquipmentSpellSlots } from '../domain/equipment/equipment-spell-slots';
import { projectSpellDamageExpression } from '../domain/character/character-projection';
import { spellLaunchState } from './spell-launch-state';
import { spellReady, wizardFreeOptions, wizardSpellExtras } from './wizard-play-panel';
import { itemSpellOptions } from './item-spell-options';
import { druidCastingOptions } from './druid-play-panel';
import { warlockCastingOptions, warlockSpellExtras } from './warlock-play-panel';
import { sorcererSpellExtras } from './sorcerer-play-panel';
const escapeHtml = (value: string) => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#039;');

/** Both presentations offer the same levels, rituals, free modes and class choices. */
export function spellCastControls(character: CharacterV2, spell: CharacterSpellV2, known = true) {
  const damage = projectSpellDamageExpression(character, spell);
  const minimumLevel = Math.max(1, spell.level);
  const { ritualAvailable, freeModes, availableSlotLevel, canLaunch } = spellLaunchState(character, spell, known);
  let initialCastLevel: string | number = spell.level === 0
    ? 0
    : spellReady(spell,character) && availableSlotLevel !== undefined
      ? availableSlotLevel
      : ritualAvailable
        ? "ritual"
        : minimumLevel;
  const preferredFree = freeModes.find((m) => m.available && m.value !== "shapechanger") ?? (spellReady(spell,character) && availableSlotLevel !== undefined ? undefined : freeModes.find((m) => m.available));
  if (preferredFree) initialCastLevel = preferredFree.value;
  const initialDamage = typeof initialCastLevel === "number"
    ? projectSpellDamageExpression(character, spell, initialCastLevel)
    : damage;
  const levelOptions = spell.casting?.source === "builder:monk" ? "" : itemSpellOptions(character,spell) ?? druidCastingOptions(character,spell) ?? warlockCastingOptions(character,spell) ?? (spell.casting?.kind === "innate" && spell.level > 0 ? `<option value="${spell.casting.level}" data-spell-damage="${escapeHtml(projectSpellDamageExpression(character, spell, spell.casting.level))}" data-cast-available="${availableSlotLevel !== undefined}">Innato · nivel ${spell.casting.level} · ${availableSlotLevel !== undefined ? "disponible" : "sin usos"}</option>` : spell.casting?.kind === "ritual" ? "" : spell.level === 0
    ? `<option value="0" data-spell-damage="${escapeHtml(damage)}" data-cast-available="true">Truco</option>`
    : Array.from({ length: 10 - minimumLevel }, (_, index) => minimumLevel + index).map((level) => {
        const slot = projectEquipmentSpellSlots(character, level);
        const projectedDamage = projectSpellDamageExpression(character, spell, level);
        const disabled = !spellReady(spell,character) || slot.used >= slot.maximum;
        return `<option value="${level}" data-spell-damage="${escapeHtml(projectedDamage)}" data-cast-available="${!disabled}" ${initialCastLevel === level ? "selected" : ""} ${disabled ? "disabled" : ""}>Nivel ${level} · ${Math.max(0, slot.maximum - slot.used)} disp.</option>`;
      }).join(""));
  const ritualOption = ritualAvailable ? `<option value="ritual" data-spell-damage="${escapeHtml(damage)}" data-cast-available="true" ${initialCastLevel === "ritual" ? "selected" : ""}>Ritual · sin espacio</option>` : "";
  return { canLaunch, initialDamage, selection: `<label class="cast-as"><span>Lanzar como</span><select data-cast-slot-level size="1">${levelOptions}${ritualOption}${wizardFreeOptions(character,spell,initialCastLevel)}</select></label>` };
}

export function spellCastExtras(character: CharacterV2, spell: CharacterSpellV2): string {
  return sorcererSpellExtras(character,spell) + wizardSpellExtras(character,spell) + warlockSpellExtras(character,spell);
}

export function compactSpellSelection(selection: string): string {
  const template = document.createElement('template'); template.innerHTML = selection;
  const label = template.content.querySelector('label')!, select = label.querySelector('select')!;
  label.className = 'nc-cast-level';
  label.querySelector('span')!.className = 'ns-sr-only';
  select.setAttribute('aria-label','Nivel y modo de lanzamiento');
  for (const option of select.options) {
    const full = option.textContent ?? '';
    option.title = full;
    option.textContent = /^A voluntad/i.test(full) ? 'A voluntad' : /^Objeto/i.test(full) ? `Objeto N${option.value}` : /^Innato/i.test(full) ? `Innato N${option.value}` : /^\d+$/.test(option.value) ? Number(option.value) === 0 ? 'Truco' : `N${option.value}`
      : option.value === 'ritual' ? 'Ritual' : full.split(' · ')[0]!;
  }
  select.title = select.selectedOptions[0]?.title ?? 'Nivel y modo de lanzamiento';
  if ([...select.options].filter(option => !option.disabled && option.dataset.castAvailable !== 'false').length === 1) {
    const fixed = document.createElement('span'); fixed.className = 'nc-cast-fixed';
    fixed.textContent = select.selectedOptions[0]?.textContent ?? ''; fixed.title = select.title;
    fixed.setAttribute('aria-label', select.title);
    // A mode with only one choice needs no dropdown, but retains its shared value.
    select.hidden = true; label.append(fixed);
  }
  return label.outerHTML;
}

const castFields = ['data-cast-slot-level','data-sorcerer-meta','data-sorcerer-empowered','data-sorcerer-confirm','data-sorcerer-twinned','data-sorcerer-resistance','data-wizard-recover-slot','data-wizard-create-ward','data-wizard-overchannel'] as const;
export type SpellCastFields = Partial<Record<typeof castFields[number], string | boolean>>;
export function readSpellCastFields(card: HTMLElement): SpellCastFields {
  const fields: SpellCastFields = {};
  for (const key of castFields) {
    const input = card.querySelector<HTMLInputElement | HTMLSelectElement>(`[${key}]`);
    if (input) fields[key] = input instanceof HTMLInputElement && input.type === 'checkbox' ? input.checked : input.value;
  }
  return fields;
}
export function applySpellCastFields(card: HTMLElement, fields: SpellCastFields): void {
  for (const key of castFields) {
    const input = card.querySelector<HTMLInputElement | HTMLSelectElement>(`[${key}]`), value = fields[key];
    if (!input || value === undefined) continue;
    if (input instanceof HTMLInputElement && input.type === 'checkbox') input.checked = value === true;
    else if (typeof value === 'string') {
      // A remote resource change may remove or exhaust a selected option.
      if (input instanceof HTMLSelectElement && ![...input.options].some(option => option.value === value && !option.disabled && option.dataset.castAvailable !== 'false')) continue;
      input.value = value;
    }
  }
}
