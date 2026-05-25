"use client";

import { useEffect, useState } from "react";
import { loadApplicationHistory, saveApplicationHistory } from "@/lib/localStorage";
import { GeneratedApplication } from "@/lib/types";
import { useLang } from "@/lib/i18n";

type Filter = "all" | "top";

export default function HistoryPage() {
  const { t } = useLang();
  const h = t.history;

  const [items, setItems] = useState<GeneratedApplication[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const history = loadApplicationHistory();
      setItems(history);
      setSelectedId(history[0]?.id ?? null);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 1800);
    return () => clearTimeout(t);
  }, [toast]);

  const filtered = items.filter((item) => {
    if (filter === "top" && item.matchScore < 70) return false;
    if (query && !(item.jobTitle + item.company).toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  const selected = items.find((i) => i.id === selectedId) ?? null;
  const avg = items.length ? Math.round(items.reduce((s, i) => s + i.matchScore, 0) / items.length) : 0;
  const topCount = items.filter((i) => i.matchScore >= 70).length;

  const handleCopy = async () => {
    if (!selected?.content.trim()) return;
    await navigator.clipboard.writeText(selected.content);
    setToast(h.copiedToClipboard);
  };

  const handleDelete = (id: string) => {
    const next = items.filter((i) => i.id !== id);
    setItems(next); saveApplicationHistory(next);
    if (selectedId === id) setSelectedId(next[0]?.id ?? null);
  };

  const handleDuplicate = () => {
    if (!selected) return;
    const dup: GeneratedApplication = { ...selected, id: crypto.randomUUID(), createdAt: new Date().toISOString(), jobTitle: `${selected.jobTitle} (copy)` };
    const next = [dup, ...items];
    setItems(next); setSelectedId(dup.id); saveApplicationHistory(next);
  };

  const handleExport = () => {
    if (!selected) return;
    const blob = new Blob([selected.content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${selected.jobTitle || "application"}.txt`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <header className="page-header">
        <div className="page-body mx-auto">
          <div className="eyebrow" style={{ marginBottom: 8 }}>{h.eyebrow}</div>
          <div className="page-header-row">
            <div>
              <h1 className="page-title">{h.title}</h1>
              <p className="page-sub">{h.sub}</p>
            </div>
            <div className="page-actions">
              <div style={{ position: "relative" }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"
                  style={{ position: "absolute", top: "50%", left: 10, transform: "translateY(-50%)", color: "var(--ink-3)", pointerEvents: "none" }}>
                  <circle cx="11" cy="11" r="7" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input className="input" style={{ paddingLeft: 30, width: 220, fontSize: 13 }}
                  placeholder={h.searchPlaceholder} value={query} onChange={(e) => setQuery(e.target.value)} />
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="page-body mx-auto">
        {/* Stats strip */}
        <div className="card card-pad" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", marginBottom: 28 }}>
          {[
            { n: items.length, label: h.applications, tint: false },
            { n: `${avg}%`, label: h.avgMatch, tint: true },
            { n: topCount, label: h.topFits, tint: false },
            { n: items.length > 0 ? new Date(items[0].createdAt).toLocaleDateString("en", { month: "short", day: "numeric" }) : "—", label: h.latest, tint: false },
          ].map(({ n, label, tint }, i) => (
            <div key={label} style={{ padding: "4px 18px", borderRight: i < 3 ? "1px solid var(--line)" : "none" }}>
              <div className="stat-num" style={{ color: tint ? "var(--accent)" : "var(--ink)" }}>{n}</div>
              <div className="stat-lbl">{label}</div>
            </div>
          ))}
        </div>

        {items.length === 0 ? (
          <div className="empty">
            <div className="h-3" style={{ marginBottom: 10 }}>{h.empty}</div>
            <div className="muted" style={{ fontSize: 13 }}>{h.emptySub}</div>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1.6fr)", gap: 24, alignItems: "start" }}>
            {/* List */}
            <div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                <div className="tabs">
                  <div className={`tab ${filter === "all" ? "active" : ""}`} onClick={() => setFilter("all")}>
                    {h.tabAll} <span className="mono" style={{ opacity: 0.6, marginLeft: 6 }}>{items.length}</span>
                  </div>
                  <div className={`tab ${filter === "top" ? "active" : ""}`} onClick={() => setFilter("top")}>{h.tabTop}</div>
                </div>
                <div className="muted mono" style={{ fontSize: 10 }}>{h.newestFirst}</div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {filtered.map((item) => (
                  <div key={item.id} className="history-card" onClick={() => setSelectedId(item.id)}
                    style={{ border: selectedId === item.id ? "1px solid var(--ink)" : undefined }}>
                    <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                      <div style={{ width: 36, height: 36, borderRadius: 8, background: "var(--bg-2)", display: "grid", placeItems: "center", flexShrink: 0, fontFamily: "var(--font-geist-mono), monospace", fontWeight: 700, fontSize: 13, color: "var(--ink-2)" }}>
                        {(item.company || item.jobTitle).charAt(0).toUpperCase()}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: 13.5, letterSpacing: "-0.005em", marginBottom: 4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.jobTitle}</div>
                        <div className="muted" style={{ fontSize: 12 }}>{item.company || "—"} · {new Date(item.createdAt).toLocaleDateString("en", { month: "short", day: "numeric" })}</div>
                      </div>
                      <div style={{ textAlign: "right", flexShrink: 0 }}>
                        <div style={{ fontSize: 17, fontWeight: 600, letterSpacing: "-0.02em", color: item.matchScore >= 70 ? "var(--accent)" : "var(--ink)" }}>
                          {item.matchScore}<span style={{ fontSize: 11, color: "var(--ink-3)", marginLeft: 1 }}>%</span>
                        </div>
                        <div className="mono" style={{ fontSize: 9, color: "var(--ink-3)", letterSpacing: "0.08em" }}>{h.match}</div>
                      </div>
                    </div>
                  </div>
                ))}
                {filtered.length === 0 && (
                  <div className="empty">
                    <div className="h-3" style={{ marginBottom: 8 }}>{h.noMatch}</div>
                    <div className="muted" style={{ fontSize: 13 }}>{h.noMatchSub} {items.length}.</div>
                  </div>
                )}
              </div>
            </div>

            {/* Selected letter */}
            {selected && (
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {/* Title block — full width, then buttons on their own row */}
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <div>
                    <div className="h-2">{selected.jobTitle}</div>
                    <div className="muted" style={{ marginTop: 10 }}>{selected.company || "—"}</div>
                    <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                      <span className="chip chip-accent">Match {selected.matchScore}%</span>
                      {selected.missingSkills.length > 0 && <span className="chip">{selected.missingSkills.length} {h.gaps}</span>}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button className="btn btn-outline btn-sm" onClick={handleCopy}>{h.copy}</button>
                    <button className="btn btn-outline btn-sm" onClick={handleExport}>{h.export}</button>
                    <button className="btn btn-outline btn-sm" onClick={handleDuplicate}>{h.duplicate}</button>
                    <button className="btn btn-ghost btn-sm" style={{ color: "var(--danger)" }} onClick={() => handleDelete(selected.id)}>{h.delete}</button>
                  </div>
                </div>
                <textarea className="textarea" style={{ minHeight: 400 }} value={selected.content}
                  onChange={(e) => {
                    const next = items.map((i) => i.id === selected.id ? { ...i, content: e.target.value } : i);
                    setItems(next); saveApplicationHistory(next);
                  }} />
              </div>
            )}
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
