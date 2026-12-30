# ColdMail — Production Deployment & Operations Guide

This guide covers deploying **ColdMail** (`coldmail-web`) safely to **Vercel + Supabase**.

---

## 1. Prerequisites

- GitHub repository connected to **Vercel**
- A **Supabase** project (PostgreSQL + Auth)
- Optional: **Google Gemini API key** (`GEMINI_API_KEY`) for live AI email generation (otherwise falls back to `mock`)
- Optional: Google Cloud OAuth credentials (Gmail) and/or Microsoft Entra ID credentials (Outlook)

---

## 2. Database Setup (Supabase)

1. Create a new Supabase project.
2. Open **SQL Editor** in the Supabase dashboard (or use the Supabase CLI `supabase db push`).
3. Run [`supabase/migrations/0001_initial_schema.sql`](../supabase/migrations/0001_initial_schema.sql).
4. Verify in **Authentication → Policies** that RLS is **enabled** on every table (`profiles`, `leads`, `campaigns`, `campaign_recipients`, `email_drafts`, `email_templates`, `email_sequences`, `sequence_steps`, `email_accounts`, `email_account_tokens`, `suppression_list`, `send_queue`, `sending_logs`, `activities`, `notifications`, `subscriptions`, `usage_records`, `support_requests`).
   - Note: `email_account_tokens` intentionally has **no client policies** so encrypted OAuth tokens are only accessible by the server-side `service_role`.
5. In **Authentication → URL Configuration**:
   - Set **Site URL** to your production domain (e.g., `https://app.yourdomain.com`).
   - Add Redirect URL: `https://app.yourdomain.com/auth/callback`.

---

## 3. Environment Variables (Vercel)

Copy placeholders from `.env.example` into Vercel **Project Settings → Environment Variables**:

| Variable | Scope | Required | Notes |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_APP_URL` | Public | Yes | Full origin URL (no trailing slash) |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Yes (cloud mode) | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Yes (cloud mode) | Supabase anon public key |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server only** | For account delete & cron/unsubscribe | **Never** prefix with `NEXT_PUBLIC_` |
| `AI_PROVIDER` | Server only | Optional | `gemini` or `mock` (auto-selects `gemini` when key is set) |
| `GEMINI_API_KEY` | Server only | Optional | Google AI Studio key |
| `GEMINI_MODEL` | Server only | Optional | Defaults to `gemini-2.5-flash` |
| `TOKEN_ENCRYPTION_KEY` | Server only | Required for OAuth | 32-byte hex (`openssl rand -hex 32`) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` / `GOOGLE_REDIRECT_URI` | Server only | Optional | Gmail OAuth 2.0 |
| `MICROSOFT_CLIENT_ID` / `MICROSOFT_CLIENT_SECRET` / `MICROSOFT_TENANT_ID` / `MICROSOFT_REDIRECT_URI` | Server only | Optional | Outlook Graph OAuth 2.0 |
| `EMAIL_SENDING_ENABLED` | Server only | Safety flag | **Keep `false`** until OAuth, SPF/DKIM/DMARC, and unsubscribe URLs are verified |
| `UNSUBSCRIBE_SECRET` | Server only | Required before sending | Random string ≥ 16 chars |
| `CRON_SECRET` | Server only | Required for queue worker | Bearer secret for `POST /api/cron/process-queue` |

---

## 4. Deploy to Vercel

1. Push your branch to GitHub.
2. Import the `coldmail-web` directory as the Vercel project root.
3. Add the environment variables above.
4. Deploy.
5. Verify health endpoint: `GET https://<your-domain>/api/health`.

---

## 5. Verification & Launch Checklist

- [ ] `npm run test` passes
- [ ] `npm run typecheck` passes (0 errors)
- [ ] `npm run lint` passes (0 errors, 0 warnings)
- [ ] `npm run build` succeeds
- [ ] `GET /api/health` reports `databaseConfigured: true`
- [ ] Sign up, verify email, log in, log out tested on production URL
- [ ] Unauthenticated visit to `/dashboard` redirects to `/login`
- [ ] RLS verified: User A cannot read User B's rows
- [ ] `EMAIL_SENDING_ENABLED` remains `false` during initial beta
- [ ] Error monitoring connected (e.g., Sentry Next.js SDK)
- [ ] Supabase automated daily backups (PITR for production Pro plans) verified
