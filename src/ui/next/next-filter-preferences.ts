import type { SymbiotePreferences } from '../symbiote-preferences';
import type { ListFilters } from './next-list-filters';

/** Client/profile-local preferences, scoped to a game campaign rather than a character. */
export function restoreListPreferences(preferences: SymbiotePreferences, key: string, defaults: ListFilters): ListFilters {
  try {
    const saved: unknown = JSON.parse(preferences.get(key) ?? 'null');
    if (!saved || typeof saved !== 'object') return defaults;
    const value = saved as Partial<ListFilters>;
    const remaining = new Map(defaults.criteria.map(row => [row.id, row]));
    const criteria: ListFilters['criteria'] = [];
    if (Array.isArray(value.criteria)) for (const row of value.criteria) {
      if (!row || !remaining.has(row.id) || !['asc', 'desc'].includes(row.direction)
        || row.values !== null && (!Array.isArray(row.values) || !row.values.every(v => typeof v === 'string'))) continue;
      criteria.push({id: row.id, direction: row.direction, values: row.values === null ? null : [...new Set(row.values)]});
      remaining.delete(row.id);
    }
    return {open: value.open === true, query: typeof value.query === 'string' ? value.query : '', criteria: [...criteria, ...remaining.values()]};
  } catch { return defaults; }
}
export function rememberListPreferences(preferences: SymbiotePreferences, key: string, filters: ListFilters): void {
  preferences.set(key, JSON.stringify({open: filters.open, query: filters.query, criteria: filters.criteria}));
}
