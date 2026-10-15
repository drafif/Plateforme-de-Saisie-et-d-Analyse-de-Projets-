import { createHash } from 'crypto';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/database';

export interface JwtClaims {
  userId: string;
  email: string;
  profile: 'admin' | 'user';
  jti: string;
  exp?: number;
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export class JwtBlacklistService {
  async isTokenBlacklisted(token: string): Promise<boolean> {
    const tokenHash = hashToken(token);

    const blacklisted = await prisma.jwtBlacklist.findFirst({
      where: {
        tokenHash,
        expiresAt: { gt: new Date() },
      },
    });

    return Boolean(blacklisted);
  }

  async blacklistToken(token: string, userId: string): Promise<void> {
    const decoded = jwt.decode(token) as JwtClaims | null;

    if (!decoded?.jti || !decoded.exp) {
      throw new Error('Token invalide pour blacklist');
    }

    const tokenHash = hashToken(token);
    const expiresAt = new Date(decoded.exp * 1000);

    await prisma.jwtBlacklist.upsert({
      where: { tokenId: decoded.jti },
      create: {
        tokenId: decoded.jti,
        userId,
        tokenHash,
        expiresAt,
      },
      update: {
        tokenHash,
        expiresAt,
      },
    });
  }
}
