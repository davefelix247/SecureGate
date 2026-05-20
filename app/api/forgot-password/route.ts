import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { forgotPasswordSchema } from '@/lib/validators/forgot-password';
import { generateToken, saveResetToken } from '@/lib/tokens';
import { sendPasswordResetEmail } from '@/lib/resend';
import { logger } from '@/lib/logger';
import { checkRateLimit } from '@/lib/rate-limit';

export async function POST(req: Request) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? '127.0.0.1';
    const rateLimitSuccess = await checkRateLimit(`forgot:${ip}`);

    if (!rateLimitSuccess) {
      logger.warn('forgot_password_rate_limited', { ip });
      return NextResponse.json(
        { ok: false, error: { code: 'rate_limited', message: 'Too many attempts. Please try again later.' } },
        { status: 429 }
      );
    }

    const body = await req.json();
    const result = forgotPasswordSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { ok: false, error: { code: 'invalid_input', message: 'Check your input.' } },
        { status: 400 }
      );
    }

    const { email } = result.data;

    const user = await db.user.findUnique({ where: { email } });

    // Return success even if email not found — never confirm email existence
    // This prevents attackers from enumerating registered user emails
    if (!user) {
      return NextResponse.json({ ok: true });
    }

    const token = generateToken();
    await saveResetToken(email, token);
    await sendPasswordResetEmail(email, token);

    return NextResponse.json({ ok: true });
  } catch (error) {
    logger.error('forgot_password_error', { error });
    return NextResponse.json(
      { ok: false, error: { code: 'server_error', message: 'An unexpected error occurred.' } },
      { status: 500 }
    );
  }
}
