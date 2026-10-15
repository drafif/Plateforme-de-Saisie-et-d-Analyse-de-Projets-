import bcrypt from 'bcrypt';
import { SECURITY } from '../config/security';

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, SECURITY.BCRYPT_ROUNDS);
}

export async function verifyPassword(
  plain: string,
  passwordHash: string
): Promise<boolean> {
  return bcrypt.compare(plain, passwordHash);
}
