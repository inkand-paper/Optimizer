"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

const SEASON_OPTIONS = [
  { id: "auto", label: "Auto" },
  { id: "off", label: "Off" },
  { id: "snow", label: "Snow" },
  { id: "rain", label: "Rain" },
  { id: "crescent-stars", label: "Eid" },
  { id: "confetti", label: "Celebration" },
  { id: "petals", label: "Spring" },
  { id: "leaves", label: "Autumn" },
] as const;

export function ThemeToggle() {
  const { setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const [ambientMode, setAmbientMode] = React.useState<string>("auto");
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    setMounted(true);
    try {
      const muted = localStorage.getItem("nexpulse_ambient_muted") === "1";
      const ov = localStorage.getItem("nexpulse_ambient_override");
      if (muted) setAmbientMode("off");
      else if (ov) setAmbientMode(ov);
      else setAmbientMode("auto");
    } catch {}
  }, []);

  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!mounted) return <div className="h-8 w-8" />;

  function selectAmbient(id: string) {
    setAmbientMode(id);
    try {
      if (id === "off") {
        localStorage.setItem("nexpulse_ambient_muted", "1");
        localStorage.removeItem("nexpulse_ambient_override");
      } else if (id === "auto") {
        localStorage.setItem("nexpulse_ambient_muted", "0");
        localStorage.removeItem("nexpulse_ambient_override");
      } else {
        localStorage.setItem("nexpulse_ambient_muted", "0");
        localStorage.setItem("nexpulse_ambient_override", id);
      }
      window.dispatchEvent(new Event("nexpulse-ambient-change"));
    } catch {}
    setOpen(false);
  }

  return (
    <div ref={containerRef} className="relative flex items-center gap-1">
      <button
        type="button"
        onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
        className="h-8 w-8 flex items-center justify-center rounded-ui text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
        title="Toggle theme"
        aria-label="Toggle theme"
      >
        {resolvedTheme === "dark"
          ? <Sun className="h-4 w-4" strokeWidth={1.5} />
          : <Moon className="h-4 w-4" strokeWidth={1.5} />}
      </button>

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="h-8 px-2 rounded-ui text-[11px] font-mono text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
        aria-expanded={open}
        aria-label="Seasonal ambiance setting"
        title="Seasonal ambiance"
      >
        {ambientMode === "off" ? "Ambient: off" : "Ambient"}
      </button>

      {open && (
        <div className="absolute right-0 top-10 z-50 w-40 rounded-lg border border-border bg-card shadow-lg p-1.5 space-y-0.5 np-modal-in">
          <p className="px-2 py-1 text-[10px] font-mono text-muted-foreground">
            Seasonal ambiance
          </p>
          {SEASON_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => selectAmbient(opt.id)}
              className={`w-full text-left px-2 py-1.5 rounded text-xs transition-colors cursor-pointer ${
                ambientMode === opt.id
                  ? "bg-muted text-foreground font-medium"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
