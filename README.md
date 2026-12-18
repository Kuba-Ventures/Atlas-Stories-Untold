# Atlas Studios site (lawrencelabs.ai)

Next.js site for Atlas Studios. Founders create an account, tell us about their company and what the film is for, and the app
researches them, writes a short script, and generates a preview film of about 24 seconds (three 8-second Runway Gen-4.5 scenes).

## How it works

1. **Homepage** (`src/app/page.tsx`): the original site, with the "Begin here" form now creating an account (Supabase Auth).
2. **Intake** (`/start`): company, links, an optional upload, and the purpose (fundraising, before it's built, testimonials).
3. **Pipeline** (`src/lib/pipeline.ts`), run in the background after the intake is submitted:
   - Research with `perplexity/sonar` through Vercel AI Gateway (web search).
   - Script with Claude through AI Gateway: title, logline, three scene prompts and captions, closing line.
   - Video: three Runway `gen4.5` text-to-video tasks, 1280x720, 8 seconds each.
   - Finished clips are copied to the public `films` bucket in Supabase Storage (Runway links expire).
4. **Versions and feedback**: the AI preview becomes version 1. In `/account` the founder reviews the latest version, pins
   notes to moments in the video, leaves an overall comment, or approves it as final. Sending feedback sets the next
   version's due date (the project's turnaround in business days, 3 by default).
5. **Admin** (`/admin`, emails in `ADMIN_EMAILS`): projects waiting on the studio come first, sorted by due date. For each
   one: every version with its feedback, a form to upload and publish the next version with a note, and controls for the
   due date and turnaround.

## Limits on free films

- One free film per account (unique index in the database).
- A cap on free films per 24 hours across all accounts: `daily_free_cap` in `private.config` (default 15). Change it in Supabase:
  `update private.config set value = '25' where key = 'daily_free_cap';`
- Set `VIDEO_MODE=review` to hold every script for approval in `/admin` before any Runway credits are spent.

## Environment variables (Vercel)

| Name | What it is |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key |
| `SUPABASE_SECRET_KEY` | Supabase secret key (server only) |
| `RUNWAYML_API_SECRET` | Runway API key from dev.runwayml.com |
| `ANTHROPIC_API_KEY` | Lawrence Labs Claude API key from platform.claude.com. Scripts use Claude Opus 5.5 with it; without it they go through AI Gateway, then fall back to Sonar |
| `ADMIN_EMAILS` | Comma-separated emails that can open `/admin` |
| `VIDEO_MODE` | `auto` (default) or `review` |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Optional. Shows a "Talk to the studio" button in accounts |
| `NEXT_PUBLIC_SITE_URL` | Optional. Defaults to https://lawrencelabs.ai |

AI Gateway authenticates automatically on Vercel; no key is needed there.

## Local development

```
npm install
npm run dev
```

Create `.env.local` with the variables above.
