"use client";

import { useEffect, useRef, useState } from "react";
import { createMatchAnalysis, parseJobDescription } from "@/lib/job-utils";
import { defaultProfile, loadApplicationHistory, loadProfile, saveApplicationHistory } from "@/lib/localStorage";
import { GeneratedApplication, JobDetails, MatchAnalysis, UserProfile } from "@/lib/types";
import { useLang } from "@/lib/i18n";

type Stage = "idle" | "parsing" | "parsed" | "generating" | "done";
type ToneType = "professional" | "confident" | "warm" | "concise";
type LengthType = "short" | "standard" | "detailed";

function TweakControls({ tone, setTone, length, setLength, instructions, setInstructions, toneLabel, lengthLabel, instructionsLabel, instructionsPlaceholder, toneLabels, lengthLabels }: {
  tone: ToneType; setTone: (t: ToneType) => void;
  length: LengthType; setLength: (l: LengthType) => void;
  instructions: string; setInstructions: (v: string) => void;
  toneLabel: string; lengthLabel: string;
  instructionsLabel: string; instructionsPlaceholder: string;
  toneLabels: Record<ToneType, string>;
  lengthLabels: Record<LengthType, string>;
}) {
  const pill = (active: boolean) => ({
    padding: "5px 12px",
    borderRadius: 6,
    border: `1px solid ${active ? "var(--ink)" : "var(--line-2)"}`,
    background: active ? "var(--ink)" : "var(--surface)",
    color: active ? "white" : "var(--ink-2)",
    fontSize: 12,
    fontWeight: 500,
    cursor: "pointer",
    transition: "all .12s",
    lineHeight: 1,
  } as React.CSSProperties);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <span className="mono" style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--ink-3)", minWidth: 52, flexShrink: 0 }}>{toneLabel}</span>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {(["professional", "confident", "warm", "concise"] as ToneType[]).map((t) => (
            <button key={t} type="button" style={pill(tone === t)} onClick={() => setTone(t)}>{toneLabels[t]}</button>
          ))}
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <span className="mono" style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--ink-3)", minWidth: 52, flexShrink: 0 }}>{lengthLabel}</span>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {(["short", "standard", "detailed"] as LengthType[]).map((l) => (
            <button key={l} type="button" style={pill(length === l)} onClick={() => setLength(l)}>{lengthLabels[l]}</button>
          ))}
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <span className="mono" style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--ink-3)" }}>{instructionsLabel}</span>
        <textarea
          className="textarea"
          style={{ minHeight: 72, fontSize: 13, lineHeight: 1.55, resize: "vertical" }}
          placeholder={instructionsPlaceholder}
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
        />
      </div>
    </div>
  );
}

function StepRow({ label, state, meta }: { label: string; state: "idle" | "active" | "done"; meta: string }) {
  return (
    <div className={`step ${state === "done" ? "done" : state === "active" ? "active" : "idle"}`}>
      <div className="ico">
        {state === "done" && (
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12" /></svg>
        )}
        {state === "active" && <div className="pulse-dot" style={{ width: 8, height: 8 }} />}
      </div>
      <span className="label">{label}</span>
      <span className="meta">{state === "active" ? "…" : meta}</span>
    </div>
  );
}

function MatchGauge({ score, size = 120 }: { score: number; size?: number }) {
  const r = size / 2 - 10;
  const c = 2 * Math.PI * r;
  const filled = (Math.max(0, Math.min(100, score)) / 100) * c;
  return (
    <div className="gauge" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <defs>
          <linearGradient id="gaugeGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="oklch(0.52 0.13 158)" />
            <stop offset="100%" stopColor="oklch(0.6 0.13 175)" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--bg-2)" strokeWidth="10" fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke="url(#gaugeGrad)" strokeWidth="10" fill="none"
          strokeLinecap="round" strokeDasharray={`${filled} ${c - filled}`} />
      </svg>
      <div className="gauge-num">
        <div className="n" style={{ fontSize: 34 }}>{score}</div>
        <div className="pct">MATCH</div>
      </div>
    </div>
  );
}

export default function JobPage() {
  const { t, lang } = useLang();
  const j = t.job;

  const [profile] = useState<UserProfile>(() => {
    if (typeof window === "undefined") return defaultProfile;
    return loadProfile();
  });
  const [stage, setStage] = useState<Stage>("idle");
  const [tone, setTone] = useState<ToneType>("confident");
  const [length, setLength] = useState<LengthType>("standard");
  const [instructions, setInstructions] = useState("");
  const [inputMode, setInputMode] = useState<"url" | "paste">("url");
  const [jobUrl, setJobUrl] = useState("");
  const [rawDescription, setRawDescription] = useState("");
  const [parsedJob, setParsedJob] = useState<JobDetails | null>(null);
  const [analysis, setAnalysis] = useState<MatchAnalysis | null>(null);
  const [letter, setLetter] = useState("");
  const [streamProgress, setStreamProgress] = useState(0);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [parseSteps, setParseSteps] = useState<{ fetch: "idle" | "active" | "done"; parse: "idle" | "active" | "done"; match: "idle" | "active" | "done" }>({ fetch: "idle", parse: "idle", match: "idle" });
  const abortRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 1800);
    return () => clearTimeout(t);
  }, [toast]);

  const profileReady = Boolean(profile.fullName.trim());
  const urlReady = jobUrl.trim().length > 8;
  const pasteReady = rawDescription.trim().length > 60;

  const reset = () => {
    abortRef.current?.();
    setStage("idle"); setParsedJob(null); setAnalysis(null);
    setLetter(""); setStreamProgress(0); setError("");
    setParseSteps({ fetch: "idle", parse: "idle", match: "idle" });
  };

  const handleParse = async () => {
    if (inputMode === "paste") {
      setStage("parsing");
      setParseSteps({ fetch: "done", parse: "active", match: "idle" });
      await new Promise((r) => setTimeout(r, 600));
      setParseSteps({ fetch: "done", parse: "done", match: "active" });
      const parsed = parseJobDescription(rawDescription);
      await new Promise((r) => setTimeout(r, 500));
      const match = createMatchAnalysis(profile, parsed);
      setParseSteps({ fetch: "done", parse: "done", match: "done" });
      await new Promise((r) => setTimeout(r, 300));
      setParsedJob(parsed); setAnalysis(match); setStage("parsed");
      return;
    }
    if (!jobUrl.trim()) return;
    setStage("parsing");
    setParseSteps({ fetch: "active", parse: "idle", match: "idle" });
    setError("");
    try {
      const res = await fetch("/api/fetch-job", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: jobUrl }),
      });
      setParseSteps({ fetch: "done", parse: "active", match: "idle" });
      if (!res.ok) {
        const body = (await res.json()) as { error?: string };
        throw new Error(body.error ?? "Could not fetch job URL");
      }
      const data = (await res.json()) as { description: string; details: JobDetails };
      setRawDescription(data.description);
      setParseSteps({ fetch: "done", parse: "done", match: "active" });
      await new Promise((r) => setTimeout(r, 400));
      const match = createMatchAnalysis(profile, data.details);
      setParseSteps({ fetch: "done", parse: "done", match: "done" });
      await new Promise((r) => setTimeout(r, 300));
      setParsedJob(data.details); setAnalysis(match); setStage("parsed");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to fetch job");
      setStage("idle");
      setParseSteps({ fetch: "idle", parse: "idle", match: "idle" });
    }
  };

  const handleGenerate = async () => {
    if (!parsedJob) return;
    abortRef.current?.();
    setStage("generating"); setLetter(""); setStreamProgress(0); setError("");
    let stopped = false;
    abortRef.current = () => { stopped = true; };
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile, job: parsedJob, analysis, tone, length, lang, instructions: instructions.trim() || undefined }),
      });
      if (!res.ok || !res.body) throw new Error("Unable to generate");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let text = ""; let chunks = 0;
      while (!stopped) {
        const { done, value } = await reader.read();
        if (done) break;
        text += decoder.decode(value, { stream: true });
        chunks++;
        setLetter(text);
        setStreamProgress(Math.min(95, chunks * 3));
      }
      if (!stopped) { setStreamProgress(100); setStage("done"); persistGenerated(text); }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed");
      setStage("parsed");
    }
  };

  const persistGenerated = (content: string) => {
    if (!parsedJob || !content.trim()) return;
    const item: GeneratedApplication = {
      id: crypto.randomUUID(), createdAt: new Date().toISOString(),
      jobTitle: parsedJob.title, company: parsedJob.company,
      content, matchScore: analysis?.score ?? 0, missingSkills: analysis?.missingSkills ?? [],
    };
    saveApplicationHistory([item, ...loadApplicationHistory()].slice(0, 40));
  };

  const wordCount = letter.trim() ? letter.trim().split(/\s+/).length : 0;
  const isGenerating = stage === "generating";
  const isDone = stage === "done";

  return (
    <>
      <header className="page-header">
        <div className="page-body mx-auto">
          <div className="eyebrow" style={{ marginBottom: 12 }}>
            {stage === "idle" || stage === "parsing" ? j.eyebrow : j.eyebrowGen}
          </div>
          <div className="page-header-row">
            <div>
              <h1 className="page-title">
                {stage === "idle" || stage === "parsing" ? j.title : (parsedJob?.title ?? j.title)}
              </h1>
              <p className="page-sub">
                {stage === "idle" || stage === "parsing" ? j.sub : (parsedJob?.company ?? "")}
              </p>
            </div>
            {stage !== "idle" && stage !== "parsing" && (
              <div className="page-actions">
                <button className="btn btn-ghost" onClick={reset}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                  {j.startOver}
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="page-body mx-auto">

        {/* ── IDLE ── */}
        {stage === "idle" && (
          <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: 24, alignItems: "start" }}>
            {/* Input card */}
            <div className="card card-pad-lg" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div className="h-2">{j.jobSource}</div>
                <div className="tabs">
                  <div className={`tab ${inputMode === "url" ? "active" : ""}`} onClick={() => setInputMode("url")}>URL</div>
                  <div className={`tab ${inputMode === "paste" ? "active" : ""}`} onClick={() => setInputMode("paste")}>Paste</div>
                </div>
              </div>

              {inputMode === "url" ? (
                <div className="field">
                  <label className="field-label">{j.urlLabel}</label>
                  <p className="field-hint">{j.urlHint}</p>
                  <div style={{ position: "relative", marginTop: 4 }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                      style={{ position: "absolute", top: "50%", left: 12, transform: "translateY(-50%)", color: "var(--ink-3)", pointerEvents: "none" }}>
                      <path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1" /><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" />
                    </svg>
                    <input className="input" style={{ paddingLeft: 34 }}
                      placeholder="https://company.com/careers/role"
                      value={jobUrl} onChange={(e) => setJobUrl(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter" && urlReady) void handleParse(); }} />
                  </div>
                </div>
              ) : (
                <div className="field">
                  <label className="field-label">{j.pasteLabel}</label>
                  <p className="field-hint">{j.pasteHint}</p>
                  <textarea className="textarea mono" style={{ minHeight: 200, marginTop: 4 }}
                    value={rawDescription} onChange={(e) => setRawDescription(e.target.value)}
                    placeholder={"Senior Product Designer\nAnthropicSan Francisco, CA\n\nWe're looking for…"} />
                </div>
              )}

              {error && <div className="banner">{error}</div>}

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--ink-3)", fontSize: 12.5 }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round">
                    <circle cx="12" cy="12" r="9" /><polyline points="8 12 11 15 16 9" />
                  </svg>
                  {profileReady ? `${j.profileLoaded} — ${profile.fullName}` : j.noProfile}
                </div>
                <button className="btn btn-primary" onClick={handleParse}
                  disabled={inputMode === "url" ? !urlReady : !pasteReady}>
                  {j.parse}
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
                  </svg>
                </button>
              </div>
            </div>

            {/* How it works */}
            <div className="card card-pad-lg">
              <div className="eyebrow" style={{ marginBottom: 16 }}>{j.howItWorks}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                {[
                  { n: 1, title: j.step1title, body: j.step1body },
                  { n: 2, title: j.step2title, body: j.step2body },
                  { n: 3, title: j.step3title, body: j.step3body },
                ].map(({ n, title, body }) => (
                  <div key={n} style={{ display: "flex", gap: 14 }}>
                    <div style={{ width: 26, height: 26, borderRadius: "50%", border: "1px solid var(--line-2)", display: "grid", placeItems: "center", fontFamily: "var(--font-geist-mono), monospace", fontSize: 11, color: "var(--ink-2)", flexShrink: 0 }}>{n}</div>
                    <div>
                      <div style={{ fontWeight: 500, fontSize: 13.5, marginBottom: 6 }}>{title}</div>
                      <div className="muted" style={{ fontSize: 12.5, lineHeight: 1.5 }}>{body}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── PARSING ── */}
        {stage === "parsing" && (
          <div style={{ maxWidth: 480, margin: "56px auto 0", textAlign: "center" }}>
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 32 }}>
              <div className="spinner" style={{ width: 32, height: 32, borderWidth: 3 }} />
            </div>
            {/* Inline styles instead of .h-1 to guarantee rendering */}
            <p style={{ margin: "0 0 16px", padding: 0, fontWeight: 600, fontSize: 30, lineHeight: 1.3, letterSpacing: "-0.02em", color: "var(--ink)" }}>{j.reading}</p>
            <p className="muted" style={{ margin: "0 0 36px", padding: 0, fontSize: 14, lineHeight: 1.6 }}>{j.readingWait}</p>
            <div className="card card-pad" style={{ textAlign: "left" }}>
              <StepRow label={j.stepFetch} state={parseSteps.fetch} meta="ok" />
              <StepRow label={j.stepParse} state={parseSteps.parse} meta="title · requirements · qualifications" />
              <StepRow label={j.stepMatch} state={parseSteps.match} meta="scored" />
            </div>
          </div>
        )}

        {/* ── PARSED / GENERATING / DONE ── */}
        {(stage === "parsed" || isGenerating || isDone) && parsedJob && (
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1.35fr)", gap: 24, alignItems: "start" }}>

            {/* Left: context */}
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              {/* Job card */}
              <div className="card card-pad-lg">
                <div style={{ display: "flex", alignItems: "flex-start", gap: 14, marginBottom: parsedJob.requiredSkills.length ? 14 : 0 }}>
                  <div style={{ width: 44, height: 44, borderRadius: 9, background: "var(--ink)", color: "white", display: "grid", placeItems: "center", flexShrink: 0, fontFamily: "var(--font-geist-mono), monospace", fontWeight: 700, fontSize: 16 }}>
                    {parsedJob.company.charAt(0).toUpperCase()}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 16, letterSpacing: "-0.01em", lineHeight: 1.3, marginBottom: 6 }}>{parsedJob.title}</div>
                    <div className="muted" style={{ fontSize: 13 }}>{parsedJob.company}</div>
                  </div>
                </div>
                {parsedJob.requiredSkills.length > 0 && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {parsedJob.requiredSkills.slice(0, 10).map((s) => (
                      <span key={s} className="chip chip-outline" style={{ fontSize: 11.5 }}>{s}</span>
                    ))}
                  </div>
                )}
              </div>

              {/* Match */}
              {analysis && (
                <div className="card card-pad-lg">
                  <div className="eyebrow" style={{ marginBottom: 20 }}>{j.matchAnalysis}</div>
                  <div className="gauge-wrap">
                    <MatchGauge score={analysis.score} size={110} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="h-2" style={{ marginBottom: 10 }}>
                        {analysis.score >= 75 ? j.strongFit : analysis.score >= 50 ? j.decentFit : j.partialFit}
                      </div>
                      <div className="muted" style={{ fontSize: 13, lineHeight: 1.5 }}>
                        {analysis.matchingSkills.length} / {analysis.matchingSkills.length + analysis.missingSkills.length} {j.matchedOf}
                      </div>
                    </div>
                  </div>
                  {(analysis.matchingSkills.length > 0 || analysis.missingSkills.length > 0) && (
                    <>
                      <div className="divider" style={{ margin: "16px 0" }} />
                      <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                        {analysis.matchingSkills.slice(0, 5).map((s) => (
                          <div key={s} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13 }}>
                            <span className="tag-dot green" />
                            <span style={{ flex: 1, color: "var(--ink-2)" }}>{s}</span>
                            <span className="mono" style={{ fontSize: 10, color: "var(--ink-3)" }}>MATCH</span>
                          </div>
                        ))}
                        {analysis.missingSkills.slice(0, 4).map((s) => (
                          <div key={s} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13 }}>
                            <span className="tag-dot red" />
                            <span style={{ flex: 1, color: "var(--ink-3)" }}>{s}</span>
                            <span className="mono" style={{ fontSize: 10, color: "var(--ink-3)" }}>GAP</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Responsibilities */}
              {parsedJob.responsibilities.length > 0 && (
                <div className="card card-pad-lg">
                  <div className="eyebrow" style={{ marginBottom: 18 }}>{j.whatYoudOwn}</div>
                  <ul className="clean" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {parsedJob.responsibilities.slice(0, 6).map((r, i) => (
                      <li key={i} style={{ display: "flex", gap: 10, fontSize: 13.5, color: "var(--ink-2)", lineHeight: 1.5 }}>
                        <span className="mono" style={{ fontSize: 10, color: "var(--ink-4)", marginTop: 4, flexShrink: 0 }}>{String(i + 1).padStart(2, "0")}</span>
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Right: generation */}
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {stage === "parsed" && (
                <div className="card card-pad-lg" style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                  <div>
                    <p style={{ margin: "0 0 14px", padding: 0, fontFamily: "var(--font-geist-mono), monospace", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.12em", color: "var(--ink-3)" }}>03 — Tailored letter</p>
                    <p style={{ margin: "0 0 20px", padding: 0, fontWeight: 600, fontSize: 30, lineHeight: 1.3, letterSpacing: "-0.02em", color: "var(--ink)" }}>{j.readyTitle}</p>
                    <div className="muted" style={{ fontSize: 13.5, lineHeight: 1.65 }}>{j.readySub}</div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {[
                      { label: j.profileBio, value: `${profile.fullName} · ${profile.skills.length} skills` },
                      { label: j.topMatches, value: analysis?.matchingSkills.slice(0, 3).join(" · ") || "—" },
                    ].map(({ label, value }) => (
                      <div key={label} style={{ display: "flex", alignItems: "center", gap: 12, padding: "9px 14px", background: "var(--bg)", borderRadius: "var(--radius)", border: "1px solid var(--line)" }}>
                        <span className="mono" style={{ fontSize: 10, color: "var(--ink-3)", letterSpacing: "0.08em", textTransform: "uppercase", flexShrink: 0, minWidth: 80 }}>{label}</span>
                        <span style={{ fontSize: 12.5, color: "var(--ink-2)", flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{value}</span>
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" style={{ flexShrink: 0 }}><polyline points="20 6 9 17 4 12" /></svg>
                      </div>
                    ))}
                  </div>

                  <div className="divider" />

                  <TweakControls
                    tone={tone} setTone={setTone}
                    length={length} setLength={setLength}
                    instructions={instructions} setInstructions={setInstructions}
                    toneLabel={j.toneLabel} lengthLabel={j.lengthLabel}
                    instructionsLabel={j.instructionsLabel}
                    instructionsPlaceholder={j.instructionsPlaceholder}
                    toneLabels={j.tones} lengthLabels={j.lengths}
                  />

                  <button className="btn btn-accent" onClick={handleGenerate} style={{ alignSelf: "flex-start" }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                      <path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z" />
                    </svg>
                    {j.generate}
                  </button>
                </div>
              )}

              {(isGenerating || isDone) && (
                <>
                  {/* Status bar */}
                  <div className="card" style={{ padding: "12px 18px", display: "flex", alignItems: "center", gap: 14 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1 }}>
                      {isGenerating ? (
                        <><div className="pulse-dot" /><div style={{ fontWeight: 500, fontSize: 13.5 }}>{j.drafting}</div></>
                      ) : (
                        <>
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round">
                            <circle cx="12" cy="12" r="9" /><polyline points="8 12 11 15 16 9" />
                          </svg>
                          <div style={{ fontWeight: 500, fontSize: 13.5 }}>{j.draftComplete}</div>
                          <div className="mono muted" style={{ fontSize: 11, marginLeft: 4 }}>{wordCount} {j.words}</div>
                        </>
                      )}
                    </div>
                    <div style={{ width: 140 }}>
                      <div className="stream-track"><div className="stream-fill" style={{ width: `${streamProgress}%` }} /></div>
                    </div>
                    <span className="mono" style={{ fontSize: 11, color: "var(--ink-3)", width: 32, textAlign: "right" }}>{streamProgress}%</span>
                  </div>

                  {/* Tone / length controls */}
                  <div className="card" style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: 14 }}>
                    <TweakControls
                      tone={tone} setTone={setTone}
                      length={length} setLength={setLength}
                      instructions={instructions} setInstructions={setInstructions}
                      toneLabel={j.toneLabel} lengthLabel={j.lengthLabel}
                      instructionsLabel={j.instructionsLabel}
                      instructionsPlaceholder={j.instructionsPlaceholder}
                      toneLabels={j.tones} lengthLabels={j.lengths}
                    />
                    <div style={{ display: "flex", justifyContent: "flex-end" }}>
                      <button className="btn btn-outline btn-sm" onClick={handleGenerate} disabled={isGenerating}>
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                          <path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z" />
                        </svg>
                        {j.regenWithChanges}
                      </button>
                    </div>
                  </div>

                  {/* Letter */}
                  <div className="letter-doc" style={{ padding: "28px 32px" }}
                    contentEditable={!isGenerating} suppressContentEditableWarning
                    onInput={(e) => setLetter(e.currentTarget.innerText)}>
                    {letter}{isGenerating && <span className="stream-caret" />}
                  </div>

                  {/* Actions */}
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                    <button className="btn btn-outline btn-sm" onClick={handleGenerate} disabled={isGenerating}>{j.regenerate}</button>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button className="btn btn-outline btn-sm" disabled={isGenerating}
                        onClick={() => { persistGenerated(letter); setToast(j.savedToHistory); }}>{j.saveDraft}</button>
                      <button className="btn btn-primary btn-sm" disabled={isGenerating}
                        onClick={() => { navigator.clipboard?.writeText(letter); setToast(j.copiedToClipboard); }}>{j.copy}</button>
                    </div>
                  </div>
                </>
              )}

              {error && <div className="banner">{error}</div>}
            </div>
          </div>
        )}
      </div>

      {toast && (
        <div className="toast">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12" /></svg>
          {toast}
        </div>
      )}
    </>
  );
}
