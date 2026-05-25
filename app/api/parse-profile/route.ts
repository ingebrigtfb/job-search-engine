import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import { UserProfile } from "@/lib/types";

export const runtime = "nodejs";

const SYSTEM_FULL = `You are a profile parser. Extract every piece of information from the text and return ONLY valid JSON — no markdown, no explanation.

Return this exact shape:
{
  "fullName": "",
  "email": "",
  "phone": "",
  "location": "",
  "linkedIn": "",
  "website": "",
  "summary": "",
  "skills": [],
  "languages": [],
  "experience": [{ "id": "e1", "role": "", "company": "", "startDate": "", "endDate": "", "description": "" }],
  "education": [{ "id": "d1", "institution": "", "degree": "", "startDate": "", "endDate": "", "description": "" }]
}

Rules:
- summary: write a crisp 2–3 sentence professional summary in first person. Clean it up if the user already wrote one.
- skills: concrete technologies/tools/methods only. No soft skills like "communication".
- languages: human languages only (English, Norwegian, etc.).
- Generate a short unique id (e.g. "e1", "e2") for each experience and education entry.
- Leave fields as empty string or empty array if not found. Never invent information.
- Dates: "Jan 2020", "2020", or "Present".`;

const SYSTEM_UPDATE = `You are a profile updater. The user gives you a short text snippet describing something new about themselves (a new role, new skills, updated bio, etc.). Extract ONLY what is explicitly mentioned in the snippet.

Return ONLY valid JSON with this shape — but ONLY populate fields that are explicitly mentioned in the snippet. Leave everything else as empty string or empty array:
{
  "fullName": "",
  "email": "",
  "phone": "",
  "location": "",
  "linkedIn": "",
  "website": "",
  "summary": "",
  "skills": [],
  "languages": [],
  "experience": [{ "id": "new1", "role": "", "company": "", "startDate": "", "endDate": "", "description": "" }],
  "education": [{ "id": "nd1", "institution": "", "degree": "", "startDate": "", "endDate": "", "description": "" }]
}

Rules:
- If the snippet only mentions a new job, only populate experience. Leave skills, languages, etc. empty.
- If the snippet mentions adding skills, only populate skills. Do NOT include skills already in the existing profile.
- summary: only populate if the snippet is explicitly about rewriting or updating the summary.
- Generate fresh unique ids for any new experience/education entries (use "new1", "new2", etc.).
- Never guess or infer. Only extract what is explicitly stated.`;

export async function POST(request: NextRequest) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "ANTHROPIC_API_KEY is not set" }, { status: 500 });
  }

  const body = (await request.json()) as { text?: string; mode?: "full" | "update"; existingSkills?: string[] };
  if (!body.text?.trim()) {
    return NextResponse.json({ error: "No text provided" }, { status: 400 });
  }

  const isUpdate = body.mode === "update";
  const system = isUpdate ? SYSTEM_UPDATE : SYSTEM_FULL;

  // When updating, tell Claude which skills already exist so it doesn't return duplicates
  const userContent = isUpdate && body.existingSkills?.length
    ? `Existing skills (do not include these in the skills array): ${body.existingSkills.join(", ")}\n\nNew text:\n${body.text}`
    : body.text;

  const anthropic = new Anthropic({ apiKey });

  const message = await anthropic.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 1024,
    system,
    messages: [{ role: "user", content: userContent }],
  });

  const raw = message.content[0].type === "text" ? message.content[0].text.trim() : "";
  const json = raw.replace(/^```(?:json)?\n?/i, "").replace(/\n?```$/i, "").trim();

  try {
    const parsed = JSON.parse(json) as UserProfile;
    return NextResponse.json({ profile: parsed });
  } catch {
    return NextResponse.json({ error: "Failed to parse AI response", raw }, { status: 500 });
  }
}
