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

    // Main arm
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -radius);
    ctx.stroke();

    // Two pairs of angled crystal branches ("heads") per arm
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

function drawSnowman(ctx: CanvasRenderingContext2D, x: number, groundY: number, bob: number, isDark: boolean) {
  ctx.save();
  ctx.translate(x, groundY + bob);

  const bodyFill = isDark ? "rgba(241, 245, 249, 0.92)" : "rgba(255, 255, 255, 0.95)";
  const stroke = isDark ? "rgba(148, 163, 184, 0.65)" : "rgba(71, 85, 105, 0.55)";
  const hatFill = isDark ? "rgba(15, 23, 42, 0.95)" : "rgba(30, 41, 59, 0.95)";

  // Angled highway snowplow / sweeper blade in front (right side)
  ctx.fillStyle = isDark ? "rgba(100, 116, 139, 0.9)" : "rgba(51, 65, 85, 0.9)";
  ctx.beginPath();
  ctx.moveTo(10, -2);
  ctx.lineTo(26, -2);
  ctx.lineTo(22, -13);
  ctx.lineTo(12, -10);
  ctx.closePath();
  ctx.fill();

  // Bottom snowball
  ctx.fillStyle = bodyFill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(0, -10, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Middle snowball
  ctx.beginPath();
  ctx.arc(0, -24, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Head snowball
  ctx.beginPath();
  ctx.arc(0, -35.5, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Top hat
  ctx.fillStyle = hatFill;
  ctx.fillRect(-7, -41.5, 14, 2);
  ctx.fillRect(-4.5, -48.5, 9, 7);

  // Eyes (facing right)
  ctx.fillStyle = hatFill;
  ctx.beginPath();
  ctx.arc(2.2, -36.5, 0.9, 0, Math.PI * 2);
  ctx.fill();

  // Carrot nose
  ctx.fillStyle = "rgba(249, 115, 22, 0.95)";
  ctx.beginPath();
  ctx.moveTo(4.5, -35.2);
  ctx.lineTo(10.5, -34.2);
  ctx.lineTo(4.5, -33.4);
  ctx.closePath();
  ctx.fill();

  // Stick arm holding plow handle
  ctx.strokeStyle = isDark ? "rgba(203, 213, 225, 0.75)" : "rgba(71, 85, 105, 0.75)";
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(4, -24);
  ctx.lineTo(14, -12);
  ctx.stroke();

  ctx.restore();
}

export function SeasonalAmbiance() {
  const [season, setSeason] = React.useState<SeasonContext | null>(null);
  const [muted, setMuted] = React.useState(false);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    try {
      if (localStorage.getItem("nexpulse_ambient_muted") === "1") {
        setMuted(true);
      }
    } catch {}

    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    let cancelled = false;
    const params = new URLSearchParams(window.location.search);
    const previewEffect = params.get("ambient") as AmbientEffect | null;
    if (previewEffect && previewEffect in EFFECT_PALETTES && previewEffect !== "none") {
      setSeason({
        event: "none",
        effect: previewEffect,
        label: `Preview: ${previewEffect}`,
        weatherCode: null,
        temperatureC: null,
        city: null,
      });
      return;
    }

    fetch("/api/environment/season")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: SeasonContext | null) => {
        if (!cancelled && data && data.effect !== "none") {
          setSeason(data);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  React.useEffect(() => {
    if (!season || season.effect === "none" || muted) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const effect = season.effect;
    const palette = EFFECT_PALETTES[effect];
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

    const isSnow = effect === "snow";
    const isMobile = width < 640;
    const baseCount = effect === "rain" ? 45 : effect === "crescent-stars" ? 24 : isSnow ? 42 : 32;
    const count = isMobile ? Math.ceil(baseCount * 0.55) : baseCount;
    const bucketWidth = 6;
    let snowBank: number[] = isSnow ? new Array(Math.ceil(width / bucketWidth) + 2).fill(0) : [];
    let lastClearedAt = performance.now();
    let lastFrameAt = performance.now();
    const SNOWMAN_INTERVAL_MS = 75_000; // ~1m 15s between highway sweeps
    const snowman = { active: false, x: -45, speedPxPerSec: 42, phase: 0 };

    const makeParticle = (randomY: boolean): Particle => {
      const tone = palette[Math.floor(Math.random() * palette.length)] || "203, 213, 225";
      if (effect === "rain") {
        return {
          x: Math.random() * width,
          y: randomY ? Math.random() * height : -20,
          vx: -1.2,
          vy: 9 + Math.random() * 5,
          size: 10 + Math.random() * 10,
          alpha: 0.1 + Math.random() * 0.12,
          rotation: 0,
          vr: 0,
          tone,
        };
      }
      if (effect === "embers") {
        return {
          x: Math.random() * width,
          y: randomY ? Math.random() * height : height + 10,
          vx: (Math.random() - 0.5) * 0.6,
          vy: -(0.5 + Math.random() * 1.1),
          size: 1.5 + Math.random() * 2.5,
          alpha: 0.16 + Math.random() * 0.2,
          rotation: 0,
          vr: 0,
          tone,
        };
      }
      if (effect === "crescent-stars") {
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.15,
          vy: -0.1 - Math.random() * 0.2,
          size: 1.5 + Math.random() * 2.2,
          alpha: 0.15 + Math.random() * 0.25,
          rotation: Math.random() * Math.PI * 2,
          vr: 0.01,
          tone,
        };
      }
      // snow, confetti, petals, leaves
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -12,
        vx: (Math.random() - 0.5) * 0.65,
        vy: isSnow ? 0.55 + Math.random() * 0.95 : 0.8 + Math.random() * 1.1,
        size: isSnow ? 4.5 + Math.random() * 4.5 : 3 + Math.random() * 3.5,
        alpha: isSnow ? 0.28 + Math.random() * 0.25 : 0.14 + Math.random() * 0.22,
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.025,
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

        if (effect === "embers" && p.y < -15) {
          particles[i] = makeParticle(false);
          continue;
        } else if (effect === "crescent-stars" && p.y < -15) {
          p.y = height + 10;
          p.x = Math.random() * width;
        } else if (isSnow) {
          const bIdx = Math.max(0, Math.min(snowBank.length - 1, Math.floor(p.x / bucketWidth)));
          const groundLimit = height - 2 - (snowBank[bIdx] || 0);
          if (p.y >= groundLimit) {
            // Deposit snow onto bottom drift (capped at 20px high)
            snowBank[bIdx] = Math.min(20, (snowBank[bIdx] || 0) + 0.85);
            if (bIdx > 0) snowBank[bIdx - 1] = Math.min(20, (snowBank[bIdx - 1] || 0) + 0.35);
            if (bIdx + 1 < snowBank.length) snowBank[bIdx + 1] = Math.min(20, (snowBank[bIdx + 1] || 0) + 0.35);
            particles[i] = makeParticle(false);
            continue;
          }
        } else if (effect !== "embers" && effect !== "crescent-stars" && p.y > height + 20) {
          particles[i] = makeParticle(false);
          continue;
        }

        if (p.x < -20) p.x = width + 15;
        if (p.x > width + 20) p.x = -15;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);

        if (effect === "rain") {
          ctx.strokeStyle = `rgba(${p.tone}, ${p.alpha})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(p.vx * 1.4, p.size);
          ctx.stroke();
        } else if (effect === "snow") {
          const snowTone = isDark ? p.tone : "100, 116, 139";
          drawSnowflake(ctx, p.size, snowTone, p.alpha);
        } else if (effect === "embers") {
          ctx.fillStyle = `rgba(${p.tone}, ${p.alpha})`;
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (effect === "crescent-stars") {
          const twinkle = p.alpha * (0.65 + 0.35 * Math.sin(p.rotation * 3));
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
        } else {
          // confetti, petals, leaves
          ctx.fillStyle = `rgba(${p.tone}, ${p.alpha})`;
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        }

        ctx.restore();
      }

      // Render bottom snow drift + snowman highway sweeper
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

          // Clear snowbank behind the plow blade like a highway sweeper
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
  }, [season, muted]);

  if (!season || season.effect === "none") return null;

  return (
    <>
      {!muted && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none z-10"
        />
      )}
      {season.label && (
        <button
          type="button"
          onClick={() => {
            const next = !muted;
            setMuted(next);
            try {
              localStorage.setItem("nexpulse_ambient_muted", next ? "1" : "0");
            } catch {}
          }}
          title={muted ? `Enable ${season.label} ambient effect` : `Pause ${season.label} ambient effect`}
          className="fixed bottom-4 left-4 z-30 hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-ui border border-border bg-card/80 backdrop-blur-sm text-[11px] font-mono text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <span>{season.label}</span>
          <span className="text-muted-foreground/60">{muted ? "· off" : "· on"}</span>
        </button>
      )}
    </>
  );
}
