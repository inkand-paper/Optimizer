import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import crypto from 'crypto';
import type { AnalyzeRequest, AnalyzeResponse } from '@/lib/types';
import { runFullAudit } from '@/core/analyzer';
import { validateSafeUrl } from '@/lib/ssrf';
import { logActivity } from '@/lib/logger';
import { PLAN_LIMITS } from '@/lib/plans';
import { getAiDiagnosis } from '@/lib/ai';
import { checkRateLimit } from '@/lib/rate-limit';

/**
 * [PRODUCTION-GRADE] - Advanced Website Analyzer API
 * This engine performs a multi-dimensional audit of target websites.
 * Secure: Requires a verified Machine API Key.
 */
export async function POST(request: NextRequest) {
  let currentUserId: string | undefined = undefined;
  
  try {
    // 1. Security Check (API Key)
    const authHeader = request.headers.get('authorization');
    const apiKey = authHeader?.replace('Bearer ', '');
    
    if (!apiKey) {
      return NextResponse.json({ error: 'Unauthorized', message: 'Missing API Key' }, { status: 401 });
    }

    const hashedKey = crypto.createHash('sha256').update(apiKey).digest('hex');
    const dbKey = await prisma.apiKey.findUnique({ 
      where: { keyHash: hashedKey },
      include: { user: true }
    });

    if (!dbKey) {
      return NextResponse.json({ error: 'Unauthorized', message: 'Invalid API Key' }, { status: 401 });
    }

    currentUserId = dbKey.userId;
    const userPlan = dbKey.user.plan;

    const rl = await checkRateLimit(`analyze_${currentUserId}`, {
      maxRequests: 20,
      windowMs: 60 * 1000,
    });
    if (!rl.success) {
      return NextResponse.json({ error: 'Too Many Requests', message: 'Rate limit exceeded.' }, { status: 429 });
    }

    // 2. Parse Body
    let body: AnalyzeRequest;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Bad Request', message: 'Invalid JSON' }, { status: 400 });
    }

    const { url } = body;
    if (!url || !url.startsWith('http')) {
      return NextResponse.json({ error: 'Bad Request', message: 'Valid URL (with http/https) is required' }, { status: 400 });
    }

    // [SECURITY] SSRF Prevention: validate URL does not resolve to internal/private IPs
    try {
      await validateSafeUrl(url);
    } catch (ssrfError) {
      return NextResponse.json(
        { error: 'Bad Request', message: ssrfError instanceof Error ? ssrfError.message : 'Invalid or unsafe URL' },
        { status: 400 }
      );
    }

    // 3. Perform Advanced Analysis
    const auditResult = await runFullAudit(url);

    // 3.5 Generate AI Diagnosis (Gated by Plan)
    let aiInsight = null;
    if (PLAN_LIMITS[userPlan as keyof typeof PLAN_LIMITS]?.allowAi || dbKey.user.role === 'ADMIN') {
      aiInsight = await getAiDiagnosis(auditResult as unknown as AnalyzeResponse["results"]);
    }

    // 4. Log Activity
    await logActivity({
      type: 'ANALYZE',
      action: `Website Audit: ${url}`,
      status: 'SUCCESS',
      userId: currentUserId,
      details: { url, score: auditResult.overallScore }
    });

    const response: AnalyzeResponse & { aiInsight?: string | null } = {
      success: true,
      results: auditResult,
      aiInsight,
      timestamp: new Date().toISOString()
    };

    return NextResponse.json(response);

  } catch (error) {
    console.error('Analysis failed:', error);
    
    if (currentUserId) {
      await logActivity({
        type: 'ANALYZE',
        action: 'Website Audit Failed',
        status: 'FAILURE',
        userId: currentUserId,
        details: { error: error instanceof Error ? error.message : 'Unknown error' }
      });
    }

    return NextResponse.json({ 
      error: 'Internal Server Error', 
      message: 'Failed to scan the target website' 
    }, { status: 500 });
  }
}


