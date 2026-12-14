import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";

import { InfrastructureProvider } from "@/components/infrastructure-provider";
import { PulseAI } from "@/components/pulse-ai";
import { SeasonalAmbiance } from "@/components/seasonal-ambiance";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000")
  ),
  title: "NexPulse",
  description:
    "Endpoint uptime monitoring, on-demand edge cache invalidation, incident runbooks, and pre-merge code security audits.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "NexPulse | Endpoint Monitoring & Code Audits",
    description: "Endpoint uptime monitoring, on-demand edge cache invalidation, incident runbooks, and pre-merge code security audits.",
    url: "/",
    siteName: "NexPulse",
    locale: "en_US",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${GeistSans.variable} ${GeistMono.variable}`}
    >
      <body 
        className="min-h-screen flex flex-col bg-background text-foreground antialiased"
        suppressHydrationWarning
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <InfrastructureProvider />
          <SeasonalAmbiance />
          {children}
          <PulseAI />
        </ThemeProvider>
      </body>
    </html>
  );
}
