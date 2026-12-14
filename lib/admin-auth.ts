import { NextRequest } from 'next/server';
import { getTokenFromRequest, JwtPayload } from './auth';
import { prisma } from './prisma';

/**
 * Verifies the caller is authenticated and holds ADMIN role in the database
 * (never trusting stale JWT role claims alone).
 */
export async function requireAdmin(req: NextRequest): Promise<JwtPayload | null> {
  const token = await getTokenFromRequest(req);
  if (!token?.userId) return null;

  const dbUser = await prisma.user.findUnique({
    where: { id: token.userId },
    select: { role: true, tokenVersion: true },
  });

  if (!dbUser || dbUser.role !== 'ADMIN') return null;
  if ((token.tokenVersion ?? 0) !== dbUser.tokenVersion) return null;

  return { ...token, role: dbUser.role, tokenVersion: dbUser.tokenVersion };
}
