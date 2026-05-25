import Anthropic from "@anthropic-ai/sdk";
import { load } from "cheerio";
import { NextRequest, NextResponse } from "next/server";
import { JobDetails } from "@/lib/types";

export const runtime = "nodejs";

const SYSTEM = `You are a job posting parser. Extract structured data from the raw text of a job posting and return ONLY valid JSON — no markdown, no explanation.

Return this exact shape:
{
  "title": "",
  "company": "",
  "description": "",
  "requiredSkills": [],
  "responsibilities": [],
  "qualifications": []
}

Rules:
- title: the job title (e.g. "Senior Product Designer")
- company: the hiring company name
- description: a concise 2–3 sentence summary of the role (NOT the full text)
- requiredSkills: concrete skills mentioned (technologies, tools, methods) — 5 to 15 items
- responsibilities: bullet-point list of what the person will own — 4 to 8 items, each a full sentence
- qualifications: required/preferred qualifications — 4 to 8 items, each a full sentence
- If something is not in the text, use an empty string or empty array`;

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "ANTHROPIC_API_KEY is not set" }, { status: 500 });
    }

    const body = (await request.json()) as { url?: string };
    const url = body.url?.trim();
    if (!url) {
      return NextResponse.json({ error: "Missing URL" }, { status: 400 });
    }

    // Scrape the page
    const pageRes = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.5",
      },
      cache: "no-store",
    });

    if (!pageRes.ok) {
      return NextResponse.json({ error: `Could not fetch URL (HTTP ${pageRes.status})` }, { status: 400 });
    }

    const html = await pageRes.text();
    const $ = load(html);

    // Remove noise
    $("script, style, noscript, svg, img, video, iframe, header, footer, nav, [aria-hidden='true']").remove();

    // Prefer main content areas
    const main =
      $("main, article, [role='main'], .job-description, .job-details, #job-description, #job-details").text() ||
      $("body").text();

    const rawText = main.replace(/\s+/g, " ").trim().slice(0, 12000);

    if (!rawText || rawText.length < 50) {
      return NextResponse.json({ error: "Could not extract text from this page" }, { status: 400 });
    }

    // Use Claude to extract structured job details
    const anthropic = new Anthropic({ apiKey });

    const message = await anthropic.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 1024,
      system: SYSTEM,
      messages: [{ role: "user", content: rawText }],
    });

    const raw = message.content[0].type === "text" ? message.content[0].text.trim() : "";
    const json = raw.replace(/^```(?:json)?\n?/i, "").replace(/\n?```$/i, "").trim();

    let details: JobDetails;
    try {
      details = JSON.parse(json) as JobDetails;
    } catch {
      return NextResponse.json({ error: "Failed to parse AI response from job text", raw }, { status: 500 });
    }

    return NextResponse.json({ description: rawText, details });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: `Failed to fetch job page: ${message}` }, { status: 500 });
  }
}
