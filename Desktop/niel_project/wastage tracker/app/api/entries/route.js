import { NextResponse } from 'next/server';
import { database, failure, guard } from '@/lib/server';
import { calculateCost, RESTAURANTS, UNITS } from '@/lib/constants';

export async function POST(request) {
  try {
    const denied = await guard(true);
    if (denied) return denied;
    const data = await request.json();
    const id = Number(data.itemId);
    const reasonId = Number(data.reasonId);
    const quantity = Number(data.quantity);
    const notes = typeof data.notes === 'string' ? data.notes.trim() : '';
    const date = typeof data.date === 'string' ? data.date : '';
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date;
    if (!validDate || !RESTAURANTS.includes(data.restaurant) || !Number.isSafeInteger(reasonId) || reasonId < 1 ||
        !Number.isSafeInteger(id) || id < 1 || !Object.hasOwn(UNITS, data.unit) ||
        !Number.isFinite(quantity) || quantity < 0.0001 || quantity > 99999999.9999 || notes.length > 1000) {
      return NextResponse.json({ error: 'Please check all entry fields and try again.' }, { status: 400 });
    }
    const sql = database();
    const [item] = await sql`SELECT id, name, price_unit, unit_price, contents_quantity, contents_unit FROM inventory_items WHERE id=${id}`;
    if (!item) return NextResponse.json({ error: 'Item not found. Refresh and try again.' }, { status: 404 });
    const cost = calculateCost(quantity, data.unit, Number(item.unit_price), item.price_unit, item.contents_quantity, item.contents_unit);
    if (cost === null) return NextResponse.json({ error: 'The wastage unit is incompatible with the item price unit.' }, { status: 400 });
    if (!Number.isFinite(cost) || cost > 9999999999.9999) return NextResponse.json({ error: 'The calculated cost is too large.' }, { status: 400 });
    const inserted = await sql`INSERT INTO wastage_entries (entry_date, restaurant, item_id, item_name, reason, quantity, unit, cost, notes)
      SELECT ${date}, ${data.restaurant}, ${id}, ${item.name}, name, ${quantity}, ${data.unit}, ${cost}, ${notes}
      FROM wastage_reasons WHERE id=${reasonId} AND active RETURNING id`;
    if (!inserted.length) return NextResponse.json({ error: 'This reason is no longer available. Refresh and choose another.' }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch (error) { return failure(error); }
}

export async function DELETE(request) {
  try {
    const denied = await guard(true);
    if (denied) return denied;
    const id = Number(new URL(request.url).searchParams.get('id'));
    if (!Number.isSafeInteger(id) || id < 1) return NextResponse.json({ error: 'Invalid entry.' }, { status: 400 });
    const sql = database();
    const rows = await sql`DELETE FROM wastage_entries WHERE id=${id} RETURNING id`;
    if (!rows.length) return NextResponse.json({ error: 'Entry not found.' }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) { return failure(error); }
}
