"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Input, PasswordInput } from "@/components/ui-elements";
import { AuthSplitLayout } from "@/components/auth-split-layout";
import { Loader2, AlertCircle } from "lucide-react";
import { signIn } from "next-auth/react";

function extractErrorMessage(data: unknown, fallback: string): string {
  if (!data || typeof data !== "object") return fallback;
  const record = data as Record<string, unknown>;
  if (typeof record.message === "string" && record.message.trim()) {
    return record.message;
  }
  if (Array.isArray(record.message) && record.message.length > 0) {
    const first = record.message[0] as { message?: unknown } | undefined;
    if (first && typeof first.message === "string") return first.message;
  }
  if (typeof record.error === "string" && record.error.trim()) {
    return record.error;
  }
  return fallback;
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = React.useState(false);
  const [oauthProvider, setOauthProvider] = React.useState<"github" | "google" | null>(null);
  const [error, setError]     = React.useState("");

  const [emailInput, setEmailInput] = React.useState(searchParams?.get("email") || "");
  const [passwordInput, setPasswordInput] = React.useState(searchParams?.get("password") || "");
  const emailRef = React.useRef<HTMLInputElement>(null);
  const passwordRef = React.useRef<HTMLInputElement>(null);

  const urlMfaRequired = searchParams?.get("mfaRequired") === "true";
  const [internalMfaRequired, setInternalMfaRequired] = React.useState(false);
  const [mfaDismissed, setMfaDismissed]               = React.useState(false);
  const [internalMfaToken, setInternalMfaToken]       = React.useState("");
  const [mfaCode, setMfaCode]                         = React.useState("");

  const mfaRequired = (!mfaDismissed && urlMfaRequired) || internalMfaRequired;
  const mfaToken    = internalMfaToken;

  React.useEffect(() => {
    if (!urlMfaRequired || mfaDismissed || internalMfaToken) return;
    let cancelled = false;
    fetch("/api/auth/mfa-challenge", { credentials: "include" })
      .then(async (r) => {
        const raw = await r.text();
        let d: { mfaToken?: string; error?: string } | null = null;
        try {
          d = raw ? JSON.parse(raw) : null;
        } catch {
          d = null;
        }
        if (cancelled) return;
        if (r.ok && d?.mfaToken) {
          setInternalMfaRequired(true);
          setInternalMfaToken(d.mfaToken);
          setError("");
        } else {
          setError(d?.error || "Your 2FA session expired. Please sign in again.");
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError("Could not initialize 2FA verification. Please sign in again.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [urlMfaRequired, mfaDismissed, internalMfaToken]);

  const oauthErrorParam = searchParams?.get("error");
  const oauthError = oauthErrorParam === "OAuthAccountNotLinked"
    ? "An account with this email already exists. Please sign in again to link your accounts."
    : oauthErrorParam
    ? `Authentication error (${oauthErrorParam}). Please try again.`
    : null;

  async function performLogin(email?: string, pass?: string) {
    if (loading) return;
    const targetEmail = (email ?? emailInput ?? emailRef.current?.value ?? "").trim() || (emailRef.current?.value ?? "").trim();
    const targetPass = pass || passwordInput || passwordRef.current?.value || "";

    if (!targetEmail || !targetPass) {
      setError("Please enter your work email and password.");
      return;
    }

    setLoading(true);
    setError("");

    let navigating = false;
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: targetEmail, password: targetPass }),
      });

      const raw = await res.text();
      let data: Record<string, unknown> = {};
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch {
        data = {};
      }

      if (res.ok) {
        if (data.mfaRequired && typeof data.mfaToken === "string") {
          setInternalMfaRequired(true);
          setInternalMfaToken(data.mfaToken);
          setMfaCode("");
        } else {
          navigating = true;
          localStorage.setItem("user", JSON.stringify(data.user));
          window.location.href = "/dashboard";
        }
      } else {
        setError(extractErrorMessage(data, "Invalid credentials. Please try again."));
      }
    } catch (err) {
      console.error("[LOGIN_FETCH_ERR]", err);
      setError("Connection error. Please try again.");
    } finally {
      if (!navigating) {
        setLoading(false);
      }
    }
  }

  // Handle URL credentials (e.g. if browser previously fell back to GET navigation)
  React.useEffect(() => {
    const qEmail = searchParams?.get("email");
    const qPassword = searchParams?.get("password");
    if (qEmail && qPassword) {
      if (typeof window !== "undefined") {
        window.history.replaceState({}, "", "/login");
      }
      performLogin(qEmail, qPassword);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSubmit(e?: React.FormEvent) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    await performLogin();
  }

  async function handleMfaSubmit(e?: React.FormEvent) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (loading) return;
    const cleanCode = mfaCode.replace(/\s+/g, "");
    if (!mfaToken) {
      setError("Your 2FA session expired. Please return to credentials and sign in again.");
      return;
    }
    if (cleanCode.length < 6) {
      setError("Please enter the 6-digit verification code.");
      return;
    }

    setLoading(true);
    setError("");

    let navigating = false;
    try {
      const res = await fetch("/api/auth/2fa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ code: cleanCode, mfaToken }),
      });
      const raw = await res.text();
      let data: Record<string, unknown> = {};
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch {
        data = {};
      }
      if (res.ok) {
        navigating = true;
        localStorage.setItem("user", JSON.stringify(data.user));
        window.location.href = "/dashboard";
      } else {
        setError(extractErrorMessage(data, "Invalid security code."));
      }
    } catch {
      setError("MFA synchronization failed.");
    } finally {
      if (!navigating) {
        setLoading(false);
      }
    }
  }

  return (
    <AuthSplitLayout headline="Continuous endpoint observability & architectural guard.">
      <div className="space-y-6">
        <div className="space-y-1.5">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            {mfaRequired ? "Two-Factor Verification" : "Sign in to NexPulse"}
          </h1>
          <p className="text-[13px] text-muted-foreground">
            {mfaRequired
              ? "Enter the 6-digit authenticator code from your device."
              : "Enter your credentials to access your infrastructure console."}
          </p>
        </div>

        {oauthError && (
          <div className="flex items-start gap-2.5 p-3 rounded-md text-[13px] bg-rose-500/10 border border-rose-500/20 text-rose-500">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{oauthError}</span>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2.5 p-3 rounded-md text-[13px] bg-rose-500/10 border border-rose-500/20 text-rose-500">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {!mfaRequired ? (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-2.5">
              <Button
                type="button"
                variant="outline"
                className="w-full text-xs font-medium"
                disabled={oauthProvider !== null || loading}
                onClick={() => {
                  setOauthProvider("github");
                  signIn("github", { callbackUrl: "/dashboard" });
                }}
              >
                {oauthProvider === "github" ? (
                  <Loader2 className="h-3.5 w-3.5 mr-2 animate-spin" />
                ) : (
                  <svg className="h-3.5 w-3.5 mr-2" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/>
                  </svg>
                )}
                GitHub
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full text-xs font-medium"
                disabled={oauthProvider !== null || loading}
                onClick={() => {
                  setOauthProvider("google");
                  signIn("google", { callbackUrl: "/dashboard" });
                }}
              >
                {oauthProvider === "google" ? (
                  <Loader2 className="h-3.5 w-3.5 mr-2 animate-spin" />
                ) : (
                  <svg className="h-3.5 w-3.5 mr-2" viewBox="0 0 24 24">
                    <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
                    <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                  </svg>
                )}
                Google
              </Button>
            </div>

            <div className="relative flex items-center justify-center">
              <div className="absolute inset-0 border-t border-border" />
              <span className="relative bg-background px-3 text-xs text-muted-foreground font-mono">
                or with credentials
              </span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleSubmit(e);
              }}
              className="space-y-4"
            >
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground" htmlFor="email">
                  Work Email
                </label>
                <Input
                  ref={emailRef}
                  id="email"
                  name="email"
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleSubmit();
                    }
                  }}
                  placeholder="name@company.com"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-foreground" htmlFor="password">
                    Password
                  </label>
                  <Link
                    href="/forgot-password"
                    className="text-[12px] text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Forgot password?
                  </Link>
                </div>
                <PasswordInput 
                  ref={passwordRef}
                  id="password" 
                  name="password" 
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleSubmit();
                    }
                  }}
                  required 
                />
              </div>

              <Button
                type="button"
                onClick={() => handleSubmit()}
                className="w-full"
                disabled={loading}
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Sign In with Credentials"}
              </Button>
            </form>

            {process.env.NODE_ENV !== "production" && (
              <div className="pt-2">
                <Link
                  href="/api/auth/dev-login"
                  prefetch={false}
                  className="w-full h-9 flex items-center justify-center gap-2 rounded-ui border border-border bg-muted/40 hover:bg-muted text-xs font-mono text-muted-foreground hover:text-foreground transition-all"
                >
                  <span>One-Click Dev Access (Admin)</span>
                </Link>
              </div>
            )}
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              e.stopPropagation();
              handleMfaSubmit(e);
            }}
            className="space-y-5"
          >
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground block text-center">
                Security Verification Code
              </label>
              <Input
                value={mfaCode || ""}
                onChange={(e) => setMfaCode(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && mfaCode.length >= 6) {
                    e.preventDefault();
                    handleMfaSubmit(e);
                  }
                }}
                placeholder="000000"
                maxLength={6}
                autoFocus
                className="text-center tracking-[0.5em] font-mono h-11 text-lg"
              />
            </div>

            <Button
              type="button"
              onClick={() => handleMfaSubmit()}
              className="w-full"
              disabled={loading || mfaCode.length < 6 || !mfaToken}
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Verify Code & Proceed"}
            </Button>

            <button
              type="button"
              onClick={() => {
                setMfaDismissed(true);
                setInternalMfaRequired(false);
                setInternalMfaToken("");
                setMfaCode("");
                setError("");
                if (urlMfaRequired) {
                  router.replace("/login");
                }
              }}
              className="text-xs text-muted-foreground hover:text-foreground w-full text-center transition-colors pt-2 cursor-pointer"
            >
              ← Back to credentials
            </button>
          </form>
        )}

        {!mfaRequired && (
          <p className="text-center text-[13px] text-muted-foreground pt-2">
            Don&apos;t have an account?{" "}
            <Link href="/register" className="font-medium text-foreground hover:underline">
              Sign up
            </Link>
          </p>
        )}
      </div>
    </AuthSplitLayout>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>}>
      <LoginForm />
    </React.Suspense>
  );
}
