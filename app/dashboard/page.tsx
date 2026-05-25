"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { loadApplicationHistory, loadOnboardingState, loadProfile } from "@/lib/localStorage";
import { supabaseBrowser } from "@/lib/supabase/client";

export default function DashboardPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [jobCount, setJobCount] = useState(0);
  const [savedCount, setSavedCount] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const client = supabaseBrowser;
      if (!client) {
        return;
      }

      client.auth.getSession().then(({ data }) => {
        if (!data.session) {
          router.replace("/onboarding");
          return;
        }

        if (!loadOnboardingState().onboardingFinished) {
          router.replace("/onboarding");
          return;
        }

        const profile = loadProfile();
        setProfileName(profile.fullName || data.session.user.user_metadata.full_name || data.session.user.email || "Builder");
        setJobCount(profile.experience.length + profile.skills.length + profile.languages.length);
        setSavedCount(loadApplicationHistory().length);
        setReady(true);
      });
    }, 0);

    return () => window.clearTimeout(timer);
  }, [router]);

  if (!ready) {
    return <div className="page-body mx-auto">Loading dashboard…</div>;
  }

  return (
    <>
      <header className="page-header">
        <div className="page-body mx-auto">
          <div className="page-header-row">
            <div>
              <div className="eyebrow">04 — Dashboard</div>
              <h1 className="page-title">Welcome, {profileName}.</h1>
              <p className="page-sub">Your workspace is ready. Start with a job description, review your profile, or revisit past applications.</p>
            </div>
            <div className="page-actions">
              <button className="btn btn-outline" onClick={() => router.push("/profile")}>Edit profile</button>
              <button className="btn btn-primary" onClick={() => router.push("/job")}>Add job</button>
            </div>
          </div>
        </div>
      </header>

      <div className="page-body mx-auto">
        <div className="grid gap-6 lg:grid-cols-3">
          <section className="card card-pad lg:col-span-2">
            <h2 className="h-3">Workspace overview</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              <div className="card p-4"><div className="stat-num">{jobCount}</div><div className="stat-lbl">Profile data points</div></div>
              <div className="card p-4"><div className="stat-num">{savedCount}</div><div className="stat-lbl">Applications</div></div>
              <div className="card p-4"><div className="stat-num">100%</div><div className="stat-lbl">Workspace ready</div></div>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <button className="btn btn-accent" onClick={() => router.push("/job")}>Start a new application</button>
              <button className="btn btn-outline" onClick={() => router.push("/history")}>Open history</button>
              <button className="btn btn-outline" onClick={() => router.push("/profile")}>Review profile</button>
            </div>
          </section>

          <aside className="stack">
            <div className="card card-pad">
              <div className="eyebrow">Quick start</div>
              <ul className="mt-3 space-y-2 text-sm text-[var(--ink-2)]">
                <li>• Paste a job URL or description</li>
                <li>• Generate a tailored cover letter</li>
                <li>• Save, copy, or export drafts</li>
              </ul>
            </div>
            <div className="card card-pad">
              <div className="eyebrow">Tip</div>
              <p className="mt-3 muted">Keep your profile updated as you apply so the AI can keep matching your latest experience.</p>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
