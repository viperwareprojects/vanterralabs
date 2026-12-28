# Vanterra Labs

Landing page for Vanterra Labs — an analytical peptide testing lab offering tiered testing panels (8X, 10X, 12X, 15X, 20X) for peptides, blends, and bacteriostatic water. Research use only.

## Site

Static HTML pages with no build step, plus Vercel functions in `api/`. The public pages share [`site.css`](site.css) (header, buttons, cards, footer); fonts come from Google Fonts.

- [`index.html`](index.html) — hero with an example report, testing services, process, panel picker (8X–20X), tools, FAQ
- [`submit.html`](submit.html) — product catalog, test selection, cart and quote request
- [`simulator.html`](simulator.html) — pick a compound, insert a hidden defect, and see which assays catch it
- [`screening.html`](screening.html) — remote screening of an existing COA
- [`verify.html`](verify.html) — look up a certificate by report ID (demo ID: `VTL-DEMO-20X`) and check a PDF against its SHA-256
- [`about.html`](about.html), [`account.html`](account.html)

## Operations portal (demo)

[`portal.html`](portal.html) (served at `/portal`, linked from the `/admin` console) is the staff back office: Lab queues (Packages → Testing → In testing → Delivery pipeline with bulk actions, lot numbers, rush/standard turnaround due dates, sample-missing tracking and payment holds on delivery), order building (customer section with saved prices and default discounts, per-sample service catalog, order summary with estimated total), order history (status tabs, search, date filters, two-line rows with flags, inline status control), order detail (at-a-glance strip, payments, internal order notes, edit customer details), Messages (CRM inbox with unread/mark-as-unread, iMessage-style threads with replies and templates, stage and internal notes), Customers (purchase history, saved prices, discounts) and Notifications. Like the account page, it keeps all data in the browser (`localStorage`) with a seeded demo workspace until the real backend exists; Settings has a reset. When Google sign-in is configured (see below), `/portal` requires an **admin** session and sends everyone else to the `/admin` console to sign in; unconfigured or local previews run as an open demo.

## Local preview

Open `index.html` directly in a browser, or serve it:

```bash
python3 -m http.server 8000
```

then visit http://localhost:8000.

## Accounts & user levels

Sign-in is **Google or email + password** (with Google, first sign-in doubles as sign-up). There are two levels:

- **client** — the default for every account. `/account` shows their profile, cart stats and (eventually) their requests and certificates.
- **admin** — lab staff. **Google sign-in only**, with the email listed in `ADMIN_EMAILS`, which unlocks `/admin` and the admin APIs.

How Google works: the page posts the Google Identity Services ID token to `POST /api/auth/google`, which verifies it against Google (`tokeninfo`), checks it was minted for our client ID, and sets a 30-day HMAC-signed `HttpOnly` session cookie. The role is recomputed from `ADMIN_EMAILS` on every request (never stored in the cookie), so list changes take effect immediately. `GET /api/auth/me` reports the session; `POST /api/auth/signout` clears it; `GET /api/admin/overview` is the admin-gated API behind the console.

How email + password works: `POST /api/auth/password` (`action: "signup"` or `"signin"`) stores a per-user-salted **scrypt** hash in the KV user directory, so it needs `SESSION_SECRET` **and** the KV store (below) — without the store the page simply doesn't offer the form. Sign-in failures are throttled (8 misses → 15-minute cooldown). Because these emails are never verified (we don't send mail yet), addresses in `ADMIN_EMAILS` are refused password auth entirely — otherwise anyone could register a staff email and become admin — and an email that already signed in with Google can't later be claimed with a password. The reverse is fine: signing in with Google on a password account just works, since Google proves email ownership.

### Setup (Vercel project env vars)

1. In [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials), create an **OAuth client ID** of type *Web application*. Add the production URL and `http://localhost:8000` to **Authorized JavaScript origins** (no redirect URIs needed — the button uses popup mode).
2. Set on the Vercel project:
   - `GOOGLE_CLIENT_ID` — the client ID from step 1
   - `SESSION_SECRET` — a long random string, e.g. `openssl rand -hex 32`
   - `ADMIN_EMAILS` — comma-separated Google account emails that are always admins (locked: can't be demoted or suspended, so the lab can't lock itself out)
3. Redeploy. Until these are set, `/account` falls back to the old device-only preview profile and `/admin` reports that sign-in isn't configured.

### User management (optional, needs a KV store)

`/admin` has a **User management** panel where admins set each account's user type (client / admin) and access (active / suspended), and can pre-add an email before its first sign-in. The directory persists in Redis via the Upstash REST API: add the **Upstash for Redis** integration from the Vercel Marketplace (it injects `KV_REST_API_URL` / `KV_REST_API_TOKEN`; plain `UPSTASH_REDIS_REST_URL`/`_TOKEN` also work). Without a store, roles come from `ADMIN_EMAILS` alone and the panel is read-only. Suspended accounts can't sign in and existing sessions go dead on their next request. You can't edit your own account.

## Hosting

Static pages plus Vercel functions, no build step. Import the repository into a new Vercel project and set the env vars in [`.env.example`](.env.example).

## Certificates

Issued reports live in Postgres (Neon via Vercel): results, the PDF, its page-1 image, and the PDF's SHA-256.

- `admin-certs.html` (served at `/admin-certs`) — issue, supersede and white-label certificates. PDF page 1 is rendered to PNG in the browser (pdf.js). Gated by the same Google admin session as the operations portal.
- `verify.html` — public lookup by report ID, superseded banners, and a local PDF check against the stored SHA-256. `VTL-DEMO-20X` is the demo.
- `api/verify` — public lookup; `api/certificate` — serves the issued PDF / preview image; `api/admin/issue` and `api/admin/reports` — staff only.
- `samples/placeholder-coa.pdf` — stand-in for dry runs.

## Status / next steps

- [ ] Create the Vercel project and set env vars
- [x] Google sign-in with client/admin user levels (`/account`, `/admin`)
- [x] Email + password sign-in alongside Google (`/account`, needs the KV store)
- [x] Lab console ([`lab.html`](lab.html)) — import instrument chromatogram exports, integrate, compare to per-compound reference profiles, and build batch records (raw trace + source-file SHA-256)
- [x] Wire the request form to a backend (Postgres `requests` table)
- [x] Real certificate verification backend for the Verify section
- [ ] Real COA design (the PDF is treated as an opaque upload)
- [ ] Custom domain
