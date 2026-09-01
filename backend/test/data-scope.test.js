import test from 'node:test';
import assert from 'node:assert/strict';
import {
  combineScopes,
  frigoOwnedScope,
  frigoReadableScope,
  frigoWritableScope,
  hasProjectAccess,
  regaliVisibleEventsScope,
  speseOwnedScope,
  valigiaReadableScope,
} from '../src/modules/shared/data-scope.js';

const userId = '507f1f77bcf86cd799439011';

test('l’accesso al modulo è distinto dallo scope dei dati', () => {
  assert.equal(hasProjectAccess({ role: 'user', allowedProjects: ['frigo'] }, 'frigo'), true);
  assert.equal(hasProjectAccess({ role: 'user', allowedProjects: [] }, 'frigo'), false);
  assert.equal(hasProjectAccess({ role: 'admin', allowedProjects: [] }, 'frigo'), true);
});

test('Frigo limita lettura, scrittura e proprietà', () => {
  assert.deepEqual(frigoReadableScope(userId), {
    $or: [{ owner: userId }, { createdBy: userId }, { 'sharedWith.userId': userId }],
  });
  assert.deepEqual(frigoWritableScope(userId), {
    $or: [
      { owner: userId },
      { createdBy: userId },
      { sharedWith: { $elemMatch: { userId, role: 'editor' } } },
    ],
  });
  assert.deepEqual(frigoOwnedScope(userId), { $or: [{ owner: userId }, { createdBy: userId }] });
});

test('Spese e Valigia producono scope privati', () => {
  assert.deepEqual(speseOwnedScope(userId), { userId });
  assert.deepEqual(valigiaReadableScope(userId), { $or: [{ userId }, { 'sharedWith.userId': userId }] });
});

test('gli scope si combinano senza sovrascrivere operatori Mongo', () => {
  const access = frigoReadableScope(userId);
  const search = { $or: [{ name: /latte/i }, { notes: /latte/i }] };
  assert.deepEqual(combineScopes(access, search), { $and: [access, search] });
  assert.deepEqual(combineScopes({}, access), access);
});

test('gli eventi Regali rispettano proprietario e soglia temporale', () => {
  const cutoff = new Date('2026-01-01T00:00:00.000Z');
  assert.deepEqual(regaliVisibleEventsScope(userId, cutoff), {
    $or: [{ owner: userId }, { createdBy: userId }, { date: { $gte: cutoff } }],
  });
});

test('uno scope privato senza utente viene rifiutato', () => {
  assert.throws(() => frigoReadableScope(), /userId is required/);
});
