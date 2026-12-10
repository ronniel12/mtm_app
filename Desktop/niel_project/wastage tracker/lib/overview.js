export function filterEntries(entries, { period, restaurant, selectedYear, selectedMonth, startDate, endDate, today }) {
  let start = '';
  let end = '';
  if (period === '30') {
    const cutoff = new Date(`${today}T12:00:00`);
    cutoff.setDate(cutoff.getDate() - 29);
    start = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}-${String(cutoff.getDate()).padStart(2, '0')}`;
    end = today;
  } else if (period === 'month') {
    start = `${today.slice(0, 7)}-01`;
    end = today;
  } else if (period === 'year') {
    if (!/^\d{4}$/.test(selectedYear) || selectedYear === '0000') return [];
    start = `${selectedYear}-01-01`;
    end = `${selectedYear}-12-31`;
  } else if (period === 'selectedMonth') {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(selectedMonth) || selectedMonth.startsWith('0000-')) return [];
    start = `${selectedMonth}-01`;
    end = `${selectedMonth}-31`;
  } else if (period === 'range') {
    if (!startDate || !endDate || startDate > endDate) return [];
    start = startDate;
    end = endDate;
  }
  return entries.filter(entry => (restaurant === 'all' || entry.restaurant === restaurant)
    && (!start || entry.entry_date >= start) && (!end || entry.entry_date <= end));
}

export function groupEntries(entries, key) {
  const groups = new Map();
  for (const entry of entries) {
    const name = key === 'month' ? entry.entry_date.slice(0, 7) : entry[key];
    if (!groups.has(name)) groups.set(name, { name, cost: 0, count: 0 });
    const group = groups.get(name);
    group.cost += Number(entry.cost);
    group.count++;
  }
  return [...groups.values()].sort(key === 'month'
    ? (a, b) => a.name.localeCompare(b.name)
    : (a, b) => b.cost - a.cost);
}
