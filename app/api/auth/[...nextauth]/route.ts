import NextAuth from 'next-auth';
import { authOptions } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rate-limit';
import { NextResponse } from 'next/server';
import { logger } from '@/lib/logger';

const handler = NextAuth(authOptions);

export { handler as GET };

export async function POST(req: Request) {
  const url = new URL(req.url);

  // Rate limit sign-in attempts
  if (url.pathname.includes('/signin') || url.pathname.includes('/callback')) {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? '127.0.0.1';
    const success = await checkRateLimit(`login:${ip}`);

    if (!success) {
      logger.warn('login_rate_limited', { ip });
      return NextResponse.json(
        { ok: false, error: { code: 'rate_limited', message: 'Too many attempts. Please try again later.' } },
        { status: 429 }
      );
    }
  }

  return handler(req);
}

