import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { comparePasswords, signJwt } from '@/lib/auth';
import { loginSchema } from '@/lib/validations';
import { z } from 'zod';
import { cookies } from 'next/headers';
import { checkRateLimit } from '@/lib/rate-limit';
import { dispatchSecurityAlert, SECURITY_THRESHOLDS } from '@/lib/security-monitor';
import { logActivity } from '@/lib/logger';

// Pre-computed dummy bcrypt hash for constant-time missing-user/OAuth-only comparison
const DUMMY_PASSWORD_HASH = '$2b$10$CwTycUXWue0Thq9StjUM0uJ8uW7B4tE6Q3tI4hW5xJ1yZ2uQ3vW4K';

export async function POST(req: NextRequest) {
  try {
    // 1. Rate Limiting Protection (Max 5 attempts per minute per IP)
    const ip =
      req.headers.get('x-real-ip') ||
      req.headers.get('x-forwarded-for')?.split(',').pop()?.trim() ||
      '127.0.0.1';
    const rateLimit = await checkRateLimit(`login_${ip}`, { maxRequests: 5, windowMs: 60000 });
    
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: 'Too Many Requests', message: 'Rate limit exceeded. Please try again later.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsedData = loginSchema.parse(body);
    
    // Find user
    const user = await prisma.user.findUnique({
      where: { email: parsedData.email }
    });
    
    // Constant-time password verification to prevent user/OAuth-only enumeration
    const hashToCompare = user?.passwordHash || DUMMY_PASSWORD_HASH;
    const isPasswordValid = await comparePasswords(parsedData.password, hashToCompare);

    if (!user || !user.passwordHash || !isPasswordValid) {
      if (user) {
        await logActivity({
          userId: user.id,
          type: 'AUTH',
          action: 'FAILED_LOGIN',
          status: 'FAILURE',
          details: { ip, reason: user.passwordHash ? 'invalid_password' : 'oauth_only_account' }
        });

        const failureCount = await prisma.activityLog.count({
          where: {
            action: 'FAILED_LOGIN',
            details: { path: ['ip'], equals: ip },
            createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) }
          }
        });

        if (failureCount >= SECURITY_THRESHOLDS.FAILED_LOGINS_PER_HOUR) {
          await dispatchSecurityAlert({
            type: 'BRUTE_FORCE_DETECTED',
            severity: 'high',
            message: `Multiple failed logins detected from IP: ${ip}`,
            metadata: { ip, attempts: failureCount, target: parsedData.email }
          });
        }
      }

      return NextResponse.json(
        { error: 'Unauthorized', message: 'Invalid credentials' },
        { status: 401 }
      );
    }

    // 3. Email Verification Check (only after password is confirmed)
    if (!user.emailVerified) {
      return NextResponse.json(
        { 
          error: 'Forbidden', 
          message: 'Please verify your email address before logging in. Check your inbox for the activation link.' 
        },
        { status: 403 }
      );
    }
    
    // [MFA] Check if Multi-Factor Authentication is enabled
    if (user.twoFactorEnabled) {
      const mfaToken = signJwt(
        {
          userId: user.id,
          mfaChallenge: true,
          jti: crypto.randomBytes(16).toString('hex'),
        },
        '5m'
      );
      
      return NextResponse.json({
        mfaRequired: true,
        mfaToken,
        message: 'Multi-factor authentication required.'
      });
    }
    
    // Generate permanent JWT bound to current tokenVersion
    const token = signJwt({
      userId: user.id,
      email: user.email,
      role: user.role,
      tokenVersion: user.tokenVersion,
    });
    
    // 2. Secure HttpOnly Cookie (Enterprise standard)
    const cookieStore = await cookies();
    cookieStore.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 30 * 24 * 60 * 60, // 30 days
      path: '/'
    });
    
    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role
      }
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: 'Validation Error',
          message: error.issues[0]?.message || 'Invalid email or password format.',
          issues: error.issues,
        },
        { status: 400 }
      );
    }
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'Internal Server Error', message: 'Failed to log in' },
      { status: 500 }
    );
  }
}
