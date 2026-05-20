import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { resetPasswordSchema } from '@/lib/validators/reset-password';
import { hashPassword } from '@/lib/tokens';
import { logger } from '@/lib/logger';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const result = resetPasswordSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { ok: false, error: { code: 'invalid_input', message: 'Check your input.' } },
        { status: 400 }
      );
    }

    const { token, password } = result.data;

    const resetToken = await db.passwordResetToken.findUnique({
      where: { token },
    });

    if (!resetToken) {
      return NextResponse.json(
        { ok: false, error: { code: 'not_found', message: 'Token not found or already used.' } },
        { status: 404 }
      );
    }

    if (resetToken.expires < new Date()) {
      await db.passwordResetToken.delete({ where: { token } });
      return NextResponse.json(
        { ok: false, error: { code: 'expired', message: 'Token has expired. Please request a new one.' } },
        { status: 400 }
      );
    }

    // Hash the password with bcrypt (12 rounds) via the helper in lib/tokens.ts
    const hashedPassword = await hashPassword(password);

    // Update user's password
    await db.user.update({
      where: { email: resetToken.email },
      data: { password: hashedPassword },
    });

    // Delete token immediately after use — single-use enforcement
    await db.passwordResetToken.delete({ where: { token } });

    return NextResponse.json({ ok: true });
  } catch (error) {
    logger.error('reset_password_error', { error });
    return NextResponse.json(
      { ok: false, error: { code: 'server_error', message: 'An unexpected error occurred.' } },
      { status: 500 }
    );
  }
}
