import runtime from './phb-spells-runtime.json';
import type {SpellDefinition} from './character-spell-model';

// Generated and schema-validated before build/dev. Keep the original sources and
// corrections in phb-spells-source.ts; avoid shipping and merging both languages.
export const PHB_SPELLS = runtime.spells as Record<string, SpellDefinition>;
export const XANATHAR_SPELL_KEYS = new Set(runtime.xanatharKeys);
export const OFFICIAL_SPELL_ENGLISH_KEYS: Readonly<Record<string,string>> = runtime.englishKeys;
export const OFFICIAL_SPELL_TRANSLATIONS: Readonly<Record<string,{name:string;englishName:string}>> = runtime.translations;

export function classSpells(classKey: string, level: number, maximumLevel = level): string[] {
  return Object.keys(PHB_SPELLS).filter(key => {
    const spell = PHB_SPELLS[key]!;
    return spell.classes.includes(classKey) && spell.level >= level && spell.level <= maximumLevel;
  }).sort((a,b) => PHB_SPELLS[a]!.name.localeCompare(PHB_SPELLS[b]!.name,'es'));
}
export function spellAbility(classKey: string): 'intelligence'|'wisdom'|'charisma' {
  return classKey === 'wizard' ? 'intelligence' : ['cleric','druid'].includes(classKey) ? 'wisdom' : 'charisma';
}
