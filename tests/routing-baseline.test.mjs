import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registeredOperations} from '../scripts/routing-inventory.mjs';

test('all v1.2.0 method/path pairs remain registered exactly once', () => {
  const baseline = readFileSync(new URL('../solarwise_api/v1.2.0-operations.txt', import.meta.url), 'utf8')
    .trim().split(/\r?\n/);
  assert.equal(baseline.length, 203);
  const current = registeredOperations().map(op => op.method + ' ' + op.path);
  const unique = new Set(current);
  assert.equal(current.length, unique.size, 'Duplicate HTTP method and path');
  for (const operation of baseline) assert.ok(unique.has(operation), 'Missing baseline handler: ' + operation);
});
