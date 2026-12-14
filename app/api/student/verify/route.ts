import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getTokenFromRequest } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rate-limit';

const studentVerifySchema = z.object({
  eduEmail: z.string().trim().email('Valid institutional email is required.').max(254),
  studentIdUrl: z.string().url('Valid student ID card upload URL is required.').max(1024),
});

// POST /api/student/verify — submit academic email + ID card for manual review
export async function POST(req: NextRequest) {
  try {
    const token = await getTokenFromRequest(req);
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const rl = await checkRateLimit(`student_verify_${token.userId}`, { maxRequests: 5, windowMs: 60 * 60 * 1000 });
    if (!rl.success) {
      return NextResponse.json({ error: 'Too many attempts. Please wait an hour.' }, { status: 429 });
    }

    const body = await req.json();
    const parsed = studentVerifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid submission.' }, { status: 400 });
    }

    const { eduEmail, studentIdUrl } = parsed.data;
    try {
      const parsedUrl = new URL(studentIdUrl);
      const isVercelBlob = parsedUrl.protocol === 'https:' && parsedUrl.hostname.endsWith('.blob.vercel-storage.com');
      const ownsPath = parsedUrl.pathname.startsWith(`/student-ids/${token.userId}/`);
      if (!isVercelBlob || !ownsPath) {
        return NextResponse.json({ error: 'Invalid student ID upload reference.' }, { status: 400 });
      }
    } catch {
      return NextResponse.json({ error: 'Invalid student ID upload URL.' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { id: token.userId } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });
    if (user.plan !== 'FREE') {
      return NextResponse.json({ error: 'Your account is already on a paid plan.' }, { status: 400 });
    }

    // Check if user already has a trial (any status)
    const existingByUser = await prisma.studentTrial.findUnique({ where: { userId: token.userId } });
    if (existingByUser) {
      if (existingByUser.status === 'PENDING') {
        return NextResponse.json({ error: 'Your application is already under review. We will email you within 1-2 business days.' }, { status: 409 });
      }
      if (existingByUser.status === 'APPROVED') {
        return NextResponse.json({ error: 'You have already used your student trial.' }, { status: 409 });
      }
      // REJECTED — check email BEFORE deleting, then upsert atomically
      // If the rejected record has the same email, we allow reuse (same person reapplying)
      const isSameEmail = existingByUser.eduEmail === eduEmail.toLowerCase();
      if (!isSameEmail) {
        // Different email on reapply — check it's not used by someone else
        const emailTakenByOther = await prisma.studentTrial.findUnique({
          where: { eduEmail: eduEmail.toLowerCase() }
        });
        if (emailTakenByOther) {
          return NextResponse.json({ error: 'This email has already been used for a student trial by another account.' }, { status: 409 });
        }
      }
      // Delete the rejected record and recreate atomically
      await prisma.$transaction([
        prisma.studentTrial.delete({ where: { userId: token.userId } }),
        prisma.studentTrial.create({
          data: {
            userId: token.userId,
            eduEmail: eduEmail.toLowerCase(),
            studentIdUrl,
            status: 'PENDING',
          },
        }),
      ]);
    } else {
      // No existing trial — check email not used by anyone
      const existingByEmail = await prisma.studentTrial.findUnique({
        where: { eduEmail: eduEmail.toLowerCase() }
      });
      if (existingByEmail) {
        return NextResponse.json({ error: 'This email has already been used for a student trial.' }, { status: 409 });
      }

      // Create PENDING record — no plan upgrade yet, admin must approve
      await prisma.studentTrial.create({
        data: {
          userId: token.userId,
          eduEmail: eduEmail.toLowerCase(),
          studentIdUrl,
          status: 'PENDING',
        },
      });
    }

    return NextResponse.json({
      success: true,
      status: 'PENDING',
      message: 'Application submitted. We will review your student ID and email you within 1-2 business days.',
    });

  } catch (error) {
    console.error('POST /api/student/verify error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// GET /api/student/verify — check current user's trial status
export async function GET(req: NextRequest) {
  try {
    const token = await getTokenFromRequest(req);
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const trial = await prisma.studentTrial.findUnique({ where: { userId: token.userId } });
    if (!trial) return NextResponse.json({ hasTrial: false });

    return NextResponse.json({
      hasTrial: true,
      status: trial.status,
      eduEmail: trial.eduEmail,
      expiresAt: trial.expiresAt,
      isExpired: trial.expiresAt ? trial.expiresAt < new Date() : false,
      rejectionReason: trial.rejectionReason,
      rejectionNote: trial.rejectionNote,
    });
  } catch (error) {
    console.error('GET /api/student/verify error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
