import Link from "next/link";
import { Navbar } from "@/components/navbar";
import { Card } from "@/components/ui-elements";
import { BrandIcon } from "@/components/brand-icon";
import { PLAN_LIMITS } from "@/lib/plans";
import { LandingFeatureShowcase } from "@/components/landing-feature-showcase";
import { ArrowRight, Check, Mail } from "lucide-react";
import { cn } from "@/lib/utils";

const capabilities = [
  {
    name: "HTTP & REST Uptime Probes",
    detail: "Scheduled 1–5 minute endpoint checks with latency history, TLS/status verification, and webhook or email alerts on state changes.",
    href: "/dashboard?tab=monitoring",
  },
  {
    name: "Edge Cache Invalidation",
    detail: "Purge Next.js or CDN cache tags and routes on demand over HTTPS or via your MCP client without redeploying.",
    href: "/dashboard?tab=keys",
  },
  {
    name: "Incident Runbooks",
    detail: "Trace latency regressions to recent deployments and approve rollbacks with human-in-the-loop confirmation.",
    href: "/dashboard?tab=autopilot",
  },
  {
    name: "Pull Request Guard & Code Audits",
    detail: "Run static security and performance checks on GitHub PRs, ZIP archives, or pasted code with cached repeat lookups.",
    href: "/dashboard?tab=audits",
  },
  {
    name: "Public Status Pages",
    detail: "Publish selected monitors at /status/your-handle with 24-hour check history and uptime percentages.",
    href: "/dashboard/profile",
  },
  {
    name: "Cloud Resource Reclaimer & MCP",
    detail: "Track idle volumes or stale replicas and query your monitors directly from Cursor or Claude Desktop via JSON-RPC 2.0.",
    href: "/dashboard?tab=mcp",
  },
];

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col bg-background selection:bg-foreground selection:text-background">
      <Navbar />

      <main className="flex-1">
        {/* ── Hero (Asymmetric Engineering Layout) ── */}
        <section className="pt-16 pb-16 md:pt-24 md:pb-20 border-b border-border/50">
          <div className="max-w-6xl mx-auto px-4 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-[-0.025em] leading-[1.12] text-foreground">
                Uptime checks, cache invalidation, and code audits in one console.
              </h1>

              <p className="text-[15px] md:text-[17px] text-muted-foreground max-w-xl leading-relaxed">
                Monitor production endpoints, purge stale edge cache tags, and catch security regressions on pull requests before they ship.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link href="/register" className="np-btn-primary h-10 px-6 text-[13px] gap-2">
                  Create account <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href="/docs" className="np-btn-outline h-10 px-6 text-[13px]">
                  Read documentation
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-card border border-border bg-card overflow-hidden">
                <div className="px-4 py-2.5 border-b border-border bg-muted/40 flex items-center justify-between text-xs font-mono text-muted-foreground">
                  <span>POST /api/revalidate</span>
                  <span>JSON</span>
                </div>
                <pre className="p-4 text-xs font-mono leading-relaxed text-foreground overflow-x-auto">
{`curl -X POST https://app.nexpulse.dev/api/revalidate \\
  -H "Authorization: Bearer opt_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{"tag": "catalog"}'

# 200 OK
{
  "success": true,
  "revalidated": { "type": "tag", "value": "catalog" }
}`}
                </pre>
              </div>
            </div>
          </div>
        </section>

        {/* ── Capabilities Index ── */}
        <section className="py-16 md:py-20 max-w-6xl mx-auto px-4">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] mb-10">
            What is included
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 border-t border-l border-border">
            {capabilities.map((cap) => (
              <div
                key={cap.name}
                className="p-6 border-r border-b border-border bg-card/40 hover:bg-card transition-colors flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <h3 className="text-[15px] font-semibold text-foreground">{cap.name}</h3>
                  <p className="text-[13px] text-muted-foreground leading-relaxed">{cap.detail}</p>
                </div>
                <div>
                  <Link
                    href={cap.href}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground hover:underline"
                  >
                    Open in console <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Interactive Feature Preview ── */}
        <div className="border-t border-border/50">
          <LandingFeatureShowcase />
        </div>

        {/* ── Pricing ── */}
        <section className="py-20 border-t border-border/50" id="pricing">
          <div className="max-w-5xl mx-auto px-4">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-10">Pricing</h2>

            <div className="grid md:grid-cols-3 gap-5 items-start">
              {Object.entries(PLAN_LIMITS).map(([key, plan]) => {
                const isPro = key === "PRO";
                return (
                  <Card
                    key={key}
                    className={cn(
                      "p-6 flex flex-col gap-5 bg-card",
                      isPro ? "border-foreground/40" : "border-border"
                    )}
                  >
                    <div>
                      <p className="text-xs font-mono text-muted-foreground mb-2">{plan.name}</p>
                      <div className="flex items-baseline gap-1 mb-2.5">
                        <span className="text-3xl font-bold font-mono leading-none">{plan.price}</span>
                        <span className="text-xs text-muted-foreground">/mo</span>
                      </div>
                      <p className="text-[13px] text-muted-foreground leading-relaxed">{plan.description}</p>
                    </div>

                    <ul className="space-y-2 flex-1">
                      {plan.features.map((f: { active: boolean; text: string }, i: number) => (
                        <li key={i} className={cn("flex items-center gap-2 text-[13px]", !f.active && "opacity-35")}>
                          <Check className="h-3.5 w-3.5 shrink-0 text-status-up" />
                          <span className={f.active ? "text-foreground" : "text-muted-foreground"}>
                            {f.text}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <Link
                      href="/register"
                      className={cn(
                        "mt-auto text-center",
                        isPro ? "np-btn-primary w-full justify-center" : "np-btn-outline w-full justify-center"
                      )}
                    >
                      Get started
                    </Link>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── Bottom CTA ── */}
        <section className="py-16 max-w-5xl mx-auto px-4 border-t border-border/50">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-lg">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                Ready to add your first endpoint?
              </h2>
              <p className="text-sm text-muted-foreground">
                Sign up with GitHub, Google, or email and configure your first monitor or webhook in under two minutes.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <Link href="/register" className="np-btn-primary h-10 px-6 text-[13px] gap-2">
                Start free <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/login" className="np-btn-outline h-10 px-6 text-[13px]">
                Sign in
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* ── Footer ── */}
      <footer className="py-8 border-t border-border/50">
        <div className="max-w-6xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-5">
          <div className="flex items-center gap-2">
            <BrandIcon className="h-4 w-4 text-foreground" />
            <span className="font-semibold text-sm text-foreground">NexPulse</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-muted-foreground">
            <Link href="/docs" className="hover:text-foreground transition-colors">Docs</Link>
            <Link href="/faq" className="hover:text-foreground transition-colors">FAQ</Link>
            <a href="mailto:nexpulse.team@gmail.com" className="hover:text-foreground transition-colors flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5" /> Support
            </a>
            <Link href="/login" className="hover:text-foreground transition-colors">Sign in</Link>
            <Link href="/register" className="hover:text-foreground transition-colors">Sign up</Link>
          </div>

          <p className="text-xs text-muted-foreground font-mono">
            © {new Date().getFullYear()} NexPulse
          </p>
        </div>
      </footer>
    </div>
  );
}
