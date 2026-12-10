export const RESTAURANTS = ['TGM', 'BITES AND PLATES', 'AURORA', 'LUMI'];
export const UNITS = {
  kg: { group: 'weight', factor: 1, label: 'kg' },
  g: { group: 'weight', factor: 0.001, label: 'grams (g)' },
  lb: { group: 'weight', factor: 0.45359237, label: 'lb' },
  oz: { group: 'weight', factor: 0.02834952, label: 'oz' },
  L: { group: 'volume', factor: 1, label: 'liters (L)' },
  ml: { group: 'volume', factor: 0.001, label: 'ml' },
  pcs: { group: 'count', factor: 1, label: 'piece (pcs)' },
  portions: { group: 'count', factor: 1, label: 'portions' },
  'pack / box': { group: 'count', factor: 1, label: 'pack / box' },
  slices: { group: 'count', factor: 1, label: 'slices' },
  bottle: { group: 'count', factor: 1, label: 'bottle' },
  can: { group: 'count', factor: 1, label: 'can' }
};

function compatible(unit, other) {
  const from = UNITS[unit];
  const to = UNITS[other];
  return Boolean(from && to && (unit === other || (from.group !== 'count' && from.group === to.group)));
}

export function validContents(priceUnit, quantity, unit) {
  const emptyQuantity = quantity == null || quantity === '';
  const emptyUnit = unit == null || unit === '';
  if (emptyQuantity && emptyUnit) return true;
  if (emptyQuantity || emptyUnit || !Object.hasOwn(UNITS, priceUnit) || !Object.hasOwn(UNITS, unit) || compatible(priceUnit, unit)) return false;
  const value = Number(quantity);
  return Number.isFinite(value) && value >= 0.0001 && value <= 99999999.9999 && /^\d+(?:\.\d{1,4})?$/.test(String(quantity).trim());
}

export function calculateCost(quantity, unit, price, priceUnit, contentsQuantity = null, contentsUnit = null) {
  if (compatible(unit, priceUnit)) return quantity * UNITS[unit].factor / UNITS[priceUnit].factor * price;
  if (!validContents(priceUnit, contentsQuantity, contentsUnit) || !contentsUnit || !compatible(unit, contentsUnit)) return null;
  return quantity * UNITS[unit].factor / UNITS[contentsUnit].factor / Number(contentsQuantity) * price;
}

export function availableUnits(item) {
  return Object.keys(UNITS).filter(unit =>
    compatible(unit, item.price_unit) ||
    (item.contents_unit && validContents(item.price_unit, item.contents_quantity, item.contents_unit) && compatible(unit, item.contents_unit))
  );
}

export function severity(cost) {
  return cost >= 25 ? 'High' : cost >= 10 ? 'Medium' : 'Low';
}
