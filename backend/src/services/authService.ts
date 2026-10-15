import jwt, { type SignOptions } from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../config/env';
import { prisma } from '../config/database';
import { verifyPassword } from '../utils/passwordUtils';
import { JwtBlacklistService } from './jwtBlacklistService';

export interface TokenPayload {
  userId: string;
  email: string;
  profile: 'admin' | 'user';
  jti: string;
}

export interface AuthUserSummary {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  profile: 'admin' | 'user';
}

export interface LoginResult {
  accessToken: string;
  refreshToken: string;
  user: AuthUserSummary;
}

export interface RefreshResult {
  accessToken: string;
  refreshToken: string;
}

export class AuthService {
  private readonly jwtBlacklist = new JwtBlacklistService();

  async login(email: string, password: string): Promise<LoginResult> {
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !user.active) {
      throw new Error('Identifiants invalides');
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      throw new Error('Identifiants invalides');
    }

    const accessToken = this.signAccessToken(user);
    const refreshToken = this.signRefreshToken(user);

    return {
      accessToken,
      refreshToken,
      user: this.toUserSummary(user),
    };
  }

  /**
   * Émet un nouvel access token et un refresh token (rotation du refresh).
   */
  async refreshAccessToken(refreshToken: string): Promise<RefreshResult> {
    let decoded: TokenPayload;

    try {
      decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as TokenPayload;
    } catch {
      throw new Error('Refresh token invalide');
    }

    if (await this.jwtBlacklist.isTokenBlacklisted(refreshToken)) {
      throw new Error('Token révoqué');
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
    });

    if (!user || !user.active) {
      throw new Error('Utilisateur invalide');
    }

    await this.jwtBlacklist.blacklistToken(refreshToken, user.id);

    return {
      accessToken: this.signAccessToken(user),
      refreshToken: this.signRefreshToken(user),
    };
  }

  async logout(
    accessToken: string,
    refreshToken: string,
    userId: string
  ): Promise<void> {
    await Promise.all([
      this.jwtBlacklist.blacklistToken(accessToken, userId),
      this.jwtBlacklist.blacklistToken(refreshToken, userId),
    ]);
  }

  async isTokenBlacklisted(token: string): Promise<boolean> {
    return this.jwtBlacklist.isTokenBlacklisted(token);
  }

  private signAccessToken(user: {
    id: string;
    email: string;
    profile: 'admin' | 'user';
  }): string {
    const payload: TokenPayload = {
      userId: user.id,
      email: user.email,
      profile: user.profile,
      jti: uuidv4(),
    };

    const options: SignOptions = {
      expiresIn: env.JWT_EXPIRY as SignOptions['expiresIn'],
    };
    return jwt.sign(payload, env.JWT_SECRET, options);
  }

  private signRefreshToken(user: {
    id: string;
    email: string;
    profile: 'admin' | 'user';
  }): string {
    const payload: TokenPayload = {
      userId: user.id,
      email: user.email,
      profile: user.profile,
      jti: uuidv4(),
    };

    const options: SignOptions = {
      expiresIn: env.JWT_REFRESH_EXPIRY as SignOptions['expiresIn'],
    };
    return jwt.sign(payload, env.JWT_REFRESH_SECRET, options);
  }

  private toUserSummary(user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    profile: 'admin' | 'user';
  }): AuthUserSummary {
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      profile: user.profile,
    };
  }
}
