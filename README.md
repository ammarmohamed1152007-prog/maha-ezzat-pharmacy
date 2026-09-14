# Maha Ezzat Pharmacy — Online Store

A bilingual (Arabic/English) e-commerce storefront with WhatsApp checkout, and
a real Admin Dashboard for managing products, categories, orders and settings.

Stack: **Next.js 14 (App Router) + TypeScript + Tailwind CSS + Supabase**
(Postgres database, Auth, Storage). Hosting: **Vercel**.

No online payment. Checkout flow: **Browse → Cart → Checkout form → Order
summary → Send via WhatsApp** — the pharmacy confirms everything manually.

---

## 1. What you're getting

- Full source code, not a static demo. Product data, categories, orders and
  settings live in a real Postgres database (Supabase). Product images are
  uploaded to real Supabase Storage, not embedded as Base64.
- Admin authentication is real Supabase Auth with a protected `/admin/*`
  route (enforced in `src/middleware.ts`, not just a hidden button).
- Colors were extracted from your uploaded logo (deep teal `#0E6E6B` /
  lighter teal `#16A3A0` / maroon `#8E1B2E` / white) and used consistently
  across the storefront and admin dashboard.

This is delivered as source code for you to deploy — it was not possible to
spin up a live Supabase project or a live Vercel deployment from this chat
environment, since I don't have outbound network/internet access here. The
steps below take about 20–30 minutes and don't require coding experience,
just careful copy/pasting.

---

## 2. Create the Supabase project

1. Go to https://supabase.com → **New project**.
2. Pick a name (e.g. `maha-ezzat-pharmacy`), a strong database password
   (save it somewhere safe), and the region closest to Egypt (e.g. Frankfurt
   or a nearby EU region — Supabase has no Egypt/Middle East region yet).
3. Wait ~2 minutes for the project to finish provisioning.

### 2.1 Run the database schema

1. In the Supabase dashboard, open **SQL Editor → New query**.
2. Open `supabase/schema.sql` from this project, copy its entire contents,
   paste into the editor, and click **Run**.
3. This creates all tables (`products`, `categories`, `orders`,
   `order_items`, `settings`), sets up Row Level Security policies, creates
   the `product-images` storage bucket, and seeds the 12 starter categories
   from the brief (you can edit/add more later from the Admin Dashboard).

### 2.2 Create the admin login user

The Admin Dashboard uses real Supabase Auth — the password is never stored
in the frontend code.

1. Go to **Authentication → Users → Add user → Create new user**.
2. Email: `maha-ezzat@maha-ezzat-pharmacy.local`
   (the login form takes a "username" — "Maha Ezzat" — and converts it to
   this email internally; see `src/app/admin/login/page.tsx` if you want to
   change the mapping or the domain suffix).
3. Password: `1458` (as specified in the brief) — **or ideally, pick a
   stronger password here**, since this account can add/edit/delete every
   product and see every customer order. You (the pharmacy owner) can log in
   with whatever password you set here.
4. Check **Auto Confirm User** so it doesn't wait for an email confirmation
   link (there's no email server configured).
5. Click **Create user**.

To log in later: go to `yoursite.com/admin/login`, username `Maha Ezzat`,
password whatever you set in step 3.

### 2.3 Get your API keys

Go to **Project Settings → API**. You'll need:
- **Project URL** (e.g. `https://xxxxx.supabase.co`)
- **anon public** key (safe to use in frontend code — this is what RLS
  policies are for)

**Never use the `service_role` key in this project** — it bypasses all
security rules and must never appear in frontend code or be committed to
git.

---

## 3. Configure environment variables

1. In the project folder, copy `.env.example` to `.env.local`:
   ```
   cp .env.example .env.local
   ```
2. Fill in:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
   NEXT_PUBLIC_WHATSAPP_NUMBER=201022812015
   ```
   These are all safe for the frontend — `NEXT_PUBLIC_*` variables are
   exposed to the browser by design, and Supabase's Row Level Security is
   what actually protects your data (see `supabase/schema.sql`).

---

## 4. Run it locally

Requires [Node.js](https://nodejs.org) 18+.

```bash
npm install
npm run dev
```

Open http://localhost:3000. The site auto-detects your browser language;
use the AR/EN switcher in the navbar to test both.

To test the admin dashboard: http://localhost:3000/admin/login

---

## 5. Add your first product

1. Log into `/admin/login`.
2. Go to **Add Product** in the sidebar.
3. Upload an image from your computer (JPG/PNG/WEBP, max 5MB) — it's
   uploaded straight to Supabase Storage and the preview updates instantly.
4. Fill in the Arabic name, English name, price and category (all
   required). Description, manufacturer and active ingredient are optional,
   as specified.
5. Click **Publish Product** — it appears on the live storefront
   immediately, and stays there after refresh/logout/reopening the site,
   because it's stored in the real database, not in frontend code.

---

## 6. Deploy to Vercel

1. Push this project to a GitHub (or GitLab/Bitbucket) repository.
   ```bash
   git init
   git add .
   git commit -m "Initial commit — Maha Ezzat Pharmacy"
   git remote add origin <your-repo-url>
   git push -u origin main
   ```
2. Go to https://vercel.com → **Add New → Project** → import that
   repository.
3. Vercel auto-detects Next.js. Before deploying, add the same three
   environment variables from step 3 under **Environment Variables**.
4. Click **Deploy**. In ~2 minutes you'll get a live URL
   (`your-project.vercel.app`) — you can later attach a custom domain under
   **Project Settings → Domains**.

That's it — Supabase handles the database/auth/storage, Vercel hosts the
frontend, and there are no servers for you to maintain.

---

## 7. Project structure

```
src/
  app/                    Pages (App Router)
    page.tsx              Homepage
    shop/                 Product listing, search, filter, sort
    product/[id]/         Product detail
    cart/                 Shopping cart
    checkout/             Checkout form -> summary -> WhatsApp
    about/, contact/      Static info pages
    admin/                Admin dashboard (protected by middleware.ts)
  components/             Reusable UI components
  components/admin/       Admin-only components (sidebar, product form)
  lib/
    supabase/             Browser + server Supabase clients
    i18n/                 Arabic/English dictionaries + provider
    data.ts               Public data-fetching helpers
    CartProvider.tsx       Cart state + localStorage
    SettingsProvider.tsx   Pharmacy info (phone, address, hours, etc.)
    whatsapp.ts            WhatsApp message formatting
  middleware.ts           Protects /admin/* routes server-side
supabase/schema.sql       Full database schema + RLS + seed data
```

## 8. Editing pharmacy info later

Phone numbers, WhatsApp number, address, opening hours, Facebook and Google
Maps links are **not hardcoded** in the frontend — they live in the
`settings` table and are editable from **Admin → Settings**. Changing them
there updates the whole site (navbar, footer, contact page, WhatsApp
button) immediately, no code changes or redeploy needed.

## 9. Notes on scope

- WhatsApp number in the brief: `01022812015` → international format used
  in links: `201022812015` (Egypt country code `20` + number without the
  leading `0`). Update this in Admin → Settings if it's ever wrong.
- Orders are saved to the database *before* opening WhatsApp, so the Admin
  → Orders section has a record even if the customer never actually
  presses Send in WhatsApp. If the database save fails for any reason
  (e.g. a temporary connection issue), the customer still gets a working
  WhatsApp link — the order simply won't have a database record.
- This build intentionally has no online payment integration, per the
  brief — WhatsApp + manual confirmation is the entire checkout flow.
