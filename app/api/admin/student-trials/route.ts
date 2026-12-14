import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin-auth';

const statusSchema = z.enum(['PENDING', 'APPROVED', 'REJECTED']);

const patchTrialSchema = z.object({
  trialId: z.string().uuid(),
  action: z.enum(['APPROVE', 'REJECT']),
  rejectionReason: z.string().trim().max(100).optional(),
  rejectionNote: z.string().trim().max(500).optional(),
});

// GET /api/admin/student-trials?status=PENDING
export async function GET(req: NextRequest) {
  try {
    const token = await requireAdmin(req);
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const parsedStatus = statusSchema.safeParse(searchParams.get('status') || 'PENDING');
    if (!parsedStatus.success) {
      return NextResponse.json({ error: 'Invalid status filter' }, { status: 400 });
    }

    const trials = await prisma.studentTrial.findMany({
      where: { status: parsedStatus.data },
      include: {
        user: { select: { id: true, email: true, name: true, plan: true, createdAt: true } },
      },
      orderBy: { submittedAt: 'asc' },
      take: 100,
    });

    return NextResponse.json({ success: true, trials });
  } catch (error) {
    console.error('GET /api/admin/student-trials error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// PATCH /api/admin/student-trials — approve or reject
export async function PATCH(req: NextRequest) {
  try {
    const token = await requireAdmin(req);
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const parsed = patchTrialSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid input' }, { status: 400 });
    }

    const { trialId, action, rejectionReason, rejectionNote } = parsed.data;
    if (action === 'REJECT' && !rejectionReason) {
      return NextResponse.json({ error: 'rejectionReason is required when rejecting' }, { status: 400 });
    }

  const trial = await prisma.studentTrial.findUnique({
    where: { id: trialId },
    include: { user: { select: { id: true, email: true, name: true } } },
  });

  if (!trial) return NextResponse.json({ error: 'Trial not found' }, { status: 404 });
  if (trial.status !== 'PENDING') {
    return NextResponse.json({ error: 'This application has already been reviewed.' }, { status: 409 });
  }

  if (action === 'APPROVE') {
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

    await prisma.$transaction([
      prisma.studentTrial.update({
        where: { id: trialId },
        data: {
          status: 'APPROVED',
          reviewedAt: new Date(),
          reviewedBy: token.userId,
          expiresAt,
        },
      }),
      prisma.user.update({
        where: { id: trial.userId },
        data: { plan: 'PRO' as never },
      }),
    ]);

    // Send approval email
    const { sendStudentTrialEmail } = await import('@/lib/mail');
    sendStudentTrialEmail({
      email: trial.user.email,
      userName: trial.user.name || 'Student',
      eduEmail: trial.eduEmail,
      expiresAt: expiresAt.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
    }).catch(console.error);

    return NextResponse.json({ success: true, action: 'APPROVED', expiresAt });
  }

  // REJECT
  await prisma.studentTrial.update({
    where: { id: trialId },
    data: {
      status: 'REJECTED',
      rejectionReason: rejectionReason!,
      rejectionNote: rejectionNote || null,
      reviewedAt: new Date(),
      reviewedBy: token.userId,
    },
  });

  // Send rejection email
  const { sendStudentRejectionEmail } = await import('@/lib/mail');
  sendStudentRejectionEmail({
    email: trial.user.email,
    userName: trial.user.name || 'Student',
    rejectionReason: rejectionReason!,
    rejectionNote: rejectionNote || undefined,
  }).catch(console.error);

  return NextResponse.json({ success: true, action: 'REJECTED' });
  } catch (error) {
    console.error('PATCH /api/admin/student-trials error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
