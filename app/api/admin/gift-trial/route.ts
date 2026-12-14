import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin-auth';

const giftTrialPostSchema = z.object({
  userId: z.string().uuid(),
  plan: z.enum(['PRO', 'BUSINESS']),
  days: z.number().int().min(1).max(3650).optional(),
  permanent: z.boolean().optional(),
  reason: z.string().trim().max(250).optional().nullable(),
});

const giftTrialDeleteSchema = z.object({
  userId: z.string().uuid(),
});

// POST /api/admin/gift-trial — gift a plan to a user
export async function POST(req: NextRequest) {
  const token = await requireAdmin(req);
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = giftTrialPostSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid input' }, { status: 400 });
    }
    const { userId, plan, days, permanent, reason } = parsed.data;
    if (!permanent && !days) {
      return NextResponse.json({ error: 'days must be at least 1 unless permanent' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true, plan: true },
    });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    // If user already has a gifted trial, remove it first
    await prisma.giftedTrial.deleteMany({ where: { userId } });

    const expiresAt = permanent ? null : new Date(Date.now() + (days as number) * 24 * 60 * 60 * 1000);

    await prisma.$transaction([
      prisma.giftedTrial.create({
        data: {
          userId,
          giftedBy: token.userId,
          plan,
          reason: reason || null,
          permanent: Boolean(permanent),
          expiresAt,
        },
      }),
      prisma.user.update({
        where: { id: userId },
        data: { plan: plan as never },
      }),
    ]);

    // Send gifted PRO email
    const { sendGiftedTrialEmail } = await import('@/lib/mail');
    const Sentry = await import('@sentry/nextjs');
    sendGiftedTrialEmail({
      email: user.email,
      userName: user.name || 'there',
      plan,
      permanent: Boolean(permanent),
      expiresAt: expiresAt
        ? expiresAt.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
        : undefined,
    }).catch((err) => Sentry.captureException(err, { tags: { feature: 'gifted-trial-email' } }));

    return NextResponse.json({ success: true, expiresAt });
  } catch (error) {
    console.error('POST /api/admin/gift-trial error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// DELETE /api/admin/gift-trial — revoke a gifted plan
export async function DELETE(req: NextRequest) {
  const token = await requireAdmin(req);
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = giftTrialDeleteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'userId is required' }, { status: 400 });
    }
    const { userId } = parsed.data;

    const gift = await prisma.giftedTrial.findUnique({ where: { userId } });
    if (!gift) return NextResponse.json({ error: 'No gifted trial found for this user' }, { status: 404 });

    await prisma.$transaction([
      prisma.giftedTrial.delete({ where: { userId } }),
      prisma.user.update({ where: { id: userId }, data: { plan: 'FREE' as never } }),
    ]);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/admin/gift-trial error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
