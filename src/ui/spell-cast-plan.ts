import type { CharacterV2 } from '../domain/character/character-v2';
import type { CharacterSpellV2 } from '../domain/character/character-spell-model';
import type { WizardCastOptions } from '../domain/character/wizard-play';
import { castCharacterSpell } from '../domain/character/character-spells';
import { barbarianRaging } from '../domain/character/barbarian-rules';
import { projectSpellDamageExpression } from '../domain/character/character-projection';
import { spellReady, spellRitualAvailable, wizardFreeModes } from './wizard-play-panel';
import { sorcererCastOptions } from './sorcerer-play-panel';

/** The plan and domain dry run are shared with the existing cast handler. */
export function spellCastPlan(character: CharacterV2, spell: CharacterSpellV2, card: HTMLElement) {
  if (barbarianRaging(character)) throw new Error('No podés lanzar conjuros durante la furia.');
  const slot = card.querySelector<HTMLSelectElement>('[data-cast-slot-level]');
  const ritual = slot?.value === 'ritual';
  if (ritual && !spellRitualAvailable(character, spell)) throw new Error('Este conjuro no se puede lanzar como ritual.');
  const freeMode = wizardFreeModes(character,spell).find(mode => mode.value === slot?.value && mode.available);
  if (!spellReady(spell,character) && !ritual && !freeMode) throw new Error('Prepará el conjuro antes de lanzarlo.');
  const ritualWithoutResource = ritual && !['wizard','warlock','cleric','barbarian','bard','druid','sorcerer','monk','paladin'].includes(character.builder?.classKey ?? '');
  const mode: WizardCastOptions['mode'] = freeMode ? freeMode.value as WizardCastOptions['mode'] : ritual ? 'ritual' : 'slot';
  const slotLevel = mode?.startsWith('ki-') ? Number(mode.slice(3)) : mode !== 'slot' ? spell.level : Number(slot?.value);
  const overchannel = card.querySelector<HTMLInputElement>('[data-wizard-overchannel]')?.checked ?? false;
  const options = {slotLevel, mode, ...sorcererCastOptions(card),
    recoverSlotLevel:Number(card.querySelector<HTMLSelectElement>('[data-wizard-recover-slot]')?.value ?? 0),
    createWard:card.querySelector<HTMLInputElement>('[data-wizard-create-ward]')?.checked ?? true, overchannel};
  if (!ritualWithoutResource) castCharacterSpell(character,spell.id,slotLevel,{...options,expectedRevision:character.revision,updatedAt:character.metadata.updatedAt});
  let damage = slot?.selectedOptions[0]?.dataset.spellDamage ?? projectSpellDamageExpression(character,spell,slotLevel);
  if (overchannel) damage = damage.replace(/(\d*)d(\d+)/gi,(_whole,count,sides) => String(Number(count || 1)*Number(sides)));
  return {options, damage, ritualWithoutResource};
}
