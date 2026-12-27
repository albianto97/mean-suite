import test from 'node:test';
import assert from 'node:assert/strict';
import {
  attachLegend,
  buildDateFilter,
  canEditMovement,
  normalizeDescription,
} from '../src/modules/projects/spese/services/spese.services.js';

test('normalizza le descrizioni senza alterarne il contenuto', () => {
  assert.equal(normalizeDescription('  Affitto  '), 'Affitto');
});

test('costruisce un intervallo mensile esclusivo sul mese successivo', () => {
  const filter = buildDateFilter({ year: 2026, month: 2 });
  assert.deepEqual(filter, {
    date: { $gte: new Date(2026, 1, 1), $lt: new Date(2026, 2, 1) },
  });
});

test('classifica un movimento usando la legenda', () => {
  const legends = new Map([['stipendio', { category: 'Entrate', priority: 'Guadagno 🪙', color: '#00ff00' }]]);
  const movement = attachLegend({ description: 'Stipendio', amount: 100, date: '2026-02-01T00:00:00.000Z' }, legends);
  assert.equal(movement.category, 'Entrate');
  assert.equal(movement.priority, 'Guadagno 🪙');
  assert.equal(movement.year, 2026);
});

test('un movimento recente è modificabile, uno vecchio no', () => {
  assert.equal(canEditMovement(new Date()), true);
  assert.equal(canEditMovement(new Date(Date.now() - 11 * 86400000)), false);
});
