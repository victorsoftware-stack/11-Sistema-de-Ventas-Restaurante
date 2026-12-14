import { NextResponse } from 'next/server';
import { getSessionCookieOptions } from '@/infrastructure/auth/session';

export async function POST() {
  const cookieOpts = getSessionCookieOptions();
  const response = NextResponse.json({ ok: true }, { status: 200 });
  response.cookies.set(cookieOpts.name, '', {
    httpOnly: cookieOpts.httpOnly,
    sameSite: cookieOpts.sameSite,
    secure: cookieOpts.secure,
    path: cookieOpts.path,
    maxAge: 0,
  });
  return response;
}
