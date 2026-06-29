import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Stub: team replaces this with real credential verification against their auth system.
export async function POST(req: NextRequest) {
  const { username, password } = await req.json();

  if (!username || !password) {
    return NextResponse.json({ error: 'Username and password are required' }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set('session', username, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 8,
  });
  return res;
}
