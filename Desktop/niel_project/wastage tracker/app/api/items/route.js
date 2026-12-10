import { NextResponse } from 'next/server';
import { database, failure, guard } from '@/lib/server';
import { UNITS, validContents } from '@/lib/constants';

export async function POST(request) {
  try {
    const denied = await guard(true);
    if (denied) return denied;
    const data = await request.json();
    const name = typeof data.name === 'string' ? data.name.trim() : '';
    const category = typeof data.category === 'string' ? data.category.trim() : '';
    const price = Number(data.unitPrice);
    const id = data.id == null ? null : Number(data.id);
    if (!name || name.length > 120 || category.length > 120 || !Object.hasOwn(UNITS, data.priceUnit) ||
        data.unitPrice === '' || data.unitPrice == null || !Number.isFinite(price) || price < 0 || price > 99999999.9999 ||
        !validContents(data.priceUnit, data.contentsQuantity, data.contentsUnit) ||
        (id !== null && (!Number.isSafeInteger(id) || id < 1))) {
      return NextResponse.json({ error: 'Please enter a valid item, price and contents. Contents must be positive and use a different kind of unit.' }, { status: 400 });
    }
    const contentsQuantity = data.contentsQuantity === '' || data.contentsQuantity == null ? null : Number(data.contentsQuantity);
    const contentsUnit = data.contentsUnit || null;
    const sql = database();
    const rows = id
      ? await sql`UPDATE inventory_items SET name=${name}, category=${category}, price_unit=${data.priceUnit}, unit_price=${price}, contents_quantity=${contentsQuantity}, contents_unit=${contentsUnit} WHERE id=${id} RETURNING id`
      : await sql`INSERT INTO inventory_items (name, category, price_unit, unit_price, contents_quantity, contents_unit) VALUES (${name}, ${category}, ${data.priceUnit}, ${price}, ${contentsQuantity}, ${contentsUnit}) RETURNING id`;
    if (!rows.length) return NextResponse.json({ error: 'Item not found.' }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error.code === '23505') return NextResponse.json({ error: 'An item with that name already exists.' }, { status: 409 });
    return failure(error);
  }
}
