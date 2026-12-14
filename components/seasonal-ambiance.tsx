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
}

export function SeasonalAmbiance() {
  const [autoSeason, setAutoSeason] = React.useState<SeasonContext | null>(null);
  const [overrideEffect, setOverrideEffect] = React.useState<AmbientEffect | null>(null);
  const [muted, setMuted] = React.useState(false);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  const syncPreferences = React.useCallback(() => {
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    try {
      const storedMuted = localStorage.getItem("nexpulse_ambient_muted");
      if (storedMuted === "1" || (storedMuted === null && reducedMotion)) {
        setMuted(true);
      } else {
        setMuted(false);
      }
      const saved = localStorage.getItem("nexpulse_ambient_override") as AmbientEffect | null;
      if (saved && saved in EFFECT_PALETTES && saved !== "none") {
        setOverrideEffect(saved);
      } else {
        setOverrideEffect(null);
      }
    } catch {
      if (reducedMotion) setMuted(true);
    }
  }, []);

  React.useEffect(() => {
    syncPreferences();
    window.addEventListener("nexpulse-ambient-change", syncPreferences);

    const params = new URLSearchParams(window.location.search);
    const previewEffect = params.get("ambient") as AmbientEffect | null;
    if (previewEffect && previewEffect in EFFECT_PALETTES && previewEffect !== "none") {
      setOverrideEffect(previewEffect);
      setMuted(false);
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
      window.removeEventListener("nexpulse-ambient-change", syncPreferences);
    };
  }, [syncPreferences]);

  const activeEffect: AmbientEffect = overrideEffect || autoSeason?.effect || "none";

  React.useEffect(() => {
    if (activeEffect === "none" || muted) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    if (!canvas || !parent) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const palette = EFFECT_PALETTES[activeEffect];
    let width = parent.clientWidth || window.innerWidth;
    let height = parent.clientHeight || 400;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = parent.clientWidth || window.innerWidth;
      height = parent.clientHeight || 400;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(parent);

    const isMobile = width < 640;
    const baseCount = activeEffect === "rain" ? 32 : activeEffect === "crescent-stars" ? 20 : 26;
    const count = isMobile ? Math.ceil(baseCount * 0.55) : baseCount;
    const splashes: Splash[] = [];

    const makeParticle = (randomY: boolean): Particle => {
      const tone = palette[Math.floor(Math.random() * palette.length)] || "203, 213, 225";
      if (activeEffect === "rain") {
        return {
          x: Math.random() * width,
          y: randomY ? Math.random() * height : -20,
          vx: -1.1,
          vy: 8.5 + Math.random() * 4.5,
          size: 10 + Math.random() * 10,
          alpha: 0.12 + Math.random() * 0.12,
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
          vx: (Math.random() - 0.5) * 0.5,
          vy: -(0.5 + Math.random() * 0.9),
          size: 1.6 + Math.random() * 2.2,
          alpha: 0.16 + Math.random() * 0.18,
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
          vx: (Math.random() - 0.5) * 0.12,
          vy: -0.1 - Math.random() * 0.18,
          size: isCrescent ? 5.5 + Math.random() * 3.5 : 2 + Math.random() * 2.4,
          alpha: 0.16 + Math.random() * 0.2,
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
        vx: (Math.random() - 0.5) * 0.6,
        vy: activeEffect === "snow" ? 0.5 + Math.random() * 0.85 : 0.7 + Math.random() * 0.95,
        size: activeEffect === "snow" ? 4 + Math.random() * 4 : 4 + Math.random() * 3.5,
        alpha: 0.18 + Math.random() * 0.2,
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.025,
        tilt: Math.random() * Math.PI * 2,
        vtilt: 0.04 + Math.random() * 0.04,
        tone,
      };
    };

    const particles: Particle[] = Array.from({ length: count }, () => makeParticle(true));
    let rafId = 0;

    const tick = () => {
      const isDark = document.documentElement.classList.contains("dark");
      ctx.clearRect(0, 0, width, height);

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
          if (splashes.length < 14) {
            splashes.push({ x: p.x, y: height - 3, radius: 1.5, alpha: 0.24, tone: p.tone });
          }
          particles[i] = makeParticle(false);
          continue;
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
          const ribbonW = Math.max(1.2, Math.abs(Math.cos(p.tilt)) * p.size);
          ctx.fillStyle = `rgba(${p.tone}, ${p.alpha})`;
          ctx.fillRect(-ribbonW / 2, -p.size / 3, ribbonW, p.size * 0.55);
        }

        ctx.restore();
      }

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

      rafId = requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      if (document.hidden) cancelAnimationFrame(rafId);
      else rafId = requestAnimationFrame(tick);
    };
    document.addEventListener("visibilitychange", onVisibility);

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [activeEffect, muted]);

  if (activeEffect === "none" || muted) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 pointer-events-none z-0"
    />
  );
}
