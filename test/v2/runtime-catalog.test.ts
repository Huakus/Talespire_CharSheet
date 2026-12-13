import {expect,it,vi} from 'vitest';
import {PHB_SPELLS,XANATHAR_SPELL_KEYS,OFFICIAL_SPELL_ENGLISH_KEYS,OFFICIAL_SPELL_TRANSLATIONS} from '../../src/domain/character/phb-spells';
import {PHB_SPELLS as reference,XANATHAR_SPELL_KEYS as referenceKeys} from '../../src/domain/character/phb-spells-source';
import srd from '../../src/domain/character/phb-srd-spells.json';
import translations from '../../src/domain/character/spells-es-2014.json';

it('ships the exact corrected spell catalog and every old English/Spanish alias',()=>{
  expect(PHB_SPELLS).toEqual(reference);
  expect([...XANATHAR_SPELL_KEYS]).toEqual([...referenceKeys]);
  const keys=Object.fromEntries(srd.map(spell=>[spell.name.toLowerCase(),spell.key]));
  for(const [key,translation] of Object.entries(translations)){
    keys[translation.englishName.toLowerCase()]=key;
    expect(OFFICIAL_SPELL_TRANSLATIONS[key]).toEqual({name:translation.name,englishName:translation.englishName});
  }
  expect(OFFICIAL_SPELL_ENGLISH_KEYS).toEqual(keys);
});

it('does not validate or bind every equipment template when the catalog loads',async()=>{
  vi.resetModules();
  const {EquipmentDefinitionDraftSchema}=await import('../../src/domain/equipment/equipment-definition');
  const parse=vi.spyOn(EquipmentDefinitionDraftSchema,'parse');
  try {
    const {PHB_EQUIPMENT,PHB_PURCHASABLE_EQUIPMENT}=await import('../../src/domain/character/fighter-builder-catalog');
    expect(parse).not.toHaveBeenCalled();
    const item=PHB_EQUIPMENT['component-pouch']!;
    expect(item.name).toBe('Bolsa de componentes');
    expect(parse).toHaveBeenCalledTimes(1);
    expect(PHB_EQUIPMENT['component-pouch']).toBe(item);
    expect(PHB_PURCHASABLE_EQUIPMENT['component-pouch']).toBe(item);
    expect(parse).toHaveBeenCalledTimes(1);
  } finally {parse.mockRestore();}
});
