"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ProfileForm } from "@/components/ProfileForm";
import { defaultProfile, loadOnboardingState, loadProfile, saveOnboardingState, saveProfile } from "@/lib/localStorage";
import { supabaseBrowser } from "@/lib/supabase/client";
import { UserProfile } from "@/lib/types";
import { useLang } from "@/lib/i18n";

export default function ProfilePage() {
  const router = useRouter();
  const { lang, setLang, t } = useLang();
  const p = t.profile;

  const [profile, setProfile] = useState<UserProfile>(defaultProfile);
  const [savedProfile, setSavedProfile] = useState<UserProfile>(defaultProfile);
  const [saveState, setSaveState] = useState<"idle" | "saved">("idle");
  const [pasteText, setPasteText] = useState("");
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState("");
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(async () => {
      const client = supabaseBrowser;
      if (!client) return;
      const { data } = await client.auth.getSession();
      if (!data.session) { router.replace("/onboarding"); return; }
      if (!loadOnboardingState().onboardingFinished) { router.replace("/onboarding"); return; }
      const saved = loadProfile();
      setProfile(saved);
      setSavedProfile(saved);
      if (saved.fullName || saved.summary || saved.skills.length > 0) setShowForm(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [router]);

  // Full parse — called from the initial paste box
  const handleParse = async () => {
    if (!pasteText.trim()) return;
    setParsing(true);
    setParseError("");
    try {
      const res = await fetch("/api/parse-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: pasteText, mode: "full" }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        throw new Error(err.error ?? "Parse failed");
      }
      const data = (await res.json()) as { profile: UserProfile };
      setProfile(data.profile);
      setPasteText("");
      setShowForm(true);
    } catch (e) {
      setParseError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setParsing(false);
    }
  };

  // Partial update — called from the re-parse strip when form is already shown
  const handleReparse = async () => {
    if (!pasteText.trim()) return;
    setParsing(true);
    setParseError("");
    try {
      const res = await fetch("/api/parse-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: pasteText,
          mode: "update",
          existingSkills: profile.skills,
        }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        throw new Error(err.error ?? "Parse failed");
      }
      const data = (await res.json()) as { profile: UserProfile };
      const patch = data.profile;

      // Merge: only overwrite fields that Claude actually filled in
      setProfile((prev) => ({
        fullName:   patch.fullName   || prev.fullName,
        email:      patch.email      || prev.email,
        phone:      patch.phone      || prev.phone,
        location:   patch.location   || prev.location,
        linkedIn:   patch.linkedIn   || prev.linkedIn,
        website:    patch.website    || prev.website,
        summary:    patch.summary    || prev.summary,
        // Append new skills (deduplicated)
        skills: [...new Set([...prev.skills, ...patch.skills])],
        // Append new languages (deduplicated)
        languages: [...new Set([...prev.languages, ...patch.languages])],
        // Append new experience entries
        experience: patch.experience.length
          ? [...prev.experience, ...patch.experience]
          : prev.experience,
        // Append new education entries
        education: patch.education.length
          ? [...prev.education, ...patch.education]
          : prev.education,
      }));

      setPasteText("");
    } catch (e) {
      setParseError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setParsing(false);
    }
  };

  const handleSave = () => {
    saveProfile(profile);
    const state = loadOnboardingState();
    saveOnboardingState({ ...state, accountCreated: true, profileCompleted: true, completedAt: state.completedAt ?? new Date().toISOString() });
    setSavedProfile(profile);
    setSaveState("saved");
    window.setTimeout(() => setSaveState("idle"), 1500);
  };

  const isDirty = JSON.stringify(profile) !== JSON.stringify(savedProfile);

  return (
    <>
      <header className="page-header">
        <div className="page-body mx-auto">
          <div className="eyebrow" style={{ marginBottom: 8 }}>{p.eyebrow}</div>
          <div className="page-header-row">
            <div>
              <h1 className="page-title">{p.title}</h1>
              <p className="page-sub">{p.sub}</p>
            </div>
            <div className="page-actions">
              {/* Language toggle */}
              <div className="tabs">
                <div className={`tab ${lang === "en" ? "active" : ""}`} onClick={() => setLang("en")}>EN</div>
                <div className={`tab ${lang === "no" ? "active" : ""}`} onClick={() => setLang("no")}>NO</div>
              </div>
              {showForm && isDirty && <button className="btn btn-ghost" onClick={() => setProfile(savedProfile)}>{p.discard}</button>}
              {showForm && <button className="btn btn-primary" onClick={handleSave}>{saveState === "saved" ? p.saved : p.save}</button>}
            </div>
          </div>
        </div>
      </header>

      <div className="page-body mx-auto">
        {!showForm && (
          <div style={{ maxWidth: 680, margin: "0 auto 40px" }}>
            <div className="card card-pad-lg">
              <div className="eyebrow" style={{ marginBottom: 10 }}>{p.quickImport}</div>
              <div className="h-2" style={{ marginBottom: 12 }}>{p.pasteTitle}</div>
              <p className="muted" style={{ fontSize: 13.5, marginBottom: 22, lineHeight: 1.65 }}>{p.pasteSub}</p>
              <textarea
                className="textarea"
                style={{ minHeight: 260 }}
                placeholder={`Maya Chen\nSan Francisco · maya@hey.com · mayachen.com\n\nSenior Product Designer with 7 years in AI tools…\n\nExperience\n• Lead Designer, Anthropic (2022–present)\n\nSkills: Figma, React, user research\nLanguages: English, Norwegian`}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
              />
              {parseError && <div className="banner" style={{ marginTop: 14 }}>{parseError}</div>}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 18 }}>
                <button className="btn btn-ghost" onClick={() => setShowForm(true)} style={{ fontSize: 13, color: "var(--ink-3)" }}>
                  {p.skipManual}
                </button>
                <button className="btn btn-accent" onClick={handleParse} disabled={!pasteText.trim() || parsing}>
                  {parsing ? (
                    <><div className="spinner on-dark" style={{ width: 13, height: 13 }} />{p.parsing}</>
                  ) : (
                    <>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z" />
                        <path d="M19 14l.8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8z" />
                      </svg>
                      {p.parseBtn}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {showForm && (
          <div className="card" style={{ padding: "14px 20px", marginBottom: 28, display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <input className="input" style={{ fontSize: 13 }} placeholder={p.reParsePlaceholder}
                value={pasteText} onChange={(e) => setPasteText(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && pasteText.trim()) { e.preventDefault(); void handleReparse(); } }} />
            </div>
            <button className="btn btn-outline" onClick={handleReparse} disabled={!pasteText.trim() || parsing} style={{ flexShrink: 0 }}>
              {parsing
                ? <><div className="spinner" style={{ width: 12, height: 12 }} />{p.parsing}</>
                : <><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z" /></svg>{p.reParse}</>}
            </button>
          </div>
        )}

        {showForm && (
          <ProfileForm profile={profile} onChange={setProfile} onSave={handleSave} saveState={saveState} />
        )}
      </div>
    </>
  );
}
