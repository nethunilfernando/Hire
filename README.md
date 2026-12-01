# Hire: Find the Right Person for the Job

Hire is a web marketplace that connects **clients** (people who need work done) with **workers** (people who offer a skill or service). Workers create a profile with their specialities, clients browse job categories to find a suitable person, and the whole process, from search to payment, happens on the site.

---

## 1. Quick Start

**Requirements:** Node.js 20.19+ (or 22.12+)

```bash
# 1. Backend API → http://localhost:4000
cd server
npm install
cp .env.example .env            # then set JWT_ACCESS_SECRET and JWT_REFRESH_SECRET
npm run db:migrate              # creates the SQLite database and loads the seed data
npm run dev

# 2. Frontend → http://localhost:5173 (in a second terminal)
cd client
npm install
cp .env.example .env
npm run dev
```

Open **http://localhost:5173**.

### Demo accounts (created by the seed)

| Role   | Email               | Password       |
|--------|---------------------|----------------|
| Admin  | `admin@hire.local`  | `Admin123!`    |
| Client | `client@hire.local` | `Password123!` |
| Worker | `kasun@hire.local` (also `amali`, `ruwan`, `dilini`, `nuwan`, `sachini` @hire.local) | `Password123!` |

To reload the seed data at any time: `npm run db:seed` (safe to run more than once).

### Payments in development

When `STRIPE_SECRET_KEY` is empty, the server uses a **built-in mock payment provider**. Checkout shows a test card form, no real money moves, and the whole flow (pay → hold → release / refund) works. See [Using Stripe](#9-payment-flow) to switch to real payments.

### Password reset emails

In development, emails are **printed in the server terminal** (look for `📧 Email to …`) instead of being sent. Plug a real provider into `server/src/services/email.service.ts` for production.

---

## 2. User Roles

| Role       | What they can do                                                                 |
|------------|----------------------------------------------------------------------------------|
| **Client** | Search workers, view profiles, message, book and pay, confirm work, dispute, review. |
| **Worker** | Create a profile, add specialities, rates and portfolio, accept bookings, get paid. |
| **Admin**  | Manage categories and specialities, verify/ban users, view bookings, resolve disputes. |

Every account can **hire**. An account becomes a **worker** by creating a worker profile, so one account can be both. Admin is a separate role (`User.role = ADMIN`).

---

## 3. End-to-End Flow (Find → Hire → Pay)

```
 Client                                   Worker
 ──────                                   ──────
 1. Sign up / log in                      1. Sign up / log in
                                          2. Create profile + specialities,
                                             category, rate, portfolio
 3. Browse categories or search
    (keyword, category, speciality,
     location, price, rating)
 4. View worker profile + reviews
 5. Send a message                ─────▶  6. Reply
 7. Request a booking (job, price, date) ▶ 8. Accept (or decline)
 9. Pay at checkout
    (money is HELD by the platform)
                                          10. Start job → Mark complete
 11. Confirm & release payment
     (or open a dispute; auto-released
      after AUTO_RELEASE_DAYS)
 12. Payment released to worker  ───────▶ 13. Receives amount minus platform fee
 14. Review the worker                    15. Review the client
```

### Booking status lifecycle

```
REQUESTED → ACCEPTED → PAID → IN_PROGRESS → COMPLETED → RELEASED
    │           │        │          │            │
    ├ DECLINED  └ CANCELLED          └────────────┴──→ DISPUTED → REFUNDED / RELEASED
    └ CANCELLED
```

Every status change is checked on the server and applied in a single conditional update, so two people clicking at once can't put a booking in an impossible state.

---

## 4. Features

### Built
- [x] Register, log in, log out, forgot/reset password, change password
- [x] JWT access token (in memory) + refresh token (httpOnly cookie) with session restore on page load
- [x] Worker profile: headline, bio, category, specialities, skills, hourly and fixed rates, experience, location, availability
- [x] Profile photo and portfolio image uploads
- [x] Categories and specialities (seeded, editable by admin)
- [x] Search with filters (keyword, category, speciality, location, price range, minimum rating), sorting and pagination
- [x] Public worker profile with reviews and completed-job count
- [x] Messaging between client and worker, with unread badges
- [x] Bookings with status tracking and a progress tracker
- [x] Checkout with held payment, release to worker, refunds (mock provider or Stripe Connect)
- [x] Automatic release after `AUTO_RELEASE_DAYS` if the client doesn't respond
- [x] Disputes, resolved by an admin (refund client or release to worker)
- [x] Ratings and reviews (both directions), with the worker's average rating
- [x] In-app notifications (bell menu)
- [x] Client and worker dashboard (active jobs, earnings, money on hold, rating)
- [x] Admin panel: overview stats, users (verify / ban / make admin), categories, bookings, disputes
- [x] Responsive layout (mobile menu)

### Later
- [ ] Email verification on sign-up
- [ ] Real email sending (Resend / SendGrid)
- [ ] Real-time chat with WebSockets (currently polls every few seconds)
- [ ] Clients post a job and workers apply (job board)
- [ ] Availability calendar, map-based search, saved workers
- [ ] Cloud image storage (Cloudinary / S3) instead of local disk
- [ ] Mobile app

---

## 5. Categories (seeded)

| Category              | Specialities                                      |
|-----------------------|---------------------------------------------------|
| 🏠 Home Services      | Plumbing, Electrical, Carpentry, Painting, Cleaning |
| 💻 Tech & IT          | Web Development, Mobile Apps, IT Support, Graphic Design |
| 📚 Education          | Maths Tutoring, Language Teaching, Music Lessons  |
| 🎉 Events             | Photography, Videography, Catering, DJ            |
| 🚚 Transport & Moving | Movers, Delivery, Driver                          |
| 💇 Personal Care      | Hairdressing, Makeup, Fitness Training            |
| 💼 Business           | Accounting, Writing, Translation, Marketing       |

Admins can add, rename or remove categories and specialities from the admin panel.

---

## 6. Tech Stack

| Layer        | Choice                                                    |
|--------------|-----------------------------------------------------------|
| Frontend     | React 19 + Vite + TypeScript, React Router 7, Tailwind CSS 4 |
| Backend      | Node.js + Express 5 + TypeScript                          |
| Database     | SQLite for development, PostgreSQL for production         |
| ORM          | Prisma 6                                                  |
| Validation   | Zod                                                       |
| Auth         | JWT (access + refresh tokens), bcrypt                     |
| Payments     | Stripe Connect, or the built-in mock provider             |
| File uploads | Multer (local `server/uploads/` folder)                   |
| Security     | Helmet, CORS, rate limiting on auth routes                |
| Testing      | Vitest + Supertest                                        |
| Hosting      | Frontend: Vercel/Netlify · Backend: Render/Railway · DB: Neon/Supabase |

> **Payments note:** Stripe Connect isn't available in every country. If your country isn't supported, add a provider for a local gateway (for example PayHere in Sri Lanka or Razorpay in India) in `server/src/services/payment/`. It only needs to implement the `PaymentProvider` interface in `types.ts` (`createCheckout`, `release`, `refund`). The booking and escrow logic stays the same.

### Switching to PostgreSQL

1. In `server/prisma/schema.prisma`, change `provider = "sqlite"` to `provider = "postgresql"`.
2. Set `DATABASE_URL=postgresql://user:password@host:5432/hire` in `server/.env`.
3. Delete the `server/prisma/migrations` folder and run `npm run db:migrate`.

Search queries already handle case-insensitive matching on PostgreSQL.

---

## 7. Data Model

All money is stored as **integers in minor units** (cents): `2500` = 25.00.

```
User            id, name, email, passwordHash, role (USER|ADMIN), avatarUrl, phone, location,
                isBanned, tokenVersion, resetTokenHash, resetTokenExpires

WorkerProfile   id, userId → User, headline, bio, categoryId → Category, hourlyRate,
                fixedRateFrom, experienceYears, location, availability, skills,
                isAvailable, isVerified, ratingAvg, ratingCount, payoutAccountId, payoutsEnabled

Category        id, name, slug, icon, description
Speciality      id, name, categoryId → Category
WorkerSpeciality  workerProfileId → WorkerProfile, specialityId → Speciality
PortfolioItem   id, workerProfileId, title, description, imageUrl

Conversation    id, clientId → User, workerId → User, lastMessageAt
Message         id, conversationId, senderId → User, body, readAt

Booking         id, clientId → User, workerId → User, title, description, agreedPrice,
                currency, scheduledDate, status, completedAt

Payment         id, bookingId → Booking, amount, platformFee, currency, provider,
                providerSessionId, providerPaymentId, providerTransferId,
                status (PENDING|HELD|RELEASED|REFUNDED|FAILED)

Review          id, bookingId, authorId → User, targetId → User, rating (1–5), comment
Dispute         id, bookingId, openedById → User, reason, status, resolution, resolvedAt
Notification    id, userId → User, message, link, readAt
```

The full schema is in [server/prisma/schema.prisma](server/prisma/schema.prisma).

---

## 8. API Endpoints

All routes are under `/api`. 🔒 = needs login, 👑 = admin only.

```
Auth
  POST   /auth/register
  POST   /auth/login
  POST   /auth/refresh                     uses the refresh cookie
  POST   /auth/logout
  GET    /auth/me                       🔒
  POST   /auth/forgot-password
  POST   /auth/reset-password
  POST   /auth/change-password          🔒

Users
  PATCH  /users/me                      🔒
  POST   /users/me/avatar               🔒 multipart "image"

Workers
  GET    /workers?q=&category=&speciality=&location=&minRate=&maxRate=&minRating=&sort=&page=
  GET    /workers/:id                      public profile
  GET    /workers/:id/reviews
  GET    /workers/me/profile            🔒
  PUT    /workers/me/profile            🔒 create or update
  POST   /workers/me/portfolio          🔒 multipart "image", title, description
  DELETE /workers/me/portfolio/:itemId  🔒

Categories
  GET    /categories
  GET    /categories/:slug
  POST   /categories                    👑
  PATCH  /categories/:id                👑
  DELETE /categories/:id                👑
  POST   /categories/:id/specialities   👑
  DELETE /categories/:id/specialities/:specialityId  👑

Messaging                               🔒
  GET    /conversations
  GET    /conversations/unread-count
  POST   /conversations                    { workerId, message? }
  GET    /conversations/:id/messages
  POST   /conversations/:id/messages

Bookings                                🔒
  POST   /bookings
  GET    /bookings?as=client|worker|all&status=
  GET    /bookings/:id
  PATCH  /bookings/:id/accept              worker
  PATCH  /bookings/:id/decline             worker
  PATCH  /bookings/:id/cancel              client (before payment)
  PATCH  /bookings/:id/start               worker
  PATCH  /bookings/:id/complete            worker
  PATCH  /bookings/:id/confirm             client → releases payment
  POST   /bookings/:id/dispute             either party
  POST   /bookings/:id/review              either party, after release

Payments
  GET    /payments/config                  provider, currency, fee %
  POST   /payments/checkout             🔒 { bookingId }
  POST   /payments/mock/:bookingId/confirm  🔒 mock provider only
  POST   /payments/sync/:bookingId      🔒 re-checks a Stripe session after redirect
  POST   /payments/connect/onboard      🔒 worker payout setup (Stripe)
  GET    /payments/connect/status       🔒
  POST   /webhooks/stripe                  Stripe webhook (signature checked)

Other
  GET    /dashboard                     🔒
  GET    /notifications                 🔒
  POST   /notifications/:id/read        🔒
  POST   /notifications/read-all        🔒

Admin                                   👑
  GET    /admin/stats
  GET    /admin/users?q=
  PATCH  /admin/users/:id                  { isBanned?, role? }
  PATCH  /admin/workers/:id/verify         { isVerified }
  GET    /admin/bookings?status=
  GET    /admin/disputes
  POST   /admin/disputes/:id/resolve       { outcome: refund|release, resolution }
```

---

## 9. Payment Flow

1. The client pays the agreed price at checkout. The platform holds it (`Payment.status = HELD`, booking `PAID`).
2. The worker does the job and marks it complete.
3. The client confirms. If they don't respond within `AUTO_RELEASE_DAYS`, it is confirmed automatically (an hourly job checks).
4. The worker's share (price minus `PLATFORM_FEE_PERCENT`) is released (`RELEASED`).
5. If either side opens a dispute, the money stays held until an admin refunds the client or releases it to the worker.
6. If a client pays for a booking that was cancelled in the meantime, the payment is refunded automatically.

### Using Stripe

1. Create a Stripe account, enable **Connect**, and copy your test secret key into `server/.env` as `STRIPE_SECRET_KEY`.
2. Forward webhooks locally with the [Stripe CLI](https://stripe.com/docs/stripe-cli):
   `stripe listen --forward-to localhost:4000/api/webhooks/stripe`
   and put the printed signing secret in `STRIPE_WEBHOOK_SECRET`.
3. Restart the server. It logs `Payments: stripe`.
4. Workers connect a payout account under **Edit profile → Payouts** before they can accept jobs.

Stripe uses *separate charges and transfers*: the client pays the platform, and on release the platform transfers the worker's share to their connected account. Payment status only changes from verified webhooks or server-side checks with Stripe, never from the browser.

---

## 10. Pages

| Page                         | Route                              |
|------------------------------|------------------------------------|
| Home                         | `/`                                |
| Log in / Sign up             | `/login`, `/register`              |
| Forgot / reset password      | `/forgot-password`, `/reset-password` |
| All categories               | `/categories`                      |
| Workers in a category        | `/categories/:slug`                |
| Search                       | `/search`                          |
| Worker public profile        | `/workers/:id`                     |
| Edit profile (tabs)          | `/profile/edit?tab=worker\|portfolio\|payouts\|account` |
| Messages                     | `/messages`, `/messages/:id`       |
| Bookings                     | `/bookings`, `/bookings/:id`       |
| Checkout                     | `/checkout/:bookingId`, `/checkout/:bookingId/success` |
| Dashboard                    | `/dashboard`                       |
| Admin panel                  | `/admin?tab=overview\|disputes\|users\|categories\|bookings` |

---

## 11. Folder Structure

```
Hire/
├── README.md
├── docs/                          # Design notes, diagrams, wireframes
│
├── client/                        # Frontend (React + Vite)
│   ├── index.html
│   ├── vite.config.ts             # Proxies /api and /uploads to the server in dev
│   ├── public/                    # favicon
│   └── src/
│       ├── main.tsx, App.tsx
│       ├── components/
│       │   ├── common/            # Button, Field, Alert, Avatar, Stars, Modal, Card, Loader
│       │   ├── layout/            # Navbar (notifications, user menu), Footer, Layout
│       │   ├── profile/           # WorkerCard, SpecialityTags, PortfolioGrid
│       │   ├── search/            # SearchBar, Filters, WorkerSearch
│       │   ├── jobs/              # CategoryCard
│       │   ├── booking/           # BookingForm, BookingCard, BookingProgress, StatusBadge
│       │   ├── payment/           # PaymentSummary, MockCardForm
│       │   ├── reviews/           # ReviewList, ReviewForm
│       │   └── messaging/         # ConversationList, ChatWindow
│       ├── pages/                 # home, auth, categories, search, profile, messages,
│       │                          # bookings, checkout, dashboard, admin
│       ├── context/               # AuthContext
│       ├── hooks/                 # useAuth, useAsync, useDebounce, usePaymentConfig
│       ├── services/              # http.ts (fetch + token refresh), api.ts (all endpoints)
│       ├── routes/                # AppRoutes, ProtectedRoute
│       ├── types/                 # API response types
│       ├── utils/                 # Money/date formatting, booking status labels
│       └── styles/                # Tailwind entry + theme colours
│
└── server/                        # Backend (Node.js + Express)
    ├── prisma/                    # schema.prisma, migrations, seed.ts
    ├── uploads/                   # Uploaded images (git-ignored)
    ├── src/
    │   ├── index.ts               # Starts the server + auto-release job
    │   ├── app.ts                 # Express app and middleware
    │   ├── config/                # env, Prisma client
    │   ├── routes/                # One router per area, mounted in routes/index.ts
    │   ├── controllers/           # Request handlers
    │   ├── services/              # Booking lifecycle, payments (mock + Stripe), email, notifications
    │   ├── middleware/            # auth, error handler, uploads, rate limiting
    │   ├── validators/            # Zod request schemas
    │   ├── webhooks/              # Stripe webhook
    │   └── utils/                 # Tokens, errors, money, slugs
    └── tests/
        ├── unit/
        └── integration/           # Full hire → pay → release and dispute → refund flows
```

---

## 12. Scripts

| Where    | Command              | What it does                                    |
|----------|----------------------|-------------------------------------------------|
| server   | `npm run dev`        | Start the API with auto-reload                  |
| server   | `npm test`           | Run the tests (uses a separate throwaway `test.db`) |
| server   | `npm run db:migrate` | Apply schema changes / create the database      |
| server   | `npm run db:seed`    | Load categories, admin and demo accounts        |
| server   | `npm run db:studio`  | Open Prisma Studio to browse the database       |
| server   | `npm run build && npm start` | Production build and start              |
| client   | `npm run dev`        | Start the frontend                              |
| client   | `npm run build`      | Type-check and build to `client/dist`           |

### Environment variables

`server/.env`: see [server/.env.example](server/.env.example)

| Variable               | Purpose                                              |
|------------------------|------------------------------------------------------|
| `PORT`                 | API port (default 4000; macOS uses 5000 for AirPlay) |
| `CLIENT_URL`           | Frontend URL, for CORS and links in emails           |
| `DATABASE_URL`         | Database connection                                  |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | Long random strings                |
| `CURRENCY`             | e.g. `usd`, `lkr`, `eur`                             |
| `PLATFORM_FEE_PERCENT` | Your cut of each job (default 10)                    |
| `AUTO_RELEASE_DAYS`    | Days before a completed job is auto-confirmed        |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Leave empty for mock payments  |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Admin account created by the seed           |

`client/.env`: `VITE_API_URL` (keep `/api` in development).

---

## 13. Deploying

1. Create a PostgreSQL database and switch Prisma to it (see section 6).
2. Deploy `server/` with `npm install && npx prisma migrate deploy && npm run build`, start with `npm start`. Set `NODE_ENV=production`, `CLIENT_URL`, the secrets, and the Stripe keys.
3. Deploy `client/` with `npm run build`, serving `client/dist`. Either serve the frontend and API from the same domain (recommended, so the refresh cookie works without extra setup) or set `VITE_API_URL` to the API's URL.
4. Move uploads to Cloudinary or S3, because most hosts wipe the local disk on redeploy.
5. Point the Stripe webhook at `https://your-api/api/webhooks/stripe`.

---

## 14. Security Checklist

- [x] Passwords hashed with bcrypt. Card details never touch the server.
- [x] Every request validated on the server with Zod.
- [x] Permission checks on every action (e.g. only the booking's client can confirm it; non-participants get 404).
- [x] Webhook signatures verified before payment status changes.
- [x] Auth endpoints rate-limited. Refresh token in an httpOnly cookie; access token only in memory.
- [x] Changing/resetting a password or banning a user signs out all their sessions.
- [x] Uploads limited to images under 5 MB.
- [x] Secrets kept in `.env` (git-ignored).
- [ ] Add email verification and CSRF protection for cookie routes before going live with a separate API domain.
