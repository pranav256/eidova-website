import library from '../resource-catalog.json';
import { firstParam, type SearchParams } from './metadata';
import type { ResourceEntry } from './resource-types';

export const resourceEntries: ResourceEntry[] = library.entries;
const initialLimit = 16;
const pageSize = 48;
export const resourceTypes = [
  ['all', 'All resources'], ['website-themes', 'All website themes'], ['published-themes', 'Reference themes'],
  ['theme-candidates', 'Authored themes'], ['design-systems', 'Design systems'], ['templates', 'Templates'],
  ['plugins', 'Plugin designs'], ['skills', 'Skills'], ['catalogs', 'Catalog notes'],
] as const;

function matchesResourceKind(entry: ResourceEntry, kind: string): boolean {
  const authored = entry.origin === 'theme-lab-draft';
  const website = entry.category === 'Website themes' || entry.category === 'Draft website themes';
  return kind === 'all' || (kind === 'theme-candidates' ? authored : kind === 'published-themes' ? website && !authored : kind === 'website-themes' ? website : kind === 'templates' ? entry.kind === 'design-templates' || entry.kind === 'templates' : entry.kind === kind);
}

export function resourceResults(params: SearchParams) {
  const query = firstParam(params.q).slice(0, 200);
  const requestedKind = firstParam(params.kind);
  const kind = resourceTypes.some(([id]) => id === requestedKind) ? requestedKind : 'all';
  const terms = query.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  const groups = new Map<string, ResourceEntry[]>();
  let matchingCount = 0;
  for (const entry of resourceEntries) {
    if (!matchesResourceKind(entry, kind)) continue;
    if (terms.length) {
      const text = `${entry.id} ${entry.name} ${entry.category} ${entry.purpose} ${entry.description}`.toLowerCase();
      if (!terms.every(term => text.includes(term))) continue;
    }
    matchingCount++;
    const key = entry.previewFingerprint || `${entry.kind}/${entry.id}`;
    const existing = groups.get(key);
    if (existing) existing.push(entry); else groups.set(key, [entry]);
  }
  const total = groups.size;
  const requestedPage = Number(firstParam(params.page));
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? Math.min(requestedPage, pageCount) : 1;
  const offset = (page - 1) * pageSize;
  const limit = firstParam(params.limit);
  const requested = Number(limit);
  const paged = limit === 'all' || requested >= pageSize || page > 1;
  const size = paged ? pageSize : Number.isSafeInteger(requested) && requested >= initialLimit ? requested : initialLimit;
  const entries = [...groups.values()].slice(offset, offset + size);
  const selectedId = firstParam(params.resource);
  const selectedKind = firstParam(params['resource-kind']);
  const selected = selectedId
    ? resourceEntries.find(entry => entry.id === selectedId && (!selectedKind || entry.kind === selectedKind)) ?? null
    : null;
  const canonical = resourceHref(query, kind, paged && total > pageSize ? 'all' : entries.length > initialLimit ? entries.length : undefined, page);
  const more = !paged && entries.length < total ? resourceHref(query, kind, Math.min(size + initialLimit, pageSize)) : null;
  return { query, kind, entries, matchingCount, total, offset, page, pageCount, selected, canonical, more };
}

export function resourceHref(query: string, kind: string, limit?: number | 'all', page = 1) {
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  if (kind !== 'all') params.set('kind', kind);
  if (limit) params.set('limit', String(limit));
  if (page > 1) params.set('page', String(page));
  return '/resources' + (params.size ? '?' + params : '');
}
