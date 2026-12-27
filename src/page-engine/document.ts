import { draft, published } from './validators.mjs';
import type { PowerPalette, BalancePalette, ElitePalette } from './appearance.mjs';

export type PageImage = { asset: 'demo-gym-v1' | `media:${string}`; alt: string };
export type PageDocument = {
  schemaVersion: 1;
  business: { name: string; summary: string };
  about?: string;
  services: { name: string; description: string }[];
  hero: PageImage; logo?: PageImage; gallery?: PageImage[];
  contact: { email?: string; phone?: string; website?: string; area?: string };
  pricing?: { serviceIndex: number; amount: number; currency: 'PLN'; unit?: string }[];
  appearance: { variant: 'reference'; color: 'energy' } | { variant: 'power'; color: PowerPalette } | { variant: 'balance'; color: BalancePalette } | { variant: 'elite'; color: ElitePalette };
};
export type PageIssue = { code: string; path: string; message: string };
export type PageResult = { ok: true; document: PageDocument } | { ok: false; issues: PageIssue[] };
type DraftResult = { ok: true } | { ok: false; issues: PageIssue[] };
export function validatePage(value: unknown, mode?: 'published'): PageResult;
export function validatePage(value: unknown, mode: 'draft'): DraftResult;
export function validatePage(value: unknown, mode: 'draft' | 'published' = 'published'): PageResult | DraftResult {
  const validator = mode === 'draft' ? draft : published;
  if (!validator(value)) return { ok: false, issues: (validator.errors ?? []).slice(0, 20).map(e => ({
    code: `page_${e.keyword}`, path: e.instancePath + (typeof e.params.missingProperty === 'string' ? '/' + e.params.missingProperty : ''),
    message: e.keyword === 'required' ? 'Uzupełnij wymagane pole.' : 'Sprawdź typ, wartość i dozwolony limit pola.',
  })) };
  const data = value as Partial<PageDocument>;
  const used = new Set<number>();
  for (const [i, price] of (data.pricing ?? []).entries()) {
    if (price.serviceIndex !== undefined && (price.serviceIndex >= (data.services?.length ?? 0) || used.has(price.serviceIndex)))
      return { ok: false, issues: [{ code: 'page_service_reference', path: `/pricing/${i}/serviceIndex`, message: 'Wskaż istniejącą usługę tylko raz.' }] };
    used.add(price.serviceIndex);
  }
  // The storage layer also applies the exact normalized JSONB byte budget.
  if (new TextEncoder().encode(JSON.stringify(value)).length > 262144)
    return { ok: false, issues: [{ code: 'page_size', path: '', message: 'Dokument przekracza dozwolony rozmiar.' }] };
  return mode === 'published' ? { ok: true, document: value as PageDocument } : { ok: true };
}
