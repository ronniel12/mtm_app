import { NextResponse } from 'next/server';
import { database, failure, guard } from '@/lib/server';

export async function POST(request) {
  try {
    const denied = await guard(true);
    if (denied) return denied;
    const data = await request.json();
    const name = typeof data.name === 'string' ? data.name.trim() : '';
    const id = data.id == null ? null : Number(data.id);
    if (!name || name.length > 120 || (id !== null && (!Number.isSafeInteger(id) || id < 1))) {
      return NextResponse.json({ error: 'Enter a reason of up to 120 characters.' }, { status: 400 });
    }
    const sql = database();
    const rows = id
      ? await sql`UPDATE wastage_reasons SET name=${name} WHERE id=${id} AND active RETURNING id`
      : await sql`INSERT INTO wastage_reasons (name) VALUES (${name})
          ON CONFLICT (lower(trim(name))) DO UPDATE SET name=EXCLUDED.name, active=true
          WHERE NOT wastage_reasons.active RETURNING id`;
    if (!rows.length) return NextResponse.json({ error: id ? 'Reason not found.' : 'This reason already exists.' }, { status: id ? 404 : 409 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error.code === '23505') return NextResponse.json({ error: 'This reason already exists.' }, { status: 409 });
    return failure(error);
  }
}

export async function DELETE(request) {
  try {
    const denied = await guard(true);
    if (denied) return denied;
    const id = Number(new URL(request.url).searchParams.get('id'));
    if (!Number.isSafeInteger(id) || id < 1) return NextResponse.json({ error: 'Invalid reason.' }, { status: 400 });
    const sql = database();
    const rows = await sql`UPDATE wastage_reasons SET active=false WHERE id=${id} AND active RETURNING id`;
    if (!rows.length) return NextResponse.json({ error: 'Reason not found.' }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) { return failure(error); }
}
