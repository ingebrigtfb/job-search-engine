# AI Job Application Assistant

Full-stack Next.js app for creating tailored job applications using Anthropic Claude.

## Features

- Personal profile builder (saved in `localStorage`)
- Job input from URL or raw description text
- Server-side job page extraction with `/api/fetch-job`
- AI cover letter generation with streaming via `/api/generate`
- Match analysis score and skill gaps
- Generated application history (saved in `localStorage`)

## Tech Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- Anthropic SDK (`claude-sonnet-4-20250514`)
- Cheerio (server-side HTML parsing)
- Supabase Auth for account creation and session gating

## Setup

1. Install dependencies:

	npm install

2. Add Anthropic API key:

	Copy `.env.example` to `.env.local` and set:

	`ANTHROPIC_API_KEY=your_key_here`

3. Start development server:

	npm run dev

4. Open:

	http://localhost:3000

## Supabase Setup

Add these to `.env.local`:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

In Supabase, enable email/password auth. If email confirmation is enabled, confirm the account before signing in.

The confirmation email should redirect back to `/auth/callback` in this app, which exchanges the code in the browser and continues the onboarding flow.

## App Routes

- `/profile` — profile builder
- `/job` — job parsing + AI application generation
- `/history` — previously generated applications

## API Routes

- `POST /api/fetch-job` — scrape and parse job listing URL
- `POST /api/generate` — stream generated application from Anthropic
