import test from 'node:test';
import assert from 'node:assert/strict';
import { availableUnits, calculateCost, severity, validContents } from '../lib/constants.js';

test('converts compatible weight and volume units', () => {
  assert.equal(calculateCost(150, 'g', 10, 'kg'), 1.5);
  assert.equal(calculateCost(500, 'ml', 4, 'L'), 2);
  assert.ok(Math.abs(calculateCost(2, 'lb', 10, 'kg') - 9.0718474) < 1e-10);
});

test('rejects incompatible and unknown units', () => {
  assert.equal(calculateCost(1, 'pcs', 10, 'kg'), null);
  assert.equal(calculateCost(1, 'unknown', 10, 'kg'), null);
  assert.equal(calculateCost(1, 'pcs', 10, 'pack / box'), null);
  assert.equal(calculateCost(1, 'slices', 10, 'pcs'), null);
});

test('costs purchase units and their item-specific contents', () => {
  assert.equal(calculateCost(50, 'ml', 12, 'bottle', 750, 'ml'), 0.8);
  assert.equal(calculateCost(1, 'bottle', 12, 'bottle', 750, 'ml'), 12);
  assert.equal(calculateCost(0.1, 'kg', 4, 'can', 400, 'g'), 1);
  assert.equal(calculateCost(3, 'pcs', 6, 'pack / box', 12, 'pcs'), 1.5);
  assert.equal(calculateCost(1, 'pcs', 6, 'pack / box', null, null), null);
  assert.equal(calculateCost(1, 'L', 6, 'bottle', 0, 'ml'), null);
  assert.equal(calculateCost(1, 'g', 6, 'bottle', 750, 'ml'), null);
});

test('validates contents and exposes only explicitly convertible units', () => {
  assert.equal(validContents('bottle', '', ''), true);
  for (const [quantity, unit] of [['', 'ml'], ['750', ''], ['0', 'ml'], ['-1', 'ml'], ['1.12345', 'ml'], ['750', 'bottle'], ['750', 'unknown']]) {
    assert.equal(validContents('bottle', quantity, unit), false);
  }
  assert.equal(validContents('kg', 1000, 'g'), false);
  assert.deepEqual(availableUnits({ price_unit: 'pack / box' }), ['pack / box']);
  assert.deepEqual(availableUnits({ price_unit: 'bottle', contents_quantity: '750.0000', contents_unit: 'ml' }), ['L', 'ml', 'bottle']);
});

test('uses workbook severity thresholds', () => {
  assert.equal(severity(9.9999), 'Low');
  assert.equal(severity(10), 'Medium');
  assert.equal(severity(24.9999), 'Medium');
  assert.equal(severity(25), 'High');
});
