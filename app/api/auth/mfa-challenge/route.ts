import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyJwt } from "@/lib/auth";

/**
 * [SECURITY — H2] MFA Challenge Token Exchange
 *
 * This endpoint lets the client-side login page retrieve the MFA challenge token
 * that was placed in an HttpOnly cookie by the NextAuth signIn callback.
 * The cookie is validated against its signature/TTL and cleared upon successful
 * verification in /api/auth/2fa/verify (so React StrictMode remounts or refreshes
 * during the 5-minute window don't invalidate the user's pending challenge).
 */
export async function GET(req: NextRequest) {
  // Basic origin check — only serve to same-origin requests.
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (origin && host && !origin.endsWith(host)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const cookieStore = await cookies();
  const mfaToken = cookieStore.get("mfa_challenge")?.value;

  if (!mfaToken) {
    return NextResponse.json({ error: "No pending MFA challenge" }, { status: 404 });
  }

  const decoded = verifyJwt(mfaToken);
  if (!decoded || !decoded.mfaChallenge) {
    cookieStore.delete("mfa_challenge");
    return NextResponse.json({ error: "MFA challenge expired or invalid" }, { status: 401 });
  }

  return NextResponse.json({ mfaToken });
}
