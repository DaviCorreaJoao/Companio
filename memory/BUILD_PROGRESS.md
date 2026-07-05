# Companio — Build Progress

## Stack (env constraint)
React + FastAPI + MongoDB (docs pediam Next/Prisma/Postgres — informado ao usuário; produto idêntico).

## User choices
- Auth: BOTH email/password JWT + Emergent Google login
- Subscription: SIMULATED (trial 14d / free / premium / expired) — no real payment
- AI: later (not now)
- Scope: full app
- Language: Portuguese (BR)

## DONE
### Backend (/app/backend/server.py) — COMPLETE
- Auth: /api/auth register, login, logout, google/session, me, forgot-password, reset-password
  - JWT cookie `access_token` (7d) + Emergent Google cookie `session_token` (user_sessions collection)
  - get_current_user checks session_token (DB) then JWT. user_id UUID pattern, {_id:0} projections.
  - bcrypt, brute-force lockout, admin seed (admin@companio.app / Companio@2026)
- Partner: /api/partner (info+invite_code), /connect, /disconnect, /tasks, /remind
- Tasks: /api/tasks CRUD, /complete, /reopen, overdue auto-status
- Feed: /api/feed, /feed/react (toggle reactions)
- Checkin: /api/checkin, /checkin/today (partner mood if shared)
- Dashboard: /api/dashboard (today tasks, counts, streak, achievements)
- Notifications: /api/notifications, /notifications/read
- Settings/onboarding/subscription: /api/settings, /onboarding/complete, /subscription/subscribe|cancel
- FREE_TASK_LIMIT=15, TRIAL_DAYS=14
- .env has JWT_SECRET, FRONTEND_URL, ADMIN_*

### Frontend DONE
lib/api.js, lib/constants.js (categories/priorities/visibilities/repeats/moods/reactions/achievements)
context/AuthContext.jsx, components/AuthCallback.jsx, ProtectedRoute.jsx, Logo.jsx, GoogleButton.jsx
components/layout/AppShell.jsx (sidebar desktop + bottom nav mobile + notifications bell + header)
components/tasks/TaskModal.jsx, TaskCard.jsx, components/CheckinWidget.jsx
App.js (routes: /, /login, /register, /forgot-password, /reset-password, /onboarding, /app/* nested)
pages: Landing, Login, Register, ForgotPassword, ResetPassword

## TODO (writing now)
pages: Onboarding, Dashboard, Tasks, Partner, Feed, Profile, Settings, Subscription

## After pages
- restart backend (env changed), yarn already has deps
- screenshot landing + dashboard
- testing_agent (backend + frontend), then finish + PRD
