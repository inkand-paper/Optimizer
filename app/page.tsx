import Link from "next/link";
import { Navbar } from "@/components/navbar";
import { BrandIcon } from "@/components/brand-icon";
import { PLAN_LIMITS } from "@/lib/plans";
import { LandingFeatureShowcase } from "@/components/landing-feature-showcase";
import {
  CoreMotionStage,
  HeroTelemetryConsole,
  Reveal,
  SpotlightCard,
} from "@/components/motion-primitives";
import { SeasonalAmbiance } from "@/components/seasonal-ambiance";
import { ArrowRight, Check, Mail } from "lucide-react";
import { cn } from "@/lib/utils";

const capabilities = [
  {
    name: "HTTP & REST Uptime Probes",
    detail: "Scheduled 1–5 minute endpoint checks with latency history, TLS/status verification, and webhook or email alerts on state changes.",
    href: "/dashboard?tab=monitoring",
    span: "lg:col-span-7",
    tag: "Live telemetry",
    visual: "bars",
  },
  {
    name: "Edge Cache Invalidation",
    detail: "Purge Next.js or CDN cache tags and routes on demand over HTTPS or via your MCP client without redeploying.",
    href: "/dashboard?tab=keys",
    span: "lg:col-span-5",
    tag: "POST /api/revalidate",
    visual: "shimmer",
  },
  {
    name: "Incident Runbooks (Preview)",
    detail: "Preview workspace for triaging sample latency incidents and recording resolution notes in your activity log.",
    href: "/dashboard?tab=autopilot",
    span: "lg:col-span-4",
    tag: "Preview · sample data",
    visual: "pulse",
  },
  {
    name: "Pull Request Guard & Code Audits",
    detail: "Run static security and performance checks on GitHub PRs, ZIP archives, or pasted code with cached repeat lookups.",
    href: "/dashboard?tab=audits",
    span: "lg:col-span-4",
    tag: "Static + AI diff",
    visual: "badge",
  },
  {
    name: "Public Status Pages",
    detail: "Publish selected monitors at /status/your-handle with 24-hour check history and uptime percentages.",
    href: "/dashboard/profile",
    span: "lg:col-span-4",
    tag: "/status/:slug",
    visual: "uptime",
  },
  {
    name: "Cloud Resource Reclaimer (Preview) & MCP",
    detail: "Preview sample resource cleanup lists and query your real monitors from Cursor or Claude Desktop via JSON-RPC 2.0.",
    href: "/dashboard?tab=mcp",
    span: "lg:col-span-12",
    tag: "JSON-RPC 2.0",
    visual: "none",
  },
] as const;

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col bg-background selection:bg-foreground selection:text-background">
      <Navbar />

      <main className="flex-1">
        {/* ── Hero (Asymmetric Engineering Layout) ── */}
        <section className="relative overflow-hidden pt-14 pb-16 md:pt-24 md:pb-20 border-b border-border/50 np-grid-bg">
          <SeasonalAmbiance />
          <div className="relative z-10 max-w-6xl mx-auto px-4 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <Reveal className="lg:col-span-7 min-w-0 space-y-6">
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-[-0.025em] leading-[1.1] text-foreground">
                Uptime checks, cache invalidation, and code audits in one console.
              </h1>

              <p className="text-[15px] md:text-[17px] text-muted-foreground max-w-xl leading-relaxed">
                Monitor production endpoints, purge stale edge cache tags, and catch security regressions on pull requests before they ship.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/register"
                  className="np-btn-primary h-11 px-6 text-[13px] gap-2 active:scale-[0.98] transition-transform"
                >
                  Create account <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/docs"
                  className="np-btn-outline h-11 px-6 text-[13px] active:scale-[0.98] transition-transform"
                >
                  Read documentation
                </Link>
              </div>

              <div className="pt-4 grid grid-cols-3 gap-4 max-w-lg border-t border-border/60">
                <div>
                  <p className="text-sm sm:text-base font-semibold font-mono text-foreground">
                    1–5 min
                  </p>
                  <p className="text-[11px] text-muted-foreground">Probe intervals</p>
                </div>
                <div>
                  <p className="text-sm sm:text-base font-semibold font-mono text-foreground">
                    HTTPS + HMAC
                  </p>
                  <p className="text-[11px] text-muted-foreground">Signed webhooks</p>
                </div>
                <div>
                  <p className="text-sm sm:text-base font-semibold font-mono text-foreground">
                    JSON-RPC 2.0
                  </p>
                  <p className="text-[11px] text-muted-foreground">MCP server</p>
                </div>
              </div>
            </Reveal>

            <Reveal delayMs={90} className="lg:col-span-5 min-w-0 space-y-4">
              <CoreMotionStage />
              <HeroTelemetryConsole />
            </Reveal>
          </div>
        </section>

        {/* ── Capabilities Bento Grid ── */}
        <section className="py-16 md:py-20 max-w-6xl mx-auto px-4">
          <Reveal>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] mb-8">
              What is included
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {capabilities.map((cap, idx) => (
              <Reveal key={cap.name} delayMs={idx * 45} className={cap.span}>
                <SpotlightCard className="p-6 h-full flex flex-col justify-between gap-5">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[11px] font-mono text-muted-foreground px-2 py-0.5 rounded bg-muted/60 border border-border/70">
                        {cap.tag}
                      </span>
                      {cap.visual === "pulse" && (
                        <span className="relative flex h-2 w-2" aria-hidden="true">
                          <span className="np-ping-ring absolute inline-flex h-full w-full rounded-full bg-status-up opacity-75" />
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-status-up" />
                        </span>
                      )}
                      {cap.visual === "badge" && (
                        <span className="text-[11px] font-mono text-muted-foreground">SSRF-guarded</span>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <h3 className="text-[15px] font-semibold text-foreground">{cap.name}</h3>
                      <p className="text-[13px] text-muted-foreground leading-relaxed">{cap.detail}</p>
                    </div>

                    {cap.visual === "bars" && (
                      <div className="pt-2 flex items-end gap-1.5 h-7" aria-hidden="true">
                        {[55, 72, 64, 80, 70, 92, 66, 78, 84, 74, 88, 95].map((h, bIdx) => (
                          <span
                            key={bIdx}
                            className="flex-1 rounded-t bg-foreground/20 origin-bottom np-bar-wave"
                            style={{
                              height: `${h}%`,
                              animationDelay: `${bIdx * 90}ms`,
                            }}
                          />
                        ))}
                      </div>
                    )}

                    {cap.visual === "shimmer" && (
                      <div className="relative h-2 w-full rounded-full bg-muted overflow-hidden np-shimmer-line" aria-hidden="true" />
                    )}

                    {cap.visual === "uptime" && (
                      <div className="pt-1 flex items-center gap-1" aria-hidden="true">
                        {Array.from({ length: 18 }).map((_, uIdx) => (
                          <span
                            key={uIdx}
                            className={cn(
                              "h-3.5 flex-1 rounded-[2px]",
                              uIdx === 13 ? "bg-status-warn/80" : "bg-status-up/75"
                            )}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <Link
                      href={cap.href}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground hover:underline"
                    >
                      Open in console <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </SpotlightCard>
              </Reveal>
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
            <Reveal>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-10">Pricing</h2>
            </Reveal>

            <div className="grid md:grid-cols-3 gap-5 items-stretch">
              {Object.entries(PLAN_LIMITS).map(([key, plan], idx) => {
                const isPro = key === "PRO";
                return (
                  <Reveal key={key} delayMs={idx * 70} className="h-full">
                    <SpotlightCard
                      className={cn(
                        "p-6 h-full flex flex-col gap-5 bg-card",
                        isPro ? "border-foreground/45" : "border-border"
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
                          "mt-auto text-center h-11 active:scale-[0.98] transition-transform",
                          isPro ? "np-btn-primary w-full justify-center" : "np-btn-outline w-full justify-center"
                        )}
                      >
                        Get started
                      </Link>
                    </SpotlightCard>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── Bottom CTA ── */}
        <section className="py-16 max-w-5xl mx-auto px-4 border-t border-border/50">
          <Reveal className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-lg">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                Ready to add your first endpoint?
              </h2>
              <p className="text-sm text-muted-foreground">
                Sign up with GitHub, Google, or email and configure your first monitor or webhook in under two minutes.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <Link href="/register" className="np-btn-primary h-11 px-6 text-[13px] gap-2 active:scale-[0.98] transition-transform">
                Start free <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/login" className="np-btn-outline h-11 px-6 text-[13px] active:scale-[0.98] transition-transform">
                Sign in
              </Link>
            </div>
          </Reveal>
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
