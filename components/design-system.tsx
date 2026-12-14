"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Inbox,
  Search,
  X,
} from "lucide-react";

export function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "h-10 w-full rounded-[6px] border border-border bg-input px-3 text-[13px] text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors",
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "min-h-[88px] w-full rounded-[6px] border border-border bg-input px-3 py-2 text-[13px] text-foreground placeholder:text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors",
        className
      )}
      {...props}
    />
  );
}

export function Switch({
  checked,
  onCheckedChange,
  label,
  disabled,
}: {
  checked: boolean;
  onCheckedChange: (next: boolean) => void;
  label?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className="inline-flex items-center gap-2.5 min-h-[44px] sm:min-h-[32px] cursor-pointer disabled:opacity-40"
    >
      <span
        className={cn(
          "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-200",
          checked ? "bg-status-up border-status-up" : "bg-muted border-border"
        )}
      >
        <span
          className={cn(
            "inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform duration-200",
            checked ? "translate-x-4" : "translate-x-0.5"
          )}
        />
      </span>
      {label && <span className="text-[13px] text-foreground">{label}</span>}
    </button>
  );
}

export function Checkbox({
  checked,
  onCheckedChange,
  label,
  id,
}: {
  checked: boolean;
  onCheckedChange: (next: boolean) => void;
  label?: string;
  id?: string;
}) {
  return (
    <label htmlFor={id} className="inline-flex items-center gap-2.5 min-h-[44px] sm:min-h-[32px] cursor-pointer select-none">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onCheckedChange(e.target.checked)}
        className="sr-only"
      />
      <span
        aria-hidden="true"
        className={cn(
          "h-4 w-4 rounded-[4px] border flex items-center justify-center transition-colors duration-120",
          checked ? "bg-foreground border-foreground text-background" : "bg-input border-border"
        )}
      >
        {checked && <Check className="h-3 w-3" strokeWidth={2} />}
      </span>
      {label && <span className="text-[13px] text-foreground">{label}</span>}
    </label>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (val: T) => void;
}) {
  return (
    <div role="tablist" className="inline-flex items-center gap-1 rounded-[8px] border border-border bg-muted p-1">
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.id)}
            className={cn(
              "h-7 px-3 rounded-[6px] text-xs font-medium transition-all duration-150 cursor-pointer",
              active
                ? "bg-card text-foreground shadow-xs border border-border"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function Stat({
  label,
  value,
  detail,
  status,
}: {
  label: string;
  value: React.ReactNode;
  detail?: string;
  status?: "up" | "warn" | "down";
}) {
  return (
    <div className="rounded-[8px] border border-border bg-card p-4 space-y-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">{label}</span>
        {status && <StatusDot status={status} />}
      </div>
      <div className="text-2xl font-semibold font-mono text-foreground">{value}</div>
      {detail && <p className="text-xs text-muted-foreground">{detail}</p>}
    </div>
  );
}

export function StatusDot({
  status,
  pulseOnce = false,
}: {
  status: "up" | "warn" | "down" | "neutral";
  pulseOnce?: boolean;
}) {
  const color = {
    up: "bg-status-up",
    warn: "bg-status-warn",
    down: "bg-status-down",
    neutral: "bg-muted-foreground",
  }[status];

  return (
    <span className="relative inline-flex h-2 w-2 shrink-0">
      {pulseOnce && (
        <span
          className={cn(
            "absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping [animation-iteration-count:1]",
            color
          )}
        />
      )}
      <span className={cn("relative inline-flex h-2 w-2 rounded-full", color)} />
    </span>
  );
}

export function Banner({
  tone = "neutral",
  title,
  children,
}: {
  tone?: "neutral" | "up" | "warn" | "down";
  title?: string;
  children: React.ReactNode;
}) {
  const styles = {
    neutral: "border-border bg-muted/40 text-foreground",
    up: "border-status-up/30 bg-status-up/10 text-status-up",
    warn: "border-status-warn/30 bg-status-warn/10 text-status-warn",
    down: "border-status-down/30 bg-status-down/10 text-status-down",
  }[tone];

  return (
    <div className={cn("rounded-[8px] border px-4 py-3 text-xs space-y-0.5", styles)}>
      {title && <p className="font-medium">{title}</p>}
      <div className="opacity-90">{children}</div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-[8px] border border-dashed border-border bg-card p-10 text-center space-y-2.5">
      <Inbox className="h-5 w-5 text-muted-foreground mx-auto" strokeWidth={1.5} />
      <p className="text-sm font-medium text-foreground">{title}</p>
      <p className="text-xs text-muted-foreground max-w-sm mx-auto leading-relaxed">{description}</p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "Unable to load data",
  description,
  onRetry,
}: {
  title?: string;
  description: string;
  onRetry?: () => void;
}) {
  return (
    <div className="rounded-[8px] border border-status-down/30 bg-status-down/5 p-6 text-center space-y-2.5">
      <AlertCircle className="h-5 w-5 text-status-down mx-auto" strokeWidth={1.5} />
      <p className="text-sm font-medium text-foreground">{title}</p>
      <p className="text-xs text-muted-foreground max-w-sm mx-auto">{description}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="np-btn-outline h-8 px-3 text-xs mt-1"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export function CodeBlock({
  code,
  label,
}: {
  code: string;
  label?: string;
}) {
  const [copied, setCopied] = React.useState(false);

  return (
    <div className="rounded-[8px] border border-border bg-card overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 border-b border-border bg-muted/40">
        <span className="text-xs font-mono text-muted-foreground">{label || "Code"}</span>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(code).catch(() => {});
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="inline-flex items-center gap-1.5 px-2 py-1 rounded text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-status-up" strokeWidth={1.5} /> : <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <pre className="p-3.5 text-xs font-mono text-foreground overflow-x-auto leading-relaxed">
        {code}
      </pre>
    </div>
  );
}

export function Sparkline({
  values,
  className,
}: {
  values: number[];
  className?: string;
}) {
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const span = Math.max(max - min, 1);
  const pts = values
    .map((v, i) => {
      const x = values.length > 1 ? (i / (values.length - 1)) * 120 : 60;
      const y = 26 - ((v - min) / span) * 22;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg viewBox="0 0 120 28" className={cn("h-7 w-28 text-status-up", className)} fill="none" aria-hidden="true">
      <polyline
        points={pts}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function UptimeStrip({
  checks,
}: {
  checks: ("up" | "warn" | "down")[];
}) {
  return (
    <div className="flex items-center gap-1" aria-label="Recent check strip">
      {checks.map((c, idx) => (
        <span
          key={idx}
          className={cn(
            "h-4 flex-1 rounded-[2px]",
            c === "up" ? "bg-status-up/80" : c === "warn" ? "bg-status-warn/80" : "bg-status-down/80"
          )}
        />
      ))}
    </div>
  );
}

export function Progress({ value }: { value: number }) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className="h-2 w-full rounded-full bg-muted overflow-hidden" role="progressbar" aria-valuenow={clamped} aria-valuemin={0} aria-valuemax={100}>
      <div
        className="h-full bg-foreground transition-transform duration-300 origin-left"
        style={{ transform: `scaleX(${clamped / 100})` }}
      />
    </div>
  );
}

export function Avatar({ name, src }: { name?: string | null; src?: string | null }) {
  const [failed, setFailed] = React.useState(false);
  const initial = (name?.[0] || "N").toUpperCase();
  return (
    <div className="h-8 w-8 rounded-full border border-border bg-muted flex items-center justify-center text-xs font-semibold text-foreground overflow-hidden shrink-0">
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={name || "User"} className="h-full w-full object-cover" onError={() => setFailed(true)} />
      ) : (
        <span>{initial}</span>
      )}
    </div>
  );
}

export function Breadcrumb({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground">
      {items.map((item, idx) => (
        <React.Fragment key={item.label}>
          {idx > 0 && <span>/</span>}
          {item.href ? (
            <a href={item.href} className="hover:text-foreground transition-colors">
              {item.label}
            </a>
          ) : (
            <span className="text-foreground font-medium">{item.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  onPageChange: (next: number) => void;
}) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className="np-btn-outline h-8 px-2.5 disabled:opacity-40"
        aria-label="Previous page"
      >
        <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
      </button>
      <span className="font-mono text-muted-foreground">
        {page} / {Math.max(1, totalPages)}
      </span>
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className="np-btn-outline h-8 px-2.5 disabled:opacity-40"
        aria-label="Next page"
      >
        <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.5} />
      </button>
    </div>
  );
}

export function ResponsiveTable({
  headers,
  rows,
}: {
  headers: string[];
  rows: React.ReactNode[][];
}) {
  return (
    <div className="rounded-[8px] border border-border bg-card overflow-hidden">
      <div className="hidden sm:block overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-border bg-muted/40 text-muted-foreground">
            <tr>
              {headers.map((h) => (
                <th key={h} className="px-4 py-2.5 font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row, rIdx) => (
              <tr key={rIdx} className="hover:bg-muted/20 transition-colors">
                {row.map((cell, cIdx) => (
                  <td key={cIdx} className="px-4 py-3 text-foreground">{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="sm:hidden divide-y divide-border">
        {rows.map((row, rIdx) => (
          <div key={rIdx} className="p-4 space-y-2">
            {row.map((cell, cIdx) => (
              <div key={cIdx} className="flex items-center justify-between gap-4 text-xs">
                <span className="text-muted-foreground">{headers[cIdx]}</span>
                <span className="text-foreground text-right">{cell}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function BottomSheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-[12px] sm:rounded-[12px] border border-border bg-card p-5 space-y-4 np-modal-in pb-[max(1.25rem,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          <button type="button" onClick={onClose} className="p-2 text-muted-foreground hover:text-foreground cursor-pointer" aria-label="Close">
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function CommandPalette({
  items,
}: {
  items: { label: string; hint?: string; onSelect: () => void }[];
}) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const filtered = items.filter((i) => i.label.toLowerCase().includes(query.toLowerCase()));

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 h-8 px-3 rounded-[6px] border border-border bg-muted/40 text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
      >
        <Search className="h-3.5 w-3.5" strokeWidth={1.5} />
        <span className="hidden sm:inline">Search</span>
        <kbd className="hidden md:inline font-mono text-[10px] px-1 rounded bg-background border border-border">Ctrl K</kbd>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
          className="fixed inset-0 z-[100] flex items-start justify-center pt-20 px-4 bg-black/55"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-[12px] border border-border bg-card shadow-2xl overflow-hidden np-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 px-3.5 py-2.5 border-b border-border">
              <Search className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to view..."
                className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
              />
              <button type="button" onClick={() => setOpen(false)} className="text-xs text-muted-foreground hover:text-foreground">
                Esc
              </button>
            </div>
            <div className="max-h-64 overflow-y-auto p-1.5 space-y-0.5">
              {filtered.length === 0 ? (
                <p className="px-3 py-6 text-center text-xs text-muted-foreground">No matching commands</p>
              ) : (
                filtered.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      item.onSelect();
                      setOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-[6px] text-xs text-foreground hover:bg-muted transition-colors cursor-pointer"
                  >
                    <span>{item.label}</span>
                    {item.hint && <span className="font-mono text-muted-foreground">{item.hint}</span>}
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
