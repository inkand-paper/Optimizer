import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getTokenFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const createIncidentSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  severity: z.enum(["HIGH", "CRITICAL", "MEDIUM", "LOW"]).optional(),
  mode: z.enum(["OBSERVE", "RECOMMEND", "AUTOPILOT"]).optional(),
  targetNode: z.string().trim().min(1).max(200).optional(),
  impact: z.string().trim().min(1).max(300).optional(),
  rootCause: z.string().trim().min(1).max(500).optional(),
  confidence: z.number().int().min(0).max(100).optional(),
  recommendedFix: z.string().trim().min(1).max(500).optional(),
});

const patchIncidentSchema = z.object({
  incidentId: z.string().uuid(),
  actionTaken: z.string().trim().max(300).optional(),
  status: z.enum(["OPEN", "REMEDIATED", "DISMISSED"]).optional(),
});

// GET /api/autopilot/incidents — List active & resolved incidents for user
export async function GET(req: NextRequest) {
  try {
    const decoded = await getTokenFromRequest(req);
    if (!decoded || typeof decoded.userId !== "string") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const userId = decoded.userId;

    const incidents = await prisma.autopilotIncident.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return NextResponse.json({ incidents });
  } catch (error) {
    console.error("[AUTOPILOT_GET_ERROR]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// POST /api/autopilot/incidents — Create a new incident or update mode settings
export async function POST(req: NextRequest) {
  try {
    const decoded = await getTokenFromRequest(req);
    if (!decoded || typeof decoded.userId !== "string") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const userId = decoded.userId;

    const parsed = createIncidentSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid incident payload" }, { status: 400 });
    }
    const body = parsed.data;

    const incident = await prisma.autopilotIncident.create({
      data: {
        userId,
        title: body.title || "Telemetry Anomaly Detected",
        severity: body.severity || "HIGH",
        status: "OPEN",
        mode: body.mode || "RECOMMEND",
        targetNode: body.targetNode || "/api/endpoint",
        impact: body.impact || "Latency increase detected",
        rootCause: body.rootCause || "Correlated deployment regression",
        confidence: body.confidence ?? 85,
        recommendedFix: body.recommendedFix || "Inspect logs and revalidate cache",
      },
    });

    return NextResponse.json({ incident });
  } catch (error) {
    console.error("[AUTOPILOT_POST_ERROR]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// PATCH /api/autopilot/incidents — Execute remediation or update incident status
export async function PATCH(req: NextRequest) {
  try {
    const decoded = await getTokenFromRequest(req);
    if (!decoded || typeof decoded.userId !== "string") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const userId = decoded.userId;

    const parsed = patchIncidentSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Missing or invalid incidentId" }, { status: 400 });
    }
    const { incidentId, actionTaken, status } = parsed.data;

    const updated = await prisma.autopilotIncident.updateMany({
      where: { id: incidentId, userId },
      data: {
        status: status || "REMEDIATED",
        actionTaken: actionTaken || "Remediation executed automatically",
        remediatedAt: new Date(),
      },
    });

    // Create ActivityLog entry for operational transparency
    await prisma.activityLog.create({
      data: {
        userId,
        type: "AUTOPILOT_REMEDIATE",
        action: actionTaken || "Executed incident fix",
        status: "SUCCESS",
        details: { incidentId, actionTaken },
      },
    });

    return NextResponse.json({ success: true, count: updated.count });
  } catch (error) {
    console.error("[AUTOPILOT_PATCH_ERROR]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
