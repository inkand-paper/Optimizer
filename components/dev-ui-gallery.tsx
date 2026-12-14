"use client";

import * as React from "react";
import { Button, Badge, Card, Input, PasswordInput } from "@/components/ui-elements";
import {
  Avatar,
  Banner,
  BottomSheet,
  Breadcrumb,
  Checkbox,
  CodeBlock,
  CommandPalette,
  EmptyState,
  ErrorState,
  Pagination,
  Progress,
  ResponsiveTable,
  SegmentedControl,
  Select,
  Sparkline,
  Stat,
  StatusDot,
  Switch,
  Textarea,
  UptimeStrip,
} from "@/components/design-system";
import { ThemeToggle } from "@/components/theme-toggle";

export function DevUiGallery() {
  const [sw, setSw] = React.useState(true);
  const [chk, setChk] = React.useState(true);
  const [seg, setSeg] = React.useState<"a" | "b" | "c">("a");
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [page, setPage] = React.useState(1);

  return (
    <div className="min-h-screen bg-background text-foreground p-6 sm:p-10">
      <div className="max-w-5xl mx-auto space-y-10">
        <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
          <div>
            <Breadcrumb items={[{ label: "Dev", href: "/" }, { label: "UI Gallery" }]} />
            <h1 className="text-2xl font-semibold mt-1">Design System Gallery</h1>
          </div>
          <div className="flex items-center gap-2">
            <CommandPalette
              items={[
                { label: "Dashboard", hint: "/dashboard", onSelect: () => {} },
                { label: "Monitors", hint: "?tab=monitoring", onSelect: () => {} },
              ]}
            />
            <ThemeToggle />
          </div>
        </div>

        <section className="space-y-3">
          <h2 className="text-sm font-medium text-muted-foreground">Buttons & Badges</h2>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary">Primary</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger">Danger</Button>
            <Badge variant="success"><StatusDot status="up" pulseOnce /> Operational</Badge>
            <Badge variant="warning"><StatusDot status="warn" /> Degraded</Badge>
            <Badge variant="danger"><StatusDot status="down" /> Down</Badge>
            <Badge variant="neutral">Sample</Badge>
          </div>
        </section>

        <section className="grid sm:grid-cols-2 gap-4">
          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-semibold">Controls</h2>
            <Input placeholder="Endpoint URL" />
            <PasswordInput placeholder="API Secret" />
            <Select defaultValue="5m">
              <option value="1m">Every 1 min</option>
              <option value="5m">Every 5 min</option>
            </Select>
            <Textarea placeholder="Runbook notes..." />
            <div className="flex flex-wrap items-center gap-5">
              <Switch checked={sw} onCheckedChange={setSw} label="Email alerts" />
              <Checkbox id="g-chk" checked={chk} onCheckedChange={setChk} label="Verify TLS" />
            </div>
            <SegmentedControl
              options={[
                { id: "a", label: "Observe" },
                { id: "b", label: "Triage" },
                { id: "c", label: "Audit" },
              ]}
              value={seg}
              onChange={setSeg}
            />
          </Card>

          <Card className="p-5 space-y-4">
            <h2 className="text-sm font-semibold">Telemetry & Feedback</h2>
            <div className="grid grid-cols-2 gap-3">
              <Stat label="Monitors" value="12" status="up" detail="Active endpoints" />
              <Stat label="Avg Latency" value="44ms" detail="Last 24h" />
            </div>
            <Sparkline values={[42, 48, 41, 39, 44, 46, 40, 44]} />
            <UptimeStrip checks={["up", "up", "up", "warn", "up", "up", "up", "up"]} />
            <Progress value={72} />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Avatar name="Tahsin Abir" />
                <span className="text-xs">Tahsin Abir</span>
              </div>
              <Pagination page={page} totalPages={4} onPageChange={setPage} />
            </div>
          </Card>
        </section>

        <section className="space-y-3">
          <Banner tone="warn" title="Preview notice">
            Sample telemetry and cleanup records shown for demonstration.
          </Banner>
          <CodeBlock label="POST /api/revalidate" code={`curl -X POST https://your-app.vercel.app/api/revalidate -d '{"tag":"home"}'`} />
          <ResponsiveTable
            headers={["Endpoint", "Status", "Interval"]}
            rows={[
              ["/api/health", <Badge key="1" variant="success">UP</Badge>, "1 min"],
              ["/api/monitors", <Badge key="2" variant="warning">WARN</Badge>, "5 min"],
            ]}
          />
          <div className="grid sm:grid-cols-2 gap-4">
            <EmptyState title="No monitors yet" description="Add an HTTPS endpoint to begin tracking uptime." />
            <ErrorState description="Unable to reach upstream telemetry endpoint." onRetry={() => {}} />
          </div>
          <Button variant="outline" onClick={() => setSheetOpen(true)}>Open Bottom Sheet</Button>
          <BottomSheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="More Actions">
            <p className="text-xs text-muted-foreground">Keyboard-accessible sheet with Escape close and safe-area padding.</p>
          </BottomSheet>
        </section>
      </div>
    </div>
  );
}
