# Companio — PRD & Build Record

## Original Problem Statement
Build "Companio" — a SaaS Shared Accountability platform where a couple, friends or family help each other remember and follow through on their tasks. Not a shared to-do list: a partner encourages without controlling. Portuguese (pt-BR). Built "well elaborated" per the official docs (Vision, Features, Design System, SAD, Master Prompt).

## Stack Note (conflict resolved)
Docs specified Next.js + Prisma + PostgreSQL/Supabase + Auth.js + Vercel. Build environment uses **React + FastAPI + MongoDB** (functionally equivalent, production-ready). Product, features and design delivered identically. User was informed.

## User Choices
- Auth: BOTH email/password (JWT) + Emergent Google login
- Subscription: SIMULATED (trial 14d / free / premium / expired) — no real payment
- AI: deferred (future)
- Scope: full app
- Language: Portuguese (BR)

## Architecture
- Backend: `/app/backend/server.py` (FastAPI, all routers under `/api`). MongoDB via MONGO_URL.
  - Auth: JWT cookie `access_token` (7d) + Emergent Google cookie `session_token` (`user_sessions`). `get_current_user` checks session_token then JWT. `user_id` UUID pattern, `{_id:0}` projections. bcrypt, brute-force lockout, idempotent admin seed.
- Frontend: React (CRA + craco, `@`→src alias), Tailwind dark theme (soft blue/green/pink), Geist headings + Inter body, framer-motion, shadcn/ui, sonner toasts.

## Implemented (2026-07-05) — MVP COMPLETE, tested 100% backend + 100% frontend
- Marketing landing page (hero, problem/solution, audience bento, pricing, CTA)
- Auth: register (starts 14d trial), login, logout, forgot/reset password, Google button, admin seed
- Onboarding (3 steps: welcome, connect partner via code, done)
- Dashboard (greeting, stats: streak/pending/completed/completion%, today's tasks, check-in, achievements)
- Tasks: full CRUD, complete/reopen, priority/category/repeat/visibility, status filters, free-plan 15-task limit
- Partner: 1:1 invite-code pairing, view partner shared tasks, send reminders (only for compartilhada_lembrete), disconnect
- Feed: activity timeline (own + partner) with reactions ❤️👏🔥💪 (toggle)
- Check-in: daily mood, partner mood if shared
- Gamification: streaks + achievements (primeira_tarefa, 7_dias, 30_dias, 100_tarefas)
- Notifications: bell with unread count, mark read
- Profile, Settings (name, privacy/notification toggles)
- Subscription page (SIMULATED subscribe/cancel)

## Test Credentials
admin@companio.app / Companio@2026 (premium). See /app/memory/test_credentials.md

## Backlog / Next (P1/P2)
- P1: Real payments (Stripe) to replace simulated subscription
- P1: AI features (procrastination insights, smart reminders/times) using LLM
- P1: Recurring task auto-generation (repeat field is stored, not yet auto-spawned)
- P2: Web push / email notifications, advanced statistics charts, themes/personalization
- P2: PWA, mobile apps, calendar integration, groups (>2 people)
