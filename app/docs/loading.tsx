import React from "react";

export default function DocsLoading() {
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 md:py-16">
        <div className="mb-10">
          <div className="h-4 w-24 bg-muted rounded animate-pulse mb-4" />
          <div className="h-9 w-64 bg-muted rounded-md animate-pulse mb-3" />
          <div className="h-5 w-80 bg-muted rounded animate-pulse" />
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-52 bg-card border border-border rounded-lg p-6"
            >
              <div className="h-8 w-8 bg-muted rounded-md animate-pulse mb-5" />
              <div className="h-5 w-32 bg-muted rounded animate-pulse mb-3" />
              <div className="space-y-2">
                <div className="h-3 w-full bg-muted rounded animate-pulse" />
                <div className="h-3 w-2/3 bg-muted rounded animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
