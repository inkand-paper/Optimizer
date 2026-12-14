import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";
import { reviewCode } from "@/core/analyzer/code-review";
import { safeFetch } from "@/lib/ssrf";

function verifySignature(payload: string, signature: string, secret: string): boolean {
  try {
    if (!secret || !signature) return false;
    const hmac = crypto.createHmac("sha256", secret);
    const digest = Buffer.from(`sha256=${hmac.update(payload).digest("hex")}`, "utf8");
    const sigBuffer = Buffer.from(signature, "utf8");
    if (digest.length !== sigBuffer.length) {
      return false;
    }
    return crypto.timingSafeEqual(digest, sigBuffer);
  } catch {
    return false;
  }
}

function isAllowedGitHubPatchUrl(urlStr: string): boolean {
  try {
    const u = new URL(urlStr);
    return (
      u.protocol === "https:" &&
      (u.hostname === "github.com" || u.hostname === "api.github.com")
    );
  } catch {
    return false;
  }
}

// POST /api/webhooks/github-pr — Handles incoming GitHub pull_request events
export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-hub-signature-256");
    const event = req.headers.get("x-github-event");

    if (event !== "pull_request") {
      return NextResponse.json({ message: "Ignored event type" }, { status: 200 });
    }

    if (!signature) {
      return NextResponse.json({ error: "Missing signature" }, { status: 401 });
    }

    const payload = JSON.parse(rawBody);
    const action = payload.action;

    // Only run on PR opened, synchronize (new commits), or reopened
    if (!["opened", "synchronize", "reopened"].includes(action)) {
      return NextResponse.json({ message: "Ignored PR action" }, { status: 200 });
    }

    const repoFullName = payload.repository?.full_name;
    if (!repoFullName || typeof repoFullName !== "string") {
      return NextResponse.json({ error: "Missing repository information" }, { status: 400 });
    }

    // Look up active configs for this repo and find the one whose HMAC secret matches
    const configs = await prisma.pRBotConfig.findMany({
      where: { repoFullName, enabled: true },
      include: { user: { select: { id: true } } },
    });

    const config = configs.find(
      (c) => c.webhookSecret && verifySignature(rawBody, signature, c.webhookSecret)
    );

    if (!config) {
      return NextResponse.json({ error: "Invalid signature or repository configuration" }, { status: 401 });
    }

    const prNumber = payload.pull_request?.number;
    const prTitle = payload.pull_request?.title;
    const diffUrl = payload.pull_request?.diff_url;
    const patchUrl = payload.pull_request?.patch_url;

    console.log(`[PR_BOT] Received PR #${prNumber} for ${repoFullName}: "${prTitle}"`);

    // Fetch PR diff content from GitHub (SSRF-safe & host-pinned)
    let codeContent = "";
    if (typeof patchUrl === "string" && isAllowedGitHubPatchUrl(patchUrl)) {
      const res = await safeFetch(patchUrl, {
        headers: { "User-Agent": "NexPulse-PR-Bot" },
        timeoutMs: 8000,
      });
      if (res.ok) {
        const text = await res.text();
        codeContent = text.slice(0, 200_000);
      }
    }

    if (!codeContent) {
      codeContent = `// Pull Request #${prNumber}: ${prTitle}\n// Repo: ${repoFullName}\n// Diff link: ${diffUrl}`;
    }

    // Run AI Code Audit asynchronously
    reviewCode([{ path: `PR-${prNumber}.diff`, content: codeContent }])
      .then(async (result) => {
        // Save CodeReview record
        await prisma.codeReview.create({
          data: {
            userId: config.userId,
            source: "GITHUB",
            repoName: repoFullName,
            score: result.overallScore,
            filesReviewed: result.filesReviewed,
            status: "COMPLETED",
            result: result as unknown as object,
          },
        });
      })
      .catch((err) => console.error("[PR_BOT_REVIEW_ERROR]", err));

    return NextResponse.json({
      success: true,
      message: `Audit triggered for PR #${prNumber} on ${repoFullName}`,
    });
  } catch (error) {
    console.error("[PR_BOT_WEBHOOK_ERROR]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
