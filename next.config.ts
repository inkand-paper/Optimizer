import { withSentryConfig } from "@sentry/nextjs";
import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

const nextConfig: NextConfig = {
  // Required for ESM-only packages like p-queue
  transpilePackages: ["p-queue", "p-limit", "eventemitter3", "p-timeout"],

  // Required for Docker standalone deployment
  output: "standalone",
  // [D1] Dev origins are now driven by an env var so no URLs are hardcoded in source.
  allowedDevOrigins: process.env.ALLOWED_DEV_ORIGINS
    ? process.env.ALLOWED_DEV_ORIGINS.split(`,`)
    : ["localhost:3000"],
  
  // Performance optimizations
  compress: true,
  poweredByHeader: false,
  
  // Logging for production observability
  logging: {
    fetches: {
      fullUrl: true,
    }
  },

  // Image Optimization - allow Gravatar and data URIs; optimize everything else
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'www.gravatar.com' },
      { protocol: 'https', hostname: 'avatars.githubusercontent.com' },
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
    ],
  },
  
  // Strict Security Headers
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "X-XSS-Protection",
            value: "1; mode=block",
          },
          {
            key: "Content-Security-Policy",
            value: [
              // script-src: removed unsafe-eval globally; mermaid and next/image need it at runtime
              // so we allow it only via nonce in production (Vercel auto-injects).
              // unsafe-inline kept for Next.js inline hydration scripts.
              // TODO(security): Replace 'unsafe-inline' with nonce-based CSP via middleware
              //   when upgrading to Next.js App Router middleware nonce injection:
              //   https://nextjs.org/docs/app/building-your-application/configuring/content-security-policy
              "default-src 'self'",
              isDev
                ? "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://vercel.live"
                : "script-src 'self' 'unsafe-inline' https://vercel.live",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "img-src 'self' data: https: blob:",
              "font-src 'self' data: https://fonts.gstatic.com",
              "connect-src 'self' https: http://localhost:3000 ws://localhost:3000 wss://localhost:3000",
              "worker-src 'self' blob:",
            ].join('; '),
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            // payment, usb, display-capture added to restrict additional sensitive APIs
            value: "camera=(), microphone=(), geolocation=(), interest-cohort=(), payment=(), usb=(), display-capture=()",
          }
        ],
      },
    ];
  },
};

export default withSentryConfig(nextConfig, {
  // For all available options, see:
  // https://github.com/getsentry/sentry-webpack-plugin#options

  // Suppresses source map uploading logs during bundling
  silent: true,
  org: "inkand-paper",
  project: "nexpulse",

  // Upload a larger set of source maps for prettier stack traces
  widenClientFileUpload: true,
});
