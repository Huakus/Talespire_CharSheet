import { escapeNext } from './next-sheet';
import { nextIcon } from './next-icons';

export interface FacetValue { key: string; label: string; rank?: number; }
export interface ListFacet<T> { id: string; label: string; options?: FacetValue[]; values: (entry: T) => FacetValue[]; }
/** null means every option, including new options received later; [] means none. */
export interface ListCriterion { id: string; values: string[] | null; direction: 'asc' | 'desc'; }
export interface ListFilters { open: boolean; query: string; criteria: ListCriterion[]; editing?: string | null; notice?: string; }
export interface ListCardCache extends Map<string, string> {
  nodes?: Map<string, HTMLElement>;
  reuseNodes?: boolean;
}
/** Reuse whole card nodes while filtering; the owner invalidates both caches on game updates. */
export function listCard(cache: ListCardCache | undefined, key: string, render: () => string): string {
  if (cache?.reuseNodes && cache.nodes?.has(key)) return `<template data-next-list-card="${escapeNext(key)}"></template>`;
  let html = cache?.get(key);
  if (html === undefined) {
    html = render();
    if (cache) html = html.replace(/^<article\b/, `<article data-next-list-card="${escapeNext(key)}"`);
    cache?.set(key, html);
  }
  return html;
}
export const textFacet = (value: string | null | undefined): FacetValue[] => value?.trim() ? [{key: normalizeFilterText(value.trim()), label: value.trim()}] : [];
export const booleanFacet = (value: boolean | undefined, yes = 'Sí', no = 'No'): FacetValue[] => value === undefined ? [] : [{key: String(value), label: value ? yes : no, rank: value ? 1 : 0}];
export const numericFacet = (value: number, label = String(value)): FacetValue[] => [{key: String(value), label, rank: value}];
export const normalizeFilterText = (value: string): string => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es');
const collator = new Intl.Collator('es', {numeric: true, sensitivity: 'base'});
const unknown: FacetValue = {key: '__unknown', label: 'Sin registrar'};
export const facetValues = <T>(facet: ListFacet<T>, entry: T): FacetValue[] => { const values = facet.values(entry); return values.length ? values : [unknown]; };
export const defaultListFilters = (facets: readonly {id: string}[]): ListFilters => ({open: false, query: '', criteria: facets.map(facet => ({id: facet.id, values: null, direction: 'asc'}))});

function compareValue(a: FacetValue, b: FacetValue): number {
  if (a.rank !== undefined && b.rank !== undefined) return a.rank - b.rank || collator.compare(a.label, b.label);
  if (a.rank !== undefined || b.rank !== undefined) return a.rank !== undefined ? -1 : 1;
  return collator.compare(a.label, b.label);
}

/** All criteria participate in their displayed order, even when their value is Todos. */
export function filterAndSort<T extends {name: string}>(entries: T[], facets: readonly ListFacet<T>[], filters: ListFilters, search: (entry: T) => string): T[] {
  const query = normalizeFilterText(filters.query.trim());
  const criteria = filters.criteria.flatMap(criterion => {
    const facet = facets.find(facet => facet.id === criterion.id);
    return facet ? [{...criterion, facet}] : [];
  });
  // Evaluate only facets needed by selection or a sort tie, once per entry/render.
  const values = new Map<T, Map<string, FacetValue[]>>();
  const read = (entry: T, criterion: typeof criteria[number]): FacetValue[] => {
    let cached = values.get(entry);
    if (!cached) { cached = new Map(); values.set(entry, cached); }
    let result = cached.get(criterion.id);
    if (!result) { result = facetValues(criterion.facet, entry).sort(compareValue); cached.set(criterion.id, result); }
    return result;
  };
  return entries.filter(entry => (!query || normalizeFilterText(search(entry)).includes(query)) && criteria.every(criterion => criterion.values === null || read(entry, criterion).some(value => criterion.values!.includes(value.key))))
    .sort((a, b) => {
      for (const criterion of criteria) {
        const av = read(a, criterion), bv = read(b, criterion);
        // Unknown data always follows known data, independently of direction.
        if (av[0]!.key === unknown.key || bv[0]!.key === unknown.key) {
          if (av[0]!.key !== bv[0]!.key) return av[0]!.key === unknown.key ? 1 : -1;
          continue;
        }
        let comparison = 0;
        for (let i = 0; i < Math.min(av.length, bv.length) && !comparison; i++) comparison = compareValue(av[i]!, bv[i]!);
        comparison ||= av.length - bv.length;
        if (comparison) return comparison * (criterion.direction === 'asc' ? 1 : -1);
      }
      return collator.compare(a.name, b.name);
    });
}

/** Presentation state only; game data never participates in gestures or menu state. */
export function updateListFilters(filters: ListFilters, command: string, id: string): boolean {
  if (command === 'toggle') { filters.open = !filters.open; filters.editing = null; return true; }
  if (command === 'close') { filters.editing = null; return true; }
  if (command === 'clear') { filters.query = ''; for (const row of filters.criteria) row.values = null; return true; }
  const index = filters.criteria.findIndex(row => row.id === id), row = filters.criteria[index];
  if (!row) return false;
  if (command === 'edit') filters.editing = filters.editing === id ? null : id;
  else if (command === 'direction') row.direction = row.direction === 'asc' ? 'desc' : 'asc';
  else if (command === 'up' || command === 'down') {
    const target = index + (command === 'up' ? -1 : 1);
    if (target < 0 || target >= filters.criteria.length) return false;
    filters.criteria.splice(index, 1); filters.criteria.splice(target, 0, row);
  } else return false;
  return true;
}

export function setListFilterSelection(filters: ListFilters, id: string, option: string | null, checked: boolean, available: readonly string[]): boolean {
  const row = filters.criteria.find(row => row.id === id);
  if (!row || option !== null && !available.includes(option)) return false;
  if (option === null) row.values = checked ? null : [];
  else {
    const selected = new Set(row.values ?? available);
    if (checked) selected.add(option); else selected.delete(option);
    row.values = available.length > 0 && available.every(key => selected.has(key)) ? null : [...selected];
  }
  return true;
}

/** Read only the public options rendered in this editor; never infer choices from game data. */
export function applyListFilterCheckbox(filters: ListFilters, input: HTMLInputElement): boolean {
  if (input.type !== 'checkbox' || !['check', 'check-all'].includes(input.dataset.filterCommand ?? '')) return false;
  const editor = input.closest('.nf-editor');
  if (!editor) return false;
  const available = [...editor.querySelectorAll<HTMLInputElement>('input[data-filter-command="check"]')].map(option => option.value);
  return setListFilterSelection(filters, input.dataset.filterId ?? '', input.dataset.filterCommand === 'check-all' ? null : input.value, input.checked, available);
}

export function syncListFilterCheckboxes(root: HTMLElement): void {
  for (const input of root.querySelectorAll<HTMLInputElement>('input[data-filter-command="check-all"]')) input.indeterminate = input.dataset.indeterminate === 'true';
}

export function moveListCriterion(filters: ListFilters, id: string, target: string, after = false): boolean {
  if (id === target || !filters.criteria.some(row => row.id === target)) return false;
  const index = filters.criteria.findIndex(row => row.id === id);
  if (index < 0) return false;
  const previous = filters.criteria.map(row => row.id).join('|');
  const [row] = filters.criteria.splice(index, 1);
  const destination = filters.criteria.findIndex(row => row.id === target) + Number(after);
  filters.criteria.splice(destination, 0, row!);
  if (previous === filters.criteria.map(row => row.id).join('|')) return false;
  filters.editing = null;
  filters.notice = `Prioridad actualizada: posición ${destination + 1}.`;
  return true;
}

export function listFilterToggle(scope: string, title: string, filters: ListFilters): string {
  const active = filters.criteria.filter(row => row.values !== null).length;
  return `<div class="nf-tools"><button type="button" data-next-list="${scope}" data-filter-command="toggle" data-filter-id="" data-next-focus="filters:${scope}:toggle:" aria-label="Filtros de ${title}" aria-expanded="${filters.open}" aria-controls="filters-${scope}">${nextIcon('list-filter')}<span>Filtros${active ? ` (${active})` : ''}</span></button></div>`;
}
export function listFilterPanel<T extends {name: string}>(scope: string, title: string, entries: T[], facets: readonly ListFacet<T>[], filters: ListFilters, includeToggle = true, visibleEditorsOnly = true, search: (entry: T) => string = entry => entry.name): string {
  if (visibleEditorsOnly && !filters.open) return `${includeToggle ? listFilterToggle(scope, title, filters) : ''}<div id="filters-${scope}" class="nf-panel" hidden></div>`;
  const active = filters.criteria.filter(row => row.values !== null).length;
  // Share lazy facet reads between option labels and counts. Only open editors
  // count matches; inactive criteria and sorting never add work to those counts.
  const cache = new Map<T, Map<string, FacetValue[]>>();
  const read = (entry: T, facet: ListFacet<T>): FacetValue[] => {
    let values = cache.get(entry);
    if (!values) { values = new Map(); cache.set(entry, values); }
    let result = values.get(facet.id);
    if (!result) { result = facetValues(facet, entry); values.set(facet.id, result); }
    return result;
  };
  const query = normalizeFilterText(filters.query.trim()), searched = new Map<T, boolean>();
  const matchesSearch = (entry: T): boolean => {
    if (!query) return true;
    let matches = searched.get(entry);
    if (matches === undefined) { matches = normalizeFilterText(search(entry)).includes(query); searched.set(entry, matches); }
    return matches;
  };
  const selectedCriteria = filters.criteria.flatMap(row => {
    const facet = row.values === null ? undefined : facets.find(facet => facet.id === row.id);
    return facet ? [{facet, keys: new Set(row.values!)}] : [];
  });
  const control = (command: string, id: string, label: string, text: string, disabled = false, attributes = '') => `<button type="button" data-next-list="${scope}" data-filter-command="${command}" data-filter-id="${id}" data-next-focus="filters:${scope}:${command}:${id}" aria-label="${escapeNext(label)}" ${attributes} ${disabled ? 'disabled' : ''}>${text}</button>`;
  const editors: string[] = [];
  const chips = filters.criteria.map((row, index) => {
    const facet = facets.find(facet => facet.id === row.id)!;
    const expanded = filters.editing === row.id, editorId = `filter-editor-${scope}-${row.id}`;
    const needsOptions = !visibleEditorsOnly || expanded || (row.values?.length ?? 0) > 0;
    const showEditor = !visibleEditorsOnly || filters.open && expanded;
    const values = needsOptions ? entries.map(entry => read(entry, facet)) : [];
    const counts = new Map<string, number>();
    for (const entry of values) for (const key of new Set(entry.map(value => value.key))) counts.set(key, (counts.get(key) ?? 0) + 1);
    const availableCounts = new Map<string, number>();
    let availableTotal = 0;
    if (showEditor) {
      const otherCriteria = selectedCriteria.filter(criterion => criterion.facet.id !== row.id);
      for (const entry of entries) {
        if (!matchesSearch(entry) || !otherCriteria.every(criterion => read(entry, criterion.facet).some(value => criterion.keys.has(value.key)))) continue;
        availableTotal++;
        for (const key of new Set(read(entry, facet).map(value => value.key))) availableCounts.set(key, (availableCounts.get(key) ?? 0) + 1);
      }
    }
    const options = [...new Map([...(facet.options ?? []), ...values.flat()].map(value => [value.key, value])).values()].sort((a, b) => a.key === unknown.key ? 1 : b.key === unknown.key ? -1 : compareValue(a, b));
    for (const key of row.values ?? []) if (!options.some(option => option.key === key)) options.push({key, label: 'Valor seleccionado'});
    const labels = (row.values ?? []).map(key => options.find(option => option.key === key)!.label);
    const selected = row.values === null ? '' : labels.length === 0 ? 'Ninguno' : labels.length === 1 ? labels[0]! : `${labels.length} opciones`;
    const direction = row.direction === 'asc' ? 'ascendente' : 'descendente';
    const checkedAll = row.values === null || options.length > 0 && options.every(option => row.values!.includes(option.key));
    const partial = !checkedAll && row.values !== null && row.values.length > 0;
    const checkbox = (option: FacetValue | null) => {
      const all = option === null, label = option?.label ?? 'Todos', checked = all ? checkedAll : row.values === null || row.values.includes(option.key);
      const count = all ? entries.length : counts.get(option.key) ?? 0;
      const available = all ? availableTotal : availableCounts.get(option.key) ?? 0;
      return `<label class="nf-option ${all ? 'nf-option-all' : ''}"><input type="checkbox" data-next-list="${scope}" data-filter-command="${all ? 'check-all' : 'check'}" data-filter-id="${facet.id}" ${all ? `data-indeterminate="${partial}" aria-checked="${partial ? 'mixed' : checkedAll}"` : ''} value="${escapeNext(option?.key ?? '')}" data-next-focus="filters:${scope}:${all ? 'all' : 'option'}:${facet.id}:${escapeNext(option?.key ?? '')}" aria-label="${escapeNext(`Filtrar ${facet.label}: ${label}`)}" ${checked ? 'checked' : ''}><span>${escapeNext(label)}</span> <small class="nf-count-available" title="Coinciden con los demás filtros y la búsqueda; sin aplicar este criterio">${available}</small> <small title="Total sin filtros">(${count})</small></label>`;
    };
    if(showEditor)editors.push(`<div id="${editorId}" class="nf-editor" role="dialog" aria-label="${escapeNext(facet.label)}: filtro y orden" ${expanded ? '' : 'hidden'}><div class="nf-editor-heading"><strong>${escapeNext(facet.label)}</strong>${control('close', row.id, 'Cerrar opciones', '×')}</div><fieldset class="nf-options"><legend>Filtrar · podés marcar varias opciones</legend>${checkbox(null)}${options.map(checkbox).join('')}</fieldset><div class="nf-controls">${control('direction', facet.id, `${facet.label}: ${direction}. Invertir orden`, row.direction === 'asc' ? '↑ Ascendente' : '↓ Descendente')}${control('up', facet.id, `Subir prioridad de ${facet.label}`, '← Antes', index === 0)}${control('down', facet.id, `Bajar prioridad de ${facet.label}`, 'Después →', index === filters.criteria.length - 1)}</div></div>`);
    const help = `${index + 1}. ${facet.label}: ${row.values === null ? 'Todos' : labels.join(', ') || 'Ninguno'}; ${direction}. Pulsá para configurar. Arrastrá o usá Alt + flechas para cambiar la prioridad.`;
    return `<li data-filter-row="${facet.id}">${control('edit', facet.id, help, `${nextIcon('grip-vertical')}<span class="nf-chip-name">${index + 1}. ${escapeNext(facet.label)}</span>${selected ? `<span class="nf-chip-value">${escapeNext(selected)}</span>` : ''}<span aria-hidden="true">${row.direction === 'asc' ? '↑' : '↓'}</span>`, false, `class="nf-chip" draggable="true" aria-haspopup="dialog" aria-expanded="${expanded}" aria-controls="${editorId}" aria-describedby="filter-help-${scope}"`)}</li>`;
  }).join('');
  return `${includeToggle ? listFilterToggle(scope,title,filters) : ''}<div id="filters-${scope}" class="nf-panel" ${filters.open ? '' : 'hidden'}><p id="filter-help-${scope}" class="ns-sr-only">Prioridad de izquierda a derecha y de arriba abajo. Pulsá un criterio para filtrar y elegir orden. Arrastrá para reordenar; con teclado, Alt + flechas. El nombre desempata de A a Z y los datos sin registrar quedan al final.</p><ol class="nf-criteria">${chips}<li class="nf-fixed" aria-label="Último criterio: Nombre A–Z, fijo">Nombre A–Z</li></ol><div class="nf-footer"><small>Arrastrá para priorizar</small>${control('clear', '', 'Limpiar filtros', 'Limpiar')}</div>${editors.join('')}<span class="ns-sr-only" role="status" aria-live="polite">${escapeNext(filters.notice ?? '')}</span></div>`;
}

/** Keep the single open editor next to its chip, including wrapped rows and narrow panels. */
export function positionListFilterEditors(root: HTMLElement): void {
  for (const editor of root.querySelectorAll<HTMLElement>('.nf-editor:not([hidden])')) {
    if (editor.closest('[hidden]')) continue;
    const panel = editor.parentElement!, chip = panel.querySelector<HTMLElement>(`[aria-controls="${editor.id}"]`);
    if (!chip) continue;
    const parent = panel.getBoundingClientRect(), anchor = chip.getBoundingClientRect(), menu = editor.getBoundingClientRect();
    const viewport = root.ownerDocument.defaultView?.innerHeight ?? 0;
    const left = Math.max(0, Math.min(anchor.left - parent.left, parent.width - menu.width));
    const above = anchor.top - menu.height - 4;
    const flip = anchor.bottom + menu.height + 4 > viewport && above >= 8;
    editor.style.insetInlineStart = `${left}px`;
    editor.style.top = `${(flip ? above : anchor.bottom + 4) - parent.top}px`;
  }
}

/** Comparable durations where units are recorded; unrecognized text keeps natural ordering. */
export function timeFacet(value: string | undefined): FacetValue[] {
  const values = textFacet(value); if (!values.length) return values;
  const key = values[0]!.key;
  const amount = Number(key.match(/\d+(?:[.,]\d+)?/)?.[0]?.replace(',', '.') ?? 1);
  const unit = /instant/.test(key) ? 0 : /ronda|round/.test(key) ? 6 : /min/.test(key) ? 60 : /hora|hour|\bh\b/.test(key) ? 3600 : /dia|day/.test(key) ? 86400 : /accion adicional|bonus action/.test(key) ? 2 : /reaccion|reaction/.test(key) ? 3 : /accion|action/.test(key) ? 1 : undefined;
  return values.map(value => ({...value, ...(unit === undefined ? {} : {rank: unit * amount})}));
}
