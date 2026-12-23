import assert from 'node:assert/strict';
import { test } from 'node:test';
import { siteSummary, dashboardDate } from '../src/features/dashboard/model.ts';

const owned = { site: { active_publication_id: null }, draft: { payload: { business: { name: 'Własna strona' } } } };
test('draft and absent name never fabricate a name or publication', () => {
  assert.equal(siteSummary(owned, null).status, 'Wersja robocza');
  assert.equal(siteSummary({ ...owned, draft: { payload: {} } }, null).name, 'Nazwa nieuzupełniona');
});
test('current publication uses document equality, not just revision', () => {
  const active = { ...owned, site: { active_publication_id: 'p' } };
  assert.equal(siteSummary(active, { id: 'p', payload: owned.draft.payload }).status, 'Opublikowana');
  assert.equal(siteSummary(active, { id: 'p', payload: { business: { name: 'Poprzednia nazwa' } } }).status, 'Opublikowana z nieopublikowanymi zmianami');
  assert.equal(siteSummary(active, null).status, 'Nie udało się potwierdzić publikacji');
});
test('key order is irrelevant; array order and missing fields matter', () => {
  const active = { site: { active_publication_id: 'p' }, draft: { payload: { a: 1, b: [1, 2] } } };
  assert.equal(siteSummary(active, { id: 'p', payload: { b: [1, 2], a: 1 } }).status, 'Opublikowana');
  assert.equal(siteSummary(active, { id: 'p', payload: { b: [2, 1], a: 1 } }).status, 'Opublikowana z nieopublikowanymi zmianami');
});
test('dates use the actual value in the Polish time zone', () => {
  assert.equal(dashboardDate('2026-12-22T23:30:00Z'), '23 grudnia 2026');
  assert.equal(dashboardDate('invalid'), 'Data niedostępna');
});
