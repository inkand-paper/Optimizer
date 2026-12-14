"use client";

import * as React from "react";
import { Card, Button } from "@/components/ui-elements";
import {
  DollarSign, Trash2, ArrowDownRight, Database, Cloud,
  ShieldAlert, RefreshCw, Loader2, TrendingDown,
  Server, Sparkles, CheckCircle2, Coins
} from "lucide-react";

interface ZombieResource {
  id: string;
  name: string;
  provider: string;
  type: string;
  costMonthly: number;
  status: string;
}

interface FinOpsPreviewProps {
  mode?: "cost" | "zombie";
}

export function FinOpsPreview({ mode = "cost" }: FinOpsPreviewProps) {
  const [zombies, setZombies] = React.useState<ZombieResource[]>([]);
  const [totalMonthlyWaste, setTotalMonthlyWaste] = React.useState(0);
  const [currentSpend, setCurrentSpend] = React.useState<number | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [cleaningId, setCleaningId] = React.useState<string | null>(null);
  const [toastMessage, setToastMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    let isMounted = true;
    async function load() {
      try {
        const res = await fetch("/api/finops/resources");
        if (res.ok && isMounted) {
          const data = await res.json();
          setZombies(data.resources || []);
          setTotalMonthlyWaste(data.totalMonthlyWaste || 0);
          if (typeof data.currentMonthlySpend === "number") setCurrentSpend(data.currentMonthlySpend);
        }
      } catch (err) {
        console.error("[FINOPS_FETCH_ERR]", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    load();
    return () => {
      isMounted = false;
    };
  }, []);

  async function handleClean(zombie: ZombieResource) {
    setCleaningId(zombie.id);
    try {
      const res = await fetch("/api/finops/cleanup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resourceId: zombie.id,
          resourceName: zombie.name,
          provider: zombie.provider,
          costMonthly: zombie.costMonthly,
        }),
      });

      if (res.ok) {
        setZombies((prev) => prev.filter((z) => z.id !== zombie.id));
        setTotalMonthlyWaste((prev) => Math.max(0, prev - zombie.costMonthly));
        setToastMessage(`Dismissed ${zombie.name} in preview (sample data — no cloud provider modified).`);
        setTimeout(() => setToastMessage(null), 4000);
      }
    } catch (err) {
      console.error("[FINOPS_CLEANUP_ERR]", err);
    } finally {
      setCleaningId(null);
    }
  }

  const projectedSpend = currentSpend !== null ? Math.max(0, currentSpend - totalMonthlyWaste) : null;

  // Mode 1: COST INTELLIGENCE DASHBOARD
  if (mode === "cost") {
    return (
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
        {/* Header Banner */}
        <Card className="p-6 border-border bg-card">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="h-8 w-8 rounded-ui bg-muted border border-border flex items-center justify-center text-foreground shrink-0">
                <DollarSign className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold tracking-tight">Cost Intelligence</h2>
                  <span className="bg-muted text-foreground text-[10px] font-mono px-2 py-0.5 rounded border border-border">Preview, sample data</span>
                </div>
                <p className="text-[12px] text-muted-foreground mt-0.5">
                  Cloud provider spend breakdown, PR cost impact, and savings forecast.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 bg-muted/40 px-4 py-2.5 rounded-ui border border-border shrink-0">
              <div>
                <p className="text-xs text-muted-foreground">Current monthly spend</p>
                <p className="text-lg font-bold font-mono">{currentSpend !== null ? `$${currentSpend.toFixed(0)}/mo` : "—"}</p>
              </div>
              <ArrowDownRight className="h-5 w-5 text-status-up" />
              <div>
                <p className="text-xs text-muted-foreground">Optimized target</p>
                <p className="text-lg font-bold font-mono text-status-up">{projectedSpend !== null ? `$${projectedSpend.toFixed(0)}/mo` : "—"}</p>
              </div>
            </div>
          </div>
        </Card>

        {/* Infrastructure Cost Distribution */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <Card className="p-5 space-y-3 border-border/80">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cloud className="h-4 w-4 text-blue-400" />
                <span className="text-[13px] font-bold">AWS Compute & S3</span>
              </div>
              <span className="text-[10px] font-mono text-muted-foreground">60.8%</span>
            </div>
            <p className="text-2xl font-bold font-mono">$512<span className="text-[12px] text-muted-foreground font-sans">/mo</span></p>
            <div className="w-full bg-muted h-1.5 rounded-full overflow-hidden">
              <div className="bg-blue-400 h-full w-[60.8%]" />
            </div>
            <p className="text-[11px] text-muted-foreground">3 EC2 instances, 1 RDS Postgres DB, 4 S3 buckets</p>
          </Card>

          <Card className="p-5 space-y-3 border-border/80">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-emerald-400" />
                <span className="text-[13px] font-bold">Supabase Cloud</span>
              </div>
              <span className="text-[10px] font-mono text-muted-foreground">22.5%</span>
            </div>
            <p className="text-2xl font-bold font-mono">$190<span className="text-[12px] text-muted-foreground font-sans">/mo</span></p>
            <div className="w-full bg-muted h-1.5 rounded-full overflow-hidden">
              <div className="bg-emerald-400 h-full w-[22.5%]" />
            </div>
            <p className="text-[11px] text-muted-foreground">Pro Plan tier + dedicated pooler & disk expansions</p>
          </Card>

          <Card className="p-5 space-y-3 border-border/80">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Server className="h-4 w-4 text-foreground" />
                <span className="text-[13px] font-bold">Vercel & Edge</span>
              </div>
              <span className="text-[10px] font-mono text-muted-foreground">16.7%</span>
            </div>
            <p className="text-2xl font-bold font-mono">$140<span className="text-[12px] text-muted-foreground font-sans">/mo</span></p>
            <div className="w-full bg-muted h-1.5 rounded-full overflow-hidden">
              <div className="bg-foreground h-full w-[16.7%]" />
            </div>
            <p className="text-[11px] text-muted-foreground">Pro Plan team seat + Fast Data Transfer add-ons</p>
          </Card>
        </div>

        {/* PR Cost Prediction & Recommendations */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-7 p-6 space-y-4">
            <h3 className="text-sm font-semibold flex items-center gap-2 text-foreground">
              <Sparkles className="h-4 w-4 text-foreground" />
              Automated Cost Optimization Recommendations
            </h3>
            <div className="space-y-3">
              <div className="p-3.5 bg-muted/20 rounded-ui border border-border flex items-start gap-3">
                <TrendingDown className="h-4 w-4 text-status-up shrink-0 mt-0.5" />
                <div>
                  <p className="text-[13px] font-bold text-foreground">Downsize Idle Staging DB Replica</p>
                  <p className="text-[12px] text-muted-foreground">Staging RDS instance CPU usage has averaged under 2% for 14 days. Save ~$62/mo by downsizing.</p>
                </div>
              </div>

              <div className="p-3.5 bg-muted/20 rounded-ui border border-border flex items-start gap-3">
                <Trash2 className="h-4 w-4 text-foreground shrink-0 mt-0.5" />
                <div>
                  <p className="text-[13px] font-bold text-foreground">Purge Unattached EBS Disk Volumes</p>
                  <p className="text-[12px] text-muted-foreground">Detected 120 GB unattached GP3 storage volume from terminated test deployment. Save ~$120/mo.</p>
                </div>
              </div>
            </div>
          </Card>

          <Card className="lg:col-span-5 p-6 space-y-4 flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-semibold mb-2 flex items-center gap-2 text-foreground">
                <ShieldAlert className="h-4 w-4 text-foreground" />
                PR Infrastructure Cost Impact
              </h3>
              <p className="text-[11px] text-muted-foreground leading-relaxed mb-4">
                Pre-merge financial estimation engine automatically auditing code diffs for cloud bill impact.
              </p>

              <div className="p-4 bg-muted/20 rounded-ui border border-border space-y-3 font-mono text-[11px]">
                <div className="flex justify-between items-center pb-2 border-b border-border/40">
                  <span className="text-muted-foreground">Recent PR — infrastructure impact</span>
                  <span className="text-foreground font-bold">+$177/mo</span>
                </div>
                <div className="space-y-1.5 text-[10px] text-muted-foreground font-sans">
                  <p>• Redis memory allocation: +2 GB</p>
                  <p>• Database IOPS baseline: +40%</p>
                  <p>• Background worker replicas: +2</p>
                </div>
              </div>
            </div>

            <div className="p-3 bg-status-up/10 rounded-ui border border-status-up/20 text-[10px] text-status-up font-semibold text-center">
              FinOps PR Bot Active on GitHub
            </div>
          </Card>
        </div>
      </div>
    );
  }

  // Mode 2: CLOUD RESOURCE RECLAIMER DASHBOARD
  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
      {/* Header Banner */}
      <Card className="p-6 border-border bg-card">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="h-8 w-8 rounded-ui bg-muted border border-border flex items-center justify-center text-status-warn shrink-0">
              <Coins className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold tracking-tight">Cloud Resource Reclaimer</h2>
                <span className="bg-status-warn/10 text-status-warn text-[10px] font-mono px-2 py-0.5 rounded border border-status-warn/20">Preview, sample data</span>
              </div>
              <p className="text-[12px] text-muted-foreground mt-0.5">
                Preview workspace using sample resource records. Dismissing an item updates database state only and does not modify external cloud providers.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 bg-muted/40 px-4 py-2.5 rounded-ui border border-border shrink-0">
            <div>
              <p className="text-xs text-muted-foreground">Recoverable waste</p>
              <p className="text-lg font-bold font-mono text-status-down">${totalMonthlyWaste.toFixed(0)}/mo</p>
            </div>
          </div>
        </div>
      </Card>

      {toastMessage && (
        <div className="p-3.5 bg-status-up/10 border border-status-up/20 text-status-up text-[12px] rounded-ui text-center font-bold animate-in fade-in duration-300">
          {toastMessage}
        </div>
      )}

      {/* Main Resource Table */}
      <Card className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold flex items-center gap-2 text-foreground">
              <Trash2 className="h-4 w-4 text-foreground" />
              Detected Idle & Abandoned Resources
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Clicking &quot;Dismiss sample&quot; removes the sample record from this preview list.
            </p>
          </div>
          {!loading && zombies.length > 0 && (
            <span className="bg-muted text-foreground font-medium text-xs px-2.5 py-1 rounded border border-border">
              {zombies.length} Idle Resource{zombies.length > 1 ? "s" : ""} Found
            </span>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : zombies.length === 0 ? (
          <div className="p-12 text-center border border-dashed border-border rounded-ui text-muted-foreground">
            <CheckCircle2 className="h-10 w-10 text-status-up mx-auto mb-3" />
            <p className="text-[14px] font-bold text-foreground">Zero Waste Detected</p>
            <p className="text-[12px] text-muted-foreground mt-1">All connected infrastructure resources are currently active and optimized.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {zombies.map((z) => (
              <div
                key={z.id}
                className="flex items-center justify-between p-4 bg-muted/20 rounded-ui border border-border hover:border-border transition-all"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="h-9 w-9 rounded-ui bg-background border border-border flex items-center justify-center shrink-0">
                    {z.provider === "Supabase"
                      ? <Database className="h-4 w-4 text-foreground" />
                      : <Cloud className="h-4 w-4 text-foreground" />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold font-mono truncate">{z.name}</p>
                    <p className="text-[11px] text-muted-foreground">{z.provider} · {z.type}</p>
                  </div>
                </div>

                <div className="flex items-center gap-5 shrink-0">
                  <div className="text-right">
                    <p className="text-[14px] font-bold font-mono text-status-down">+${z.costMonthly}/mo</p>
                    <span className="text-xs font-mono text-muted-foreground bg-muted px-2 py-0.5 rounded">{z.status}</span>
                  </div>
                  <Button
                    onClick={() => handleClean(z)}
                    disabled={cleaningId === z.id}
                    variant="outline"
                    className="h-8 text-xs font-medium text-status-down border border-status-down/30 hover:bg-status-down/10"
                  >
                    {cleaningId === z.id ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : "Dismiss sample"}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
