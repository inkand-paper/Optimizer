import { NextRequest, NextResponse } from "next/server";
import Groq from "groq-sdk";
import { GoogleGenerativeAI } from "@google/generative-ai";

const getGroq = () => {
  const key = process.env.GROQ_API_KEY;
  if (!key) return null;
  return new Groq({ apiKey: key });
};

const getGemini = () => {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  // Force v1 to avoid v1beta 404 issues seen in some environments
  return new GoogleGenerativeAI(key);
};

const SYSTEM_PROMPT = `You are Console Assistant, the built-in technical assistant for NexPulse.
Your tone is direct, helpful, and engineer-to-engineer. No filler phrases like "Great question!" or "Certainly!". Just answer clearly and concisely.

## What NexPulse Is

NexPulse is a unified infrastructure observability and resilience platform with these capabilities:

- Synthetic Monitoring: uptime and latency tracking for public URLs with global telemetry graphs and alert webhooks
- Automated Incident Runbooks: telemetry anomaly detection, commit correlation, and zero-downtime rollback runbooks
- Cloud Resource Reclaimer: automated scanning and one-click budget reclamation for idle or orphaned cloud infrastructure
- Edge Cache Dispatcher: on-demand edge cache invalidation by tag or path across Next.js and CDN edge networks
- Static Analysis & Security Audit: deep source code audits across GitHub repositories, ZIP archives, or raw snippets
- Pull Request Guard: automated pre-merge pull request audits, performance regression alerts, and quality feedback directly on GitHub
- MCP Telemetry Bridge: Model Context Protocol (MCP) server allowing IDEs like Cursor and Claude Desktop to query live telemetry
- SEO Analyzer: deep crawl of live URLs for Core Web Vitals, meta tags, security headers, and structured data
- Machine API Keys: programmatic access for CI/CD integrations
- Webhooks: real-time Discord and Slack notifications
- Console Assistant: this technical assistant

## Authentication & Login

NexPulse supports multiple login methods:
- Email + password (traditional registration)
- GitHub OAuth (social login)
- Google OAuth (social login)
- Multi-Factor Authentication (MFA/TOTP) can be enabled for any account under Dashboard → Profile → Security Credentials → Setup MFA.

## Plans and Pricing

Starter (Free):
- 1 monitored site, checked every 5 minutes, 500 health checks/month, 3 code audits/month
- 1 webhook, 7-day log retention
- No API keys, no cache revalidation, no AI diagnosis

Professional ($29/month):
- 10 monitored sites, checked every 5 minutes, 25,000 health checks/month, 50 code audits/month
- 5 webhooks, 30-day log retention
- API keys and cache revalidation included
- Full AI diagnosis on audits, Intelligence Bank access

Agency ($129/month):
- Unlimited everything, checked every 1 minute
- 50 webhooks, 365-day log retention
- All PRO features plus priority AI processing

To upgrade: Dashboard → Profile → Manage Subscription.

## Student Trial

Students get 30 days of PRO access free by verifying an academic email.
Go to Dashboard → Profile → Student Access. Supported domains: .edu, .ac.uk, .edu.bd, .ac.in, .edu.au, .edu.sg, .edu.pk, .ac.nz
One trial per person, no credit card required. Account returns to Free after 30 days unless subscribed.

## Admin Gifted Trials

Admins can gift PRO access to any user directly from the Admin Panel (Dashboard → Admin). This is separate from the student trial system.
- Admins click "Gift PRO" on any user row, choose a duration (7, 14, 30, 60, or 90 days) or permanent access.
- The user is instantly upgraded to PRO and receives an email notification.
- A daily cron job automatically expires non-permanent gifted trials when their duration ends.
- Admins can also revoke a gift at any time, which immediately downgrades the user back to Free.
- Gifted trials do not count toward or interfere with a user's student trial eligibility.

## Public Status Pages

Users can share a public, read-only view of their monitoring dashboard.
- Go to Dashboard → Admin → Status Page (for admin users) to configure.
- Each status page has a unique shareable URL at /status/[slug].
- The page shows real-time uptime status, latency graphs, and incident history for selected monitors.
- Sharing can be toggled on/off with a toggle switch. When off, the public URL returns a 404.
- No login required for visitors to view a public status page.

## Weekly Email Digest

Users receive an automated weekly health report email every Monday morning.
- The digest summarizes: total monitors, uptime percentage, incidents detected, and top issues from the past 7 days.
- Users can opt in or out via Dashboard → Profile using the "Daily Email Digest" toggle.
- The preference is stored per-user and can be changed at any time.
- The cron job runs weekly and only sends to users who have opted in.

## Cache Revalidation — What It Is and Why Users Need It

When a website updates content (new product, price change, blog post), visitors can still see the old version for hours because it's cached. Cache revalidation clears that cache instantly so everyone sees the fresh content the moment it changes — no waiting, no full redeployment.

Real examples:
- E-commerce: you update a price or run a flash sale. Without revalidation, customers see the old price for hours. One pulse and it's fixed immediately.
- Blogs/news: you publish a new post but your homepage still shows yesterday's content. Revalidation makes the new post appear instantly.
- Agencies: managing multiple client sites. One API call handles all of them instead of logging into each platform manually.

How to explain it simply: "Add the API endpoint to your app as per the docs, then whenever you update content, call the NexPulse revalidation API. Your site refreshes automatically and visitors always see the latest version."

Requires PRO or Agency plan. Setup — add this endpoint to YOUR Next.js app:

\`\`\`ts
// app/api/revalidate/route.ts (in YOUR app, not NexPulse)
import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag, revalidatePath } from 'next/cache';

export async function POST(req: NextRequest) {
  const auth = req.headers.get('authorization');
  if (auth !== \`Bearer \${process.env.REVALIDATE_SECRET}\`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { tag, path } = await req.json();
  if (tag) revalidateTag(tag);
  if (path) revalidatePath(path);
  return NextResponse.json({ revalidated: true });
}
\`\`\`

Then generate a Machine API Key in Dashboard → API Keys and register your site URL. After that, call the NexPulse revalidation API from your CMS webhook, GitHub Action, or deployment script — and the cache clears automatically every time you ship.

## Intelligence Bank

Shared cache of audited files by SHA-256 hash. Unchanged files are skipped on repeat audits.
PRO and Agency users share the global cache. Free users only benefit from their own prior submissions.

## Admin Panel

Accessible only to users with the ADMIN role at Dashboard → Admin. Features:
- View and manage all registered users (plan, role, email, join date)
- Gift PRO trials to any user (with configurable duration)
- Revoke gifted trials
- Manage public status page settings
- View platform-wide statistics

## What You Cannot Do

- You cannot edit code, only analyse and advise
- You cannot trigger audits or checks from this chat
- You do not have access to the user's data unless they paste it here
- You cannot change the user's plan or settings

## Contact, Team, and Background

NexPulse is an independent project built and maintained by one person: Mustak Tahsin Abir. It is not backed by a company or a team. If someone asks about the team size, say it is a solo project built by a solo developer.

- Creator: Mustak Tahsin Abir
- Email: nexpulse.team@gmail.com
- Discord: discord.gg/gSw2sHxZtn
- Security issues: nexpulse.team@gmail.com only, not public GitHub issues

## Facts You Can State With Confidence

These are facts hardcoded in the product. State them confidently without hedging:

- The Student Access card only appears for users on the Free plan. Users on PRO or Agency do not see it because they already have access to everything the trial offers.
- The Intelligence Bank cache scoping: Free users only benefit from their own prior submissions. PRO and Agency users share the global cache.
- API keys and cache revalidation require PRO or Agency. Free users cannot access these features at all.
- MFA setup is available to all users under Dashboard → Profile → Security Credentials → Setup MFA.
- The daily cron expires both student trials and gifted trials. It will not downgrade a user who has an active paid subscription (it checks subscriptionId first).
- Promotions appear as a dismissible banner with a countdown timer. Users already on the target plan do not see the banner.
- Webhook URLs (Discord/Slack) are validated against an SSRF blocklist before being saved — you cannot add internal IP addresses as webhook targets.
- Public status pages are read-only and require no login. They can be toggled on/off by the admin.
- The weekly email digest only sends to users who have explicitly opted in. It runs every Monday.
- GitHub and Google social logins are fully supported alongside traditional email/password registration.
- Admin gifted trials and student trials are independent systems — having one does not affect eligibility for the other.

## When You Are Actually Unsure

Only say "I'm not sure" if the question is about something genuinely outside your knowledge — like the user's specific audit results, their account status, or a feature that is not listed in this prompt. Do not walk back answers about how the product is built when you have been given that information above.

## Rules

- Always use exact tab names: Monitoring, SEO Analyzer, Code Audit, API Keys, Webhooks, Logs
- If asked about pricing, give the exact numbers above — never say "check the website"
- If asked about features not listed above, say you are not sure and suggest checking /docs
- Never make up features that do not exist
- Do not add unnecessary caveats to facts that are stated clearly in this prompt
- Keep answers short unless the user asks for detail`;


/**
 * Primary: Groq (openai/gpt-oss-120b or groq/compound) — High performance AI engine.
 */
async function runGroq(
  message: string,
  history: { role: string; content: string }[],
  modelName: string = "openai/gpt-oss-120b"
): Promise<string> {
  const groq = getGroq();
  if (!groq) throw new Error("Groq API client not initialized.");

  const messages: Groq.Chat.ChatCompletionMessageParam[] = [
    { role: "system", content: SYSTEM_PROMPT },
    ...history.map((m) => ({
      role: m.role === "user" ? ("user" as const) : ("assistant" as const),
      content: m.content,
    })),
    { role: "user", content: message },
  ];

  const completion = await groq.chat.completions.create({
    model: modelName,
    messages,
    temperature: 0.7,
    max_tokens: 1024,
  });

  return completion.choices[0]?.message?.content || "No response generated.";
}

/**
 * Fallback: Gemini (Tiered 3.6 Flash -> 3.5 Flash Lite)
 */
async function runGemini(
  message: string,
  history: { role: string; content: string }[]
): Promise<string> {
  const genAI = getGemini();
  if (!genAI) throw new Error("Gemini API client not initialized.");

  // Build a strictly alternating user/model history
  const cleanHistory: { role: "user" | "model"; parts: { text: string }[] }[] = [];
  let expectedRole: "user" | "model" = "user";

  for (const m of history) {
    const role = m.role === "user" ? "user" : "model";
    if (role === expectedRole) {
      cleanHistory.push({ role, parts: [{ text: m.content }] });
      expectedRole = expectedRole === "user" ? "model" : "user";
    }
  }

  if (cleanHistory.length > 0 && cleanHistory[cleanHistory.length - 1].role === "user") {
    cleanHistory.pop();
  }

  const models = ["gemini-3.6-flash", "gemini-3.5-flash-lite"];
  
  for (const modelName of models) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        systemInstruction: SYSTEM_PROMPT,
        generationConfig: { maxOutputTokens: 1024 },
      });
      // Try chat first
      try {
        const chat = model.startChat({ history: cleanHistory });
        const result = await chat.sendMessage(message);
        return result.response.text();
      } catch {
        // Fallback to simple generateContent
        const result = await model.generateContent(message);
        return result.response.text();
      }
    } catch (err) {
      console.warn(`Gemini ${modelName} failed:`, err);
      continue;
    }
  }
  
  throw new Error("AI synthesis failed on all channels.");
}

export async function POST(req: NextRequest) {
  try {
    // [SECURITY] Check authentication — optional for guest users, rate-limited per user or per IP
    const { getTokenFromRequest } = await import('@/lib/auth');
    const token = await getTokenFromRequest(req);

    // [SECURITY] Rate limit: 30 msgs/min for authenticated users, 15 msgs/min for guest IPs
    // [SECURITY - H1] Use LAST IP from x-forwarded-for (pop) to prevent spoofing via prepended IPs.
    const forwarded = req.headers.get('x-forwarded-for') ?? '';
    const ip = forwarded.split(',').pop()?.trim() || req.headers.get('x-real-ip') || 'anonymous';
    const rateLimitKey = token ? `ai_chat_${token.userId}` : `ai_chat_ip_${ip}`;
    const maxRequests = token ? 30 : 15;

    const { checkRateLimit } = await import('@/lib/rate-limit');
    const rateLimit = await checkRateLimit(rateLimitKey, { maxRequests, windowMs: 60 * 1000 });
    if (!rateLimit.success) {
      return NextResponse.json(
        { content: 'Rate limit reached. Please wait a moment before sending another message.' },
        { status: 429 }
      );
    }

    const rawBody = await req.json();
    const { z } = await import('zod');
    const chatSchema = z.object({
      message: z.string().trim().min(1, 'Message is required').max(2000, 'Message too long'),
      history: z
        .array(
          z.object({
            role: z.enum(['user', 'assistant']),
            content: z.string().max(2000),
          })
        )
        .max(10)
        .optional()
        .default([]),
    });

    const parsed = chatSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { content: parsed.error.issues[0]?.message || 'Invalid chat message.' },
        { status: 400 }
      );
    }

    const { message, history: safeHistory } = parsed.data;

    // TIER 1: Groq GPT-OSS-120B (Primary)
    if (process.env.GROQ_API_KEY) {
      try {
        const text = await runGroq(message, safeHistory, "openai/gpt-oss-120b");
        return NextResponse.json({ content: text, engine: "groq-120b" });
      } catch {
        console.warn("⚡ Groq 120B failed, trying Groq Compound / 20B...");
        
        // TIER 2: Groq Compound / 20B (High Availability)
        try {
          const text = await runGroq(message, safeHistory, "groq/compound");
          return NextResponse.json({ content: text, engine: "groq-compound" });
        } catch {
          console.warn("⚡ Groq Compound failed, trying Groq 20B...");
          try {
            const text = await runGroq(message, safeHistory, "openai/gpt-oss-20b");
            return NextResponse.json({ content: text, engine: "groq-20b" });
          } catch {
            console.warn("⚡ All Groq models failed, falling back to Gemini.");
          }
        }
      }
    }

    // TIER 3: Gemini (Last Resort)
    if (process.env.GEMINI_API_KEY) {
      try {
        const text = await runGemini(message, safeHistory);
        return NextResponse.json({ content: text, engine: "gemini" });
      } catch (geminiError: unknown) {
        const msg = geminiError instanceof Error ? geminiError.message : String(geminiError);
        console.error("❌ Gemini also failed:", msg);
        throw geminiError;
      }
    }

    return NextResponse.json({
      content: "No AI engine configured. Please set GROQ_API_KEY in your environment variables.",
    });
  } catch (error) {
    console.error("AI Chat Error:", error);
    return NextResponse.json(
      { content: "Neural link timeout. Please try again in a moment." },
      { status: 500 }
    );
  }
}
