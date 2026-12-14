import React from "react";

export default function DashboardLoading() {
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <div className="h-4 w-32 bg-muted rounded animate-pulse mb-3" />
            <div className="h-8 w-56 bg-muted rounded-md animate-pulse" />
          </div>
          <div className="flex gap-3">
            <div className="h-9 w-28 bg-muted rounded-md animate-pulse" />
            <div className="h-9 w-28 bg-muted rounded-md animate-pulse" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 bg-card border border-border rounded-lg p-5"
            >
              <div className="h-3.5 w-24 bg-muted rounded animate-pulse mb-3" />
              <div className="h-7 w-16 bg-muted rounded animate-pulse" />
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="h-80 bg-card border border-border rounded-lg animate-pulse" />
            <div className="h-56 bg-card border border-border rounded-lg animate-pulse" />
          </div>
          <div className="space-y-6">
            <div className="h-64 bg-card border border-border rounded-lg animate-pulse" />
            <div className="h-80 bg-card border border-border rounded-lg animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
}
