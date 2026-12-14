import { NextRequest, NextResponse } from "next/server";
import { getTokenFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// POST /api/finops/cleanup — Mark zombie resource as dismissed and log cost recovery
export async function POST(req: NextRequest) {
  try {
    const decoded = await getTokenFromRequest(req);
    if (!decoded || typeof decoded.userId !== "string") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const userId = decoded.userId;

    const { resourceId, resourceName, provider, costMonthly } = await req.json();

    if (!resourceName || typeof costMonthly !== "number") {
      return NextResponse.json({ error: "Missing resource details" }, { status: 400 });
    }

    // Mark the DB record as dismissed so it won't reappear
    if (resourceId) {
      await prisma.zombieResource.updateMany({
        where: { id: resourceId, userId },
        data: { dismissed: true },
      });
    }

    // Record sample-data dismissal in activity log
    await prisma.activityLog.create({
      data: {
        userId,
        type: "FINOPS_CLEANUP",
        action: `Dismissed sample ${provider || "Cloud"} resource: ${resourceName}`,
        status: "SUCCESS",
        details: {
          resourceId,
          resourceName,
          provider,
          estimatedMonthlyCost: costMonthly,
          previewSample: true,
        },
      },
    });

    return NextResponse.json({
      success: true,
      preview: true,
      message: `Dismissed ${resourceName} in preview (sample data — no cloud provider was modified).`,
      costSavedMonthly: costMonthly,
    });
  } catch (error) {
    console.error("[FINOPS_CLEANUP_ERROR]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
