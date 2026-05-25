import { JobDetails, MatchAnalysis, UserProfile } from "@/lib/types";

// ─── Aliases ─────────────────────────────────────────────────────────────────
// Normalise common abbreviations and alternate spellings to a canonical form.
const ALIASES: Record<string, string> = {
  "js":        "javascript",
  "ts":        "typescript",
  "nodejs":    "node.js",
  "node":      "node.js",
  "reactjs":   "react",
  "react.js":  "react",
  "vuejs":     "vue",
  "vue.js":    "vue",
  "nextjs":    "next.js",
  "nuxtjs":    "nuxt.js",
  "postgres":  "postgresql",
  "k8s":       "kubernetes",
  "mongo":     "mongodb",
  "tf":        "tensorflow",
  "gcp":       "google cloud",
  "ux":        "user experience",
  "ui":        "user interface",
  "ml":        "machine learning",
  "ai":        "artificial intelligence",
};

// ─── Skill categories ─────────────────────────────────────────────────────────
// If a job requires a broad category, any member skill in a profile counts as a match.
// The reverse also applies: if a user lists a broad category skill, specific skills within it match.
const CATEGORIES: Record<string, string[]> = {
  "web development":       ["javascript", "typescript", "html", "css", "react", "vue", "angular", "svelte", "next.js", "nuxt.js", "gatsby", "webpack", "vite", "tailwind", "sass"],
  "frontend development":  ["javascript", "typescript", "html", "css", "react", "vue", "angular", "svelte", "tailwind", "sass", "less", "next.js"],
  "frontend":              ["javascript", "typescript", "html", "css", "react", "vue", "angular", "tailwind", "sass"],
  "backend development":   ["node.js", "python", "java", "go", "rust", "php", "ruby", "c#", ".net", "express", "fastapi", "django", "flask", "spring", "typescript", "javascript"],
  "backend":               ["node.js", "python", "java", "go", "rust", "php", "ruby", "c#", ".net", "express", "fastapi", "django"],
  "full stack":            ["javascript", "typescript", "react", "node.js", "python", "sql", "html", "css"],
  "full stack development":["javascript", "typescript", "react", "node.js", "python", "sql", "html", "css"],
  "software development":  ["javascript", "typescript", "python", "java", "c++", "c#", "go", "rust", "ruby", "swift", "kotlin"],
  "software engineering":  ["javascript", "typescript", "python", "java", "c++", "c#", "go", "rust"],
  "programming":           ["javascript", "typescript", "python", "java", "c++", "c#", "go", "rust", "ruby", "php"],
  "database":              ["sql", "postgresql", "mysql", "mongodb", "redis", "sqlite", "nosql", "dynamodb", "cassandra"],
  "databases":             ["sql", "postgresql", "mysql", "mongodb", "redis", "sqlite", "nosql"],
  "cloud computing":       ["aws", "azure", "google cloud", "docker", "kubernetes", "terraform", "serverless", "gcp"],
  "cloud":                 ["aws", "azure", "google cloud", "docker", "kubernetes", "terraform"],
  "devops":                ["docker", "kubernetes", "ci/cd", "jenkins", "github actions", "terraform", "ansible", "bash", "linux", "aws", "azure"],
  "infrastructure":        ["docker", "kubernetes", "terraform", "aws", "azure", "google cloud", "ansible", "linux"],
  "machine learning":      ["python", "tensorflow", "pytorch", "scikit-learn", "keras", "numpy", "pandas", "computer vision", "nlp"],
  "artificial intelligence":["python", "tensorflow", "pytorch", "scikit-learn", "machine learning", "deep learning", "nlp", "llm"],
  "data science":          ["python", "r", "sql", "pandas", "numpy", "statistics", "tableau", "power bi", "machine learning"],
  "data engineering":      ["python", "sql", "spark", "hadoop", "airflow", "kafka", "postgresql", "bigquery"],
  "mobile development":    ["react native", "swift", "kotlin", "flutter", "ios", "android", "xamarin", "java"],
  "ios development":       ["swift", "objective-c", "xcode", "react native", "flutter"],
  "android development":   ["kotlin", "java", "android", "react native", "flutter"],
  "product design":        ["figma", "sketch", "user research", "wireframing", "prototyping", "user experience", "user interface", "design systems"],
  "ux design":             ["figma", "sketch", "user research", "wireframing", "prototyping", "usability testing", "information architecture"],
  "ui design":             ["figma", "sketch", "css", "html", "design systems", "typography", "user interface"],
  "design":                ["figma", "sketch", "adobe xd", "user research", "prototyping", "user experience", "user interface"],
  "project management":    ["agile", "scrum", "kanban", "jira", "confluence", "product management", "roadmapping"],
  "agile":                 ["scrum", "kanban", "jira", "sprint planning", "retrospectives"],
  "security":              ["penetration testing", "owasp", "encryption", "authentication", "authorization", "cybersecurity"],
  "cybersecurity":         ["penetration testing", "owasp", "encryption", "networking", "firewalls", "siem"],
  "testing":               ["jest", "cypress", "playwright", "unit testing", "integration testing", "tdd", "selenium", "junit"],
  "qa":                    ["testing", "jest", "cypress", "playwright", "selenium", "manual testing", "test automation"],
};

function normalize(s: string): string {
  const lower = s.toLowerCase().trim();
  return ALIASES[lower] ?? lower;
}

function semanticMatch(profileSkill: string, jobSkill: string): boolean {
  const ps = normalize(profileSkill);
  const js = normalize(jobSkill);

  // 1. Direct or substring match
  if (ps === js) return true;
  if (ps.includes(js) || js.includes(ps)) return true;

  // 2. Alias-resolved match
  if (ps !== profileSkill.toLowerCase() || js !== jobSkill.toLowerCase()) {
    if (ps === js) return true;
  }

  // 3. Job requires a broad category → check if profile skill is a member
  const categoryMembers = CATEGORIES[js] ?? CATEGORIES[js.replace(/ development$/, "")];
  if (categoryMembers?.some((m) => ps.includes(m) || m.includes(ps))) return true;

  // 4. Profile skill is a broad category → check if job skill is a member of it
  const profileCategory = CATEGORIES[ps] ?? CATEGORIES[ps.replace(/ development$/, "")];
  if (profileCategory?.some((m) => js.includes(m) || m.includes(js))) return true;

  return false;
}

export function createMatchAnalysis(profile: UserProfile, job: JobDetails): MatchAnalysis {
  const matchingSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const jobSkill of job.requiredSkills) {
    const matched = profile.skills.some((ps) => semanticMatch(ps, jobSkill));
    if (matched) {
      matchingSkills.push(jobSkill);
    } else {
      missingSkills.push(jobSkill);
    }
  }

  const denominator = Math.max(job.requiredSkills.length, 1);
  const score = Math.round((matchingSkills.length / denominator) * 100);

  return { score, matchingSkills, missingSkills };
}

// Used only as a fallback when Claude can't parse the job from paste
export function parseJobDescription(rawText: string): JobDetails {
  const lines = rawText.trim().split("\n").map((l) => l.trim()).filter(Boolean);
  return {
    title: lines[0] ?? "Untitled Role",
    company: lines[1] ?? "Unknown Company",
    description: rawText.slice(0, 400),
    requiredSkills: [],
    responsibilities: [],
    qualifications: [],
  };
}
