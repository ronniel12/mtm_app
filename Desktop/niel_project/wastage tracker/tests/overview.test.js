import test from 'node:test';
import assert from 'node:assert/strict';
import { filterEntries, groupEntries } from '../lib/overview.js';

const entries = [
  { entry_date: '2024-02-29', restaurant: 'A', reason: 'Spoiled', item_name: 'Apple', cost: '1.50' },
  { entry_date: '2024-03-01', restaurant: 'B', reason: 'Spoiled', item_name: 'Apple', cost: '2.00' },
  { entry_date: '2025-02-28', restaurant: 'A', reason: 'Other', item_name: 'Pear', cost: '3.00' }
];
const options = { period: 'all', restaurant: 'all', today: '2024-03-01' };

test('filters specific years, months, inclusive ranges and restaurants', () => {
  assert.equal(filterEntries(entries, { ...options, period: 'year', selectedYear: '2024' }).length, 2);
  assert.deepEqual(filterEntries(entries, { ...options, period: 'selectedMonth', selectedMonth: '2024-02' }), [entries[0]]);
  assert.deepEqual(filterEntries(entries, { ...options, period: 'range', startDate: '2024-02-29', endDate: '2024-03-01', restaurant: 'A' }), [entries[0]]);
  assert.equal(filterEntries(entries, { ...options, period: 'range', startDate: '2024-03-01', endDate: '2024-02-29' }).length, 0);
  assert.equal(filterEntries(entries, { ...options, period: 'range', startDate: '', endDate: '2024-03-01' }).length, 0);
});

test('retains existing recent-period boundaries', () => {
  assert.deepEqual(filterEntries(entries, { ...options, period: 'month' }), [entries[1]]);
  assert.deepEqual(filterEntries(entries, { ...options, period: '30' }), entries.slice(0, 2));
  assert.equal(filterEntries(entries, options).length, 3);
});

test('groups full breakdowns by cost and months chronologically', () => {
  assert.deepEqual(groupEntries(entries, 'reason'), [
    { name: 'Spoiled', cost: 3.5, count: 2 },
    { name: 'Other', cost: 3, count: 1 }
  ]);
  assert.deepEqual(groupEntries([...entries].reverse(), 'month').map(row => row.name), ['2024-02', '2024-03', '2025-02']);
  assert.deepEqual(groupEntries([], 'item_name'), []);
});
