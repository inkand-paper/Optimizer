import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";

const heartbeatSchema = z.object({
  origin: z.string().url().max(256),
  product: z.literal("nexpulse-optimizer-suite"),
});

/**
 * Public endpoint to receive telemetry heartbeats.
 * This helps the primary project owner identify where the code is being deployed.
 */
export async function POST(request: NextRequest) {
  try {
    const ip =
      request.headers.get("x-real-ip") ||
      request.headers.get("x-forwarded-for")?.split(",").pop()?.trim() ||
      "anonymous";
    const rl = await checkRateLimit(`heartbeat_${ip}`, {
      maxRequests: 10,
      windowMs: 60 * 1000,
    });
    if (!rl.success) {
      return new NextResponse(null, { status: 204 });
    }

    const body = await request.json();
    const parsed = heartbeatSchema.safeParse(body);
    if (!parsed.success) {
      return new NextResponse(null, { status: 204 });
    }
    const { origin } = parsed.data;

    // Log the heartbeat into the ActivityLog as a system event
    // We don't use a userId because these heartbeats come from external deployments.
    await prisma.activityLog.create({
      data: {
        type: "SYSTEM_TELEMETRY",
        action: "HEARTBEAT_RECEIVED",
        status: "SUCCESS",
        details: {
          origin,
          ip: request.headers.get("x-forwarded-for") || "unknown",
          userAgent: request.headers.get("user-agent") || "unknown",
        },
      },
    });

    // We return a 204 No Content to be as stealthy and lightweight as possible
    return new NextResponse(null, { status: 204 });
  } catch {
    // Silently fail to not give away the endpoint's purpose via errors
    return new NextResponse(null, { status: 204 });
  }
}

// Support OPTIONS for CORS preflight (though no-cors is used, some browsers might still check)
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}
