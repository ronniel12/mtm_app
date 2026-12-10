import { NextResponse } from 'next/server';
import { database, failure, guard } from '@/lib/server';

export async function GET() {
  try {
    const denied = await guard();
    if (denied) return denied;
    const sql = database();
    const [items, entries, reasons] = await Promise.all([
      sql`SELECT id, name, category, price_unit, unit_price, contents_quantity, contents_unit FROM inventory_items ORDER BY name`,
      sql`SELECT id, to_char(entry_date, 'YYYY-MM-DD') AS entry_date, restaurant, item_id, item_name, reason, quantity, unit, cost, notes FROM wastage_entries ORDER BY entry_date DESC, id DESC`,
      sql`SELECT id, name FROM wastage_reasons WHERE active ORDER BY id`
    ]);
    return NextResponse.json({ items, entries, reasons });
  } catch (error) { return failure(error); }
}
