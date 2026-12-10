import test from 'node:test';
import assert from 'node:assert/strict';
import Papa from 'papaparse';
import writeExcelFile from 'write-excel-file/node';
import { readSheet } from 'read-excel-file/node';
import { catalogRows, reportCsv, reportRows, reportSheet, validateCatalogItems } from '../lib/pipelines.js';

test('reads catalog headers in any order and validates spreadsheet values', () => {
  const rows = catalogRows([
    ['Unit Price', 'Name', 'Price Unit', 'Category'],
    [2.5, '  Cabbage ', 'kg', ' Produce '],
    [null, null, null, null]
  ]);
  assert.deepEqual(validateCatalogItems(rows), [{ name: 'Cabbage', category: 'Produce', price_unit: 'kg', unit_price: 2.5, contents_quantity: null, contents_unit: null }]);
  assert.throws(() => catalogRows([['name', 'price_unit']]), /headers/);
  assert.throws(() => catalogRows([['name', 'category', 'price_unit', 'name']]), /headers/);
});

test('rejects invalid rows and case-insensitive duplicates before import', () => {
  const item = { name: 'Apple', category: '', price_unit: 'kg', unit_price: '1.25' };
  assert.throws(() => validateCatalogItems([item, { ...item, name: ' apple ' }]), /duplicate/);
  for (const bad of [{ unit_price: '' }, { unit_price: '-1' }, { unit_price: '1.12345' }, { price_unit: 'litre' }, { name: '' }]) {
    assert.throws(() => validateCatalogItems([{ ...item, ...bad }]), /Item 1/);
  }
  assert.throws(() => validateCatalogItems(Array(1001).fill(item)), /1000/);
});

test('CSV escapes special characters and spreadsheet formulas; catalog export reimports', () => {
  const rows = [{ name: 'Red, "Cabbage"', category: 'Fresh\nproduce', price_unit: 'kg', unit_price: '2.5000' }];
  const csv = reportCsv('catalog', rows);
  const parsed = Papa.parse(csv, { skipEmptyLines: true });
  assert.deepEqual(validateCatalogItems(catalogRows(parsed.data)), [{ ...rows[0], unit_price: 2.5, contents_quantity: null, contents_unit: null }]);
  const dangerous = Papa.parse(reportCsv('catalog', [{ ...rows[0], name: ' =1+1', category: '@cmd' }]), { skipEmptyLines: true }).data[1];
  assert.equal(dangerous[0], "' =1+1");
  assert.equal(dangerous[1], "'@cmd");
});

test('reports include stable fields, numeric values and no unrelated data', () => {
  const rows = reportRows('log', [{ id: 2, entry_date: '2026-01-02', restaurant: 'TGM', item_name: 'Apple', reason: 'Spoiled', quantity: '1.2500', unit: 'kg', cost: '2.5000', notes: '' }]);
  assert.deepEqual(rows, [{ entry_date: '2026-01-02', restaurant: 'TGM', item_name: 'Apple', reason: 'Spoiled', quantity: 1.25, unit: 'kg', cost: 2.5, notes: '' }]);
  assert.equal(Papa.parse(reportCsv('log', []), { skipEmptyLines: true }).data.length, 1);
});

test('Excel catalog export round-trips text and numeric prices without formulas', async () => {
  const items = [{ name: '=2+2', category: 'Fresh', price_unit: 'kg', unit_price: '2.5000' }];
  const sheet = await readSheet(await writeExcelFile(reportSheet('catalog', items)).toBuffer());
  assert.deepEqual(validateCatalogItems(catalogRows(sheet)), [{ ...items[0], unit_price: 2.5, contents_quantity: null, contents_unit: null }]);
  const empty = await readSheet(await writeExcelFile(reportSheet('catalog', [])).toBuffer());
  assert.deepEqual(empty, [['name', 'category', 'price_unit', 'unit_price', 'contents_quantity', 'contents_unit']]);
});

test('catalog import and export preserve package contents and reject incomplete conversions', async () => {
  const item = { name: 'Oil', category: '', price_unit: 'bottle', unit_price: '12', contents_quantity: '750', contents_unit: 'ml' };
  const csv = reportCsv('catalog', [item]);
  const expected = [{ ...item, unit_price: 12, contents_quantity: 750 }];
  assert.deepEqual(validateCatalogItems(catalogRows(Papa.parse(csv, { skipEmptyLines: true }).data)), expected);
  const sheet = await readSheet(await writeExcelFile(reportSheet('catalog', [item])).toBuffer());
  assert.deepEqual(validateCatalogItems(catalogRows(sheet)), expected);
  assert.throws(() => validateCatalogItems([{ ...item, contents_unit: '' }]), /contents/i);
  assert.throws(() => catalogRows([['name', 'category', 'price_unit', 'unit_price', 'contents_unit']]), /both/);
});

test('Excel log export preserves date text and numeric quantity and cost', async () => {
  const entries = [{ entry_date: '2026-01-02', restaurant: 'TGM', item_name: 'Apple', reason: 'Spoiled', quantity: '1.2500', unit: 'kg', cost: '2.5000', notes: 'Note' }];
  const sheet = await readSheet(await writeExcelFile(reportSheet('log', entries)).toBuffer());
  assert.deepEqual(sheet[0], ['entry_date', 'restaurant', 'item_name', 'reason', 'quantity', 'unit', 'cost', 'notes']);
  assert.deepEqual(sheet[1], ['2026-01-02', 'TGM', 'Apple', 'Spoiled', 1.25, 'kg', 2.5, 'Note']);
});
