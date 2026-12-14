import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import crypto from 'crypto';

import { logActivity } from '@/lib/logger';
import { dispatchWebhook } from '@/lib/webhooks';
import { sendPulseAlert } from '@/lib/mail';
import { PLAN_LIMITS, PlanType } from '@/lib/plans';
import { checkRateLimit } from '@/lib/rate-limit';
import { safeFetch, validateSafeUrl } from '@/lib/ssrf';

async function processRevalidation(
  tag: string | undefined,
  path: string | undefined,
  targetUrl: string | undefined,
  targetSecret: string | undefined,
  currentUserId: string | undefined,
  dbKey: { user?: { email: string | null; name: string | null } } | null,
  startTime: number
) {
  if (!path && !tag) {
    if (currentUserId) {
      await logActivity({
        type: 'REVALIDATE',
        action: 'Handshake Verification',
        status: 'SUCCESS',
        userId: currentUserId,
        details: { message: 'Handshake only' }
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Handshake verified. Your machine key is active and authorized.',
      timestamp: new Date().toISOString()
    });
  }

  let delivery: 'target_url' | 'webhook' = 'webhook';
  let targetStatus: number | undefined;
  let targetOk: boolean | undefined;

  if (targetUrl) {
    const unsafeReason = await validateSafeUrl(targetUrl);
    if (unsafeReason) {
      return NextResponse.json(
        { error: 'Bad Request', message: `Unsafe targetUrl: ${unsafeReason}` },
        { status: 400 }
      );
    }

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (targetSecret) {
      headers['Authorization'] = `Bearer ${targetSecret}`;
    }

    const targetRes = await safeFetch(targetUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(tag ? { tag } : { path }),
      timeoutMs: 8000,
    });
    delivery = 'target_url';
    targetStatus = targetRes.status;
    targetOk = targetRes.ok;

    if (!targetRes.ok) {
      return NextResponse.json(
        {
          success: false,
          delivery,
          targetStatus,
          message: `Target endpoint responded with HTTP ${targetStatus}.`,
          timestamp: new Date().toISOString(),
        },
        { status: 502 }
      );
    }
  }

  const kind = tag ? 'tag' : 'path';
  const value = (tag || path)!;

  if (currentUserId) {
    await logActivity({
      type: 'REVALIDATE',
      action: `${kind === 'tag' ? 'Tag' : 'Path'} Revalidation (${delivery}): ${value}`,
      status: 'SUCCESS',
      userId: currentUserId,
      details: { [kind]: value, delivery, targetStatus, durationMs: Date.now() - startTime }
    });
    await dispatchWebhook(currentUserId, 'REVALIDATE_SUCCESS', { type: kind, value, delivery });
  }

  if (dbKey?.user?.email) {
    await sendPulseAlert({
      email: dbKey.user.email,
      userName: dbKey.user.name || 'Developer',
      type: kind,
      value
    }).catch((err) => console.error('[EMAIL] Pulse alert error:', err));
  }

  return NextResponse.json({
    success: true,
    delivery,
    ...(targetStatus !== undefined ? { targetStatus, targetOk } : {}),
    revalidated: { type: kind, value },
    message:
      delivery === 'target_url'
        ? `Remote target revalidation succeeded (HTTP ${targetStatus}).`
        : 'Revalidation webhook dispatched to subscribed endpoints.',
    timestamp: new Date().toISOString()
  });
}

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  let currentUserId: string | undefined = undefined;
  
  try {
    const body = await request.json();
    const { secret, path, tag, email, targetUrl, targetSecret } = body;

    // Basic input validation on tag/path
    if (tag !== undefined && (typeof tag !== 'string' || tag.length === 0 || tag.length > 128)) {
      return NextResponse.json({ error: 'Bad Request', message: 'Invalid cache tag.' }, { status: 400 });
    }
    if (path !== undefined && (typeof path !== 'string' || !path.startsWith('/') || path.length > 256)) {
      return NextResponse.json({ error: 'Bad Request', message: 'Path must start with /.' }, { status: 400 });
    }

    // 1. Check for Master Secret (Internal Dashboard)
    const masterSecret = process.env.REVALIDATE_SECRET;
    if (secret && masterSecret) {
      const secretBuffer = Buffer.from(secret, 'utf8');
      const masterBuffer = Buffer.from(masterSecret, 'utf8');
      
      if (secretBuffer.length === masterBuffer.length && crypto.timingSafeEqual(secretBuffer, masterBuffer)) {
        console.log(`[PULSE] Dashboard trigger for ${tag || path} to ${email}`);
        
        const adminUser = email 
          ? await prisma.user.findUnique({ where: { email } })
          : await prisma.user.findFirst({ orderBy: { createdAt: 'asc' } });
          
        currentUserId = adminUser?.id;
        const dbKey = adminUser ? { user: adminUser } : null;
        
        return await processRevalidation(
          tag,
          path,
          typeof targetUrl === 'string' ? targetUrl : undefined,
          typeof targetSecret === 'string' ? targetSecret : undefined,
          currentUserId,
          dbKey,
          startTime
        );
      }
    }

    // 2. Validate API key (External SDK)
    const authHeader = request.headers.get('authorization');
    const apiKey = authHeader?.replace('Bearer ', '');
    
    if (!apiKey) {
      return NextResponse.json({
        error: 'Unauthorized',
        message: 'Missing API key or Master Secret.',
        timestamp: new Date().toISOString()
      }, { status: 401 });
    }

    const hashedKey = crypto.createHash('sha256').update(apiKey).digest('hex');
    const dbKey = await prisma.apiKey.findUnique({
      where: { keyHash: hashedKey },
      include: { user: true }
    });

    if (!dbKey) {
      return NextResponse.json({
        error: 'Unauthorized',
        message: 'Invalid API key.',
        timestamp: new Date().toISOString()
      }, { status: 401 });
    }

    currentUserId = dbKey.user.id;

    const rl = await checkRateLimit(`revalidate_${currentUserId}`, {
      maxRequests: 30,
      windowMs: 60 * 1000,
    });
    if (!rl.success) {
      return NextResponse.json({ error: 'Too Many Requests', message: 'Rate limit exceeded.' }, { status: 429 });
    }

    prisma.apiKey.update({
      where: { id: dbKey.id },
      data: { lastUsedAt: new Date() }
    }).catch(console.error);

    // [MONETIZATION] Enforce Edge Cache Purge Limit
    // Only Business plan and Admins can purge cache via API
    if (dbKey.user.role !== 'ADMIN') {
      const userPlan = (dbKey.user.plan || 'FREE') as PlanType;
      const canRevalidate = PLAN_LIMITS[userPlan].allowRevalidate;
      if (!canRevalidate) {
        return NextResponse.json({
          error: 'Forbidden',
          message: 'Edge Cache Purge requires a Pro or Business plan.',
          timestamp: new Date().toISOString()
        }, { status: 403 });
      }
    }
    
    return await processRevalidation(
      tag,
      path,
      typeof targetUrl === 'string' ? targetUrl : undefined,
      typeof targetSecret === 'string' ? targetSecret : undefined,
      currentUserId,
      dbKey,
      startTime
    );
    
  } catch (error) {
    console.error('❌ Revalidation error:', error);
    return NextResponse.json({
      error: 'Internal Server Error',
      message: 'Failed to revalidate'
    }, { status: 500 });
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Allow': 'POST, OPTIONS',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    }
  });
}
