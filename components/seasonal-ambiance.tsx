"use client";

import * as React from "react";
import type { AmbientEffect, SeasonContext } from "@/lib/season";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  rotation: number;
  vr: number;
  tilt: number;
  vtilt: number;
  tone: string;
  kind?: "crescent" | "star";
}

interface Splash {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  tone: string;
}

const EFFECT_PALETTES: Record<AmbientEffect, string[]> = {
  snow: ["226, 232, 240", "255, 255, 255", "186, 200, 220"],
  rain: ["148, 163, 184", "100, 116, 139"],
  "crescent-stars": ["234, 179, 8", "248, 250, 252", "217, 119, 6"],
  confetti: ["234, 179, 8", "148, 163, 184", "56, 189, 248"],
  embers: ["249, 115, 22", "217, 119, 6", "161, 98, 7"],
  petals: ["244, 180, 196", "226, 232, 240"],
  leaves: ["217, 119, 6", "180, 83, 9", "161, 98, 7"],
  none: [],
};

const AMBIENT_OPTIONS: { id: AmbientEffect | "auto"; label: string }[] = [
  { id: "auto", label: "Auto (Date & Weather)" },
  { id: "snow", label: "Winter Snow" },
  { id: "rain", label: "Rain" },
  { id: "crescent-stars", label: "Eid" },
  { id: "confetti", label: "New Year" },
  { id: "petals", label: "Spring" },
  { id: "leaves", label: "Autumn" },
  { id: "embers", label: "Halloween" },
];

function drawSnowflake(ctx: CanvasRenderingContext2D, radius: number, tone: string, alpha: number) {
  ctx.strokeStyle = `rgba(${tone}, ${alpha})`;
  ctx.lineWidth = Math.max(0.85, radius * 0.14);
  ctx.lineCap = "round";

  for (let arm = 0; arm < 6; arm++) {
    ctx.save();
    ctx.rotate((arm * Math.PI) / 3);

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -radius);
    ctx.stroke();

    const b1 = radius * 0.48;
    const b1Len = radius * 0.34;
    ctx.beginPath();
    ctx.moveTo(0, -b1);
    ctx.lineTo(-b1Len * 0.7, -b1 - b1Len * 0.7);
    ctx.moveTo(0, -b1);
    ctx.lineTo(b1Len * 0.7, -b1 - b1Len * 0.7);
    ctx.stroke();

    const b2 = radius * 0.76;
    const b2Len = radius * 0.24;
    ctx.beginPath();
    ctx.moveTo(0, -b2);
    ctx.lineTo(-b2Len * 0.7, -b2 - b2Len * 0.7);
    ctx.moveTo(0, -b2);
    ctx.lineTo(b2Len * 0.7, -b2 - b2Len * 0.7);
    ctx.stroke();

    ctx.restore();
  }
}

function drawCrescent(ctx: CanvasRenderingContext2D, r: number, tone: string, alpha: number) {
  ctx.fillStyle = `rgba(${tone}, ${alpha})`;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.arc(r * 0.42, -r * 0.18, r * 0.82, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";
}

function drawPetal(ctx: CanvasRenderingContext2D, size: number, tone: string, alpha: number) {
  ctx.fillStyle = `rgba(${tone}, ${alpha})`;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.bezierCurveTo(size * 0.75, -size * 0.4, size * 0.65, size * 0.55, 0, size);
  ctx.bezierCurveTo(-size * 0.65, size * 0.55, -size * 0.75, -size * 0.4, 0, -size);
  ctx.fill();
}

function drawLeaf(ctx: CanvasRenderingContext2D, size: number, tone: string, alpha: number) {
  ctx.fillStyle = `rgba(${tone}, ${alpha})`;
  ctx.beginPath();
  ctx.moveTo(0, -size * 1.15);
  ctx.quadraticCurveTo(size * 0.85, -size * 0.2, 0, size * 1.15);
  ctx.quadraticCurveTo(-size * 0.85, -size * 0.2, 0, -size * 1.15);
  ctx.fill();

  ctx.strokeStyle = `rgba(${tone}, ${Math.min(1, alpha + 0.18)})`;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.9);
  ctx.lineTo(0, size * 0.9);
  ctx.stroke();
}

function drawSnowman(ctx: CanvasRenderingContext2D, x: number, groundY: number, glideOffset: number, isDark: boolean) {
  ctx.save();
  ctx.translate(x, groundY + glideOffset);

  const bodyFill = isDark ? "rgba(241, 245, 249, 0.92)" : "rgba(255, 255, 255, 0.95)";
  const stroke = isDark ? "rgba(148, 163, 184, 0.65)" : "rgba(71, 85, 105, 0.55)";
  const hatFill = isDark ? "rgba(15, 23, 42, 0.95)" : "rgba(30, 41, 59, 0.95)";

  ctx.fillStyle = isDark ? "rgba(100, 116, 139, 0.9)" : "rgba(51, 65, 85, 0.9)";
  ctx.beginPath();
  ctx.moveTo(10, -2);
  ctx.lineTo(26, -2);
  ctx.lineTo(22, -13);
  ctx.lineTo(12, -10);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = bodyFill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(0, -10, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, -24, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, -35.5, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = hatFill;
  ctx.fillRect(-7, -41.5, 14, 2);
  ctx.fillRect(-4.5, -48.5, 9, 7);

  ctx.fillStyle = hatFill;
  ctx.beginPath();
  ctx.arc(2.2, -36.5, 0.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(249, 115, 22, 0.95)";
  ctx.beginPath();
  ctx.moveTo(4.5, -35.2);
  ctx.lineTo(10.5, -34.2);
  ctx.lineTo(4.5, -33.4);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = isDark ? "rgba(203, 213, 225, 0.75)" : "rgba(71, 85, 105, 0.75)";
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(4, -24);
  ctx.lineTo(14, -12);
  ctx.stroke();

  ctx.restore();
}

export function SeasonalAmbiance() {
  const [autoSeason, setAutoSeason] = React.useState<SeasonContext | null>(null);
  const [overrideEffect, setOverrideEffect] = React.useState<AmbientEffect | null>(null);
  const [muted, setMuted] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    try {
      if (localStorage.getItem("nexpulse_ambient_muted") === "1") {
        setMuted(true);
      }
      const saved = localStorage.getItem("nexpulse_ambient_override") as AmbientEffect | null;
      if (saved && saved in EFFECT_PALETTES && saved !== "none") {
        setOverrideEffect(saved);
      }
    } catch {}

    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const previewEffect = params.get("ambient") as AmbientEffect | null;
    if (previewEffect && previewEffect in EFFECT_PALETTES && previewEffect !== "none") {
      setOverrideEffect(previewEffect);
    }

    let cancelled = false;
    fetch("/api/environment/season")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: SeasonContext | null) => {
        if (!cancelled && data) {
          setAutoSeason(data);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  const activeEffect: AmbientEffect = overrideEffect || autoSeason?.effect || "none";
  const activeLabel = overrideEffect
    ? AMBIENT_OPTIONS.find((o) => o.id === overrideEffect)?.label || overrideEffect
    : autoSeason?.label || null;

  React.useEffect(() => {
    if (activeEffect === "none" || muted) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const palette = EFFECT_PALETTES[activeEffect];
    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const isSnow = activeEffect === "snow";
    const isMobile = width < 640;
    const baseCount = activeEffect === "rain" ? 44 : activeEffect === "crescent-stars" ? 26 : isSnow ? 42 : 30;
    const count = isMobile ? Math.ceil(baseCount * 0.55) : baseCount;
    const bucketWidth = 6;
    let snowBank: number[] = isSnow ? new Array(Math.ceil(width / bucketWidth) + 2).fill(0) : [];
    const splashes: Splash[] = [];
    let lastClearedAt = performance.now();
    let lastFrameAt = performance.now();
    const SNOWMAN_INTERVAL_MS = 75_000;
    const snowman = { active: false, x: -45, speedPxPerSec: 42, phase: 0 };

    const makeParticle = (randomY: boolean): Particle => {
      const tone = palette[Math.floor(Math.random() * palette.length)] || "203, 213, 225";
      if (activeEffect === "rain") {
        return {
          x: Math.random() * width,
          y: randomY ? Math.random() * height : -20,
          vx: -1.1,
          vy: 8.5 + Math.random() * 4.5,
          size: 10 + Math.random() * 10,
          alpha: 0.14 + Math.random() * 0.14,
          rotation: 0,
          vr: 0,
          tilt: 0,
          vtilt: 0,
          tone,
        };
      }
      if (activeEffect === "embers") {
        return {
          x: Math.random() * width,
          y: randomY ? Math.random() * height : height + 10,
          vx: (Math.random() - 0.5) * 0.55,
          vy: -(0.55 + Math.random() * 1.05),
          size: 1.8 + Math.random() * 2.4,
          alpha: 0.2 + Math.random() * 0.24,
          rotation: 0,
          vr: 0,
          tilt: 0,
          vtilt: 0,
          tone,
        };
      }
      if (activeEffect === "crescent-stars") {
        const isCrescent = Math.random() < 0.22;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.15,
          vy: -0.12 - Math.random() * 0.2,
          size: isCrescent ? 6 + Math.random() * 4 : 2.2 + Math.random() * 2.6,
          alpha: 0.22 + Math.random() * 0.28,
          rotation: Math.random() * Math.PI * 2,
          vr: 0.008,
          tilt: 0,
          vtilt: 0,
          tone,
          kind: isCrescent ? "crescent" : "star",
        };
      }
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -12,
        vx: (Math.random() - 0.5) * 0.65,
        vy: isSnow ? 0.55 + Math.random() * 0.95 : 0.75 + Math.random() * 1.05,
        size: isSnow ? 4.5 + Math.random() * 4.5 : activeEffect === "confetti" ? 4.5 + Math.random() * 3.5 : 4 + Math.random() * 4,
        alpha: isSnow ? 0.28 + Math.random() * 0.24 : 0.22 + Math.random() * 0.24,
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.028,
        tilt: Math.random() * Math.PI * 2,
        vtilt: 0.04 + Math.random() * 0.05,
        tone,
      };
    };

    const particles: Particle[] = Array.from({ length: count }, () => makeParticle(true));
    let rafId = 0;

    const tick = () => {
      const now = performance.now();
      const dt = Math.min((now - lastFrameAt) / 1000, 0.05);
      lastFrameAt = now;
      const isDark = document.documentElement.classList.contains("dark");
      ctx.clearRect(0, 0, width, height);

      if (isSnow) {
        const neededBuckets = Math.ceil(width / bucketWidth) + 2;
        if (snowBank.length !== neededBuckets) {
          snowBank = new Array(neededBuckets).fill(0);
        }
        if (!snowman.active && now - lastClearedAt >= SNOWMAN_INTERVAL_MS) {
          snowman.active = true;
          snowman.x = -45;
          snowman.phase = 0;
        }
      }

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vr;
        p.tilt += p.vtilt;

        if (activeEffect === "embers" && p.y < -15) {
          particles[i] = makeParticle(false);
          continue;
        } else if (activeEffect === "crescent-stars" && p.y < -15) {
          p.y = height + 10;
          p.x = Math.random() * width;
        } else if (activeEffect === "rain" && p.y > height - 4) {
          if (splashes.length < 18) {
            splashes.push({ x: p.x, y: height - 3, radius: 1.5, alpha: 0.32, tone: p.tone });
          }
          particles[i] = makeParticle(false);
          continue;
        } else if (isSnow) {
          const bIdx = Math.max(0, Math.min(snowBank.length - 1, Math.floor(p.x / bucketWidth)));
          const groundLimit = height - 2 - (snowBank[bIdx] || 0);
          if (p.y >= groundLimit) {
            snowBank[bIdx] = Math.min(20, (snowBank[bIdx] || 0) + 0.85);
            if (bIdx > 0) snowBank[bIdx - 1] = Math.min(20, (snowBank[bIdx - 1] || 0) + 0.35);
            if (bIdx + 1 < snowBank.length) snowBank[bIdx + 1] = Math.min(20, (snowBank[bIdx + 1] || 0) + 0.35);
            particles[i] = makeParticle(false);
            continue;
          }
        } else if (activeEffect !== "embers" && activeEffect !== "crescent-stars" && p.y > height + 20) {
          particles[i] = makeParticle(false);
          continue;
        }

        if (p.x < -20) p.x = width + 15;
        if (p.x > width + 20) p.x = -15;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);

        if (activeEffect === "rain") {
          ctx.strokeStyle = `rgba(${p.tone}, ${p.alpha})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(p.vx * 1.4, p.size);
          ctx.stroke();
        } else if (activeEffect === "snow") {
          const snowTone = isDark ? p.tone : "100, 116, 139";
          drawSnowflake(ctx, p.size, snowTone, p.alpha);
        } else if (activeEffect === "embers") {
          ctx.fillStyle = `rgba(${p.tone}, ${p.alpha})`;
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (activeEffect === "crescent-stars") {
          const twinkle = p.alpha * (0.65 + 0.35 * Math.sin(p.rotation * 3));
          if (p.kind === "crescent") {
            drawCrescent(ctx, p.size, p.tone, twinkle);
          } else {
            ctx.fillStyle = `rgba(${p.tone}, ${twinkle})`;
            ctx.beginPath();
            ctx.moveTo(0, -p.size);
            ctx.lineTo(p.size * 0.35, -p.size * 0.35);
            ctx.lineTo(p.size, 0);
            ctx.lineTo(p.size * 0.35, p.size * 0.35);
            ctx.lineTo(0, p.size);
            ctx.lineTo(-p.size * 0.35, p.size * 0.35);
            ctx.lineTo(-p.size, 0);
            ctx.lineTo(-p.size * 0.35, -p.size * 0.35);
            ctx.closePath();
            ctx.fill();
          }
        } else if (activeEffect === "petals") {
          drawPetal(ctx, p.size, p.tone, p.alpha);
        } else if (activeEffect === "leaves") {
          drawLeaf(ctx, p.size, p.tone, p.alpha);
        } else {
          // confetti 3D tumbling ribbon
          const ribbonW = Math.max(1.2, Math.abs(Math.cos(p.tilt)) * p.size);
          ctx.fillStyle = `rgba(${p.tone}, ${p.alpha})`;
          ctx.fillRect(-ribbonW / 2, -p.size / 3, ribbonW, p.size * 0.55);
        }

        ctx.restore();
      }

      // Rain splash ripples
      for (let s = splashes.length - 1; s >= 0; s--) {
        const sp = splashes[s];
        sp.radius += 0.45;
        sp.alpha -= 0.018;
        if (sp.alpha <= 0) {
          splashes.splice(s, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(${sp.tone}, ${sp.alpha})`;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.ellipse(sp.x, sp.y, sp.radius * 1.6, sp.radius * 0.55, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Snow drift + snowman highway sweeper
      if (isSnow && snowBank.length > 1) {
        ctx.fillStyle = isDark ? "rgba(226, 232, 240, 0.28)" : "rgba(203, 213, 225, 0.55)";
        ctx.beginPath();
        ctx.moveTo(0, height);
        for (let b = 0; b < snowBank.length; b++) {
          ctx.lineTo(b * bucketWidth, height - snowBank[b]);
        }
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fill();

        if (snowman.active) {
          snowman.x += snowman.speedPxPerSec * dt;
          snowman.phase += dt * 3.2;
          const glideOffset = Math.sin(snowman.phase) * 0.4;

          const plowEdgeX = snowman.x + 24;
          const plowBucket = Math.floor(plowEdgeX / bucketWidth);
          for (let b = Math.max(0, plowBucket - 12); b <= Math.min(snowBank.length - 1, plowBucket); b++) {
            snowBank[b] = 0;
          }

          drawSnowman(ctx, snowman.x, height, glideOffset, isDark);

          if (snowman.x > width + 55) {
            snowman.active = false;
            lastClearedAt = now;
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(rafId);
      } else {
        lastFrameAt = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [activeEffect, muted]);

  if (activeEffect === "none" && !overrideEffect) return null;

  return (
    <>
      {!muted && activeEffect !== "none" && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none z-10"
        />
      )}
      {activeLabel && (
        <div className="fixed bottom-4 left-4 z-30 hidden sm:block">
          {menuOpen && (
            <div className="mb-2 w-44 rounded-lg border border-border bg-card/95 backdrop-blur-sm shadow-lg p-1.5 space-y-0.5 np-modal-in">
              {AMBIENT_OPTIONS.map((opt) => {
                const selected =
                  opt.id === "auto" ? overrideEffect === null && !muted : overrideEffect === opt.id && !muted;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      if (opt.id === "auto") {
                        setOverrideEffect(null);
                        setMuted(false);
                        try {
                          localStorage.removeItem("nexpulse_ambient_override");
                          localStorage.setItem("nexpulse_ambient_muted", "0");
                        } catch {}
                      } else {
                        setOverrideEffect(opt.id as AmbientEffect);
                        setMuted(false);
                        try {
                          localStorage.setItem("nexpulse_ambient_override", opt.id);
                          localStorage.setItem("nexpulse_ambient_muted", "0");
                        } catch {}
                      }
                      setMenuOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded text-[11px] font-mono transition-colors cursor-pointer ${
                      selected ? "bg-muted text-foreground font-medium" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setMuted(true);
                  setMenuOpen(false);
                  try {
                    localStorage.setItem("nexpulse_ambient_muted", "1");
                  } catch {}
                }}
                className="w-full text-left px-2.5 py-1.5 rounded text-[11px] font-mono text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors cursor-pointer border-t border-border mt-1 pt-1.5"
              >
                Pause effects
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            title="Switch or pause seasonal ambiance"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-ui border border-border bg-card/85 backdrop-blur-sm text-[11px] font-mono text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <span>{activeLabel}</span>
            <span className="text-muted-foreground/60">{muted ? "· off" : "· on"}</span>
          </button>
        </div>
      )}
    </>
  );
}
