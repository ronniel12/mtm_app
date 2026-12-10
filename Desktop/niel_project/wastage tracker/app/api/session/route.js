import { NextResponse } from 'next/server';
import { checkPassword, createSession, deleteSession, failure, sameOrigin } from '@/lib/server';

export async function POST(request) {
  try {
    if (!(await sameOrigin())) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
    const { password } = await request.json();
    if (typeof password !== 'string' || password.length > 1024 || !checkPassword(password)) {
      return NextResponse.json({ error: 'Incorrect access password.' }, { status: 401 });
    }
    await createSession();
    return NextResponse.json({ ok: true });
  } catch (error) { return failure(error); }
}

export async function DELETE() {
  try {
    if (!(await sameOrigin())) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
    await deleteSession();
    return NextResponse.json({ ok: true });
  } catch (error) { return failure(error); }
}
