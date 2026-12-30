# ColdMail

AI-assisted email outreach and campaign management SaaS built with Next.js, React, TypeScript, and Tailwind CSS.

## Getting Started

1. Install dependencies:

```bash
npm install
```

2. Copy `.env.example` to `.env.local` and configure the environment variables you need:

```bash
cp .env.example .env.local
```

3. Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

## Scripts

- `npm run dev` — Start the Next.js development server
- `npm run build` — Build for production
- `npm run start` — Start the production server
- `npm run lint` — Run ESLint
- `npx tsc --noEmit` — Run TypeScript type checks

## Architecture

ColdMail is being upgraded through a phased SaaS transformation:

- **Marketing Landing Page** (`/`)
- **Workspace Dashboard** (`/dashboard`)
- **Leads Management** (`/leads`)
- **AI Email Writer** (`/writer`)
- **Campaigns** (`/campaigns`, `/campaigns/[id]`)
- **Email Sequences** (`/sequences`, `/sequences/[id]`)
- **Reusable Templates** (`/templates`)
- **Analytics** (`/analytics`)
- **Activity History** (`/activity`)
- **Settings & Accounts** (`/settings`)
- **Help & Support** (`/support`)
