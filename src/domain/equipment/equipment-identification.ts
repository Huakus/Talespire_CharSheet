import type { CharacterInventoryItemV2 } from "../character/character-inventory-model";

export interface ItemIdentification { identified: boolean; name: string; appearance: string; }
export function itemIsIdentified(item: { name?: string; identification?: ItemIdentification }): boolean {
  return item.identification?.identified !== false;
}
export function assertItemIdentified(item: { name?: string; identification?: ItemIdentification }): void {
  if (!itemIsIdentified(item)) throw new Error("El GM debe identificar el objeto antes de usarlo.");
}
/** Stable, presentation-only mask. Never reveal more than 10% of Unicode letters. */
export function unidentifiedItemName(name: string): string {
  const letters = [...name.normalize('NFC')];
  const visible = Math.floor(letters.filter(letter => (/\p{L}/u.test(letter)||letter==='*')).length / 10);
  let index = 0;
  return letters.map(letter => /\p{L}/u.test(letter) ? (++index <= visible ? letter : '*') : /\s/u.test(letter) ? letter : '*').join('');
}
/** A presentation copy only. Never save this projection over the real item. */
export function unidentifiedItemView(item: CharacterInventoryItemV2): CharacterInventoryItemV2 {
  if (itemIsIdentified(item)) return item;
  const { rules: _rules, personalNotes: _notes, ...visible } = item;
  const name = unidentifiedItemName(item.name);
  const appearance=(item.identification?.appearance??'').replaceAll(item.name,name);
  return { ...visible, name, identification:{identified:false,name,appearance}, description:appearance,
    category: "", properties: [], cost: { quantity: 0, unit: "gp" }, equipped: false, attuned: false, requiresAttunement: false,
    usable: false, consumable: false, charges: null, armor: null, weapon: null, bonuses: [], features: [], effect: { active: false, description: "" },
    catalog: null };
}
