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

    const count = effect === "rain" ? 45 : effect === "crescent-stars" ? 24 : 32;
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
        vx: (Math.random() - 0.5) * 0.7,
        vy: effect === "snow" ? 0.6 + Math.random() * 1.0 : 0.8 + Math.random() * 1.1,
        size: effect === "snow" ? 1.5 + Math.random() * 2.5 : 3 + Math.random() * 3.5,
        alpha: 0.14 + Math.random() * 0.22,
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.03,
        tone,
      };
    };

    const particles: Particle[] = Array.from({ length: count }, () => makeParticle(true));
    let rafId = 0;

    const tick = () => {
      ctx.clearRect(0, 0, width, height);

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
        } else if (effect === "snow" || effect === "embers") {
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

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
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
