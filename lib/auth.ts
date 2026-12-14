import bcrypt from 'bcrypt';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { NextRequest } from 'next/server';

const SALT_ROUNDS = 10;

const isBuildOrCi =
  process.env.NEXT_PHASE === 'phase-production-build' ||
  process.env.npm_lifecycle_event === 'build' ||
  Boolean(process.env.CI);

// [SECURITY — C1] Hard-fail at startup if JWT_SECRET is missing in production runtime.
// During build/CI collection phases, bypass so static route analysis can succeed.
if (
  process.env.NODE_ENV === 'production' &&
  !process.env.JWT_SECRET &&
  !isBuildOrCi
) {
  if (typeof window === 'undefined') {
    throw new Error(
      'FATAL: JWT_SECRET environment variable is required in production. Set it before starting the server.'
    );
  }
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production' && !isBuildOrCi) {
      throw new Error(
        'FATAL: JWT_SECRET environment variable is required in production. Set it before starting the server.'
      );
    }
    return 'dev_secret_only_do_not_use_in_production';
  }
  return secret;
}

export interface JwtPayload {
  userId: string;
  email?: string;
  role?: string;
  tokenVersion?: number;
  mfaChallenge?: boolean;
  jti?: string;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function comparePasswords(
  plain: string,
  hashed: string
): Promise<boolean> {
  return bcrypt.compare(plain, hashed);
}

export function signJwt(
  payload: JwtPayload,
  expiresIn: SignOptions['expiresIn'] = '7d'
): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn });
}

export function verifyJwt(token: string): JwtPayload | null {
  try {
    return jwt.verify(token, getJwtSecret()) as JwtPayload;
  } catch {
    return null;
  }
}

import { getToken } from 'next-auth/jwt';
import { prisma } from './prisma';

async function verifyActiveSession(decoded: JwtPayload | null): Promise<JwtPayload | null> {
  if (!decoded?.userId || decoded.mfaChallenge) {
    return null;
  }
  try {
    const dbUser = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { tokenVersion: true, role: true, email: true },
    });
    if (!dbUser) return null;
    if ((decoded.tokenVersion ?? 0) !== dbUser.tokenVersion) {
      return null;
    }
    return {
      userId: decoded.userId,
      email: dbUser.email,
      role: dbUser.role,
      tokenVersion: dbUser.tokenVersion,
    };
  } catch {
    return null;
  }
}

/**
 * Extracts and verifies a JWT or NextAuth session from:
 * 1. A secure HttpOnly cookie named 'token'
 * 2. A NextAuth session token (for social logins)
 * 3. An Authorization: Bearer <token> header
 */
export async function getTokenFromRequest(
  req: NextRequest
): Promise<JwtPayload | null> {
  // Priority 1: HttpOnly Cookie (custom JWT)
  const cookieToken = req.cookies.get('token')?.value;
  if (cookieToken) {
    const verified = await verifyActiveSession(verifyJwt(cookieToken));
    if (verified) return verified;
  }

  // Priority 2: NextAuth Session (Social Logins - GitHub / Google)
  // [SECURITY — C1] Use only real env vars; no hardcoded fallback strings.
  const nextAuthSecret = process.env.NEXTAUTH_SECRET || process.env.JWT_SECRET;
  if (nextAuthSecret) {
    try {
      const nextAuthToken = await getToken({ req, secret: nextAuthSecret });
      if (nextAuthToken && (nextAuthToken.id || nextAuthToken.sub)) {
        const verified = await verifyActiveSession({
          userId: (nextAuthToken.id || nextAuthToken.sub) as string,
          email: (nextAuthToken.email as string) || undefined,
          role: (nextAuthToken.role as string) || 'DEVELOPER',
          tokenVersion: (nextAuthToken.tokenVersion as number | undefined) ?? 0,
        });
        if (verified) return verified;
      }
    } catch (err) {
      console.error('[NEXTAUTH_GET_TOKEN_ERROR]', err);
    }
  }

  // Priority 3: Bearer Token (API clients)
  const authHeader = req.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return verifyActiveSession(verifyJwt(authHeader.split(' ')[1]));
  }

  return null;
}
