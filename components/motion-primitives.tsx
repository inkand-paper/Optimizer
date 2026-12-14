"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Check, Copy, Play } from "lucide-react";

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}

export function Reveal({ children, className, delayMs = 0 }: RevealProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -24px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: visible ? `${delayMs}ms` : "0ms" }}
      className={cn(
        "transition-[opacity,transform] duration-500 ease-out will-change-transform",
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3",
        className
      )}
    >
      {children}
    </div>
  );
}

interface SpotlightCardProps {
  children: React.ReactNode;
  className?: string;
}

export function SpotlightCard({ children, className }: SpotlightCardProps) {
  const cardRef = React.useRef<HTMLDivElement>(null);
  const [pos, setPos] = React.useState<{ x: number; y: number } | null>(null);
  const [canHover, setCanHover] = React.useState(false);

  React.useEffect(() => {
    setCanHover(window.matchMedia("(hover: hover) and (pointer: fine)").matches);
  }, []);

  return (
    <div
      ref={cardRef}
      onMouseMove={
        canHover
          ? (e) => {
              const rect = cardRef.current?.getBoundingClientRect();
              if (!rect) return;
              setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
            }
          : undefined
      }
      onMouseLeave={canHover ? () => setPos(null) : undefined}
      className={cn(
        "relative overflow-hidden rounded-card border border-border bg-card np-card-interactive",
        className
      )}
    >
      {canHover && pos && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px transition-opacity duration-300"
          style={{
            background: `radial-gradient(280px circle at ${pos.x}px ${pos.y}px, rgba(148, 163, 184, 0.11), transparent 70%)`,
          }}
        />
      )}
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

interface AnimatedNumberProps {
  value: number;
  decimals?: number;
  suffix?: string;
  prefix?: string;
}

export function AnimatedNumber({ value, decimals = 0, suffix = "", prefix = "" }: AnimatedNumberProps) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = React.useState(value);
  const hasAnimated = React.useRef(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el || hasAnimated.current) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplay(value);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting || hasAnimated.current) return;
        hasAnimated.current = true;
        observer.disconnect();

        const duration = 700;
        const start = performance.now();
        const step = (now: number) => {
          const t = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - t, 3);
          setDisplay(value * eased);
          if (t < 1) requestAnimationFrame(step);
          else setDisplay(value);
        };
        requestAnimationFrame(step);
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [value]);

  return (
    <span ref={ref}>
      {prefix}
      {display.toFixed(decimals)}
      {suffix}
    </span>
  );
}

const CONSOLE_TABS = [
  {
    id: "purge",
    label: "Edge Purge",
    endpoint: "POST /api/revalidate",
    command: `curl -X POST https://your-app.vercel.app/api/revalidate \\\n  -H "Authorization: Bearer opt_live_..." \\\n  -H "Content-Type: application/json" \\\n  -d '{"tag": "catalog"}'`,
    response: `{\n  "success": true,\n  "delivery": "webhook",\n  "revalidated": { "type": "tag", "value": "catalog" }\n}`,
    bars: [34, 48, 39, 52, 36, 44, 38, 41, 35, 38],
  },
  {
    id: "probe",
    label: "Uptime Probe",
    endpoint: "GET /api/monitors",
    command: `curl https://your-app.vercel.app/api/monitors \\\n  -H "Authorization: Bearer opt_live_..."`,
    response: `{\n  "monitors": [\n    { "name": "API Gateway", "status": "UP" }\n  ]\n}`,
    bars: [44, 42, 46, 41, 43, 40, 45, 42, 39, 42],
  },
  {
    id: "audit",
    label: "PR Guard",
    endpoint: "POST /api/code-review",
    command: `curl -X POST https://your-app.vercel.app/api/code-review \\\n  -H "Authorization: Bearer opt_live_..." \\\n  -d '{"repo": "acme/web", "pr": 142}'`,
    response: `{\n  "success": true,\n  "status": "completed",\n  "cached": true\n}`,
    bars: [72, 84, 88, 91, 90, 94, 93, 95, 96, 96],
  },
] as const;

export function HeroTelemetryConsole() {
  const [activeId, setActiveId] = React.useState<(typeof CONSOLE_TABS)[number]["id"]>("purge");
  const [copied, setCopied] = React.useState(false);
  const [pulseCount, setPulseCount] = React.useState(0);

  const tab = CONSOLE_TABS.find((t) => t.id === activeId) ?? CONSOLE_TABS[0];

  function handleCopy() {
    navigator.clipboard?.writeText(tab.command).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  return (
    <SpotlightCard className="shadow-sm">
      <div className="px-3.5 py-2.5 border-b border-border bg-muted/40 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          {CONSOLE_TABS.map((item) => {
            const active = item.id === activeId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveId(item.id)}
                className={cn(
                  "px-2.5 py-1 rounded-ui text-[11px] font-medium transition-all cursor-pointer",
                  active
                    ? "bg-card text-foreground border border-border shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 text-[11px] font-mono text-muted-foreground">
          <span className="relative flex h-2 w-2">
            <span className="np-ping-ring absolute inline-flex h-full w-full rounded-full bg-status-up opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-status-up" />
          </span>
          <span>200 OK</span>
        </div>
      </div>

      <div key={`${tab.id}-${pulseCount}`} className="np-slide-up p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-muted-foreground">
          <span>{tab.endpoint}</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPulseCount((c) => c + 1)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-border hover:bg-muted text-foreground transition-colors active:scale-95 cursor-pointer"
              title="Replay check"
            >
              <Play className="h-2.5 w-2.5" />
              <span>Run</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-border hover:bg-muted text-foreground transition-colors active:scale-95 cursor-pointer"
              title="Copy command"
            >
              {copied ? <Check className="h-2.5 w-2.5 text-status-up" /> : <Copy className="h-2.5 w-2.5" />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
          </div>
        </div>

        <pre className="text-[11px] sm:text-xs font-mono leading-relaxed text-foreground overflow-x-auto bg-muted/35 p-3 rounded-ui border border-border/70">
          {tab.command}
        </pre>

        <pre className="text-[11px] sm:text-xs font-mono leading-relaxed text-status-up overflow-x-auto bg-muted/20 p-3 rounded-ui border border-border/50">
          {tab.response}
        </pre>

      <div className="pt-1 flex items-center justify-between gap-3">
          <span className="text-[11px] font-mono text-muted-foreground">
            Recent samples
          </span>
          <div className="flex items-end gap-1 h-5" aria-hidden="true">
            {tab.bars.map((val, idx) => (
              <span
                key={idx}
                className="w-1.5 rounded-t bg-foreground/70 origin-bottom np-bar-wave"
                style={{
                  height: `${Math.max(25, Math.min(100, val))}%`,
                  animationDelay: `${idx * 110}ms`,
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </SpotlightCard>
  );
}

export function CoreMotionStage({ className }: { className?: string }) {
  const videoRef = React.useRef<HTMLVideoElement>(null);

  React.useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      video.pause();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting;
        if (visible) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return (
    <figure
      className={cn(
        "relative overflow-hidden rounded-card border border-border bg-[#0A0C0F] shadow-sm",
        className
      )}
    >
      <video
        ref={videoRef}
        autoPlay
        loop
        muted
        playsInline
        preload="metadata"
        poster="/motion/nexpulse-core-poster.webp"
        className="w-full aspect-video object-cover block [mask-image:radial-gradient(ellipse_at_center,black_72%,transparent_100%)]"
        aria-label="Illustration of NexPulse edge infrastructure core"
      >
        <source src="/motion/nexpulse-core.mp4" type="video/mp4" />
      </video>
      <figcaption className="px-3 py-1.5 border-t border-white/10 text-[11px] font-mono text-zinc-400 flex items-center justify-between">
        <span>Edge core</span>
        <span>Illustration</span>
      </figcaption>
    </figure>
  );
}
