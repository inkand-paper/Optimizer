import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { signJwt, verifyJwt } from "@/lib/auth";
import speakeasy from "speakeasy";
import { cookies } from "next/headers";
import { checkRateLimit } from "@/lib/rate-limit";
import { consumeMfaJti } from "@/lib/mfa-jti";

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-real-ip") ||
      req.headers.get("x-forwarded-for")?.split(",").pop()?.trim() ||
      "127.0.0.1";
    const ipLimit = await checkRateLimit(`2fa_verify_ip_${ip}`, {
      maxRequests: 10,
      windowMs: 15 * 60 * 1000,
    });
    if (!ipLimit.success) {
      return NextResponse.json(
        { error: "Too many verification attempts. Please try again later." },
        { status: 429 }
      );
    }

    const { code, mfaToken } = await req.json();

    if (!code || !mfaToken || typeof code !== "string" || typeof mfaToken !== "string") {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Verify the temporary challenge token
    const decoded = verifyJwt(mfaToken);
    if (!decoded || !decoded.mfaChallenge || !decoded.userId) {
      return NextResponse.json({ error: "Invalid or expired MFA session" }, { status: 401 });
    }

    const userLimit = await checkRateLimit(`2fa_verify_user_${decoded.userId}`, {
      maxRequests: 5,
      windowMs: 15 * 60 * 1000,
    });
    if (!userLimit.success) {
      return NextResponse.json(
        { error: "Too many verification attempts. Please try again later." },
        { status: 429 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
        role: true,
        name: true,
        twoFactorSecret: true,
        tokenVersion: true,
      },
    });

    if (!user || !user.twoFactorSecret) {
      return NextResponse.json({ error: "MFA setup error" }, { status: 400 });
    }

    // Verify the 6-digit code using speakeasy
    const cleanCode = code.replace(/\s+/g, "");
    const isValid = speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: "base32",
      token: cleanCode,
      window: 1,
    });

    if (!isValid) {
      return NextResponse.json({ error: "Invalid security code" }, { status: 400 });
    }

    // Prevent replay of the same MFA challenge token once a valid code succeeds
    if (decoded.jti) {
      const fresh = await consumeMfaJti(decoded.jti);
      if (!fresh) {
        return NextResponse.json({ error: "MFA session already used" }, { status: 401 });
      }
    }

    // Generate permanent JWT bound to current tokenVersion
    const token = signJwt({
      userId: user.id,
      email: user.email,
      role: user.role,
      tokenVersion: user.tokenVersion,
    });

    // Set Secure HttpOnly Cookie and consume any pending mfa_challenge cookie
    const cookieStore = await cookies();
    cookieStore.delete("mfa_challenge");
    cookieStore.set("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 30 * 24 * 60 * 60, // 30 days
      path: "/",
    });

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("[2FA_VERIFY_ERROR]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
