import { NextRequest, NextResponse } from 'next/server';
import { performCheck } from '@/lib/monitoring';
import { prisma } from '@/lib/prisma';
import { getTokenFromRequest } from '@/lib/auth';
import { PLAN_LIMITS, PlanType } from '@/lib/plans';
import { validateSafeUrl } from '@/lib/ssrf';
import { z } from 'zod';

const createMonitorSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100, "Name cannot exceed 100 characters"),
  url: z
    .string()
    .trim()
    .url("Must be a valid URL")
    .max(2048, "URL cannot exceed 2048 characters")
    .refine((u) => /^https?:\/\//i.test(u), "Only HTTP and HTTPS URLs are allowed")
});

export async function GET(req: NextRequest) {
  try {
    const decoded = await getTokenFromRequest(req);
    
    if (!decoded) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const monitors = await prisma.monitor.findMany({
      where: { userId: decoded.userId },
      include: {
        checks: {
          orderBy: { createdAt: 'desc' },
          take: 40
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    // Scheduled checks are handled by /api/cron/monitor (every 5 minutes via Vercel Cron).
    // Do NOT trigger checks here — this runs on every dashboard load and causes
    // cascading timeout errors logged as false "DOWN" incidents.
    return NextResponse.json({ success: true, monitors });
  } catch (error) {
    console.error('CRITICAL ERROR Fetching Monitors:', error);
    return NextResponse.json({ 
      error: 'Internal Server Error', 
      message: error instanceof Error ? error.message : 'Unknown database error' 
    }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const decoded = await getTokenFromRequest(req);
    
    if (!decoded) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const body = await req.json();
    
    // [PRODUCTION SECURE] Strict payload validation
    const parsedResult = createMonitorSchema.safeParse(body);
    if (!parsedResult.success) {
      return NextResponse.json({ 
        error: 'Bad Request', 
        message: parsedResult.error.issues[0].message 
      }, { status: 400 });
    }

    const { name, url } = parsedResult.data;

    try {
      await validateSafeUrl(url);
    } catch (ssrfError) {
      return NextResponse.json(
        {
          error: 'Bad Request',
          message: ssrfError instanceof Error ? ssrfError.message : 'Invalid or unsafe monitor URL',
        },
        { status: 400 }
      );
    }


    // [MONETIZATION] Enforce Plan Limits
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { 
        role: true,
        plan: true,
        _count: {
          select: { monitors: true }
        }
      }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Admins have unlimited monitors
    if (user.role !== 'ADMIN') {
      const userPlan = (user.plan || 'FREE') as PlanType;
      const planLimit = PLAN_LIMITS[userPlan].assets;
      if (user._count.monitors >= planLimit) {
        return NextResponse.json({ 
          error: 'Limit Reached', 
          message: `Your ${userPlan} plan is limited to ${planLimit} monitors. Please upgrade to add more targets.` 
        }, { status: 403 });
      }
    }
    
    const monitor = await prisma.monitor.create({
      data: {
        name,
        url,
        userId: decoded.userId,
        status: 'UP'
      }
    });

    // Perform initial check
    try {
      await performCheck(monitor.id, url);
    } catch (checkError) {
      console.error('Initial monitor check failed:', checkError);
    }
    
    return NextResponse.json({ success: true, monitor }, { status: 201 });
  } catch (error) {
    console.error('Create monitor error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// PATCH /api/monitors — toggle isPublic for status page visibility
export async function PATCH(req: NextRequest) {
  try {
    const decoded = await getTokenFromRequest(req);
    if (!decoded) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { monitorId, isPublic } = await req.json();
    if (!monitorId || typeof isPublic !== 'boolean') {
      return NextResponse.json({ error: 'monitorId and isPublic (boolean) are required' }, { status: 400 });
    }

    // Verify monitor belongs to this user
    const monitor = await prisma.monitor.findFirst({
      where: { id: monitorId, userId: decoded.userId },
    });
    if (!monitor) return NextResponse.json({ error: 'Monitor not found' }, { status: 404 });

    const updated = await prisma.monitor.update({
      where: { id: monitorId },
      data: { isPublic },
      select: { id: true, isPublic: true },
    });

    return NextResponse.json({ success: true, monitor: updated });
  } catch (error) {
    console.error('PATCH /api/monitors error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
