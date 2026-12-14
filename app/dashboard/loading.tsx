import React from "react";

export default function DashboardLoading() {
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <svg className="h-4 w-8 text-muted-foreground" viewBox="0 0 32 16" fill="none" aria-hidden="true">
                <path
                  d="M1 8H8L11 3L15 13L19 6L22 8H31"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="np-packet-flow"
                />
              </svg>
              <div className="h-3.5 w-28 bg-muted rounded relative overflow-hidden np-shimmer-line" />
            </div>
            <div className="h-8 w-56 bg-muted rounded-md relative overflow-hidden np-shimmer-line" />
          </div>
          <div className="flex gap-3">
            <div className="h-9 w-28 bg-muted rounded-md relative overflow-hidden np-shimmer-line" />
            <div className="h-9 w-28 bg-muted rounded-md relative overflow-hidden np-shimmer-line" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 bg-card border border-border rounded-lg p-5 relative overflow-hidden np-shimmer-line"
            >
              <div className="h-3.5 w-24 bg-muted rounded mb-3" />
              <div className="h-7 w-16 bg-muted rounded" />
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="h-80 bg-card border border-border rounded-lg relative overflow-hidden np-shimmer-line" />
            <div className="h-56 bg-card border border-border rounded-lg relative overflow-hidden np-shimmer-line" />
          </div>
          <div className="space-y-6">
            <div className="h-64 bg-card border border-border rounded-lg relative overflow-hidden np-shimmer-line" />
            <div className="h-80 bg-card border border-border rounded-lg relative overflow-hidden np-shimmer-line" />
          </div>
        </div>
      </div>
    </div>
  );
}
