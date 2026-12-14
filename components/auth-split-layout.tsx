"use client";

import * as React from "react";
import Link from "next/link";
import { BrandIcon } from "./brand-icon";

export function AuthSplitLayout({
  children,
  headline = "Endpoint monitoring, cache invalidation, and code audits.",
}: {
  children: React.ReactNode;
  headline?: string;
}) {
  return (
    <div className="min-h-screen w-full flex bg-background text-foreground">
      {/* ─── LEFT PANEL ─── */}
      <div className="hidden lg:flex lg:w-1/2 bg-[#09090B] text-zinc-100 flex-col justify-between p-12 xl:p-16 border-r border-border/40 relative overflow-hidden select-none">
        <div className="absolute inset-0 np-grid-bg opacity-30 pointer-events-none" />

        <div className="relative z-10 flex items-center">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="h-8 w-8 rounded-ui border border-white/10 bg-white/5 flex items-center justify-center text-white transition-colors group-hover:border-white/20">
              <BrandIcon className="h-4 w-4" />
            </div>
            <span className="font-semibold tracking-tight text-[15px] text-white">NexPulse</span>
          </Link>
        </div>

        <div className="relative z-10 space-y-6 my-auto py-8 max-w-md">
          <h2 className="text-2xl xl:text-3xl font-semibold tracking-tight text-white leading-snug">
            {headline}
          </h2>

          <ul className="space-y-3 text-[13px] text-zinc-400 border-t border-white/10 pt-6">
            <li className="flex items-start gap-2.5">
              <span className="font-mono text-zinc-500">01</span>
              <span>HTTP/HTTPS uptime checks with latency history and status pages.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-mono text-zinc-500">02</span>
              <span>Tag and path cache invalidation via REST API or MCP.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-mono text-zinc-500">03</span>
              <span>Pull request and archive code audits with HMAC-signed webhooks.</span>
            </li>
          </ul>

          {/* Precision Edge-Probe Topology Motion Graphic */}
          <div className="pt-4">
            <div className="rounded-lg border border-white/10 bg-white/[0.02] p-4">
              <svg viewBox="0 0 360 64" className="w-full h-14 text-zinc-400" fill="none" aria-hidden="true">
                <line x1="56" y1="32" x2="152" y2="32" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.25" />
                <line x1="208" y1="32" x2="304" y2="32" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.25" />
                <line x1="56" y1="32" x2="152" y2="32" stroke="#22c55e" strokeWidth="1.5" className="np-packet-flow" />
                <line x1="208" y1="32" x2="304" y2="32" stroke="#22c55e" strokeWidth="1.5" className="np-packet-flow" />

                <rect x="12" y="16" width="44" height="32" rx="6" stroke="currentColor" strokeOpacity="0.35" fill="rgba(255,255,255,0.03)" />
                <text x="34" y="35" textAnchor="middle" fill="#e4e4e7" fontSize="9" fontFamily="monospace">Edge</text>

                <rect x="152" y="16" width="56" height="32" rx="6" stroke="#22c55e" strokeOpacity="0.55" fill="rgba(34,197,94,0.06)" />
                <text x="180" y="35" textAnchor="middle" fill="#ffffff" fontSize="9" fontFamily="monospace">Guard</text>

                <rect x="304" y="16" width="44" height="32" rx="6" stroke="currentColor" strokeOpacity="0.35" fill="rgba(255,255,255,0.03)" />
                <text x="326" y="35" textAnchor="middle" fill="#e4e4e7" fontSize="9" fontFamily="monospace">Origin</text>
              </svg>
            </div>
          </div>
        </div>

        <div className="relative z-10 pt-6 border-t border-white/10 flex items-center justify-between text-[11px] text-zinc-500 font-mono">
          <span>NexPulse Console</span>
          <span>HTTPS · TOTP 2FA</span>
        </div>
      </div>

      {/* ─── RIGHT PANEL ─── */}
      <div className="w-full lg:w-1/2 flex flex-col justify-between p-6 sm:p-10 lg:p-16 min-h-screen">
        <div className="flex lg:hidden items-center justify-between mb-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="h-7 w-7 rounded-ui border border-border bg-muted/60 flex items-center justify-center text-foreground">
              <BrandIcon className="h-3.5 w-3.5" />
            </div>
            <span className="font-semibold tracking-tight text-sm">NexPulse</span>
          </Link>
        </div>

        <div className="my-auto w-full max-w-[380px] mx-auto">
          {children}
        </div>

        <div className="pt-8 text-center text-[12px] text-muted-foreground">
          Protected with HttpOnly sessions and two-factor authentication.
        </div>
      </div>
    </div>
  );
}
