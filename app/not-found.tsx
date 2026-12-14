import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-[8px] border border-border bg-card p-8 space-y-4">
        <p className="text-xs font-mono text-muted-foreground">404 · Not found</p>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Page not found
        </h1>
        <p className="text-[13px] text-muted-foreground leading-relaxed">
          The route you requested does not exist or is not available in this environment.
        </p>
        <div className="pt-2 flex items-center gap-3">
          <Link href="/" className="np-btn-primary h-10 px-4 text-xs gap-1.5">
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
            Back home
          </Link>
          <Link href="/dashboard" className="np-btn-outline h-10 px-4 text-xs">
            Open console
          </Link>
        </div>
      </div>
    </div>
  );
}
