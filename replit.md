# SubSmart AI

## Overview

A fully functional AI-powered OTT Subscription Management Dashboard called **SubSmart AI**. Users can track, manage, optimize, and control all their OTT subscriptions with AI-driven insights.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (artifacts/subsmart-ai)
- **API framework**: Express 5 (artifacts/api-server)
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Charts**: Recharts
- **Animations**: Framer Motion
- **Auth**: Session-based (express-session) with demo login

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server
│   └── subsmart-ai/        # React + Vite frontend
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
└── scripts/                # Utility scripts
```

## Key Features

- **Dashboard**: Greeting, total spend, upcoming renewals, AI insights panel, spending charts, savings score (0-100)
- **Subscriptions**: Cards/list view with add/edit/delete/toggle auto-renew/renew actions
- **Analytics**: Line chart (spending over time), pie chart (category breakdown), bar chart (usage)
- **AI Insights**: Detects wasted subscriptions (unused >7 days), recommends cancellations, suggests annual plans
- **AI Chat**: Floating chat widget, responds intelligently to spending/waste/savings questions
- **Notifications**: Toast notifications for all user actions
- **Demo Data**: Auto-seeds 7 demo subscriptions (Netflix, Spotify, Amazon Prime, etc.) for new users

## Database Schema

- `users` — user profiles with savings_score
- `subscriptions` — subscription records with usage tracking
- `payments` — payment history for renewals

## API Routes (all under /api)

- `GET/POST /subscriptions` — list/create
- `GET/PUT/DELETE /subscriptions/:id` — read/update/delete
- `POST /subscriptions/:id/renew` — manual renewal
- `POST /subscriptions/:id/usage` — log usage
- `GET /ai/insights` — AI-generated insights
- `POST /ai/chat` — AI chat assistant
- `GET /analytics/spending` — analytics data
- `GET /auth/me` — current user
- `POST /auth/demo-login` — demo login (no OAuth needed)

## Auth Flow

Users hit `/api/auth/demo-login` with a username to create a session. New users automatically get 7 demo subscriptions seeded. The `/api/auth/me` endpoint validates the session.

## Theme

Dark premium fintech dashboard with:
- Deep dark blue/black background
- Glassmorphism cards with soft borders
- Neon purple (#7c3aed) primary accent
- Neon cyan secondary
- Neon green for positive indicators
- Neon red/pink for warnings/destructive
- Inter font throughout
