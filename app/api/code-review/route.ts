/**
 * app/api/code-review/route.ts
 * Hybrid SSE Streamer for Static Analysis & Security Audits.
 * Turbo Edition: Parallel Workers + Intelligence Cache.
 */

import {
  extractZipFiles,
  fetchGitHubFiles,
  reviewCode,
  getFileHash,
  type CodeFile,
  type FileReview,
} from "@/core/analyzer/code-review";
import { getTokenFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { PLAN_LIMITS } from "@/lib/plans";
import { NextRequest, NextResponse } from "next/server";

// Derive monthly audit limits from the canonical PLAN_LIMITS source of truth
const MONTHLY_LIMITS: Record<string, number> = {
  FREE: PLAN_LIMITS.FREE.audits,
  PRO: PLAN_LIMITS.PRO.audits,
  BUSINESS: PLAN_LIMITS.BUSINESS.audits,
};

async function getMonthlyUsage(userId: string): Promise<number> {
  const start = new Date();
  start.setDate(1);
  start.setHours(0, 0, 0, 0);
  return prisma.codeReview.count({
    where: {
      userId,
      status: { in: ["PROCESSING", "COMPLETED"] },
      createdAt: { gte: start },
    },
  });
}

async function cleanupStaleRecords(userId: string) {
  const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
  await prisma.codeReview.deleteMany({
    where: {
      userId,
      status: "PROCESSING",
      createdAt: { lt: twoHoursAgo }
    }
  });
}

export async function GET(req: NextRequest) {
  const token = await getTokenFromRequest(req);
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: token.userId },
    select: { id: true, plan: true, role: true }
  });

  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
  await cleanupStaleRecords(user.id);

  const reviews = await prisma.codeReview.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
    take: 50
  });

  const usage = await getMonthlyUsage(user.id);
  const isAdmin = user.role === "ADMIN";
  const finalLimit = isAdmin ? 999999 : (MONTHLY_LIMITS[user.plan] ?? 3);

  return NextResponse.json({ reviews, usage, limit: finalLimit });
}

export async function POST(req: NextRequest) {
  const token = await getTokenFromRequest(req);
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const dbUser = await prisma.user.findUnique({
    where: { id: token.userId },
    select: { id: true, role: true, plan: true, githubAccessToken: true }
  });

  if (!dbUser) return NextResponse.json({ error: "User not found" }, { status: 401 });

  const isAdmin = dbUser.role === "ADMIN";
  const limit = isAdmin ? 999999 : (MONTHLY_LIMITS[dbUser.plan] ?? 3);

  // Atomically reserve a quota slot before processing so concurrent requests cannot bypass limits
  const reservedReview = await prisma.$transaction(async (tx) => {
    const start = new Date();
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
    const used = await tx.codeReview.count({
      where: {
        userId: dbUser.id,
        status: { in: ["PROCESSING", "COMPLETED"] },
        createdAt: { gte: start },
      },
    });
    if (!isAdmin && used >= limit) {
      return null;
    }
    return tx.codeReview.create({
      data: {
        userId: dbUser.id,
        source: "PASTE",
        status: "PROCESSING",
      },
    });
  });

  if (!reservedReview) {
    return NextResponse.json({ error: "Limit reached" }, { status: 429 });
  }

  const responseStream = new TransformStream();
  const writer = responseStream.writable.getWriter();
  const encoder = new TextEncoder();

  let isClosed = false;
  const sendLog = (message: string, type: "info" | "success" | "error" = "info") => {
    if (isClosed) return;
    const data = `data: ${JSON.stringify({ log: message, type })}\n\n`;
    writer.write(encoder.encode(data)).catch(() => {
      isClosed = true;
    });
  };

  const abortController = new AbortController();
  req.signal.addEventListener("abort", () => {
    isClosed = true;
    abortController.abort();
  });
  
  (async () => {
    try {
      if (abortController.signal.aborted) return;
      sendLog("Establishing Neural Link...", "info");
      
      const contentType = req.headers.get("content-type") ?? "";
      let source: "GITHUB" | "ZIP" | "PASTE";
      let files: CodeFile[] = [];
      let repoName = "";
      let repoBranch = "";
      let fileName = "";

      if (contentType.includes("multipart/form-data")) {
        const formData = await req.formData();
        const file = formData.get("file") as File | null;
        if (!file) throw new Error("No file provided");
        if (file.size > 10 * 1024 * 1024) {
          throw new Error("Uploaded file exceeds 10MB limit.");
        }
        source = "ZIP"; fileName = file.name.slice(0, 120);
        const buffer = Buffer.from(await file.arrayBuffer());
        files = file.name.endsWith(".zip") ? await extractZipFiles(buffer, sendLog) : [{ path: fileName, content: buffer.toString("utf-8").slice(0, 50_000) }];
      } else {
        const body = await req.json();
        source = body.source;
        if (source === "GITHUB") {
          const name = (typeof body.repoName === "string" ? body.repoName : "").trim();
          if (!name) throw new Error("Repository name is required for GitHub audits.");
          // Validation: username/repo
          if (!/^[a-zA-Z0-9-._]+\/[a-zA-Z0-9-._]+$/.test(name)) {
            throw new Error("Invalid repository format. Use 'username/repo'.");
          }
          repoName = name;
          repoBranch = (typeof body.branch === "string" ? body.branch : "main").trim();
          if (!/^[a-zA-Z0-9-._/]+$/.test(repoBranch)) {
            throw new Error("Invalid branch name format.");
          }
          if (!dbUser.githubAccessToken) {
            throw new Error("GitHub account is not connected. Please link your GitHub account in settings to perform repository audits.");
          }
          files = await fetchGitHubFiles(name, dbUser.githubAccessToken, repoBranch, sendLog);
        } else {
          source = "PASTE"; 
          if (typeof body.code !== "string" || body.code.trim().length === 0) {
            throw new Error("Source code is required.");
          }
          if (body.code.length > 50_000) {
            throw new Error("Pasted code exceeds 50,000 character limit.");
          }
          fileName = (typeof body.fileName === "string" ? body.fileName : "untitled.txt").trim().slice(0, 120) || "untitled.txt";
          files = [{ path: fileName, content: body.code }];
        }
      }

      if (files.length === 0) throw new Error("No source files detected.");

      // ─── CACHE LOOKUP ───────────────────────────────────────────────────────
      // [MONETIZATION] FREE users only benefit from their own prior submissions.
      // PRO/BUSINESS users get the full shared Intelligence Bank.
      const canUseSharedCache = isAdmin || dbUser.plan === 'PRO' || dbUser.plan === 'BUSINESS';
      const fileHashes = files.map(f => getFileHash(f.content));

      // [SECURITY � M1] For FREE tier, only allow cache hits for files this specific
      // user has previously submitted. We build the allowed set by extracting hashes
      // from that user's own completed review results, not from the global AuditCache table.
      const userPriorHashes = new Set<string>();
      if (!canUseSharedCache) {
        const userReviews = await prisma.codeReview.findMany({
          where: { userId: dbUser.id, status: 'COMPLETED' },
          select: { result: true },
        });
        for (const review of userReviews) {
          const result = review.result as { files?: { hash?: string }[] } | null;
          if (result?.files) {
            for (const f of result.files) {
              if (f.hash) userPriorHashes.add(f.hash);
            }
          }
        }
      }

      const cachedEntries = await prisma.auditCache.findMany({
        where: {
          hash: {
            in: canUseSharedCache
              ? fileHashes
              : fileHashes.filter(h => userPriorHashes.has(h))
          }
        }
      });
      
      const cachedMap: Record<string, FileReview> = {};
      cachedEntries.forEach((entry: { hash: string; review: unknown }) => {
        cachedMap[entry.hash] = entry.review as unknown as FileReview;
      });

      if (cachedEntries.length > 0) {
        sendLog(`[INTELLIGENCE] Found ${cachedEntries.length} modules in intelligence bank.`, "success");
      }

      // Find previous completed review for same source (for diff auditing)
      const previousReview = repoName ? await prisma.codeReview.findFirst({
        where: {
          userId: dbUser.id,
          repoName,
          status: 'COMPLETED',
        },
        orderBy: { createdAt: 'desc' },
        select: { id: true, score: true },
      }) : null;

      const reviewRecord = await prisma.codeReview.update({
        where: { id: reservedReview.id },
        data: {
          source,
          repoName,
          repoBranch,
          fileName,
          status: "PROCESSING",
          previousReviewId: previousReview?.id || null,
          previousScore: previousReview?.score || null,
        },
      });

      const auditStart = Date.now();
      const result = await reviewCode(files, (msg) => {
        if (!isClosed) sendLog(msg);
      }, abortController.signal, cachedMap);
      const elapsedSec = ((Date.now() - auditStart) / 1000).toFixed(1);

      // ─── CACHE UPDATE ───────────────────────────────────────────────────────
      // Store any NEWLY audited files into the global cache
      const newFiles = result.files.filter(f => !cachedMap[f.hash!]);
      if (newFiles.length > 0) {
        await prisma.auditCache.createMany({
          data: newFiles.map(f => ({
            hash: f.hash!,
            path: f.path,
            language: f.language,
            review: f as unknown as Prisma.InputJsonValue
          })),
          skipDuplicates: true
        });
      }

      const slimResult = {
        ...result,
        files: result.files.map(f => ({
          ...f,
          issues: f.issues.map(i => ({ ...i, codeSnippet: undefined, fixedSnippet: undefined }))
        })),
        // topIssues already contains the snippets, we just slice to keep the most important 15
        topIssues: result.topIssues.slice(0, 15) 
      };

      const updated = await prisma.codeReview.update({
        where: { id: reviewRecord.id },
        data: {
          status: "COMPLETED",
          score: result.overallScore,
          language: result.language,
          linesOfCode: result.linesOfCode,
          filesReviewed: result.filesReviewed,
          result: slimResult as unknown as Prisma.InputJsonValue,
        },
      });

      if (!isClosed) {
        sendLog(`[DONE] ${result.filesReviewed} files analyzed in ${elapsedSec}s · Score: ${result.overallScore}/100`, "success");
        await writer.write(encoder.encode(`data: ${JSON.stringify({ review: updated, result, done: true })}\n\n`));
      }
    } catch (err: unknown) {
      if (!isClosed && (err as Error).name !== "AbortError") {
        console.error("[CODE_REVIEW_POST]", err);
        sendLog((err as Error).message || "Audit failed", "error");
      }
    } finally {
      if (!isClosed) {
        try { await writer.close(); } catch { }
      }
      isClosed = true;
    }
  })();

  return new Response(responseStream.readable, {
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", "Connection": "keep-alive" },
  });
}


