import type { CharacterV2 } from '../domain/character/character-v2';
import type { CharacterSpellV2 } from '../domain/character/character-spell-model';
import { itemSpellState } from '../domain/character/item-spells';
import { projectEquipmentSpellSlots } from '../domain/equipment/equipment-spell-slots';
import { spellReady, spellRitualAvailable, wizardFreeModes } from './wizard-play-panel';

/** One presentation calculation for availability filters and both interfaces' launch controls. */
export function spellLaunchState(character: CharacterV2, spell: CharacterSpellV2, known = true) {
  const ritualAvailable = spellRitualAvailable(character, spell);
  const freeModes = wizardFreeModes(character, spell);
  const minimumLevel = Math.max(1, spell.level);
  const trait = character.traits.flatMap(group => group.traits).find(entry => entry.id === spell.casting?.traitId);
  const innateAvailable = spell.level === 0 || !!trait && trait.uses.used < trait.uses.maximum;
  const availableSlotLevel = spell.casting?.kind === 'item' ? itemSpellState(character, spell).available ? spell.casting.level : undefined : spell.level === 0 ? 0 : spell.casting?.kind === 'at-will' ? spell.level
    : spell.casting?.kind === 'innate' ? innateAvailable ? spell.casting.level : undefined
    : spell.casting?.kind === 'ritual' ? undefined
    : Array.from({length: 10 - minimumLevel}, (_, index) => minimumLevel + index).find(level => {
      const slot = projectEquipmentSpellSlots(character, level);
      return slot.used < slot.maximum;
    });
  const canLaunch = known && !!spell.definition && character.combat.hitPoints.current > 0 && ((spellReady(spell, character) && (spell.level === 0 || availableSlotLevel !== undefined)) || ritualAvailable || freeModes.some(mode => mode.available));
  return {ritualAvailable, freeModes, availableSlotLevel, canLaunch};
}
