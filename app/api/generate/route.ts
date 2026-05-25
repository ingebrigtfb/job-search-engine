import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import { JobDetails, MatchAnalysis, UserProfile } from "@/lib/types";

export const runtime = "nodejs";

type ToneType = "professional" | "confident" | "warm" | "concise";
type LengthType = "short" | "standard" | "detailed";

const TONE_INSTRUCTIONS: Record<ToneType, string> = {
  professional: "Formal and polished. No contractions. Measured, authoritative voice. Precise word choices.",
  confident:    "Direct and assertive. Lead with concrete achievements. No hedging, no filler phrases. Strong opening sentence.",
  warm:         "Personable and genuine. Show real enthusiasm for the company and the role. First-person voice that sounds like a real human, not a template.",
  concise:      "Tight prose — every sentence must earn its place. Short punchy paragraphs. No waffle. Cut adjectives ruthlessly.",
};

const LENGTH_INSTRUCTIONS: Record<LengthType, string> = {
  short:    "Target 170–220 words. Be selective — only the strongest 2–3 points.",
  standard: "Target 300–380 words. Cover the main matches and one specific achievement.",
  detailed: "Target 460–540 words. More context, an extra example, and a slightly longer closing.",
};

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "ANTHROPIC_API_KEY is missing" }, { status: 500 });
    }

    const body = (await request.json()) as {
      profile?: UserProfile;
      job?: JobDetails;
      analysis?: MatchAnalysis | null;
      tone?: ToneType;
      length?: LengthType;
      lang?: "en" | "no";
      instructions?: string;
    };

    if (!body.profile || !body.job) {
      return NextResponse.json({ error: "Missing profile or job" }, { status: 400 });
    }

    const { profile, job, analysis } = body;
    const tone: ToneType = body.tone ?? "confident";
    const length: LengthType = body.length ?? "standard";
    const lang = body.lang ?? "en";
    const instructions = body.instructions?.trim();
    const langInstruction = lang === "no"
      ? "Write the entire letter in Norwegian (Bokmål)."
      : "Write the letter in English.";

    const profileSummary = [
      `Name: ${profile.fullName}`,
      profile.email && `Email: ${profile.email}`,
      profile.location && `Location: ${profile.location}`,
      profile.summary && `\nBio:\n${profile.summary}`,
      profile.skills.length && `\nSkills: ${profile.skills.join(", ")}`,
      profile.languages.length && `Languages: ${profile.languages.join(", ")}`,
      profile.experience.length && `\nExperience:\n${profile.experience.map((e) =>
        `- ${e.role} at ${e.company} (${e.startDate}–${e.endDate})\n  ${e.description}`
      ).join("\n")}`,
      profile.education.length && `\nEducation:\n${profile.education.map((e) =>
        `- ${e.degree} at ${e.institution} (${e.endDate})`
      ).join("\n")}`,
    ].filter(Boolean).join("\n");

    const prompt = `You are writing a tailored cover letter on behalf of the candidate below.

CANDIDATE PROFILE:
${profileSummary}

JOB ROLE: ${job.title} at ${job.company}
JOB SUMMARY: ${job.description}
${job.responsibilities.length ? `\nKey responsibilities:\n${job.responsibilities.map((r) => `- ${r}`).join("\n")}` : ""}
${job.qualifications.length ? `\nQualifications:\n${job.qualifications.map((q) => `- ${q}`).join("\n")}` : ""}
${job.requiredSkills.length ? `\nRequired skills: ${job.requiredSkills.join(", ")}` : ""}
${analysis?.matchingSkills.length ? `\nCandidate's matching skills: ${analysis.matchingSkills.join(", ")}` : ""}

TONE: ${TONE_INSTRUCTIONS[tone]}
LENGTH: ${LENGTH_INSTRUCTIONS[length]}

LANGUAGE: ${langInstruction}
${instructions ? `\nADDITIONAL INSTRUCTIONS FROM THE CANDIDATE:\n${instructions}` : ""}
Write a cover letter that:
- Opens with a strong, specific hook tied to this exact role — not a generic opener
- Draws on the candidate's actual experience and bio, using concrete examples
- Connects their specific background to what this role requires
- No subject line, no "Dear Hiring Manager" header
- Ends with a clear, brief call to action

Output only the letter text itself.`;

    const anthropic = new Anthropic({ apiKey });
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        try {
          const responseStream = anthropic.messages.stream({
            model: "claude-sonnet-4-20250514",
            max_tokens: 1400,
            temperature: 0.65,
            messages: [{ role: "user", content: prompt }],
          });
          responseStream.on("text", (textDelta) => {
            controller.enqueue(encoder.encode(textDelta));
          });
          await responseStream.finalMessage();
          controller.close();
        } catch (error) {
          controller.error(error);
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to generate application" }, { status: 500 });
  }
}
