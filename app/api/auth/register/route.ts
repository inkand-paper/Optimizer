import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword, signJwt } from '@/lib/auth';
import type { Role, Plan } from '@prisma/client';
import { registerSchema } from '@/lib/validations';
import { z } from 'zod';
import { cookies } from 'next/headers';
import crypto from 'crypto';
import { checkRateLimit } from '@/lib/rate-limit';


export async function POST(req: NextRequest) {
  try {
    // [SECURITY] Rate limit registrations: max 5 per 10 minutes per IP
    const forwarded = req.headers.get('x-forwarded-for') ?? '';
    const ip = forwarded.split(',').pop()?.trim() || '127.0.0.1';
    const rateLimit = await checkRateLimit(`register_${ip}`, { maxRequests: 5, windowMs: 10 * 60 * 1000 });

    if (!rateLimit.success) {
      return NextResponse.json(
        { error: 'Too Many Requests', message: 'Too many registration attempts. Please try again later.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    
    // Validate request data
    const parsedData = registerSchema.parse(body);
    
    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: parsedData.email }
    });
    
    if (existingUser) {
      return NextResponse.json(
        { error: 'Conflict', message: 'User with this email already exists' },
        { status: 409 }
      );
    }
    
    // Hash password & create user
    const hashed = await hashPassword(parsedData.password);
    
    // [GENESIS RULE] - Handle First User & Admin Promotion
    const adminEmail = process.env.ADMIN_EMAIL;
    const userCount = await prisma.user.count();
    
    const isFirstUser = userCount === 0;
    // Hardened check: AdminEmail must be defined for founder promotion
    const isFounderEmail = Boolean(adminEmail && parsedData.email.toLowerCase() === adminEmail.toLowerCase());

    // Only promote to ADMIN if it's the absolute first user OR matches the founder email
    const role = (isFirstUser || isFounderEmail) ? 'ADMIN' : 'DEVELOPER';
    const plan = (isFirstUser || isFounderEmail) ? 'BUSINESS' : 'FREE';
    
    // [SECURITY] Store SHA-256 hash of verification token with 24h expiry
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationTokenHash = crypto.createHash('sha256').update(verificationToken).digest('hex');
    const isVerified = Boolean(isFirstUser || isFounderEmail);
    const emailVerifiedDate = isVerified ? new Date() : null;

    const newUser = await prisma.user.create({
      data: {
        email: parsedData.email,
        passwordHash: hashed,
        name: parsedData.name,
        role: role as Role,
        plan: plan as Plan,
        emailVerified: emailVerifiedDate,
        verificationToken: isVerified ? null : verificationTokenHash,
        verificationTokenExpiry: isVerified ? null : new Date(Date.now() + 24 * 60 * 60 * 1000),
      }
    });

    // Send verification email if not auto-verified
    if (!isVerified) {
       const { sendVerificationEmail } = await import('@/lib/mail');
       await sendVerificationEmail({
          email: newUser.email,
          userName: newUser.name || 'New User',
          token: verificationToken
       }).catch(console.error);

      // [SECURITY] Do NOT issue a session cookie for unverified users.
      // They must click the email link first. The login route already blocks
      // unverified users, but we close the gap here at registration too.
      return NextResponse.json({
        success: true,
        emailVerified: false,
        message: 'Account created. Please check your email to verify your account before logging in.',
        user: {
          id: newUser.id,
          email: newUser.email,
          name: newUser.name,
          role: newUser.role
        }
      }, { status: 201 });
    }
    
    // Auto-verified users (first user / founder email) get a session immediately
    const token = signJwt({
      userId: newUser.id,
      email: newUser.email,
      role: newUser.role,
      tokenVersion: newUser.tokenVersion,
    });
    
    const cookieStore = await cookies();
    cookieStore.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/'
    });
    
    return NextResponse.json({
      success: true,
      emailVerified: true,
      user: {
        id: newUser.id,
        email: newUser.email,
        name: newUser.name,
        role: newUser.role
      }
    }, { status: 201 });

    
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation Error', message: error.issues },
        { status: 400 }
      );
    }
    console.error('Registration error:', error);
    return NextResponse.json(
      { error: 'Internal Server Error', message: 'Failed to register user' },
      { status: 500 }
    );
  }
}
