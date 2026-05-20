import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyEmailSchema } from '@/lib/validators/verify-email';
import { logger } from '@/lib/logger';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const result = verifyEmailSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { ok: false, error: { code: 'invalid_input', message: 'Check your input.' } },
        { status: 400 }
      );
    }

    const { token } = result.data;

    const verificationToken = await db.verificationToken.findUnique({
      where: { token },
    });

    if (!verificationToken) {
      return NextResponse.json(
        { ok: false, error: { code: 'not_found', message: 'Token not found or already used.' } },
        { status: 404 }
      );
    }

    if (verificationToken.expires < new Date()) {
      await db.verificationToken.delete({ where: { token } });
      return NextResponse.json(
        { ok: false, error: { code: 'expired', message: 'Token has expired. Please request a new one.' } },
        { status: 400 }
      );
    }

    // Mark email as verified
    await db.user.update({
      where: { email: verificationToken.identifier },
      data: { emailVerified: new Date() },
    });

    // Delete token after successful use
    await db.verificationToken.delete({ where: { token } });

    return NextResponse.json({ ok: true });
  } catch (error) {
    logger.error('verify_email_error', { error });
    return NextResponse.json(
      { ok: false, error: { code: 'server_error', message: 'An unexpected error occurred.' } },
      { status: 500 }
    );
  }
}
