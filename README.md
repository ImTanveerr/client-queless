# Queueless — clinic booking without the waiting room

Queueless lets patients book an in-person visit with a doctor and get a **serial number with an expected time**, so they arrive when it's their turn instead of waiting for hours. Doctors set their weekly chamber hours and run their day from a live patient queue; admins manage the clinic, payments and refunds.

The project is split into two apps that run side by side:

| App | Folder | Stack | Runs on |
| --- | --- | --- | --- |
| **Frontend** (this repo) | `L2B6-Frontend-PH-Healthcare-Management-System` | Next.js 16 (App Router), React 19, TanStack Query/Table, Tailwind CSS v4, shadcn/ui, Recharts | http://localhost:3000 |
| **Backend** (API) | `L2B6-Backend-PH-Healthcare-Management-System` | Express 5, Prisma 7 + PostgreSQL, Better Auth, Stripe, Cloudinary, Nodemailer, node-cron | http://localhost:5000 (API under `/api/v1`) |

---

## Contents

- [Features](#features)
- [How a booking works](#how-a-booking-works)
- [Prerequisites](#prerequisites)
- [First-time setup](#first-time-setup)
  - [1. Get the code](#1-get-the-code)
  - [2. Set up the backend](#2-set-up-the-backend)
  - [3. Set up the frontend](#3-set-up-the-frontend)
  - [4. Sign in for the first time](#4-sign-in-for-the-first-time)
- [Environment variables](#environment-variables)
- [Third-party services](#third-party-services)
- [Everyday commands](#everyday-commands)
- [Project structure](#project-structure)
- [Background jobs](#background-jobs)
- [Troubleshooting](#troubleshooting)

---

## Features

**Patients**
- Browse doctors by specialty, fee and gender, see their weekly chamber hours, and book a session.
- Get a serial number, token code and expected time by email, with an invoice PDF.
- Pay by card (Stripe Checkout) right away, or book now and pay later (unpaid bookings are released automatically).
- My appointments, prescriptions (PDF), reviews, health record and medical report uploads.
- Notification bell: booking result, payment received or failed, refunds, cancellations, "your turn is near" reminders, new prescriptions.
- Live position on today's appointments ("Now serving #05 · 2 ahead of you"), and an "almost your turn" alert in the app and, if the backend has texting set up, by SMS or WhatsApp.
- Diagnostics: see prescribed tests with prices and lab status, pay online, open reports.

**Doctors**
- Weekly schedule editor (sessions inside the clinic's office hours).
- Live patient queue per day: start, complete or cancel visits, then write a structured prescription (medicines, tests, advice). It is emailed to the patient as a PDF.
- Dashboard with today's queue, ratings and booking trends.
- Waiting-room screen (`/queue/<doctorId>`, opened from Patient Queue): a full-screen, live "now serving / next in line" board for a TV or tablet. Public, shows serial numbers only.

**Admins / super admin**
- Dashboard with today's visits, revenue, bookings chart and status breakdown.
- Manage doctors, patients, admins, specialties, office hours and every appointment.
- Payments: record cash payments, sync with Stripe, issue refunds, resend invoices.
- Moderate prescriptions and reviews.

---

## How a booking works

1. The **admin** sets office hours and how many minutes each patient gets (Office Hours page).
2. Each **doctor** sets weekly sessions inside those hours (Weekly Schedule page).
3. A **patient** picks a session. The first patient to book gets serial #1 at the session start, #2 one slot later, and so on.
4. The patient pays now (Stripe) or later. Unpaid pay-later bookings are cancelled automatically after a while so the serial can be reused.
5. On the day, the doctor works through the **Patient Queue**. Patients get reminders, and a notification when their visit starts.

---

## Prerequisites

Install these once:

| Tool | Version | Notes |
| --- | --- | --- |
| [Node.js](https://nodejs.org) | 20.11 or newer | Required by Next.js 16 and Prisma 7 (and for the `--disable-warning` option in `pnpm-workspace.yaml`). |
| [pnpm](https://pnpm.io/installation) | 10.x | `npm install -g pnpm` |
| [Bun](https://bun.sh) | latest | Only needed for the frontend's `build` / `start` scripts. |
| PostgreSQL | 14+ | Local install, Docker, or a hosted database (Neon, Supabase, Prisma Postgres…). |
| [Stripe CLI](https://docs.stripe.com/stripe-cli) | optional | Needed to receive payment webhooks locally. |
| Git | any | |

You will also need free accounts for **Cloudinary** (image/PDF storage), an **SMTP** mailbox (e.g. a Gmail app password) and **Stripe** (test mode). **Google OAuth** is optional. See [Third-party services](#third-party-services).

---

## First-time setup

> Always set up and start the **backend first**. The frontend talks to it for everything, including login.

### 1. Get the code

Put both projects next to each other:

```
SWE lab/
├── L2B6-Backend-PH-Healthcare-Management-System/
└── L2B6-Frontend-PH-Healthcare-Management-System/
```

### 2. Set up the backend

```bash
cd L2B6-Backend-PH-Healthcare-Management-System
pnpm install
```

**Create the environment file.** Copy the example and fill it in (every variable is required; the server refuses to start if one is missing):

```bash
cp .env.example .env
```

See [Backend `.env`](#backend-env) for what each value means. The example file doesn't list `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `SUPER_ADMIN_EMAIL` or `SUPER_ADMIN_PASSWORD`. Add them yourself.

**Create the database tables** (applies every migration in `prisma/migrations`, then generates the Prisma client):

```bash
npx prisma migrate deploy
npx prisma generate
```

> Use `migrate deploy` for first-time setup. `pnpm migrate` (`prisma migrate dev`) is for creating *new* migrations while developing and may ask to reset the database.

**Start the API:**

```bash
pnpm dev
```

You should see the server listening on port 5000. On the first start it **creates the super admin account** from `SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_PASSWORD` if it doesn't exist yet.

**(Optional) Forward Stripe webhooks** in a second terminal so card payments, failures and refunds are recorded:

```bash
stripe login
pnpm stripe:webhook      # = stripe listen --forward-to localhost:5000/webhook
```

The CLI prints a signing secret starting with `whsec_`. Put it in `STRIPE_WEBHOOK_SECRET` and restart `pnpm dev`.

### 3. Set up the frontend

```bash
cd ../L2B6-Frontend-PH-Healthcare-Management-System
pnpm install
```

Create `.env.local` in the frontend root:

```env
# Where the backend API lives (note the /api/v1 suffix)
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api/v1

# Must be EXACTLY the same value as ACCESS_TOKEN_SECRET in the backend .env
JWT_ACCESS_SECRET=
```

Start it:

```bash
pnpm dev
```

Open **http://localhost:3000**.

### 4. Sign in for the first time

1. Go to **/login** and sign in with the super admin email and password from the backend `.env`.
2. As admin, set up the clinic in this order:
   1. **Office Hours**: opening/closing time, minutes per patient, how many days ahead patients can book.
   2. **Specialties**: e.g. Cardiology, Dermatology (with an icon).
   3. **Doctors → Create Doctor**: the doctor receives login details and can sign in.
3. Sign in as the doctor and fill in **Weekly Schedule**.
4. Register a patient account at **/register** (an email verification code is sent), then book from **Consultation**.

For card payments use Stripe's test card `4242 4242 4242 4242`, any future expiry date and any CVC.

---

## Environment variables

### Backend `.env`

| Variable | Example / format | What it's for |
| --- | --- | --- |
| `NODE_ENV` | `development` | `development` or `production`. |
| `PORT` | `5000` | API port. |
| `DATABASE_URL` | `postgresql://user:pass@localhost:5432/queueless` | PostgreSQL connection string. |
| `BETTER_AUTH_SECRET` | long random string | Signs Better Auth sessions. |
| `BETTER_AUTH_URL` | `http://localhost:5000` | Public URL of the backend (no `/api/v1`). |
| `ACCESS_TOKEN_SECRET` | long random string | Signs access tokens. **Copy the same value into the frontend's `JWT_ACCESS_SECRET`.** |
| `REFRESH_TOKEN_SECRET` | long random string | Signs refresh tokens. |
| `ACCESS_TOKEN_EXPIRES_IN` | `1d` | Access token lifetime. |
| `REFRESH_TOKEN_EXPIRES_IN` | `7d` | Refresh token lifetime. |
| `BETTER_AUTH_SESSION_TOKEN_EXPIRES_IN` | `7d` | Session lifetime. |
| `BETTER_AUTH_SESSION_TOKEN_UPDATE_AGE` | `1d` | How often an active session is refreshed. |
| `EMAIL_SENDER_SMTP_HOST` | `smtp.gmail.com` | SMTP server for all emails (verification codes, tokens, invoices, prescriptions). |
| `EMAIL_SENDER_SMTP_PORT` | `465` | |
| `EMAIL_SENDER_SMTP_USER` | `you@gmail.com` | |
| `EMAIL_SENDER_SMTP_PASS` | app password | For Gmail, use an [App Password](https://myaccount.google.com/apppasswords), not your normal password. |
| `EMAIL_SENDER_SMTP_FROM` | `Queueless <you@gmail.com>` | Sender shown to users. |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | from Google Cloud | "Continue with Google" login. |
| `GOOGLE_CALLBACK_URL` | `http://localhost:5000/api/v1/auth/google/success` | |
| `FRONTEND_URL` | `http://localhost:3000` | Used for CORS and links in emails. |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | from Cloudinary dashboard | Profile photos, medical reports, prescription and invoice PDFs. |
| `STRIPE_SECRET_KEY` | `sk_test_…` | Card payments and refunds. Use a **test** key locally. |
| `STRIPE_WEBHOOK_SECRET` | `whsec_…` | From `stripe listen` (local) or the Stripe dashboard (deployed). |
| `SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_PASSWORD` | | The first admin account, created on the first server start. |

Generate random secrets with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Frontend `.env.local`

| Variable | Example | What it's for |
| --- | --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | `http://localhost:5000/api/v1` | Base URL for every API call. |
| `JWT_ACCESS_SECRET` | same as backend `ACCESS_TOKEN_SECRET` | Lets the frontend check the login cookie to protect dashboard routes. |

> Never commit `.env` / `.env.local` files or paste real keys into `.env.example`. `.env` files are in `.gitignore`; only `.env.example` is committed.

---

## Third-party services

| Service | Needed for | Setup |
| --- | --- | --- |
| **PostgreSQL** | Everything | Create an empty database and put its URL in `DATABASE_URL`. |
| **Cloudinary** | Photos, reports, PDFs | Sign up free → Dashboard → copy cloud name, API key and secret. |
| **SMTP (Gmail)** | Verification codes, booking emails, invoices | Turn on 2-Step Verification → create an App Password → use it as `EMAIL_SENDER_SMTP_PASS`. |
| **Stripe** | Card payments, refunds | Dashboard in **test mode** → Developers → API keys → secret key. Use the Stripe CLI for webhooks locally. Without a webhook secret, payments still confirm through the success page, but failed-payment events aren't received. |
| **Google OAuth** (optional) | "Continue with Google" | Google Cloud Console → Credentials → OAuth client (Web). Authorised redirect URI: `http://localhost:5000/api/auth/callback/google`. |

---

## Everyday commands

**Backend** (`L2B6-Backend-PH-Healthcare-Management-System`)

| Command | Does |
| --- | --- |
| `pnpm dev` | Start the API with auto-reload (`tsx watch`). |
| `pnpm build` / `pnpm start` | Compile to `dist/` and run the compiled server. |
| `pnpm lint` | ESLint. |
| `npx prisma migrate deploy` | Apply pending migrations. |
| `pnpm migrate` | Create a new migration after editing `prisma/schema/*.prisma` (development only). |
| `pnpm generate` | Regenerate the Prisma client (after schema changes). |
| `pnpm studio` | Open Prisma Studio to browse the database. |
| `pnpm stripe:webhook` | Forward Stripe events to the local API. |

**Frontend** (this repo)

| Command | Does |
| --- | --- |
| `pnpm dev` | Start Next.js in development mode (Turbopack). |
| `pnpm dev:webpack` | Same, using webpack instead of Turbopack. |
| `pnpm build` / `pnpm start` | Production build and server (uses Bun). Stop `pnpm dev` before building. |
| `pnpm lint` | ESLint. |
| `npx tsc --noEmit` | Type-check. |

A Postman collection for the API is included in the backend folder.

---

## Project structure

### Frontend

```
src/
├── app/
│   ├── (commonLayout)/          Public site: home, consultation (doctor list), doctor profile, auth pages
│   ├── (dashboardLayout)/
│   │   ├── admin/dashboard/     Admin pages (doctors, patients, appointments, payments, …)
│   │   ├── doctor/dashboard/    Doctor pages (patient queue, schedule, prescriptions, …)
│   │   ├── dashboard/           Patient pages (appointments, health records, …)
│   │   └── (commonProtectedLayout)/  My profile, change password (all roles)
│   └── api/                     Small route handlers that open stored PDFs (invoices, prescriptions, reports)
├── components/
│   ├── modules/                 Feature components grouped by area (Admin, Doctor, Patient, Medical, …)
│   ├── shared/                  Reusable pieces: DataTable, PageHeader, NotificationBell, …
│   └── ui/                      shadcn/ui primitives
├── services/                    Server actions that call the backend API
├── lib/                         Axios client, auth helpers, formatting, clinic time utilities
├── hooks/                       Table state, URL-synced filters, …
├── types/                       TypeScript types for API data
└── proxy.ts                     Route protection and role-based redirects
```

### Backend

```
prisma/
├── schema/                      Prisma schema split per model (appointment, doctor, payment, …)
└── migrations/                  SQL migrations (applied with `prisma migrate deploy`)
src/
├── server.ts                    Starts the server and seeds the super admin
├── app.ts                       Express app, CORS, Stripe webhook, cron jobs, routes
└── app/
    ├── module/                  One folder per feature: route → controller → service (+ validation)
    │   ├── auth, user, admin, doctor, patient, specialty
    │   ├── availability         Office hours, weekly sessions, bookable slots
    │   ├── appointment          Booking, serials, status changes, cancellations
    │   ├── payment              Stripe checkout, webhook, admin payment tools, invoices
    │   ├── prescription, review, stats
    │   └── notification         In-app notifications and reminders
    ├── middleware/              Auth checks, validation, uploads, error handling
    ├── templates/               EJS email templates
    └── utils/                   Email, PDFs, clinic time, tokens, seeding
```

---

## Background jobs

The backend runs these automatically while it's up (`src/app.ts`):

| Schedule | Job |
| --- | --- |
| Every 25 minutes | Cancel unpaid bookings that ran out of time and free their serials. |
| Every 5 minutes | Send due reminders ("visit today", "your turn is near", doctors' "session starts soon"). With `SMS_PROVIDER` set in the backend, patients also get them by text. |
| Daily at 03:30 | Delete read notifications older than 90 days. |

All times are handled in clinic time (Asia/Dhaka).

---

## Troubleshooting

| Problem | Fix |
| --- | --- |
| Backend exits with `Environment variable X is required` | Add the missing variable to the backend `.env`. All of them are required. |
| Logged in, but every dashboard page sends you back to `/login` | `JWT_ACCESS_SECRET` (frontend) doesn't match `ACCESS_TOKEN_SECRET` (backend). Make them identical and restart both. |
| Pages show "We couldn't load…" / `ECONNREFUSED` | The backend isn't running or `NEXT_PUBLIC_API_BASE_URL` is wrong (it must end with `/api/v1`). |
| CORS errors in the browser | Set `FRONTEND_URL` in the backend `.env` to the exact frontend URL (`http://localhost:3000`). |
| Prisma errors about missing tables or columns | Run `npx prisma migrate deploy`, then `npx prisma generate`, and restart the backend. |
| No verification or booking emails | Check the SMTP settings; Gmail needs an App Password. Also check the spam folder. |
| Card payment succeeded but stays "Unpaid" | Make sure `stripe listen` is running and `STRIPE_WEBHOOK_SECRET` matches what it printed, or open the payment success page, which also confirms the payment. |
| Uploads or PDFs fail | Check the three Cloudinary variables. |
| "Switched to client rendering" right after editing code | A dev-server hot-reload hiccup. Refresh the page. |
| `pnpm build` fails while the dev server is running | Stop `pnpm dev` first; both use the `.next` folder. |
