// The names on the island's statues (ZW-089): what is kept of what the owner types.
import test from 'node:test';
import assert from 'node:assert/strict';
import { clean, royals } from '../review/royals.js';

test('ten places, always; a name is trimmed, its spaces closed up, and cut to what a plaque can hold', () => { const l = clean(['  Queen   Aria ', '', 'x'.repeat(60), null, 7]);
  assert.equal(l.length, 10); assert.equal(l[0], 'Queen Aria'); assert.equal(l[1], ''); assert.equal(l[2].length, 28); assert.equal(l[3], ''); assert.equal(l[4], '7'); assert.deepEqual(clean('nonsense'), Array(10).fill('')); assert.equal(clean(Array(14).fill('a')).length, 10); });
test('nothing that could be read as markup is kept', () => { assert.equal(clean(['<b>Nova</b>'])[0], 'bNova/b'); });
test('setting the names tells whoever listens, once, and only when something changed', () => { let n = 0; royals.on(() => n++); assert.equal(royals.set(['Aria', '', 'Selene']), true); assert.equal(royals.set(['Aria', '', 'Selene']), false); assert.equal(n, 1);
  assert.deepEqual(royals.named(), [{ rank: 1, name: 'Aria' }, { rank: 3, name: 'Selene' }]); royals.set([]); });
