import { NextResponse } from 'next/server';
import { signupSchema } from '@/lib/validators/signup';
import { db } from '@/lib/db';
import { hashPassword, generateToken, saveVerificationToken } from '@/lib/tokens';
import { logger } from '@/lib/logger';
import { sendVerificationEmail } from '@/lib/resend';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const result = signupSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { ok: false, error: { code: 'invalid_input', message: 'Check your input.' } },
        { status: 400 }
      );
    }

    const { name, email, password } = result.data;

    const existingUser = await db.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return NextResponse.json(
        { ok: false, error: { code: 'email_exists', message: 'An account with this email already exists.' } },
        { status: 409 }
      );
    }

    const hashedPassword = await hashPassword(password);

    const user = await db.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
      },
    });

    const token = generateToken();
    await saveVerificationToken(email, token);

    await sendVerificationEmail(email, token);

    return NextResponse.json({ ok: true, data: { userId: user.id } });
  } catch (error) {
    logger.error('signup_error', { error: error instanceof Error ? error.message : 'Unknown error' });
    return NextResponse.json(
      { ok: false, error: { code: 'server_error', message: 'An unexpected error occurred.' } },
      { status: 500 }
    );
  }
}
