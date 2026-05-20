import { Resend } from 'resend';
import { env } from './env';
import VerificationEmail from '@/emails/VerificationEmail';
import PasswordResetEmail from '@/emails/PasswordResetEmail';
import { logger } from './logger';

const resend = new Resend(env.RESEND_API_KEY);

export async function sendVerificationEmail(to: string, token: string): Promise<{ sent: boolean }> {
  try {
    const { error } = await resend.emails.send({
      from: 'SecureGate <onboarding@resend.dev>', // Use a verified domain in prod
      to,
      subject: 'Verify your email — SecureGate',
      react: VerificationEmail({ token, url: env.NEXTAUTH_URL }),
    });

    if (error) {
      logger.error('resend_verification_error', { error });
      return { sent: false };
    }

    return { sent: true };
  } catch (error) {
    logger.error('resend_verification_exception', { error: error instanceof Error ? error.message : 'Unknown error' });
    return { sent: false };
  }
}

export async function sendPasswordResetEmail(to: string, token: string): Promise<{ sent: boolean }> {
  try {
    const { error } = await resend.emails.send({
      from: 'SecureGate <onboarding@resend.dev>', // Use a verified domain in prod
      to,
      subject: 'Reset your password — SecureGate',
      react: PasswordResetEmail({ token, url: env.NEXTAUTH_URL }),
    });

    if (error) {
      logger.error('resend_password_reset_error', { error });
      return { sent: false };
    }

    return { sent: true };
  } catch (error) {
    logger.error('resend_password_reset_exception', { error: error instanceof Error ? error.message : 'Unknown error' });
    return { sent: false };
  }
}
