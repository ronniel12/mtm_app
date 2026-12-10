import { UNITS, validContents } from './constants.js';

export const MAX_IMPORT_ROWS = 1000;
export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
export const CATALOG_COLUMNS = ['name', 'category', 'price_unit', 'unit_price', 'contents_quantity', 'contents_unit'];
const REQUIRED_CATALOG_COLUMNS = CATALOG_COLUMNS.slice(0, 4);
export const LOG_COLUMNS = ['entry_date', 'restaurant', 'item_name', 'reason', 'quantity', 'unit', 'cost', 'notes'];

export function catalogRows(matrix) {
  if (!Array.isArray(matrix) || !matrix.length) throw new Error('The file is empty.');
  const headers = matrix[0].map(value => String(value ?? '').trim().toLowerCase().replace(/[\s-]+/g, '_'));
  const indexes = CATALOG_COLUMNS.map(column => headers.indexOf(column));
  if (REQUIRED_CATALOG_COLUMNS.some(column => !headers.includes(column)) ||
      (indexes[4] < 0) !== (indexes[5] < 0) ||
      new Set(headers.filter(Boolean)).size !== headers.filter(Boolean).length) {
    throw new Error('The file needs unique name, category, price_unit and unit_price headers. Include both contents_quantity and contents_unit or neither.');
  }
  const rows = matrix.slice(1).filter(row => row.some(value => value != null && String(value).trim() !== ''));
  if (!rows.length) throw new Error('The file contains no items.');
  if (rows.length > MAX_IMPORT_ROWS) throw new Error(`Import at most ${MAX_IMPORT_ROWS} items at a time.`);
  return rows.map(row => Object.fromEntries(CATALOG_COLUMNS.map((column, i) => [column, indexes[i] < 0 ? '' : row[indexes[i]] ?? ''])));
}

export function validateCatalogItems(rows) {
  if (!Array.isArray(rows) || !rows.length || rows.length > MAX_IMPORT_ROWS) {
    throw new Error(`Provide between 1 and ${MAX_IMPORT_ROWS} items.`);
  }
  const names = new Set();
  return rows.map((row, index) => {
    const name = typeof row?.name === 'string' ? row.name.trim() : '';
    const category = typeof row?.category === 'string' ? row.category.trim() : '';
    const priceUnit = typeof row?.price_unit === 'string' ? row.price_unit.trim() : '';
    const rawPrice = row?.unit_price;
    const price = typeof rawPrice === 'number' || typeof rawPrice === 'string' && rawPrice.trim() !== '' ? Number(rawPrice) : NaN;
    const contentsQuantity = typeof row?.contents_quantity === 'string' ? row.contents_quantity.trim() : row?.contents_quantity;
    const contentsUnit = typeof row?.contents_unit === 'string' ? row.contents_unit.trim() : row?.contents_unit;
    if (!name || name.length > 120 || typeof row?.category !== 'string' || category.length > 120 ||
        !Object.hasOwn(UNITS, priceUnit) || !Number.isFinite(price) || price < 0 || price > 99999999.9999 ||
        !/^\d+(?:\.\d{1,4})?$/.test(String(rawPrice).trim()) ||
        !validContents(priceUnit, contentsQuantity, contentsUnit)) {
      throw new Error(`Item ${index + 1}: enter a valid name, price and unit. Contents require a positive quantity and a different kind of unit.`);
    }
    const key = name.toLowerCase();
    if (names.has(key)) throw new Error(`Item ${index + 1}: duplicate name "${name}" in the file.`);
    names.add(key);
    return { name, category, price_unit: priceUnit, unit_price: price,
      contents_quantity: contentsQuantity == null || contentsQuantity === '' ? null : Number(contentsQuantity),
      contents_unit: contentsUnit || null };
  });
}

export function reportRows(kind, rows) {
  const columns = kind === 'catalog' ? CATALOG_COLUMNS : LOG_COLUMNS;
  return rows.map(row => Object.fromEntries(columns.map(column => [
    column,
    ['unit_price', 'quantity', 'cost', 'contents_quantity'].includes(column) && row[column] != null && row[column] !== '' ? Number(row[column]) : row[column] ?? ''
  ])));
}

export function reportSheet(kind, rows) {
  const columns = kind === 'catalog' ? CATALOG_COLUMNS : LOG_COLUMNS;
  return [columns, ...reportRows(kind, rows).map(row => columns.map(column => row[column] ?? ''))];
}

export function csvCell(value) {
  let text = String(value ?? '');
  if (typeof value === 'string' && /^[\s]*[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export function reportCsv(kind, rows) {
  const columns = kind === 'catalog' ? CATALOG_COLUMNS : LOG_COLUMNS;
  return '\uFEFF' + [columns, ...reportRows(kind, rows).map(row => columns.map(column => row[column]))]
    .map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
