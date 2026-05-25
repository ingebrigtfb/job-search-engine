"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ProfileForm } from "@/components/ProfileForm";
import { supabaseBrowser } from "@/lib/supabase/client";
import {
  createAccount,
  defaultProfile,
  finishOnboarding,
  loadAccount,
  loadOnboardingState,
  loadProfile,
  markProfileCompleted,
  saveProfile,
} from "@/lib/localStorage";
import { UserProfile } from "@/lib/types";

type OnboardingStep = 1 | 2 | 3;
type AuthMode = "signup" | "signin";

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<OnboardingStep>(1);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>("signup");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [profile, setProfile] = useState<UserProfile>(defaultProfile);
  const [saveState, setSaveState] = useState<"idle" | "saved">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(async () => {
      const client = supabaseBrowser;
      if (!client) {
        setSessionChecked(true);
        return;
      }

      const { data } = await client.auth.getSession();
      const state = loadOnboardingState();

      if (data.session) {
        if (state.onboardingFinished) {
          router.replace("/dashboard");
          return;
        }

        const savedProfile = loadProfile();
        setProfile(savedProfile);
        setFullName(savedProfile.fullName || loadAccount()?.fullName || data.session.user.user_metadata.full_name || "");
        setEmail(savedProfile.email || loadAccount()?.email || data.session.user.email || "");
        setStep(state.profileCompleted ? 3 : 2);
      }

      setSessionChecked(true);
    }, 0);

    return () => window.clearTimeout(timer);
  }, [router]);

  const stepLabel = step === 1 ? "Account setup" : step === 2 ? "Profile setup" : "Review and finish";
  const completion = Math.round(((step - 1) / 2) * 100);
  const signupComplete = Boolean(fullName.trim() && email.trim() && password.trim());
  const signinComplete = Boolean(email.trim() && password.trim());

  const handleSignUp = async () => {
    if (!signupComplete) {
      setError("Please fill out all fields.");
      return;
    }

    const client = supabaseBrowser;
    if (!client) {
      setError("Supabase is not configured.");
      return;
    }

    setError("");
    setSubmitting(true);

    const { data, error: signUpError } = await client.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    setSubmitting(false);

    if (signUpError) {
      setError(signUpError.message);
      return;
    }

    createAccount({ fullName, email });

    if (data.session) {
      setStep(2);
    } else {
      setConfirmationSent(true);
    }
  };

  const handleSignIn = async () => {
    if (!signinComplete) {
      setError("Please enter your email and password.");
      return;
    }

    const client = supabaseBrowser;
    if (!client) {
      setError("Supabase is not configured.");
      return;
    }

    setError("");
    setSubmitting(true);

    const { data, error: signInError } = await client.auth.signInWithPassword({ email, password });

    setSubmitting(false);

    if (signInError) {
      setError(signInError.message);
      return;
    }

    const state = loadOnboardingState();
    setFullName(data.user?.user_metadata?.full_name || "");
    setStep(state.profileCompleted ? 3 : 2);
  };

  const switchMode = (mode: AuthMode) => {
    setAuthMode(mode);
    setError("");
    setPassword("");
    setConfirmationSent(false);
  };

  const handleProfileSave = () => {
    saveProfile(profile);
    markProfileCompleted();
    setSaveState("saved");
    setStep(3);
    window.setTimeout(() => setSaveState("idle"), 1200);
  };

  const handleFinish = () => {
    saveProfile({
      ...profile,
      fullName: profile.fullName || fullName,
      email: profile.email || email,
    });
    finishOnboarding();
    router.push("/dashboard");
  };

  if (!sessionChecked) {
    return <div className="page-body mx-auto py-10 text-sm text-[var(--ink-2)]">Loading…</div>;
  }

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <header className="page-header border-b-0 sticky top-0">
        <div className="page-body mx-auto">
          <div className="eyebrow">00 — Get started</div>
          <div className="page-header-row">
            <div>
              <h1 className="page-title">{stepLabel}.</h1>
              <p className="page-sub">Account, profile, then review. The dashboard unlocks when the full setup is complete.</p>
            </div>
            <div className="page-actions">
              <div className="chip">{completion}%</div>
              <div className="muted">Step {step} of 3</div>
            </div>
          </div>
        </div>
      </header>

      <div className="page-body mx-auto">
        <div className="grid gap-6 lg:grid-cols-3">
          <section className="lg:col-span-2 space-y-6">
            {step === 1 && (
              <div className="card card-pad">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="h-3">{authMode === "signup" ? "Create account" : "Sign in"}</h2>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      className={`btn ${authMode === "signup" ? "btn-primary" : "btn-outline"}`}
                      onClick={() => switchMode("signup")}
                    >
                      Sign up
                    </button>
                    <button
                      type="button"
                      className={`btn ${authMode === "signin" ? "btn-primary" : "btn-outline"}`}
                      onClick={() => switchMode("signin")}
                    >
                      Sign in
                    </button>
                  </div>
                </div>

                {confirmationSent ? (
                  <div className="mt-5 space-y-4">
                    <div className="card p-5 text-center space-y-2">
                      <div className="text-2xl">✉️</div>
                      <div className="font-medium text-[var(--ink-2)]">Confirm your email</div>
                      <div className="muted">
                        We sent a confirmation link to <strong>{email}</strong>.<br />
                        Click it in your email app and you&apos;ll be brought back here automatically.
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" className="btn btn-outline" onClick={() => setConfirmationSent(false)}>
                        Back
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="mt-4 grid gap-4">
                      {authMode === "signup" && (
                        <div className="field">
                          <label className="field-label">Full name</label>
                          <input
                            className="input"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="Maya Chen"
                            autoFocus
                          />
                        </div>
                      )}
                      <div className="field">
                        <label className="field-label">Email</label>
                        <input
                          className="input"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="maya@hey.com"
                          autoFocus={authMode === "signin"}
                        />
                      </div>
                      <div className="field">
                        <label className="field-label">Password</label>
                        <input
                          className="input"
                          type="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              void (authMode === "signup" ? handleSignUp() : handleSignIn());
                            }
                          }}
                        />
                      </div>
                    </div>

                    {error && <div className="banner mt-4">{error}</div>}

                    <div className="mt-5">
                      {authMode === "signup" ? (
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={handleSignUp}
                          disabled={!signupComplete || submitting}
                        >
                          {submitting ? "Creating account…" : "Create account"}
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={handleSignIn}
                          disabled={!signinComplete || submitting}
                        >
                          {submitting ? "Signing in…" : "Sign in"}
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {step === 2 && (
              <div className="card card-pad">
                <div className="flex items-center justify-between gap-4">
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h2 className="h-3">Profile setup</h2>
                    <p className="muted mt-1">Add the details we&apos;ll use to tailor applications.</p>
                  </div>
                  <button className="btn btn-outline" style={{ flexShrink: 0 }} onClick={() => setStep(1)}>Back</button>
                </div>

                <div className="mt-5">
                  <ProfileForm profile={profile} onChange={setProfile} onSave={handleProfileSave} saveState={saveState} />
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="card card-pad">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="h-3">Review and finish</h2>
                    <p className="muted mt-1">One last check before the workspace opens.</p>
                  </div>
                  <button className="btn btn-outline" onClick={() => setStep(2)}>Edit profile</button>
                </div>

                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  <div className="card p-4">
                    <div className="eyebrow">Account</div>
                    <div className="mt-3 font-medium text-[var(--ink-2)]">{fullName || profile.fullName || "Unnamed user"}</div>
                    <div className="muted">{email || profile.email || "No email yet"}</div>
                  </div>
                  <div className="card p-4">
                    <div className="eyebrow">Profile</div>
                    <div className="mt-3 font-medium text-[var(--ink-2)]">{profile.skills.length || 0} skills · {profile.experience.length || 0} roles</div>
                    <div className="muted">{profile.summary ? "Summary added" : "Summary still empty"}</div>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  <button type="button" className="btn btn-primary" onClick={handleFinish}>Enter dashboard</button>
                  <button type="button" className="btn btn-outline" onClick={() => setStep(2)}>Review profile again</button>
                </div>
              </div>
            )}
          </section>

          <aside className="stack">
            <div className="card card-pad">
              <div className="eyebrow">Why this first</div>
              <p className="mt-3 muted">Your account is handled by Supabase auth, then we walk you through profile setup and a final review before unlocking the workspace.</p>
            </div>
            <div className="card card-pad">
              <div className="eyebrow">Next steps</div>
              <ol className="mt-3 space-y-2 text-sm text-[var(--ink-2)]">
                <li>1. Create account</li>
                <li>2. Fill in your profile</li>
                <li>3. Review and finish</li>
              </ol>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
