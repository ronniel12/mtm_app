'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight, ArrowRight, BarChart3, CalendarDays, Check, ChevronDown, CircleDollarSign,
  ClipboardList, Leaf, LayoutDashboard, LogOut, Package, Plus, Search, Settings, Sparkles,
  Trash2, TrendingUp, UtensilsCrossed, X
} from 'lucide-react';
import { availableUnits, calculateCost, RESTAURANTS, severity, UNITS, validContents } from '@/lib/constants';
import { filterEntries, groupEntries } from '@/lib/overview';
import { ExportControls, ImportCatalog } from '@/components/PipelineControls';

const money = value => new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' }).format(Number(value) || 0);
const shortDate = value => new Date(`${value}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const today = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

async function api(url, options) {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'The request could not be completed.');
  return data;
}

function Brand() {
  return <div className="brand"><span className="brand-mark"><Leaf size={21} /></span><span>PLAZA PREMIUM<small>LOUNGE</small></span></div>;
}

function Modal({ title, subtitle, close, children }) {
  useEffect(() => {
    function onKey(event) { if (event.key === 'Escape') close(); }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close]);
  return <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) close(); }}>
    <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className="modal-heading"><div><h2 id="modal-title">{title}</h2><p>{subtitle}</p></div><button className="icon-button" onClick={close} aria-label="Close"><X size={20} /></button></div>
      {children}
    </section>
  </div>;
}

function ItemForm({ item, close, saved }) {
  const [form, setForm] = useState({ name: item?.name || '', category: item?.category || '', priceUnit: item?.price_unit || 'kg', unitPrice: item?.unit_price ?? '', contentsQuantity: item?.contents_quantity ?? '', contentsUnit: item?.contents_unit || '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key, value) => setForm(current => ({ ...current, [key]: value }));
  const hasContents = form.contentsQuantity !== '' && form.contentsUnit && validContents(form.priceUnit, form.contentsQuantity, form.contentsUnit);
  const pricePerContents = hasContents && form.unitPrice !== '' ? Number(form.unitPrice) / Number(form.contentsQuantity) : null;
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      await api('/api/items', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, id: item?.id }) });
      await saved('Item saved to your catalog.');
    } catch (error) { setError(error.message); setBusy(false); }
  }
  return <Modal title={item ? 'Edit catalog item' : 'Add an item'} subtitle="Set a price so wastage costs can be calculated automatically." close={close}>
    <form onSubmit={submit} className="form-grid">
      <label className="full">Item name<input required maxLength={120} value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Red cabbage" autoFocus /></label>
      <label className="full">Category <span className="optional">optional</span><input maxLength={120} value={form.category} onChange={e => set('category', e.target.value)} placeholder="e.g. Vegetables" /></label>
      <label>Price per unit (€)<input required type="number" min="0" max="99999999" step="0.0001" value={form.unitPrice} onChange={e => set('unitPrice', e.target.value)} placeholder="0.00" /></label>
      <label>Purchase unit<select value={form.priceUnit} onChange={e => set('priceUnit', e.target.value)}>{Object.entries(UNITS).map(([key, unit]) => <option key={key} value={key}>{unit.label}</option>)}</select></label>
      <p className="form-hint full">Optional: enter the usable contents of one purchase unit, for example 750 ml per bottle or 400 g drained weight per can. Leave both fields blank if not needed.</p>
      <label>Contents quantity<input type="number" min="0.0001" max="99999999.9999" step="0.0001" value={form.contentsQuantity} onChange={e => set('contentsQuantity', e.target.value)} placeholder="e.g. 750" /></label>
      <label>Contents unit<select value={form.contentsUnit} onChange={e => set('contentsUnit', e.target.value)}><option value="">Select unit</option>{Object.entries(UNITS).map(([key, unit]) => <option key={key} value={key}>{unit.label}</option>)}</select></label>
      {pricePerContents !== null && Number.isFinite(pricePerContents) && <p className="form-hint full">1 {UNITS[form.priceUnit].label} = {form.contentsQuantity} {UNITS[form.contentsUnit].label} · €{new Intl.NumberFormat('en-IE', { maximumSignificantDigits: 6 }).format(pricePerContents)} / {UNITS[form.contentsUnit].label}</p>}
      <p className="form-hint full">Price and contents changes apply to new entries only. Previously logged costs stay the same.</p>
      {error && <p className="form-error full" role="alert">{error}</p>}
      <div className="modal-actions full"><button type="button" className="button secondary" onClick={close}>Cancel</button><button className="button primary" disabled={busy}>{busy ? 'Saving…' : 'Save item'} <ArrowRight size={16} /></button></div>
    </form>
  </Modal>;
}

function ReasonForm({ reason, close, saved }) {
  const [name, setName] = useState(reason?.name || '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      await api('/api/reasons', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: reason?.id, name }) });
      await saved('Wastage reason saved.');
    } catch (error) { setError(error.message); setBusy(false); }
  }
  return <Modal title={reason ? 'Edit reason' : 'Add a reason'} subtitle="Choose a clear name for your team to use." close={close}>
    <form onSubmit={submit} className="form-grid">
      <label className="full">Reason name<input required maxLength={120} value={name} onChange={event => setName(event.target.value)} placeholder="e.g. Spoiled" autoFocus /></label>
      <p className="form-hint full">Changes apply to new entries. Existing entries keep their original reason.</p>
      {error && <p className="form-error full" role="alert">{error}</p>}
      <div className="modal-actions full"><button type="button" className="button secondary" onClick={close}>Cancel</button><button className="button primary" disabled={busy}>{busy ? 'Saving…' : 'Save reason'} <ArrowRight size={16} /></button></div>
    </form>
  </Modal>;
}

function EntryForm({ items, reasons, close, saved, addItem, openSettings }) {
  const [form, setForm] = useState({ date: today(), restaurant: RESTAURANTS[0], itemId: '', reasonId: reasons[0]?.id || '', quantity: '', unit: 'g', notes: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key, value) => setForm(current => ({ ...current, [key]: value }));
  const item = items.find(row => String(row.id) === form.itemId);
  const cost = item && form.quantity !== '' ? calculateCost(Number(form.quantity), form.unit, Number(item.unit_price), item.price_unit, item.contents_quantity, item.contents_unit) : null;
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      await api('/api/entries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      await saved('Wastage entry recorded.');
    } catch (error) { setError(error.message); setBusy(false); }
  }
  return <Modal title="Log wastage" subtitle="A small record today makes a big difference tomorrow." close={close}>
    {items.length === 0 ? <div className="empty-modal"><Package size={28} /><h3>Start with your catalog</h3><p>Add an item and its price before logging wastage.</p><button className="button primary" onClick={addItem}><Plus size={16} /> Add an item</button></div> :
      reasons.length === 0 ? <div className="empty-modal"><Settings size={28} /><h3>Add a wastage reason</h3><p>Add a reason in settings before logging wastage.</p><button className="button primary" onClick={openSettings}>Go to settings</button></div> :
      <form onSubmit={submit} className="form-grid">
        <label>Date<input type="date" required value={form.date} onChange={e => set('date', e.target.value)} /></label>
        <label>Restaurant<select value={form.restaurant} onChange={e => set('restaurant', e.target.value)}>{RESTAURANTS.map(r => <option key={r}>{r}</option>)}</select></label>
        <label className="full">Item<select required value={form.itemId} onChange={e => { const selected = items.find(i => String(i.id) === e.target.value); setForm(current => ({ ...current, itemId: e.target.value, unit: selected?.price_unit || current.unit })); }}><option value="">Select an item</option>{items.map(i => <option key={i.id} value={i.id}>{i.name} · {money(i.unit_price)} / {UNITS[i.price_unit]?.label || i.price_unit}</option>)}</select></label>
        <label>Quantity<input required type="number" min="0.0001" max="99999999" step="0.0001" value={form.quantity} onChange={e => set('quantity', e.target.value)} placeholder="0" /></label>
        <label>Wastage unit<select value={form.unit} onChange={e => set('unit', e.target.value)}>{(item ? availableUnits(item) : Object.keys(UNITS)).map(key => <option key={key} value={key}>{UNITS[key].label}</option>)}</select></label>
        {item && UNITS[item.price_unit]?.group === 'count' && !item.contents_unit && <p className="form-hint full">To log this item by weight, volume or another count unit, add its usable contents in the item catalog.</p>}
        <label className="full">Reason<select value={form.reasonId} onChange={e => set('reasonId', e.target.value)}>{reasons.map(r => <option value={r.id} key={r.id}>{r.name}</option>)}</select></label>
        <label className="full">Notes <span className="optional">optional</span><textarea maxLength={1000} value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Add any helpful details…" rows={2} /></label>
        {item && <div className={`cost-preview full ${form.quantity !== '' && cost === null ? 'invalid' : ''}`}><span>Estimated cost <small>Calculated from catalog price</small></span><strong>{form.quantity !== '' && cost === null ? 'Incompatible units' : cost !== null ? money(cost) : '—'}</strong></div>}
        {error && <p className="form-error full" role="alert">{error}</p>}
        <div className="modal-actions full"><button type="button" className="button secondary" onClick={close}>Cancel</button><button className="button primary" disabled={busy || (form.quantity !== '' && cost === null)}>{busy ? 'Saving…' : 'Save entry'} <ArrowRight size={16} /></button></div>
      </form>}
  </Modal>;
}

function Empty({ title, text, action, label }) {
  return <div className="empty"><span className="empty-icon"><Leaf size={20} /></span><strong>{title}</strong><p>{text}</p>{action && <button className="text-button" onClick={action}>{label} <ArrowRight size={14} /></button>}</div>;
}

function EntriesTable({ entries, onDelete, compact = false }) {
  if (!entries.length) return <Empty title="Nothing here just yet" text="Your recorded wastage will appear here." />;
  return <div className="table-scroll"><table><thead><tr><th>ITEM</th><th>RESTAURANT</th><th>REASON</th><th>DATE</th><th>QUANTITY</th><th>COST</th><th>SEVERITY</th>{!compact && <th><span className="sr-only">Actions</span></th>}</tr></thead>
    <tbody>{entries.map(entry => <tr key={entry.id}><td><div className="item-cell"><span className="item-icon"><UtensilsCrossed size={15} /></span><span><strong>{entry.item_name}</strong>{entry.notes && <small title={entry.notes}>{entry.notes}</small>}</span></div></td><td>{entry.restaurant}</td><td>{entry.reason}</td><td className="nowrap">{shortDate(entry.entry_date)}</td><td className="nowrap">{Number(entry.quantity)} {UNITS[entry.unit]?.label || entry.unit}</td><td className="cost-cell">{money(entry.cost)}</td><td><span className={`badge ${severity(Number(entry.cost)).toLowerCase()}`}><i />{severity(Number(entry.cost))}</span></td>{!compact && <td><button className="icon-button delete" aria-label={`Delete ${entry.item_name} entry`} onClick={() => onDelete(entry)}><Trash2 size={16} /></button></td>}</tr>)}</tbody>
  </table></div>;
}

function Breakdown({ title, subtitle, rows, icon: Icon, empty, chartStyle = 'bar' }) {
  const max = Math.max(...rows.map(row => row.cost), 0);
  const total = rows.reduce((sum, row) => sum + row.cost, 0);
  const colors = ['#7ea98b', '#b4cba9', '#d9c2a5', '#a9c0c3', '#78988c', '#d4a98b'];
  let accumulated = 0;
  const segments = rows.map((row, index) => {
    const start = accumulated;
    accumulated += total ? row.cost / total * 100 : 0;
    return `${colors[index % colors.length]} ${start}% ${accumulated}%`;
  });
  return <section className="panel breakdown"><div className="panel-heading"><div><h2>{title}</h2><p>{subtitle}</p></div><span className="panel-icon"><Icon size={18} /></span></div>
    {rows.length ? <div className={chartStyle === 'donut' ? 'donut-layout' : ''}>
      {chartStyle === 'donut' && <div className="donut-chart" aria-hidden="true" style={{ background: total ? `conic-gradient(${segments.join(', ')})` : '#f1f4ef' }}><span>{money(total)}<small>Total cost</small></span></div>}
      <div className="breakdown-list">{rows.map((row, index) => <div className="breakdown-row" key={row.name}><div className="breakdown-label"><span><i className="rank" style={{ background: colors[index % colors.length] }} />{row.name}</span><strong>{money(row.cost)}</strong></div>{chartStyle === 'bar' && <div className="bar-track"><div className="bar-fill" style={{ width: `${max ? row.cost / max * 100 : 0}%`, background: colors[index % colors.length] }} /></div>}<small>{row.count} {row.count === 1 ? 'entry' : 'entries'}</small></div>)}</div>
    </div> : <Empty title="No data to show" text={empty} />}
  </section>;
}

export default function Tracker() {
  const [tab, setTab] = useState('overview');
  const [items, setItems] = useState([]);
  const [entries, setEntries] = useState([]);
  const [reasons, setReasons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [modal, setModal] = useState(null);
  const [period, setPeriod] = useState('all');
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [chart, setChart] = useState('both');
  const [chartStyle, setChartStyle] = useState('bar');
  const [restaurant, setRestaurant] = useState('all');
  const [search, setSearch] = useState('');
  const load = useCallback(async () => {
    setError('');
    try {
      const data = await api('/api/data', { cache: 'no-store' });
      setItems(data.items); setEntries(data.entries); setReasons(data.reasons); setLoaded(true);
    } catch (error) { setError(error.message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  async function saved(message) { setModal(null); setNotice(message); await load(); }
  async function remove(entry) {
    if (!window.confirm(`Delete the ${entry.item_name} entry from ${shortDate(entry.entry_date)}? This cannot be undone.`)) return;
    try { await api(`/api/entries?id=${entry.id}`, { method: 'DELETE' }); await saved('Entry deleted.'); }
    catch (error) { setError(error.message); }
  }
  async function removeReason(reason) {
    if (!window.confirm(`Remove "${reason.name}" from the list? Existing entries will keep this reason.`)) return;
    try { await api(`/api/reasons?id=${reason.id}`, { method: 'DELETE' }); await saved('Wastage reason removed.'); }
    catch (error) { setError(error.message); }
  }
  async function logout() {
    try { await api('/api/session', { method: 'DELETE' }); window.location.reload(); }
    catch (error) { setError(error.message); }
  }
  const filtered = useMemo(() => filterEntries(entries, { period, restaurant, selectedYear, selectedMonth, startDate, endDate, today: today() }), [entries, restaurant, period, selectedYear, selectedMonth, startDate, endDate]);
  const dateError = period === 'range' && (!startDate || !endDate ? 'Choose both dates to see this range.' : startDate > endDate ? 'The start date must be on or before the end date.' : '')
    || period === 'year' && (!/^\d{4}$/.test(selectedYear) || selectedYear === '0000') && 'Enter a four-digit year.'
    || period === 'selectedMonth' && !selectedMonth && 'Choose a month.';
  const total = filtered.reduce((sum, entry) => sum + Number(entry.cost), 0);
  const high = filtered.filter(entry => Number(entry.cost) >= 25).length;
  function changePeriod(value) {
    const currentDate = today();
    if (value === 'year' && !selectedYear) setSelectedYear(currentDate.slice(0, 4));
    if (value === 'selectedMonth' && !selectedMonth) setSelectedMonth(currentDate.slice(0, 7));
    if (value === 'range' && !startDate && !endDate) { setStartDate(`${currentDate.slice(0, 7)}-01`); setEndDate(currentDate); }
    setPeriod(value);
  }
  const searchedEntries = filtered.filter(e => [e.item_name, e.reason, e.restaurant, e.notes].some(value => value.toLowerCase().includes(search.toLowerCase())));
  const searchedItems = items.filter(i => [i.name, i.category].some(value => value.toLowerCase().includes(search.toLowerCase())));
  const navigate = name => { setTab(name); setSearch(''); setNotice(''); };
  const title = tab === 'overview' ? 'Dashboard' : tab === 'log' ? 'Wastage log' : tab === 'catalog' ? 'Item catalog' : 'Settings';

  return <div className="app-shell">
    <aside className="sidebar">
      <Brand />
      <div className="sidebar-label">WORKSPACE</div>
      <nav aria-label="Main navigation">
        <button className={tab === 'overview' ? 'active' : ''} onClick={() => navigate('overview')}><LayoutDashboard size={18} /> Overview</button>
        <button className={tab === 'log' ? 'active' : ''} onClick={() => navigate('log')}><ClipboardList size={18} /> Wastage log</button>
        <button className={tab === 'catalog' ? 'active' : ''} onClick={() => navigate('catalog')}><Package size={18} /> Item catalog</button>
        <button className={tab === 'settings' ? 'active' : ''} onClick={() => navigate('settings')}><Settings size={18} /> Settings</button>
      </nav>
      <div className="sidebar-bottom"><div className="sidebar-note"><span><Sparkles size={16} /></span><strong>Small steps, big impact.</strong><p>Every entry helps build a more thoughtful kitchen.</p></div><button className="signout" onClick={logout}><LogOut size={17} /> Sign out</button><p className="sidebar-caption">PLAZA PREMIUM LOUNGE<br />KITCHEN OPERATIONS</p></div>
    </aside>
    <main className="main">
      <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> <strong>{title}</strong></div><div className="topbar-right"><span className="live-dot" /> KITCHEN OPERATIONS <span className="top-avatar">PP</span></div></header>
      <div className="content">
        <div className="page-heading"><div><div className="eyebrow"><span className="tiny-leaf"><Leaf size={12} /></span> {tab === 'overview' ? 'YOUR KITCHEN AT A GLANCE' : tab === 'log' ? 'TRACK & IMPROVE' : tab === 'catalog' ? 'INVENTORY & PRICING' : 'WORKSPACE SETTINGS'}</div><h1>{tab === 'overview' ? 'Good food, less waste.' : title}</h1><p>{tab === 'overview' ? 'A little visibility goes a long way. Here’s how your kitchen is doing.' : tab === 'log' ? 'A closer look at every entry, all in one place.' : tab === 'catalog' ? 'Manage the ingredients and prices behind your tracking.' : 'Customize the choices your team uses.'}</p></div><button className="button primary add-button" disabled={!loaded} onClick={() => setModal({ type: tab === 'catalog' ? 'item' : tab === 'settings' ? 'reason' : 'entry' })}><Plus size={18} /> {tab === 'catalog' ? 'Add item' : tab === 'settings' ? 'Add reason' : 'Log wastage'}</button></div>
        {error && <div className="alert error" role="alert">{error} <button onClick={load}>Try again</button></div>}
        {notice && <div className="alert success" role="status"><Check size={16} /> {notice}<button onClick={() => setNotice('')} aria-label="Dismiss"><X size={16} /></button></div>}
        {loaded && (tab === 'overview' || tab === 'log') && <><div className="filter-row"><div className="filter-copy"><CalendarDays size={16} /><span>Showing data for</span></div><div className="select-wrap"><select aria-label="Time period" value={period} onChange={e => changePeriod(e.target.value)}><option value="all">All time</option><option value="30">Last 30 days</option><option value="month">This month</option><option value="year">Specific year</option><option value="selectedMonth">Specific month</option><option value="range">Date range</option></select><ChevronDown size={14} /></div>
          {period === 'year' && <label className="date-filter">Year<input aria-label="Year" type="number" min="1" max="9999" step="1" value={selectedYear} onChange={e => setSelectedYear(e.target.value)} /></label>}
          {period === 'selectedMonth' && <label className="date-filter">Month<input aria-label="Month" type="month" value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)} /></label>}
          {period === 'range' && <><label className="date-filter">From<input aria-label="From date" type="date" value={startDate} onChange={e => setStartDate(e.target.value)} /></label><label className="date-filter">To<input aria-label="To date" type="date" value={endDate} onChange={e => setEndDate(e.target.value)} /></label></>}
          <div className="select-wrap"><select aria-label="Restaurant" value={restaurant} onChange={e => setRestaurant(e.target.value)}><option value="all">All restaurants</option>{RESTAURANTS.map(r => <option key={r}>{r}</option>)}</select><ChevronDown size={14} /></div><span className="filter-spacer" /><span className="filter-hint"><span className="live-dot" /> YOUR WASTAGE OVERVIEW</span></div>{dateError && <p className="filter-error" role="alert">{dateError}</p>}</>}
        {loading ? <div className="loading">Loading your workspace…</div> : !loaded ? <div className="loading">Workspace data is unavailable. Check your database setup and try again.</div> : tab === 'overview' ? <>
          <div className="stats-grid">
            <div className="stat-card"><div className="stat-top"><span>Total wastage cost</span><span className="stat-icon green"><CircleDollarSign size={19} /></span></div><strong>{money(total)}</strong><small><ArrowDownRight size={14} /> Value of recorded wastage</small></div>
            <div className="stat-card"><div className="stat-top"><span>Wastage entries</span><span className="stat-icon peach"><ClipboardList size={18} /></span></div><strong>{filtered.length}</strong><small><span className="mini-dot" /> Incidents recorded</small></div>
            <div className="stat-card"><div className="stat-top"><span>Average cost / entry</span><span className="stat-icon blue"><TrendingUp size={18} /></span></div><strong>{money(filtered.length ? total / filtered.length : 0)}</strong><small>Across all recorded entries</small></div>
            <div className="stat-card"><div className="stat-top"><span>High-cost entries</span><span className="stat-icon gold"><BarChart3 size={18} /></span></div><strong>{high}</strong><small>Entries costing €25 or more</small></div>
          </div>
          <div className="section-title"><div><span className="eyebrow">THE BIGGER PICTURE</span><h2>Understand your wastage</h2><p>See where your kitchen can make the biggest difference.</p></div></div>
          <div className="chart-controls"><label>Show chart <select value={chart} onChange={e => setChart(e.target.value)}><option value="both">Restaurant and reason</option><option value="restaurant">By restaurant</option><option value="reason">By reason</option><option value="item_name">By item</option><option value="month">By month</option></select></label><label>Chart style <select value={chartStyle} onChange={e => setChartStyle(e.target.value)}><option value="bar">Bar chart</option><option value="donut">Doughnut chart</option></select></label></div>
          <div className={`breakdowns ${chart !== 'both' ? 'single-breakdown' : ''}`}>
            {(chart === 'both' || chart === 'restaurant') && <Breakdown title="By restaurant" subtitle="Wastage cost across your locations" rows={groupEntries(filtered, 'restaurant')} icon={UtensilsCrossed} chartStyle={chartStyle} empty="No entries match the selected filters." />}
            {(chart === 'both' || chart === 'reason') && <Breakdown title="By reason" subtitle={chart === 'both' ? 'Top 5 contributors to wastage' : "What's contributing to wastage"} rows={chart === 'both' ? groupEntries(filtered, 'reason').slice(0, 5) : groupEntries(filtered, 'reason')} icon={BarChart3} chartStyle={chartStyle} empty="No entries match the selected filters." />}
            {chart === 'item_name' && <Breakdown title="By item" subtitle="Wastage cost by item" rows={groupEntries(filtered, 'item_name')} icon={Package} chartStyle={chartStyle} empty="No entries match the selected filters." />}
            {chart === 'month' && <Breakdown title="By month" subtitle="Wastage cost by calendar month" rows={groupEntries(filtered, 'month')} icon={CalendarDays} chartStyle={chartStyle} empty="No entries match the selected filters." />}
          </div>
          <section className="panel recent-panel"><div className="panel-heading"><div><h2>Recent activity</h2><p>Your latest wastage entries</p></div><button className="text-button" onClick={() => navigate('log')}>View all entries <ArrowRight size={15} /></button></div><EntriesTable entries={filtered.slice(0, 5)} compact /></section>
        </> : tab === 'log' ? <section className="panel list-panel"><div className="list-toolbar"><div><h2>All entries <span className="count-pill">{searchedEntries.length}</span></h2><p>Keep track of what, where, and why.</p></div><div className="list-actions"><div className="search"><Search size={16} /><input aria-label="Search entries" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search entries..." /></div><ExportControls kind="log" rows={searchedEntries} disabled={Boolean(dateError)} /></div></div><EntriesTable entries={searchedEntries} onDelete={remove} /></section>
          : tab === 'catalog' ? <section className="panel list-panel"><div className="list-toolbar"><div><h2>Catalog items <span className="count-pill">{searchedItems.length}</span></h2><p>Prices are used to calculate the cost of new entries.</p></div><div className="list-actions"><div className="search"><Search size={16} /><input aria-label="Search catalog" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search items..." /></div><button className="button secondary" onClick={() => setModal({ type: 'import' })}>Import</button><ExportControls kind="catalog" rows={searchedItems} /></div></div>{searchedItems.length ? <div className="table-scroll"><table><thead><tr><th>ITEM NAME</th><th>CATEGORY</th><th>PURCHASE UNIT</th><th>PRICE PER UNIT</th><th>USABLE CONTENTS</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{searchedItems.map(item => <tr key={item.id}><td><div className="item-cell"><span className="item-icon"><Package size={15} /></span><strong>{item.name}</strong></div></td><td>{item.category || '—'}</td><td>{UNITS[item.price_unit]?.label || item.price_unit}</td><td className="cost-cell">{money(item.unit_price)}</td><td>{item.contents_unit ? `${Number(item.contents_quantity)} ${UNITS[item.contents_unit]?.label || item.contents_unit}` : '--'}</td><td><button className="text-button" onClick={() => setModal({ type: 'item', item })}>Edit</button></td></tr>)}</tbody></table></div> : <Empty title="Your catalog is empty" text={search ? 'No items match your search.' : 'Add your first ingredient to start tracking costs.'} action={!search ? () => setModal({ type: 'item' }) : undefined} label="Add your first item" />}</section>
          : <section className="panel list-panel"><div className="list-toolbar"><div><h2>Wastage reasons <span className="count-pill">{reasons.length}</span></h2><p>Manage the options available when logging wastage. Existing entries keep their original reason.</p></div></div>{reasons.length ? <div className="table-scroll"><table><thead><tr><th>REASON</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{reasons.map(reason => <tr key={reason.id}><td><strong>{reason.name}</strong></td><td><div className="reason-actions"><button className="text-button" onClick={() => setModal({ type: 'reason', reason })}>Edit</button><button className="icon-button delete" aria-label={`Remove ${reason.name}`} onClick={() => removeReason(reason)}><Trash2 size={16} /></button></div></td></tr>)}</tbody></table></div> : <Empty title="No wastage reasons" text="Add a reason so your team can log wastage." action={() => setModal({ type: 'reason' })} label="Add a reason" />}</section>}
        <footer className="footer"><span>Made for more mindful kitchens <Leaf size={13} /></span><span>PLAZA PREMIUM LOUNGE <span className="footer-dot">•</span> WASTAGE TRACKER</span></footer>
      </div>
    </main>
    {modal?.type === 'entry' && <EntryForm items={items} reasons={reasons} close={() => setModal(null)} saved={saved} addItem={() => setModal({ type: 'item' })} openSettings={() => { setModal(null); navigate('settings'); }} />}
    {modal?.type === 'item' && <ItemForm item={modal.item} close={() => setModal(null)} saved={saved} />}
    {modal?.type === 'import' && <Modal title="Import catalog" subtitle="Add items from a CSV or Excel file." close={() => setModal(null)}><ImportCatalog close={() => setModal(null)} saved={saved} /></Modal>}
    {modal?.type === 'reason' && <ReasonForm reason={modal.reason} close={() => setModal(null)} saved={saved} />}
  </div>;
}
