"use client";

import { createContext, useContext, useSyncExternalStore } from "react";

export type Lang = "en" | "no";

const STORAGE_KEY = "lattice.lang";

// ─── External language store ──────────────────────────────────────────────────
// Module-level so state survives re-renders without triggering hydration issues.
let _lang: Lang = "en";
const _listeners = new Set<() => void>();

// Initialise from localStorage on the client (module load, before React runs).
if (typeof window !== "undefined") {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === "no") _lang = "no";
}

function _subscribe(cb: () => void) {
  _listeners.add(cb);
  return () => _listeners.delete(cb);
}
const _getSnapshot       = () => _lang;
const _getServerSnapshot = (): Lang => "en"; // server always returns "en"

function _setLang(l: Lang) {
  _lang = l;
  if (typeof window !== "undefined") localStorage.setItem(STORAGE_KEY, l);
  _listeners.forEach((cb) => cb());
}

type Translations = {
  nav: { profile: string; addJob: string; history: string; quickDraft: string; savedLocally: string };
  profile: {
    eyebrow: string; title: string; sub: string; quickImport: string; pasteTitle: string; pasteSub: string;
    parseBtn: string; parsing: string; skipManual: string; reParsePlaceholder: string; reParse: string;
    save: string; saved: string; discard: string; dataNote: string; completion: string;
    completionSub: string; completionDone: string;
    sections: { A: string; Asub: string; B: string; Bsub: string; C: string; Csub: string; D: string; E: string; Esub: string; F: string; Fsub: string };
    fields: { fullName: string; email: string; phone: string; location: string; linkedin: string; website: string; role: string; company: string; startDate: string; endDate: string; whatYouDid: string; whatYouDidHint: string; bioHint: string; noRoles: string; noEducation: string };
    buttons: { addRole: string; addSchool: string; add: string; remove: string; addSkillPlaceholder: string; langPlaceholder: string };
    language: { label: string; toggle: string };
  };
  job: {
    eyebrow: string; eyebrowGen: string; title: string; sub: string; jobSource: string; urlLabel: string; urlHint: string;
    pasteLabel: string; pasteHint: string; parse: string; howItWorks: string;
    step1title: string; step1body: string; step2title: string; step2body: string; step3title: string; step3body: string;
    profileLoaded: string; noProfile: string; startOver: string; reading: string; readingWait: string;
    stepFetch: string; stepParse: string; stepMatch: string; matchAnalysis: string;
    strongFit: string; decentFit: string; partialFit: string; matchedOf: string; whatYoudOwn: string;
    readyTitle: string; readySub: string; profileBio: string; topMatches: string; length: string; lengthVal: string;
    generate: string; drafting: string; streaming: string; draftComplete: string; words: string;
    regenerate: string; regenWithChanges: string; saveDraft: string; copy: string; savedToHistory: string; copiedToClipboard: string;
    toneLabel: string; lengthLabel: string; instructionsLabel: string; instructionsPlaceholder: string;
    tones: { professional: string; confident: string; warm: string; concise: string };
    lengths: { short: string; standard: string; detailed: string };
  };
  history: {
    eyebrow: string; title: string; sub: string; searchPlaceholder: string;
    applications: string; avgMatch: string; topFits: string; latest: string;
    tabAll: string; tabTop: string; newestFirst: string; noMatch: string; noMatchSub: string;
    empty: string; emptySub: string; copy: string; export: string; duplicate: string; delete: string;
    copiedToClipboard: string; match: string; gaps: string;
  };
};

const en: Translations = {
  nav: {
    profile: "Profile",
    addJob: "Add job",
    history: "History",
    quickDraft: "Quick draft",
    savedLocally: "Saved locally",
  },
  profile: {
    eyebrow: "01 — YOUR PROFILE",
    title: "Tell us about yourself.",
    sub: "Paste your CV or describe your background — AI fills in the details. Then tweak anything before saving.",
    quickImport: "Quick import",
    pasteTitle: "Paste anything about yourself.",
    pasteSub: "Your CV, a LinkedIn bio, a list of jobs and skills — even a rough paragraph. Claude reads it and fills in every field automatically.",
    parseBtn: "Parse with AI",
    parsing: "Parsing…",
    skipManual: "Skip — fill in manually",
    reParsePlaceholder: "Paste more text to update any fields — e.g. a new role, new skills…",
    reParse: "Re-parse with AI",
    save: "Save profile",
    saved: "Saved ✓",
    discard: "Discard",
    dataNote: "Your data lives in this browser.",
    completion: "Profile completion",
    completionSub: "Add bio and more skills to reach 100%.",
    completionDone: "Looking sharp. Ready to apply.",
    sections: {
      A: "Identity",
      Asub: "The basics — shown at the top of every letter.",
      B: "Bio / Summary",
      Bsub: "One paragraph in your own voice. The AI leans on this for tone.",
      C: "Experience",
      Csub: "Most recent first. Lead with outcomes.",
      D: "Education",
      E: "Skills",
      Esub: "Type to add. 8–15 is the sweet spot.",
      F: "Languages",
      Fsub: "Human languages only — the AI skips programming languages.",
    },
    fields: {
      fullName: "Full name",
      email: "Email",
      phone: "Phone",
      location: "Location",
      linkedin: "LinkedIn",
      website: "Website",
      role: "Role",
      company: "Company",
      startDate: "Start date",
      endDate: "End date",
      whatYouDid: "What you did",
      whatYouDidHint: "Lead with outcomes — the AI uses this verbatim.",
      bioHint: "chars · aim for 200–500",
      noRoles: "No roles yet — click \"+ Add role\" above.",
      noEducation: "No education added yet.",
    },
    buttons: {
      addRole: "+ Add role",
      addSchool: "+ Add school",
      add: "Add",
      remove: "Remove",
      addSkillPlaceholder: "Add a skill and press Enter (e.g. React, user research)",
      langPlaceholder: "English, Norwegian, Spanish — comma-separated",
    },
    language: {
      label: "App language",
      toggle: "Switch language",
    },
  },
  job: {
    eyebrow: "02 — ADD A JOB",
    eyebrowGen: "03 — TAILORED APPLICATION",
    title: "What are you applying to?",
    sub: "Paste a URL or the raw job description. We parse, match, then draft a tailored letter.",
    jobSource: "Job source",
    urlLabel: "Job posting URL",
    urlHint: "We'll fetch and extract the posting server-side.",
    pasteLabel: "Paste the job description",
    pasteHint: "Title, company, requirements, responsibilities — the more context, the sharper the letter.",
    parse: "Parse job",
    howItWorks: "How it works",
    step1title: "We fetch the posting",
    step1body: "Server-side scrape avoids CORS and ad walls. Pasted text works too.",
    step2title: "We parse + match",
    step2body: "Title, requirements, qualifications. Scored against your profile in seconds.",
    step3title: "We draft, you edit",
    step3body: "A first-person letter in your voice, streamed live so you can stop early.",
    profileLoaded: "Profile loaded",
    noProfile: "Complete your profile first",
    startOver: "Start over",
    reading: "Reading the posting…",
    readingWait: "This usually takes 1–3 seconds. Hang tight.",
    stepFetch: "Fetching URL",
    stepParse: "Parsing posting",
    stepMatch: "Matching against profile",
    matchAnalysis: "Match analysis",
    strongFit: "Strong fit.",
    decentFit: "Decent fit.",
    partialFit: "Partial fit.",
    matchedOf: "requirements matched.",
    whatYoudOwn: "What you'd own",
    readyTitle: "Ready when you are.",
    readySub: "Claude will draft a first-person letter that leads with your strongest matches and speaks in your own voice.",
    profileBio: "Profile + bio",
    topMatches: "Top matches",
    length: "Length",
    lengthVal: "~350 words · single page",
    generate: "Generate application",
    drafting: "Claude is drafting…",
    streaming: "streaming",
    draftComplete: "Draft complete",
    words: "words",
    regenerate: "Regenerate",
    regenWithChanges: "Regenerate with changes",
    saveDraft: "Save draft",
    copy: "Copy",
    savedToHistory: "Saved to history",
    copiedToClipboard: "Copied to clipboard",
    toneLabel: "Tone",
    lengthLabel: "Length",
    instructionsLabel: "Instructions",
    instructionsPlaceholder: "Anything specific — e.g. mention my side project, avoid clichés, open with a question, keep it punchy…",
    tones: {
      professional: "Professional",
      confident: "Confident",
      warm: "Warm",
      concise: "Concise",
    },
    lengths: {
      short: "Short ~200w",
      standard: "Standard ~350w",
      detailed: "Detailed ~500w",
    },
  },
  history: {
    eyebrow: "04 — HISTORY",
    title: "Every letter you've sent.",
    sub: "Stored locally — yours to revisit, edit, duplicate, or export.",
    searchPlaceholder: "Search company or role",
    applications: "APPLICATIONS",
    avgMatch: "AVG MATCH",
    topFits: "TOP FITS (70%+)",
    latest: "LATEST",
    tabAll: "All",
    tabTop: "Top fits",
    newestFirst: "NEWEST FIRST",
    noMatch: "Nothing matches.",
    noMatchSub: "Clear your filters to see all",
    empty: "No applications yet.",
    emptySub: "Generate your first letter on the Add Job page.",
    copy: "Copy",
    export: "Export",
    duplicate: "Duplicate",
    delete: "Delete",
    copiedToClipboard: "Copied to clipboard",
    match: "MATCH",
    gaps: "gaps",
  },
} as const;

const no: typeof en = {
  nav: {
    profile: "Profil",
    addJob: "Legg til jobb",
    history: "Historikk",
    quickDraft: "Hurtigkladd",
    savedLocally: "Lagret lokalt",
  },
  profile: {
    eyebrow: "01 — DIN PROFIL",
    title: "Fortell oss om deg.",
    sub: "Lim inn CV-en din eller beskriv bakgrunnen din — AI fyller inn feltene. Juster det du vil før du lagrer.",
    quickImport: "Hurtigimport",
    pasteTitle: "Lim inn hva som helst om deg selv.",
    pasteSub: "CV, LinkedIn-bio, en liste med jobber og ferdigheter — selv et grovt avsnitt. Claude leser det og fyller inn alle feltene automatisk.",
    parseBtn: "Analyser med AI",
    parsing: "Analyserer…",
    skipManual: "Hopp over — fyll inn manuelt",
    reParsePlaceholder: "Lim inn mer tekst for å oppdatere felt — f.eks. ny stilling, nye ferdigheter…",
    reParse: "Analyser på nytt med AI",
    save: "Lagre profil",
    saved: "Lagret ✓",
    discard: "Forkast",
    dataNote: "Dataene dine lagres i nettleseren.",
    completion: "Profilutfylling",
    completionSub: "Legg til bio og flere ferdigheter for å nå 100%.",
    completionDone: "Ser bra ut. Klar til å søke.",
    sections: {
      A: "Identitet",
      Asub: "Det grunnleggende — vises øverst i hvert brev.",
      B: "Bio / Sammendrag",
      Bsub: "Et avsnitt i din egen stemme. AI-en bruker dette for tonen.",
      C: "Erfaring",
      Csub: "Nyeste først. Led med resultater.",
      D: "Utdanning",
      E: "Ferdigheter",
      Esub: "Skriv for å legge til. 8–15 er det optimale.",
      F: "Språk",
      Fsub: "Kun menneskelige språk — AI-en ignorerer programmeringsspråk.",
    },
    fields: {
      fullName: "Fullt navn",
      email: "E-post",
      phone: "Telefon",
      location: "Sted",
      linkedin: "LinkedIn",
      website: "Nettside",
      role: "Stilling",
      company: "Bedrift",
      startDate: "Startdato",
      endDate: "Sluttdato",
      whatYouDid: "Hva du gjorde",
      whatYouDidHint: "Led med resultater — AI-en bruker dette ordrett.",
      bioHint: "tegn · sikt på 200–500",
      noRoles: "Ingen stillinger ennå — klikk «+ Legg til stilling» ovenfor.",
      noEducation: "Ingen utdanning lagt til ennå.",
    },
    buttons: {
      addRole: "+ Legg til stilling",
      addSchool: "+ Legg til skole",
      add: "Legg til",
      remove: "Fjern",
      addSkillPlaceholder: "Legg til en ferdighet og trykk Enter (f.eks. React, brukerundersøkelse)",
      langPlaceholder: "Engelsk, Norsk, Spansk — kommaseparert",
    },
    language: {
      label: "Appspråk",
      toggle: "Bytt språk",
    },
  },
  job: {
    eyebrow: "02 — LEGG TIL JOBB",
    eyebrowGen: "03 — TILPASSET SØKNAD",
    title: "Hva søker du på?",
    sub: "Lim inn en URL eller stillingsbeskrivelsen. Vi analyserer, matcher og skriver et tilpasset søknadsbrev.",
    jobSource: "Jobbkilde",
    urlLabel: "URL til stillingsannonsen",
    urlHint: "Vi henter og trekker ut annonsen på serversiden.",
    pasteLabel: "Lim inn stillingsbeskrivelsen",
    pasteHint: "Tittel, bedrift, krav, ansvar — jo mer kontekst, jo skarpere brevet.",
    parse: "Analyser jobb",
    howItWorks: "Slik fungerer det",
    step1title: "Vi henter annonsen",
    step1body: "Serversidehenting unngår CORS og annonsevegger. Limt inn tekst fungerer også.",
    step2title: "Vi analyserer + matcher",
    step2body: "Tittel, krav, kvalifikasjoner. Scorer mot profilen din på sekunder.",
    step3title: "Vi skriver, du redigerer",
    step3body: "Et førstepersonsbrev i din stemme, streamet live slik at du kan stoppe tidlig.",
    profileLoaded: "Profil lastet",
    noProfile: "Fullfør profilen din først",
    startOver: "Start på nytt",
    reading: "Leser annonsen…",
    readingWait: "Dette tar vanligvis 1–3 sekunder. Vent litt.",
    stepFetch: "Henter URL",
    stepParse: "Analyserer annonsen",
    stepMatch: "Matcher mot profilen",
    matchAnalysis: "Matchanalyse",
    strongFit: "Sterk match.",
    decentFit: "Bra match.",
    partialFit: "Delvis match.",
    matchedOf: "krav matchet.",
    whatYoudOwn: "Hva du vil eie",
    readyTitle: "Klar når du er det.",
    readySub: "Claude skriver et førstepersonsbrev med dine sterkeste matcher i din egen stemme.",
    profileBio: "Profil + bio",
    topMatches: "Beste matcher",
    length: "Lengde",
    lengthVal: "~350 ord · én side",
    generate: "Generer søknad",
    drafting: "Claude skriver…",
    streaming: "strømmer",
    draftComplete: "Utkast ferdig",
    words: "ord",
    regenerate: "Generer på nytt",
    regenWithChanges: "Generer på nytt med endringer",
    saveDraft: "Lagre utkast",
    copy: "Kopier",
    savedToHistory: "Lagret i historikk",
    copiedToClipboard: "Kopiert til utklippstavlen",
    toneLabel: "Tone",
    lengthLabel: "Lengde",
    instructionsLabel: "Instruksjoner",
    instructionsPlaceholder: "Noe spesifikt — f.eks. nevn sideprosjektet mitt, unngå klisjeer, åpne med et spørsmål, hold det kortfattet…",
    tones: {
      professional: "Profesjonell",
      confident: "Selvsikker",
      warm: "Varm",
      concise: "Kortfattet",
    },
    lengths: {
      short: "Kort ~200o",
      standard: "Standard ~350o",
      detailed: "Detaljert ~500o",
    },
  },
  history: {
    eyebrow: "04 — HISTORIKK",
    title: "Alle søknadene du har sendt.",
    sub: "Lagret lokalt — se gjennom, rediger, dupliser eller eksporter.",
    searchPlaceholder: "Søk etter bedrift eller stilling",
    applications: "SØKNADER",
    avgMatch: "GJENNSN. MATCH",
    topFits: "TOPP MATCH (70%+)",
    latest: "SISTE",
    tabAll: "Alle",
    tabTop: "Topp match",
    newestFirst: "NYESTE FØRST",
    noMatch: "Ingen treff.",
    noMatchSub: "Fjern filtrene for å se alle",
    empty: "Ingen søknader ennå.",
    emptySub: "Generer ditt første brev på Legg til jobb-siden.",
    copy: "Kopier",
    export: "Eksporter",
    duplicate: "Dupliser",
    delete: "Slett",
    copiedToClipboard: "Kopiert til utklippstavlen",
    match: "MATCH",
    gaps: "mangler",
  },
};

const translations = { en, no };

interface LangContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: Translations;
}

const LangContext = createContext<LangContextValue>({
  lang: "en",
  setLang: () => {},
  t: en,
});

export function LangProvider({ children }: { children: React.ReactNode }) {
  const lang = useSyncExternalStore(_subscribe, _getSnapshot, _getServerSnapshot);

  return (
    <LangContext.Provider value={{ lang, setLang: _setLang, t: translations[lang] }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLang() {
  return useContext(LangContext);
}
