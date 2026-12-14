import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTokenFromRequest } from "@/lib/auth";
import { updateProfileSchema } from "@/lib/validations";

export async function PATCH(req: NextRequest) {
  try {
    const decoded = await getTokenFromRequest(req);
    if (!decoded) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // [SECURITY] Prevent DoS by checking content length before parsing JSON
    const contentLength = parseInt(req.headers.get("content-length") || "0");
    if (contentLength > 3 * 1024 * 1024) {
      return NextResponse.json({ error: "Payload too large" }, { status: 413 });
    }

    const body = await req.json();
    const parsed = updateProfileSchema.safeParse({
      name: body?.name,
      image: body?.image,
    });
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid profile data" },
        { status: 400 }
      );
    }

    const weeklyDigestEnabled =
      typeof body?.weeklyDigestEnabled === "boolean" ? body.weeklyDigestEnabled : undefined;

    const updatedUser = await prisma.user.update({
      where: { id: decoded.userId },
      data: {
        ...(parsed.data.name !== undefined && { name: parsed.data.name }),
        ...(parsed.data.image !== undefined && { image: parsed.data.image }),
        ...(weeklyDigestEnabled !== undefined && { weeklyDigestEnabled }),
      },
    });

    return NextResponse.json({
      success: true,
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        name: updatedUser.name,
        role: updatedUser.role,
        plan: updatedUser.plan,
        image: updatedUser.image,
        emailVerified: updatedUser.emailVerified,
      },
    });
  } catch (error) {
    console.error("Profile update error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
