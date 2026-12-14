import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTokenFromRequest, signJwt } from "@/lib/auth";
import { sendSecurityAlert } from "@/lib/mail";
import { changePasswordSchema } from "@/lib/validations";
import { cookies } from "next/headers";
import bcrypt from "bcrypt";

export async function POST(req: NextRequest) {
  try {
    const decoded = await getTokenFromRequest(req);
    if (!decoded?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid password input" },
        { status: 400 }
      );
    }

    const { currentPassword, newPassword } = parsed.data;
    const userAgent = req.headers.get("user-agent") || "Unknown Device";

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (user.passwordHash) {
      const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!isMatch) {
        return NextResponse.json({ error: "Current password incorrect" }, { status: 400 });
      }
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    const updated = await prisma.user.update({
      where: { id: decoded.userId },
      data: {
        passwordHash: hashedPassword,
        tokenVersion: { increment: 1 },
      },
      select: { id: true, email: true, role: true, tokenVersion: true },
    });

    const freshToken = signJwt({
      userId: updated.id,
      email: updated.email,
      role: updated.role,
      tokenVersion: updated.tokenVersion,
    });
    const cookieStore = await cookies();
    cookieStore.set("token", freshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 30 * 24 * 60 * 60,
      path: "/",
    });

    // Parse a human-readable device/browser from User-Agent
    const device = userAgent.includes("Windows") ? "Windows PC" : 
                   userAgent.includes("Macintosh") ? "Mac" : 
                   userAgent.includes("iPhone") ? "iPhone" : 
                   userAgent.includes("Android") ? "Android Device" : "Unknown Device";
    
    const browser = userAgent.includes("Chrome") ? "Google Chrome" : 
                    userAgent.includes("Firefox") ? "Mozilla Firefox" : 
                    userAgent.includes("Safari") ? "Apple Safari" : 
                    userAgent.includes("Edge") ? "Microsoft Edge" : "Web Browser";

    await sendSecurityAlert({
      email: user.email,
      userName: user.name || "Operator",
      action: "Password",
      device,
      browser,
    });

    return NextResponse.json({ success: true, message: "Password updated successfully" });
  } catch (error) {
    console.error("[CHANGE_PASSWORD_ERROR]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

