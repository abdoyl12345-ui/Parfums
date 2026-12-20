import test from 'node:test';
import assert from 'node:assert/strict';

import { parseAddMessage, slugify } from '../bot/server.js';

test('slugify creates a stable file ID', () => {
  assert.equal(slugify('Dior Sauvage EDP'), 'dior-sauvage-edp');
});

test('parseAddMessage reads perfume fields', () => {
  assert.deepEqual(
    parseAddMessage('/add Dior Sauvage EDP | Dior | رجال - لوكس | عطر منعش'),
    {
      id: 'dior-sauvage-edp',
      name: 'Dior Sauvage EDP',
      brand: 'Dior',
      category: 'رجال - لوكس',
      description: 'عطر منعش'
    }
  );
});
