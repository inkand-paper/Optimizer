import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { passwordSchema } from "@/lib/validations";

export async function POST(req: NextRequest) {
  try {
    // [SECURITY — H3] Rate limit: max 5 attempts per 15 minutes per IP.
    // Prevents token brute-force on the reset endpoint.
    const ip =
      req.headers.get("x-real-ip") ||
      req.headers.get("x-forwarded-for")?.split(",").pop()?.trim() ||
      "127.0.0.1";
    const rateLimit = await checkRateLimit(`reset_password_${ip}`, {
      maxRequests: 5,
      windowMs: 15 * 60 * 1000,
    });

    if (!rateLimit.success) {
      return NextResponse.json(
        { message: "Too many requests. Please try again later." },
        { status: 429 }
      );
    }

    const { token, password } = await req.json();

    if (!token || !password || typeof token !== "string") {
      return NextResponse.json(
        { message: "Token and password are required" },
        { status: 400 }
      );
    }

    const parsedPwd = passwordSchema.safeParse(password);
    if (!parsedPwd.success) {
      return NextResponse.json(
        { message: parsedPwd.error.issues[0]?.message || "Invalid password" },
        { status: 400 }
      );
    }

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ resetToken: tokenHash }, { resetToken: token }],
        resetTokenExpiry: {
          gt: new Date(),
        },
      },
    });

    if (!user) {
      return NextResponse.json(
        { message: "Invalid or expired token" },
        { status: 400 }
      );
    }

    const hashedPassword = await hashPassword(parsedPwd.data);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: hashedPassword,
        resetToken: null,
        resetTokenExpiry: null,
        tokenVersion: { increment: 1 },
      },
    });

    return NextResponse.json({ message: "Password reset successful" });
  } catch (error) {
    console.error("Reset Password Error:", error);
    return NextResponse.json(
      { message: "Something went wrong" },
      { status: 500 }
    );
  }
}
