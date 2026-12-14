import { NextRequest, NextResponse } from 'next/server';
import { getTokenFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/**
 * [AUTH] - Secure Logout
 * Destroys the server-side HttpOnly authentication cookie and increments
 * tokenVersion so any leaked cookies or Bearer tokens are immediately revoked.
 */
export async function POST(req: NextRequest) {
  try {
    const decoded = await getTokenFromRequest(req);
    if (decoded?.userId) {
      await prisma.user.update({
        where: { id: decoded.userId },
        data: { tokenVersion: { increment: 1 } },
      }).catch(() => {});
    }
  } catch {
    // Still clear cookies even if token lookup fails
  }

  const res = NextResponse.json({ success: true }, { status: 200 });
  res.cookies.delete('token');
  res.cookies.delete('mfa_challenge');
  res.cookies.delete('dev_bypass_user');
  return res;
}
