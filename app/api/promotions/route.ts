import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin-auth';

const createPromoSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).optional().nullable(),
  discountCode: z.string().trim().min(1).max(64),
  discountPercent: z.coerce.number().int().min(1).max(99),
  targetPlan: z.enum(['ALL', 'PRO', 'BUSINESS']).optional().default('ALL'),
  isActive: z.boolean().optional().default(false),
  startsAt: z.string().datetime({ offset: true }).or(z.string().min(1)),
  endsAt: z.string().datetime({ offset: true }).or(z.string().min(1)),
});

const patchPromoSchema = z.object({
  id: z.string().uuid(),
  title: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(500).optional().nullable(),
  discountCode: z.string().trim().min(1).max(64).optional(),
  discountPercent: z.coerce.number().int().min(1).max(99).optional(),
  targetPlan: z.enum(['ALL', 'PRO', 'BUSINESS']).optional(),
  isActive: z.boolean().optional(),
  startsAt: z.string().min(1).optional(),
  endsAt: z.string().min(1).optional(),
});

// GET /api/promotions — returns the current active promotion (public-ish, no auth needed)
export async function GET() {
  try {
    const now = new Date();
    const promo = await prisma.promotion.findFirst({
      where: {
        isActive: true,
        startsAt: { lte: now },
        endsAt: { gt: now },
      },
      orderBy: { endsAt: 'asc' },
    });

    return NextResponse.json({ promotion: promo });
  } catch (error) {
    console.error('GET /api/promotions error:', error);
    return NextResponse.json({ promotion: null });
  }
}

// POST /api/promotions — admin only: create a promotion
export async function POST(req: NextRequest) {
  try {
    const token = await requireAdmin(req);
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const parsed = createPromoSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid promotion data' }, { status: 400 });
    }

    const { title, description, discountCode, discountPercent, targetPlan, isActive, startsAt, endsAt } = parsed.data;
    const startDate = new Date(startsAt);
    const endDate = new Date(endsAt);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate <= startDate) {
      return NextResponse.json({ error: 'Invalid promotion date range' }, { status: 400 });
    }

    const promo = await prisma.promotion.create({
      data: {
        title,
        description: description || null,
        discountCode,
        discountPercent,
        targetPlan,
        isActive,
        startsAt: startDate,
        endsAt: endDate,
      },
    });

    return NextResponse.json({ success: true, promotion: promo }, { status: 201 });
  } catch (error) {
    console.error('POST /api/promotions error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// PATCH /api/promotions — admin only: toggle isActive or update fields
export async function PATCH(req: NextRequest) {
  try {
    const token = await requireAdmin(req);
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const parsed = patchPromoSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid promotion update' }, { status: 400 });
    }

    const { id, startsAt, endsAt, ...allowedFields } = parsed.data;
    const promo = await prisma.promotion.update({
      where: { id },
      data: {
        ...allowedFields,
        ...(startsAt && { startsAt: new Date(startsAt) }),
        ...(endsAt && { endsAt: new Date(endsAt) }),
      },
    });

    return NextResponse.json({ success: true, promotion: promo });
  } catch (error) {
    console.error('PATCH /api/promotions error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// DELETE /api/promotions — admin only
export async function DELETE(req: NextRequest) {
  try {
    const token = await requireAdmin(req);
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await req.json();
    if (!id || typeof id !== 'string') return NextResponse.json({ error: 'id is required' }, { status: 400 });

    await prisma.promotion.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/promotions error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
