import { AuthOptions } from "next-auth";
import GithubProvider from "next-auth/providers/github";
import GoogleProvider from "next-auth/providers/google";
import { prisma } from "@/lib/prisma";

const isBuildOrCi =
  process.env.NEXT_PHASE === "phase-production-build" ||
  process.env.npm_lifecycle_event === "build" ||
  Boolean(process.env.CI);

// [SECURITY — C1] Hard-fail at startup if NEXTAUTH_SECRET is missing in production runtime.
// During build/CI collection phases, bypass so static route analysis can succeed.
if (
  process.env.NODE_ENV === "production" &&
  !process.env.NEXTAUTH_SECRET &&
  !isBuildOrCi
) {
  throw new Error(
    "FATAL: NEXTAUTH_SECRET environment variable is required in production."
  );
}

export const authOptions: AuthOptions = {
  // [SECURITY — C1] No hardcoded fallback string in production runtime.
  secret:
    process.env.NEXTAUTH_SECRET ||
    process.env.JWT_SECRET ||
    (isBuildOrCi ? "build_phase_dummy_secret_32_chars_long" : undefined),
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  providers: [
    GithubProvider({
      clientId: process.env.GITHUB_ID || "",
      clientSecret: process.env.GITHUB_SECRET || "",
      authorization: {
        params: {
          prompt: "consent",
        },
      },
      profile(profile) {
        return {
          id: profile.id.toString(),
          name: profile.name || profile.login,
          email:
            profile.email ||
            `${profile.login}@users.noreply.github.com`,
          image: profile.avatar_url,
        };
      },
    }),
    GoogleProvider({
      clientId: process.env.GOOGLE_ID || "",
      clientSecret: process.env.GOOGLE_SECRET || "",
      profile(profile) {
        return {
          id: profile.sub,
          name: profile.name,
          email: profile.email,
          image: profile.picture,
        };
      },
      authorization: {
        params: {
          prompt: "select_account",
          access_type: "offline",
          response_type: "code",
          scope: "openid email profile",
        },
      },
    }),
  ],
  cookies: {
    sessionToken: {
      name:
        process.env.NODE_ENV === "production"
          ? "__Secure-next-auth.session-token"
          : "next-auth.session-token",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
      },
    },
    callbackUrl: {
      name:
        process.env.NODE_ENV === "production"
          ? "__Secure-next-auth.callback-url"
          : "next-auth.callback-url",
      options: {
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
      },
    },
    csrfToken: {
      name:
        process.env.NODE_ENV === "production"
          ? "__Host-next-auth.csrf-token"
          : "next-auth.csrf-token",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
      },
    },
  },
  callbacks: {
    async signIn({ user }) {
      if (user && user.email) {
        try {
          const existingUser = await prisma.user.findUnique({
            where: { email: user.email },
            select: { id: true, twoFactorEnabled: true },
          });

          // [SECURITY — H2] Check MFA before mutating the user record.
          if (existingUser?.twoFactorEnabled) {
            const crypto = await import("crypto");
            const { signJwt } = await import("@/lib/auth");
            const mfaToken = signJwt(
              {
                userId: existingUser.id,
                mfaChallenge: true,
                jti: crypto.randomBytes(16).toString("hex"),
              },
              "5m"
            );
            const { cookies } = await import("next/headers");
            const cookieStore = await cookies();
            cookieStore.set("mfa_challenge", mfaToken, {
              httpOnly: true,
              secure: process.env.NODE_ENV === "production",
              sameSite: "lax",
              maxAge: 5 * 60, // 5 minutes — matches token TTL
              path: "/",
            });
            return "/login?mfaRequired=true";
          }

          await prisma.user.upsert({
            where: { email: user.email },
            update: {
              name: user.name || undefined,
              image: user.image || undefined,
              emailVerified: new Date(),
            },
            create: {
              email: user.email,
              name: user.name || user.email.split("@")[0],
              image: user.image,
              role: "DEVELOPER",
              plan: "FREE",
              emailVerified: new Date(),
            },
          });
        } catch (err) {
          console.error("[NEXTAUTH_SIGNIN_UPSERT_ERROR]", err);
        }
      }
      return true;
    },
    async jwt({ token, user, trigger }) {
      // [PERF — P3] Only hit the DB on initial sign-in or explicit session update.
      // On every subsequent token refresh (trigger === undefined and user is null),
      // return the cached token to avoid a DB round-trip per request.
      if (!user && trigger !== 'update') return token;

      const email = user?.email || (token.email as string);
      if (email) {
        try {
          const dbUser = await prisma.user.findUnique({
            where: { email },
            select: {
              id: true,
              role: true,
              plan: true,
              twoFactorEnabled: true,
              tokenVersion: true,
            },
          });
          if (dbUser) {
            token.id = dbUser.id;
            token.role = dbUser.role;
            token.plan = dbUser.plan;
            token.twoFactorEnabled = dbUser.twoFactorEnabled;
            token.tokenVersion = dbUser.tokenVersion;
          }
        } catch (err) {
          console.error("[NEXTAUTH_JWT_FETCH_ERROR]", err);
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        const sUser = session.user as {
          id?: string;
          role?: string;
          plan?: string;
          name?: string | null;
          email?: string | null;
          image?: string | null;
        };
        sUser.id = token.id as string;
        sUser.role = (token.role as string) ?? "DEVELOPER";
        sUser.plan = (token.plan as string) ?? "FREE";
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
    error: "/login", // Redirect OAuth errors to /login?error=... so they're displayed
  },
  debug: process.env.NODE_ENV === "development",
};
