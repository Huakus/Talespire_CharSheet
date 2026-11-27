import type { CharacterV2 } from '../../domain/character/character-v2';
import type { CharacterSpellV2 } from '../../domain/character/character-spell-model';
import { resourceHeader } from './next-recovery';

export function preparationFamily(spell: CharacterSpellV2): string | null {
  if (spell.casting?.source === 'builder:paladin') return 'martial';
  const kind = spell.casting?.kind;
  return kind && ['wizard','cleric','druid'].includes(kind) ? kind : null;
}

export function focusedPreparationContent(character: CharacterV2, entityId: string, content: string): string {
  const spell = character.spellcasting.spells.find(spell => spell.id === entityId);
  const family = spell && preparationFamily(spell);
  const template = document.createElement('template'); template.innerHTML = content;
  const panel = family ? template.content.querySelector<HTMLElement>(`[data-${family}-panel]`) : null;
  const button = panel?.querySelector(`[data-${family}-action="prepare"]`);
  const section = button?.closest('details');
  if (!panel || !section) return '<p>La preparación de este conjuro no está disponible.</p>';
  for (const child of [...panel.children]) if (child !== section && !child.contains(section)) (child as HTMLElement).hidden = true;
  if (panel instanceof HTMLDetailsElement) panel.open = true;
  section.open = true;
  return panel.outerHTML;
}

/** The global preparation view keeps class binders and their authoritative limits. */
export function preparationContent(character: CharacterV2, content: string): string {
  const template = document.createElement('template'); template.innerHTML = content;
  const families = [...new Set(character.spellcasting.spells.map(preparationFamily).filter((family): family is string => !!family))];
  const panels = families.map(family => {
    const spell = character.spellcasting.spells.find(spell => preparationFamily(spell) === family)!;
    return focusedPreparationContent(character, spell.id, content);
  }).join('');
  const ordinary = [...template.content.querySelectorAll<HTMLElement>('[data-spell-id]')].flatMap(card => {
    const spell = character.spellcasting.spells.find(spell => spell.id === card.dataset.spellId);
    const button = card.querySelector('[data-spell-action="prepare"]');
    if (!spell || spell.level === 0 || preparationFamily(spell) || spell.casting || !button) return [];
    const row = document.createElement('article'); row.className = 'np-preparation-row';
    row.dataset.spellCard = ''; row.dataset.spellId = spell.id;
    const name = document.createElement('strong'); name.textContent = spell.name;
    const status = document.createElement('span'); status.textContent = spell.prepared ? 'Preparado' : 'Sin preparar';
    const control = button.cloneNode(true) as HTMLButtonElement;
    control.textContent = spell.prepared ? 'Despreparar' : 'Preparar';
    control.setAttribute('aria-label', `${control.textContent}: ${spell.name}`);
    row.append(name, status, control); return [row.outerHTML];
  }).join('');
  return `<section aria-label="Preparar conjuros">${panels}${ordinary || panels ? ordinary : '<p>No hay conjuros que requieran preparación.</p>'}</section>`;
}

export function classResource(character: CharacterV2, traitId: string): {family: string; key: string} | null {
  if (character.spellcasting.bard?.inspirationId === traitId) return {family: 'bard', key: 'inspiration'};
  for (const family of ['wizard','warlock','cleric','monk','paladin','sorcerer','ranger','rogue','barbarian','druid'] as const) {
    const runtime = character.spellcasting[family];
    const key = Object.entries(runtime?.resourceIds ?? {}).find(([, id]) => id === traitId)?.[0];
    if (key) return {family: family === 'monk' || family === 'paladin' ? 'martial' : family, key};
  }
  return null;
}

/** Keeps binding dependencies present, but shows only the requested operation. */
export function focusedResourceContent(character: CharacterV2, traitId: string, content: string): string {
  const resource = classResource(character, traitId);
  if (!resource) return content;
  const template = document.createElement('template'); template.innerHTML = content;
  const panel = template.content.querySelector<HTMLElement>(`[data-${resource.family}-panel]`);
  if (!panel) return '<p>Este recurso se usa desde el conjuro o la acción que lo consume.</p>';
  const aliases: Record<string, string> = {'Recuperación arcana':'arcane-recovery','Transposición benigna':'benign-transposition','Yo ilusorio':'illusory-self','Tercer ojo':'third-eye'};
  const action = aliases[resource.key] ?? resource.key;
  const buttons = [...panel.querySelectorAll<HTMLButtonElement>('button')];
  const selected = buttons.find(button => button.getAttribute(`data-${resource.family}-action`) === action
    || button.getAttribute(`data-${resource.family}-action`) === `feature:${action}`
    || resource.family === 'cleric' && action === 'channel' && button.hasAttribute('data-cleric-channel'));
  if (selected) {
    const section = selected.closest('details');
    if (section && section !== panel) {
      // Hidden preparation controls remain available to shared binders and validation.
      for (const child of [...panel.children]) if (child !== section && !child.contains(section)) (child as HTMLElement).hidden = true;
      (section as HTMLDetailsElement).open = true;
    } else if (section === panel) {
      // A simple operation may have its explanation/fields directly before its button.
      // Keep the full hidden DOM for shared binders; expose just this operation.
      const visible = new Set<Element>([selected]);
      for (let node = selected.previousElementSibling; node && !node.matches('button,details,summary'); node = node.previousElementSibling) visible.add(node);
      for (const child of [...panel.children]) if (!visible.has(child)) (child as HTMLElement).hidden = true;
    }
  }
  if (panel instanceof HTMLDetailsElement) panel.open = true;
  const trait=character.traits.flatMap(group=>group.traits).find(trait=>trait.id===traitId);
  if (!trait) return panel.outerHTML;
  panel.querySelector(':scope > summary')?.setAttribute('hidden','');
  if (selected) {
    const section=selected.closest('details');
    if (section && section!==panel) section.querySelector(':scope > summary')?.setAttribute('hidden','');
    if (resource.family==='wizard' && action==='arcane-recovery') {
      section?.querySelector('.builder-grid')?.classList.add('nr-slot-grid');
      const slots=[...section?.querySelectorAll<HTMLInputElement>('[data-wizard-field^="recover-"]')??[]];
      slots.forEach(input=>{
        input.inputMode='numeric';input.step='1';
      });
      if (!slots.some(input=>Number(input.max)>0)) {
        selected.disabled=true;
        const note=document.createElement('p');note.className='nr-hint';note.textContent='No hay espacios gastados que recuperar.';section?.append(note);
      }
    }
  }
  return `<section class="nr-resource-panel" aria-label="Operación del recurso">${resourceHeader(trait)}<div class="nr-resource-operation">${panel.outerHTML}</div></section>`;
}
