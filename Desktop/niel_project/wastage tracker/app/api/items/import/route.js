import { NextResponse } from 'next/server';
import { database, failure, guard } from '@/lib/server';
import { validateCatalogItems } from '@/lib/pipelines';

export async function POST(request) {
  try {
    const denied = await guard(true);
    if (denied) return denied;
    const body = await request.text();
    if (body.length > 1024 * 1024) return NextResponse.json({ error: 'Import is too large.' }, { status: 413 });
    let rows;
    try { rows = validateCatalogItems(JSON.parse(body)); }
    catch (error) { return NextResponse.json({ error: error instanceof SyntaxError ? 'Invalid import data.' : error.message }, { status: 400 }); }
    const sql = database();
    await sql`INSERT INTO inventory_items (name, category, price_unit, unit_price, contents_quantity, contents_unit)
      SELECT name, category, price_unit, unit_price, contents_quantity, contents_unit
      FROM jsonb_to_recordset(${JSON.stringify(rows)}::jsonb)
        AS item(name text, category text, price_unit text, unit_price numeric, contents_quantity numeric, contents_unit text)`;
    return NextResponse.json({ imported: rows.length });
  } catch (error) {
    if (error.code === '23505') return NextResponse.json({ error: 'An item with that name already exists. No items were imported.' }, { status: 409 });
    return failure(error);
  }
}
