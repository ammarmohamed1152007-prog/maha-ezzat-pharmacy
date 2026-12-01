# Maha Ezzat Pharmacy — Online Store

A bilingual (Arabic/English) e-commerce storefront with WhatsApp checkout, and
a real Admin Dashboard for managing products, categories, orders and settings.

Stack: **Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS + Supabase**
(Postgres database, Auth, Storage). Hosting: **Vercel**.

No online payment. Checkout flow: **Browse → Cart → Checkout form → Order
summary → Send via WhatsApp** — the pharmacy confirms everything manually.

---

## 1. What you're getting

- Full source code, not a static demo. Product data, categories, orders and
  settings live in a real Postgres database (Supabase). Product images are
  uploaded to real Supabase Storage, not embedded as Base64.
- Admin authentication is real Supabase Auth with a protected `/admin/*`
  route (enforced in `src/proxy.ts`, not just a hidden button).
- Colors were extracted from your uploaded logo (deep teal `#0E6E6B` /
  lighter teal `#16A3A0` / maroon `#8E1B2E` / white) and used consistently
  across the storefront and admin dashboard.

This archive contains the application source and database setup. Creating or
changing live infrastructure requires access to your Supabase and Vercel
accounts. The steps below explain the exact setup and deployment flow.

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
   the product-image and private prescription storage buckets, installs the
   secure checkout RPC, and seeds the 12 starter categories from the brief.
   You can edit/add categories later from the Admin Dashboard.

### 2.2 Create the admin login user

The Admin Dashboard uses real Supabase Auth — the password is never stored
in the frontend code.

1. Go to **Authentication → Users → Add user → Create new user**.
2. Email: `maha-ezzat@maha-ezzat-pharmacy.local`
   (the login form takes a "username" — "Maha Ezzat" — and converts it to
   this email internally; see `src/app/admin/login/page.tsx` if you want to
   change the mapping or the domain suffix).
3. Set a unique, strong password (at least 16 characters) and store it in
   a password manager. This account can add/edit/delete every product and
   see customer orders. Do not reuse a sample or previously shared password.
4. Check **Auto Confirm User** so it doesn't wait for an email confirmation
   link (there's no email server configured).
5. Click **Create user**.
6. Add this account to the admin allowlist. Open **SQL Editor → New query**
   and run:
   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users
   where lower(email) = lower('maha-ezzat@maha-ezzat-pharmacy.local')
   on conflict (user_id) do nothing;
   ```
   This step is required on a fresh setup. Existing installs running the
   updated migration 002 or 003 automatically allowlist the documented admin
   account when it already exists.

To log in later: go to `yoursite.com/admin/login`, username `Maha Ezzat`,
password whatever you set in step 3. Other authenticated users are not admins
unless their user ID is explicitly added to `public.admin_users`.

### 2.3 Get your API keys

Open **Project Settings → API Keys** (or the project **Connect** panel). You'll need:
- **Project URL** (e.g. `https://xxxxx.supabase.co`)
- **Publishable** key (`sb_publishable_...`) for browser/client access.
  This is the current replacement for the older `anon` key.

**Never use a Supabase Secret key or the legacy `service_role` key in this
project** — these bypass RLS and must never appear in frontend code or be
committed to git.

### 2.4 Enable anonymous sign-ins for prescription uploads

In **Authentication → Sign In / Providers → Anonymous Sign-Ins**, enable
**Allow anonymous sign-ins**. The prescription form uses a restricted,
passwordless session so each customer's uploaded file remains private.
Anonymous sessions are not administrators. In addition, an ordinary
signed-in account is not an admin unless its user ID is in
`public.admin_users`; both the database policies and the server-side route
guard enforce that allowlist.

---

## 3. Configure environment variables

1. In the project folder, copy `.env.example` to `.env.local`:
   ```
   cp .env.example .env.local
   ```
2. Fill in:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your-publishable-key
   ```
   The URL and Publishable key are intended for browser access. Keep any
   Supabase Secret key (or legacy `service_role` key) private and never put
   it in a `NEXT_PUBLIC_*` variable. Row Level Security protects database
   records (see `supabase/schema.sql`). The code temporarily accepts the
   legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` variable for existing deployments,
   but new deployments should use the Publishable key.

---

## 4. Run it locally

Requires [Node.js](https://nodejs.org) 22 or newer.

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

1. Push this project folder (the folder containing `package.json`) to a
   GitHub (or GitLab/Bitbucket) repository. If you upload the parent folder
   instead, set Vercel's **Root Directory** to `pharmacy-app`.
   ```bash
   git init
   git add .
   git commit -m "Initial commit — Maha Ezzat Pharmacy"
   git remote add origin <your-repo-url>
   git push -u origin main
   ```
2. Go to https://vercel.com → **Add New → Project** → import that
   repository.
3. Vercel auto-detects Next.js. Before deploying, add these environment
   variables under **Project Settings → Environment Variables** for Production
   (and Preview/Development if you will use those environments):
   `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
   The WhatsApp number is read from Supabase → Admin → Settings, not an
   environment variable. Then redeploy so the build receives the keys.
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
    admin/                Admin dashboard (protected by proxy.ts)
  components/             Reusable UI components
  components/admin/       Admin-only components (sidebar, product form)
  lib/
    supabase/             Browser + server Supabase clients
    i18n/                 Arabic/English dictionaries + provider
    data.ts               Public data-fetching helpers
    CartProvider.tsx       Cart state + localStorage
    SettingsProvider.tsx   Pharmacy info (phone, address, hours, etc.)
    whatsapp.ts            WhatsApp message formatting
  proxy.ts                Protects /admin/* routes server-side
supabase/schema.sql       Fresh-install database schema + RLS + seed data
supabase/migration_002_prescriptions_and_strip_sale.sql
supabase/migration_003_secure_order_creation.sql
```

## 8. Editing pharmacy info later

Phone numbers, WhatsApp number, address, opening hours, Facebook and Google
Maps links are **not hardcoded** in the frontend — they live in the
`settings` table and are editable from **Admin → Settings**. Changing them
there updates the whole site (navbar, footer, contact page, WhatsApp
button) immediately, no code changes or redeploy needed.

## 8.5 Updating an already-deployed site (Prescription upload + Strip/Box sale)

If your site is already live, do **not** re-run `schema.sql` — it would try
to re-seed categories and could conflict with data you already have. Instead,
run the migrations below (migration 002 is safe to re-run):

1. In Supabase Dashboard → **SQL Editor → New query**, paste the entire
   contents of `supabase/migration_002_prescriptions_and_strip_sale.sql`
   and run it. It only adds columns/tables/policies — it never drops or
   rewrites existing products, orders, or categories.
2. In Supabase SQL Editor, run `supabase/migration_003_secure_order_creation.sql`.
   This changes checkout to a secure database function, removes direct
   public INSERT access to customer/order tables, and enforces the admin
   allowlist. It is safe to run after migration 002. For a brand-new database
   created from the current `schema.sql`, the database functions are already
   included; remember to add the admin user as shown in section 2.2.
3. Go to **Authentication → Sign In / Providers** and enable **"Allow
   anonymous sign-ins"**. This is required for the prescription upload
   feature — without it, uploads will fail with an auth error even
   though the code and database are correctly set up.
4. Existing products default to `can_sell_by_strip = false` (box only,
   unchanged behavior) until you explicitly enable it per product from
   **Admin → Edit Product**.
5. Redeploy the frontend (push to `main` — Vercel redeploys automatically)
   so the new pages and admin fields go live.

## 9. Notes on scope

- WhatsApp number in the brief: `01022812015` → international format used
  in links: `201022812015` (Egypt country code `20` + number without the
  leading `0`). Update this in Admin → Settings if it's ever wrong.
- Orders are saved atomically to the database before opening WhatsApp. The
  public checkout function calculates prices from current database records
  and does not expose customer/order reads to visitors. If saving fails, the
  customer still gets the WhatsApp link and the page shows a save warning.
- This build intentionally has no online payment integration, per the
  brief — WhatsApp + manual confirmation is the entire checkout flow.

## PharmaFly Desktop local inventory sync (prepared, not enabled)

A local CSV bridge and secure server ingestion endpoint have been added. The official public documentation currently describes API access for Cloud Pro reports, not for the Classic desktop edition. Therefore this connector is **not activated** until PharmaFly support confirms a supported automatic CSV export (or other official integration) and supplies its file format.

- Admin status page: `/admin/integrations/pharmafly`
- Local bridge and setup guide: `integrations/pharmafly-local/README.md`
- API endpoint: `/api/integrations/pharmafly/sync` (returns 503 until the server-only sync token and Supabase service-role key are configured)
- Database migration: `supabase/migration_005_pharmafly_local_sync.sql` and `migration_006_pharmafly_sync_admin_read.sql`

The bridge is read-only toward PharmaFly. It updates site product name, price, barcode, inventory quantity and availability using the stable PharmaFly item ID. It does not create sales or deduct stock inside PharmaFly. Confirm CSV format with PharmaFly before enabling.
