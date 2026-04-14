# Bronz Bliss CRM Dashboard

Internal CRM dashboard for Bronz Bliss with:

- Single-admin login
- Client management
- Appointment scheduling
- Invoice and payment tracking
- SMS/email campaigns (Twilio + Resend)
- Revenue and retention reports

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Copy environment variables:

```bash
cp .env.example .env
```

3. Fill in `.env` secrets (`NEXTAUTH_SECRET`, Twilio, Resend).

4. Run database migration and seed:

```bash
npm run prisma:migrate
npm run prisma:seed
```

5. Start the app:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and log in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

## Useful Scripts

- `npm run dev` - start local dev server
- `npm run lint` - run ESLint checks
- `npm run test` - run unit tests (Vitest)
- `npm run build` - production build check
- `npm run prisma:migrate` - create/apply migrations
- `npm run prisma:seed` - seed admin and sample records

## Vercel Deployment

1. Import the repo into Vercel.
2. Set environment variables from `.env.example`.
3. For first deploy, run migrations and seed against your production database.
4. If moving to Postgres, update `DATABASE_URL` and run Prisma migration flow.

## Manual QA Checklist

- Sign in as admin
- Create and delete a client
- Book an appointment and change status
- Create invoice and record payment
- Create and send SMS/email campaign to opted-in clients
- Confirm dashboard and reports update with new data
