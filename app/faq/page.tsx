"use client";

import * as React from "react";
import Link from "next/link";
import { Navbar } from "@/components/navbar";
import { Card } from "@/components/ui-elements";
import { HelpCircle, ChevronDown, MessageSquare, ArrowRight, Zap, Shield, Radio, Key } from "lucide-react";

const faqCategories = [
  {
    icon: Zap,
    label: "Core concepts",
    faqs: [
      {
        q: "What is NexPulse?",
        a: "NexPulse combines scheduled HTTP uptime monitoring, on-demand edge cache invalidation, incident runbooks, and static code audits in one dashboard.",
      },
      {
        q: "How does cache revalidation work?",
        a: "Send an authenticated POST request to /api/revalidate with a tag or path. NexPulse invalidates that cache entry immediately without requiring a full redeploy.",
      },
      {
        q: "Do I need to install an SDK?",
        a: "For uptime monitoring, no—any public HTTP or HTTPS URL works out of the box. For cache invalidation or automated audits from CI, use a Machine API Key in your HTTP requests or MCP client.",
      },
      {
        q: "Which frameworks are supported?",
        a: "The REST API and JSON-RPC 2.0 MCP endpoint work with any stack that can send HTTP requests, including Next.js, Node.js, Python, Go, Ruby, Swift, and Kotlin.",
      },
    ],
  },
  {
    icon: Key,
    label: "API Keys & Integration",
        faqs: [
      {
        q: "What is a Machine API Key?",
        a: "A Machine API Key (prefixed opt_...) is a server-to-server credential generated in Dashboard → API Keys for calling /api/revalidate, /api/analyze, and /api/mcp.",
      },
      {
        q: "Is my raw API key stored?",
        a: "No. Keys are hashed with SHA-256 before being saved. The plaintext key is shown once at creation—if it is lost, revoke it and generate a new one.",
      },
      {
        q: "What should I do if an API key leaks?",
        a: "Open Dashboard → API Keys and click Revoke next to the key. Access is cut off immediately.",
      },
      {
        q: "Can I create multiple API keys?",
        a: "Yes. You can create separate keys per environment or service within your plan limit.",
      },
    ],
  },
  {
    icon: Radio,
    label: "Monitoring & Alerts",
        faqs: [
      {
        q: "How often are monitors checked?",
        a: "Starter and Pro monitors run every 5 minutes, and Business monitors run every 1 minute. When a monitor transitions between UP and DOWN, email and configured webhook alerts fire immediately.",
      },
      {
        q: "How do I send alerts to Discord or Slack?",
        a: "Add your webhook URL under Dashboard → Webhooks and select the events you want to receive. Payloads are signed with HMAC SHA-256 via X-NJO-Signature.",
      },
      {
        q: "Can I monitor any public URL?",
        a: "Yes. Any public HTTP or HTTPS endpoint can be monitored. Private IP ranges and local metadata addresses are blocked automatically.",
      },
    ],
  },
  {
    icon: Shield,
    label: "Account & Security",
        faqs: [
      {
        q: "How do I reset my password?",
        a: "Use the Forgot password link on the sign-in page. We email a single-use reset link valid for 1 hour. Resetting your password also signs out existing sessions.",
      },
      {
        q: "Why do I need to verify my email?",
        a: "Email verification confirms ownership of your address before enabling dashboard access and alert notifications.",
      },
      {
        q: "What plans are available?",
        a: "NexPulse has Starter (free), Pro, and Business plans. Limits are enforced server-side for monitors, monthly code audits, API keys, and webhooks.",
      },
      {
        q: "How are accounts and endpoints protected?",
        a: "Sessions use HttpOnly cookies with token-version revocation, optional TOTP two-factor authentication, SHA-256 hashed API keys and reset tokens, and DNS-verified SSRF protection on all outbound probes.",
      },
    ],
  },
];

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = React.useState(false);

  return (
    <div
      style={{ borderBottom: "0.5px solid rgb(var(--border))" }}
      className="last:border-b-0"
    >
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-start justify-between gap-4 py-5 text-left group"
        aria-expanded={open}
      >
        <span className="text-[14px] font-medium leading-snug group-hover:text-foreground transition-colors">
          {q}
        </span>
        <ChevronDown
          className="h-4 w-4 shrink-0 text-muted-foreground mt-0.5 transition-transform duration-300"
          style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)" }}
        />
      </button>

      <div
        className="overflow-hidden transition-all duration-300 ease-in-out"
        style={{ maxHeight: open ? "500px" : "0px", opacity: open ? 1 : 0 }}
      >
        <div className="pb-5 pr-8">
          {a.split("\n\n").map((para, i) => (
            <p key={i} className="text-[13px] text-muted-foreground leading-relaxed mb-2 last:mb-0 whitespace-pre-line">
              {para}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function FaqPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />

      <main className="flex-1 max-w-4xl mx-auto px-4 py-16 md:py-24 w-full">

        {/* Header */}
        <div className="text-center mb-16">
          <p className="label-category mb-4 inline-flex items-center gap-2">
            <HelpCircle className="h-3.5 w-3.5 text-foreground" />
            Frequently Asked Questions
          </p>
          <h1 className="text-4xl md:text-6xl font-semibold tracking-tight leading-tight mb-4">
            Got questions?
            <br />
            <span style={{ color: "rgb(var(--foreground))" }}>We have answers.</span>
          </h1>
          <p className="text-[16px] text-muted-foreground max-w-xl mx-auto leading-relaxed">
            Everything you need to know about NexPulse, from setup to security.
            Can&apos;t find what you&apos;re looking for? Ask{" "}
            <span className="font-semibold text-foreground">Console Assistant</span> in the dashboard.
          </p>
        </div>

        {/* FAQ Categories */}
        <div className="space-y-6">
          {faqCategories.map((cat) => (
            <Card key={cat.label} className="overflow-hidden">
              {/* Category Header */}
              <div className="flex items-center gap-3 px-6 py-3.5 border-b border-border bg-muted/40">
                <div className="h-7 w-7 rounded-ui bg-muted border border-border flex items-center justify-center text-foreground shrink-0">
                  <cat.icon className="h-3.5 w-3.5" strokeWidth={1.5} />
                </div>
                <h2 className="text-xs font-semibold text-foreground">
                  {cat.label}
                </h2>
              </div>

              {/* FAQ Items */}
              <div className="px-6">
                {cat.faqs.map((faq) => (
                  <FaqItem key={faq.q} q={faq.q} a={faq.a} />
                ))}
              </div>
            </Card>
          ))}
        </div>

        {/* CTA */}
        <Card className="mt-12 p-10 md:p-14 text-center relative overflow-hidden">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-80 h-40 bg-primary text-primary-foreground/5 blur-[60px] pointer-events-none" />
          <div className="relative">
            <div
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-ui mb-5 text-[11px] font-semibold bg-muted border border-border text-foreground"
            >
              <MessageSquare className="h-3.5 w-3.5" /> Still have questions?
            </div>
            <h2 className="text-3xl md:text-4xl font-semibold tracking-tight mb-3">
              Ask Console Assistant
            </h2>
            <p className="text-muted-foreground text-[15px] mb-7 max-w-md mx-auto leading-relaxed">
              Our Console Assistant is available 24/7 inside your dashboard to answer operational questions and troubleshoot telemetry.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link href="/dashboard" className="np-btn-primary h-10 px-6 text-[13px] gap-2 inline-flex items-center">
                Open Dashboard <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/docs" className="np-btn-outline h-10 px-6 text-[13px] inline-flex items-center gap-2">
                Read the Docs
              </Link>
            </div>
          </div>
        </Card>
      </main>

      <footer className="py-8" style={{ borderTop: "0.5px solid rgb(var(--border))" }}>
        <div className="max-w-4xl mx-auto px-4 text-center">
          <p className="label-category">© 2026 NexPulse Universal Infrastructure</p>
        </div>
      </footer>
    </div>
  );
}
