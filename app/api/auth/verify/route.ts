import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const token = searchParams.get('token');

    if (!token) {
      return NextResponse.json({ error: 'Missing token' }, { status: 400 });
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    // Find user with matching hashed token (or legacy plaintext fallback) that hasn't expired
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { verificationToken: tokenHash },
          { verificationToken: token },
        ],
      }
    });

    if (!user || (user.verificationTokenExpiry && user.verificationTokenExpiry < new Date())) {
      return NextResponse.json({ error: 'Invalid or expired token' }, { status: 404 });
    }

    // Update user to verified
    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerified: new Date(),
        verificationToken: null,
        verificationTokenExpiry: null,
      }
    });

    // Redirect to login or success page
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const redirectUrl = new URL('/login', appUrl);
    redirectUrl.searchParams.set('verified', 'true');
    return NextResponse.redirect(redirectUrl.toString());

  } catch (error) {
    console.error('Verification error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
