"use client";

import { useEffect, useRef, useState } from "react";
import { UserProfile, WorkExperience, EducationEntry } from "@/lib/types";
import { useLang } from "@/lib/i18n";

type ProfileFormProps = {
  profile: UserProfile;
  onChange: (profile: UserProfile) => void;
  onSave: () => void;
  saveState: "idle" | "saved";
};

const newId = () => Math.random().toString(36).slice(2, 11);

function TagsInput({ value, onChange, placeholder }: {
  value: string[];
  onChange: (tags: string[]) => void;
  placeholder?: string;
}) {
  const [raw, setRaw] = useState(value.join(", "));
  const focused = useRef(false);
  useEffect(() => {
    if (!focused.current) setRaw(value.join(", "));
  }, [value]);
  const commit = () => {
    focused.current = false;
    onChange(raw.split(",").map((s) => s.trim()).filter(Boolean));
  };
  return (
    <input
      className="input"
      placeholder={placeholder}
      value={raw}
      onChange={(e) => setRaw(e.target.value)}
      onFocus={() => { focused.current = true; }}
      onBlur={commit}
    />
  );
}

function Section({ letter, title, sub, right, children }: {
  letter: string; title: string; sub?: string; right?: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <section style={{ marginBottom: 32 }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 14, gap: 12 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
            <span className="mono" style={{ fontSize: 11, color: "var(--ink-4)", letterSpacing: "0.08em", flexShrink: 0 }}>{letter}</span>
            <span className="h-2">{title}</span>
          </div>
          {sub && (
            <div className="muted" style={{ fontSize: 13, marginTop: 10, lineHeight: 1.5, paddingLeft: 21 }}>{sub}</div>
          )}
        </div>
        {right && <div style={{ flexShrink: 0, paddingTop: 2 }}>{right}</div>}
      </div>
      {children}
    </section>
  );
}

function ExperienceRow({ item, idx, onChange, onRemove, removeLabel, roleLabel, companyLabel, startLabel, endLabel, didLabel, didHint }: {
  item: WorkExperience; idx: number;
  onChange: (k: keyof WorkExperience, v: string) => void;
  onRemove: () => void;
  removeLabel: string; roleLabel: string; companyLabel: string;
  startLabel: string; endLabel: string; didLabel: string; didHint: string;
}) {
  const [open, setOpen] = useState(idx === 0);
  const dates = [item.startDate, item.endDate].filter(Boolean).join(" → ");
  return (
    <div className="card">
      <div
        style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 18px", cursor: "pointer", userSelect: "none" }}
        onClick={() => setOpen(!open)}
      >
        <div className="mono" style={{ fontSize: 11, color: "var(--ink-4)", flexShrink: 0 }}>{String(idx + 1).padStart(2, "0")}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {item.role || "New role"}
            {item.company && <span style={{ color: "var(--ink-4)", fontWeight: 400 }}> · {item.company}</span>}
          </div>
          {dates && <div className="muted" style={{ fontSize: 12, marginTop: 1 }}>{dates}</div>}
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); onRemove(); }}
          style={{ color: "var(--danger)", opacity: 0.7, flexShrink: 0 }}>
          {removeLabel}
        </button>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round" className="muted"
          style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)", transition: "transform .15s", flexShrink: 0 }}>
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </div>
      {open && (
        <div style={{ padding: "16px 18px 20px", borderTop: "1px solid var(--line)", display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <div className="field"><label className="field-label">{roleLabel}</label>
              <input className="input" value={item.role} onChange={(e) => onChange("role", e.target.value)} /></div>
            <div className="field"><label className="field-label">{companyLabel}</label>
              <input className="input" value={item.company} onChange={(e) => onChange("company", e.target.value)} /></div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <div className="field"><label className="field-label">{startLabel}</label>
              <input className="input" placeholder="Jan 2022" value={item.startDate} onChange={(e) => onChange("startDate", e.target.value)} /></div>
            <div className="field"><label className="field-label">{endLabel}</label>
              <input className="input" placeholder="Present" value={item.endDate} onChange={(e) => onChange("endDate", e.target.value)} /></div>
          </div>
          <div className="field">
            <label className="field-label">{didLabel}</label>
            <p className="field-hint">{didHint}</p>
            <textarea className="textarea" style={{ marginTop: 4 }} value={item.description} onChange={(e) => onChange("description", e.target.value)} />
          </div>
        </div>
      )}
    </div>
  );
}

function EducationRow({ item, onRemove, removeLabel }: { item: EducationEntry; onRemove: () => void; removeLabel: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 0", borderBottom: "1px solid var(--line)" }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.degree || "Degree"}</div>
        <div className="muted" style={{ fontSize: 13, marginTop: 1 }}>{item.institution || "Institution"}</div>
      </div>
      {item.endDate && <div className="mono" style={{ fontSize: 12, color: "var(--ink-3)", flexShrink: 0 }}>{item.endDate}</div>}
      <button type="button" className="btn btn-ghost btn-sm" onClick={onRemove} style={{ color: "var(--danger)", opacity: 0.7, flexShrink: 0 }}>{removeLabel}</button>
    </div>
  );
}

export function ProfileForm({ profile, onChange, onSave, saveState }: ProfileFormProps) {
  const { t } = useLang();
  const p = t.profile;
  const [skillInput, setSkillInput] = useState("");

  const set = (k: keyof UserProfile, v: unknown) => onChange({ ...profile, [k]: v });
  const updateExp = (id: string, k: keyof WorkExperience, v: string) =>
    set("experience", profile.experience.map((e) => e.id === id ? { ...e, [k]: v } : e));
  const addExp = () =>
    set("experience", [...profile.experience, { id: newId(), role: "", company: "", startDate: "", endDate: "", description: "" }]);
  const addSkill = () => {
    const v = skillInput.trim();
    if (!v || profile.skills.includes(v)) { setSkillInput(""); return; }
    set("skills", [...profile.skills, v]);
    setSkillInput("");
  };
  const addEdu = () =>
    set("education", [...profile.education, { id: newId(), institution: "", degree: "", startDate: "", endDate: "", description: "" }]);

  const completion = (() => {
    let hit = 0;
    if (profile.fullName) hit++;
    if (profile.summary && profile.summary.length > 40) hit++;
    if (profile.experience.length) hit++;
    if (profile.education.length) hit++;
    if (profile.skills.length >= 5) hit++;
    if (profile.languages.length) hit++;
    return Math.round(100 * hit / 6);
  })();

  const circum = 2 * Math.PI * 27;

  return (
    <div>
      {/* Completion + stats */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 16, marginBottom: 36, alignItems: "stretch" }}>
        <div className="card card-pad" style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ position: "relative", width: 56, height: 56, flexShrink: 0 }}>
            <svg width="56" height="56" style={{ transform: "rotate(-90deg)" }}>
              <circle cx="28" cy="28" r="23" stroke="var(--bg-2)" strokeWidth="4.5" fill="none" />
              <circle cx="28" cy="28" r="23" stroke="var(--accent)" strokeWidth="4.5" fill="none"
                strokeLinecap="round" strokeDasharray={`${(completion / 100) * circum} 999`} />
            </svg>
            <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontWeight: 600, fontSize: 13, letterSpacing: "-0.02em" }}>{completion}%</div>
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="h-3" style={{ marginBottom: 10 }}>{p.completion}</div>
            <div className="muted" style={{ fontSize: 12.5 }}>
              {completion < 100 ? p.completionSub : p.completionDone}
            </div>
          </div>
        </div>
        <div className="card card-pad" style={{ display: "flex", alignItems: "center", gap: 20 }}>
          {[
            { n: profile.experience.length, label: "Roles" },
            { n: profile.skills.length, label: "Skills" },
            { n: profile.languages.length, label: "Lang." },
          ].map(({ n, label }, i) => (
            <div key={label} style={{ display: "flex", alignItems: "center", gap: 20 }}>
              {i > 0 && <div style={{ width: 1, height: 32, background: "var(--line)", flexShrink: 0 }} />}
              <div style={{ textAlign: "center" }}>
                <div style={{ fontWeight: 600, fontSize: 20, letterSpacing: "-0.02em", lineHeight: 1 }}>{n}</div>
                <div className="mono" style={{ fontSize: 9.5, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--ink-3)", marginTop: 3 }}>{label}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* A — Identity */}
      <Section letter="A" title={p.sections.A} sub={p.sections.Asub}>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div className="field"><label className="field-label">{p.fields.fullName}</label>
              <input className="input" value={profile.fullName} onChange={(e) => set("fullName", e.target.value)} placeholder="Maya Chen" /></div>
            <div className="field"><label className="field-label">{p.fields.email}</label>
              <input className="input" type="email" value={profile.email} onChange={(e) => set("email", e.target.value)} placeholder="maya@hey.com" /></div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div className="field"><label className="field-label">{p.fields.phone}</label>
              <input className="input" value={profile.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+1 555 0100" /></div>
            <div className="field"><label className="field-label">{p.fields.location}</label>
              <input className="input" value={profile.location} onChange={(e) => set("location", e.target.value)} placeholder="San Francisco, CA" /></div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div className="field"><label className="field-label">{p.fields.linkedin}</label>
              <input className="input" value={profile.linkedIn} onChange={(e) => set("linkedIn", e.target.value)} placeholder="linkedin.com/in/maya" /></div>
            <div className="field"><label className="field-label">{p.fields.website}</label>
              <input className="input" value={profile.website} onChange={(e) => set("website", e.target.value)} placeholder="mayachen.com" /></div>
          </div>
        </div>
      </Section>

      {/* B — Bio */}
      <Section letter="B" title={p.sections.B} sub={p.sections.Bsub}>
        <div className="field">
          <p className="field-hint">{profile.summary.length} {p.fields.bioHint}</p>
          <textarea className="textarea" style={{ minHeight: 120, marginTop: 4 }}
            placeholder="I'm a product designer with 7 years specialising in AI interfaces…"
            value={profile.summary} onChange={(e) => set("summary", e.target.value)} />
        </div>
      </Section>

      {/* C — Experience */}
      <Section letter="C" title={p.sections.C} sub={p.sections.Csub}
        right={<button type="button" className="btn btn-outline btn-sm" onClick={addExp}>{p.buttons.addRole}</button>}>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {profile.experience.map((e, i) => (
            <ExperienceRow key={e.id} item={e} idx={i}
              onChange={(k, v) => updateExp(e.id, k, v)}
              onRemove={() => set("experience", profile.experience.filter((x) => x.id !== e.id))}
              removeLabel={p.buttons.remove} roleLabel={p.fields.role} companyLabel={p.fields.company}
              startLabel={p.fields.startDate} endLabel={p.fields.endDate}
              didLabel={p.fields.whatYouDid} didHint={p.fields.whatYouDidHint} />
          ))}
          {profile.experience.length === 0 && (
            <div className="empty"><div className="muted" style={{ fontSize: 13 }}>{p.fields.noRoles}</div></div>
          )}
        </div>
      </Section>

      {/* D — Education */}
      <Section letter="D" title={p.sections.D}
        right={<button type="button" className="btn btn-outline btn-sm" onClick={addEdu}>{p.buttons.addSchool}</button>}>
        <div className="card card-pad">
          {profile.education.length === 0 && <div className="muted" style={{ fontSize: 13 }}>{p.fields.noEducation}</div>}
          {profile.education.map((ed, i) => (
            <div key={ed.id} style={i === profile.education.length - 1 ? { borderBottom: "none" } : {}}>
              <EducationRow item={ed} removeLabel={p.buttons.remove}
                onRemove={() => set("education", profile.education.filter((x) => x.id !== ed.id))} />
            </div>
          ))}
        </div>
      </Section>

      {/* E — Skills */}
      <Section letter="E" title={p.sections.E} sub={p.sections.Esub}>
        <div className="card card-pad" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {profile.skills.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {profile.skills.map((s) => (
                <span key={s} className="chip chip-removable" style={{ display: "inline-flex", alignItems: "center", gap: 5, maxWidth: 220 }}>
                  {s}
                  <svg className="chip-x" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
                    onClick={() => set("skills", profile.skills.filter((x) => x !== s))}>
                    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </span>
              ))}
            </div>
          )}
          <div style={{ display: "flex", gap: 8 }}>
            <input className="input" placeholder={p.buttons.addSkillPlaceholder}
              value={skillInput} onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSkill(); } }} />
            <button type="button" className="btn btn-outline" style={{ flexShrink: 0 }} onClick={addSkill}>{p.buttons.add}</button>
          </div>
        </div>
      </Section>

      {/* F — Languages */}
      <Section letter="F" title={p.sections.F} sub={p.sections.Fsub}>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <TagsInput value={profile.languages} onChange={(tags) => set("languages", tags)} placeholder={p.buttons.langPlaceholder} />
          {profile.languages.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {profile.languages.map((l) => <span key={l} className="chip chip-outline">{l}</span>)}
            </div>
          )}
        </div>
      </Section>

      {/* Footer */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 8 }}>
        <div className="muted" style={{ fontSize: 13 }}>{p.dataNote}</div>
        <button type="button" className="btn btn-primary" onClick={onSave}>
          {saveState === "saved" ? p.saved : p.save}
        </button>
      </div>
    </div>
  );
}
