import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { generateToken, saveVerificationToken } from '@/lib/tokens';
import { sendVerificationEmail } from '@/lib/resend';
import { z } from 'zod';
import { logger } from '@/lib/logger';

const resendSchema = z.object({
  email: z.string().email(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const result = resendSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { ok: false, error: { code: 'invalid_input', message: 'Invalid email.' } },
        { status: 400 }
      );
    }

    const { email } = result.data;

    const user = await db.user.findUnique({ where: { email } });

    // Same enumeration prevention logic: always return success
    if (!user || user.emailVerified) {
      return NextResponse.json({ ok: true });
    }

    const token = generateToken();
    await saveVerificationToken(email, token);
    await sendVerificationEmail(email, token);

    return NextResponse.json({ ok: true });
  } catch (error) {
    logger.error('resend_verification_error', { error });
    return NextResponse.json(
      { ok: false, error: { code: 'server_error', message: 'An unexpected error occurred.' } },
      { status: 500 }
    );
  }
}
