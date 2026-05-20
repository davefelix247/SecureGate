import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { db } from './db';

export const SALT_ROUNDS = 12;
export const VERIFICATION_TOKEN_EXPIRY_MS = 15 * 60 * 1000; // 15 minutes
export const RESET_TOKEN_EXPIRY_MS = 60 * 60 * 1000; // 1 hour

export function generateToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function comparePassword(plain: string, hashed: string): Promise<boolean> {
  return bcrypt.compare(plain, hashed);
}

export async function saveVerificationToken(email: string, token: string) {
  const expires = new Date(Date.now() + VERIFICATION_TOKEN_EXPIRY_MS);
  
  // Clean up any existing token for this email first
  try {
    const existing = await db.verificationToken.findFirst({ where: { identifier: email } });
    if (existing) {
      await db.verificationToken.delete({ where: { token: existing.token } });
    }
  } catch (error) {
    // Ignore error if not found
  }

  return db.verificationToken.create({
    data: {
      identifier: email,
      token,
      expires,
    },
  });
}

export async function saveResetToken(email: string, token: string) {
  const expires = new Date(Date.now() + RESET_TOKEN_EXPIRY_MS);
  
  try {
    const existing = await db.passwordResetToken.findFirst({ where: { email } });
    if (existing) {
      await db.passwordResetToken.delete({ where: { token: existing.token } });
    }
  } catch (error) {
    // Ignore error if not found
  }

  return db.passwordResetToken.create({
    data: {
      email,
      token,
      expires,
    },
  });
}
