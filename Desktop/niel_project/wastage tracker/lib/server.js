import { neon } from '@neondatabase/serverless';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { NextResponse } from 'next/server';

const COOKIE = 'plaza_session';
const MAX_AGE = 60 * 60 * 12;

export function database() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not configured.');
  return neon(process.env.DATABASE_URL);
}

function secret() {
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32 || !process.env.APP_PASSWORD) {
    throw new Error('APP_PASSWORD and a SESSION_SECRET of at least 32 characters must be configured.');
  }
  return process.env.SESSION_SECRET;
}

function signature(value) {
  return createHmac('sha256', secret()).update(value + ':' + process.env.APP_PASSWORD).digest('hex');
}

function equal(a, b) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function checkPassword(password) {
  secret();
  return equal(password, process.env.APP_PASSWORD);
}

export async function createSession() {
  const expiry = String(Math.floor(Date.now() / 1000) + MAX_AGE);
  const store = await cookies();
  store.set(COOKIE, `${expiry}.${signature(expiry)}`, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict',
    path: '/', maxAge: MAX_AGE
  });
}

export async function deleteSession() {
  const store = await cookies();
  store.delete(COOKIE);
}

export async function authenticated() {
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return false;
  const parts = value.split('.');
  if (parts.length !== 2 || !/^\d+$/.test(parts[0]) || Number(parts[0]) <= Date.now() / 1000) return false;
  return equal(parts[1], signature(parts[0]));
}

export async function sameOrigin() {
  const h = await headers();
  const origin = h.get('origin');
  const host = h.get('x-forwarded-host') || h.get('host');
  try { return Boolean(origin && host && new URL(origin).host === host); } catch { return false; }
}

export function failure(error) {
  console.error(error);
  return NextResponse.json({ error: 'Something went wrong. Check the server configuration and try again.' }, { status: 500 });
}

export async function guard(write = false) {
  if (write && !(await sameOrigin())) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  if (!(await authenticated())) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 });
  return null;
}
