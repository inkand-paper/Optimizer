import React from "react";

export default function DocDetailLoading() {
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 md:py-16">
        <div className="h-4 w-36 bg-muted rounded relative overflow-hidden np-shimmer-line mb-10" />

        <div className="mb-12 space-y-4">
          <div className="h-3.5 w-28 bg-muted rounded relative overflow-hidden np-shimmer-line" />
          <div className="h-10 w-3/4 bg-muted rounded-md relative overflow-hidden np-shimmer-line" />
          <div className="space-y-2.5 max-w-2xl">
            <div className="h-3.5 w-full bg-muted/70 rounded relative overflow-hidden np-shimmer-line" />
            <div className="h-3.5 w-5/6 bg-muted/70 rounded relative overflow-hidden np-shimmer-line" />
          </div>
        </div>

        <div className="space-y-6">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="bg-card rounded-lg p-6 md:p-8 border border-border relative overflow-hidden np-shimmer-line"
            >
              <div className="h-6 w-1/3 bg-muted rounded mb-6" />
              <div className="space-y-3">
                <div className="h-3.5 w-full bg-muted/70 rounded" />
                <div className="h-3.5 w-full bg-muted/70 rounded" />
                <div className="h-3.5 w-2/3 bg-muted/70 rounded" />
              </div>
              <div className="mt-6 h-36 w-full bg-muted/50 border border-border rounded-md" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
