# DEVIL STORE

A complete digital-goods storefront with a full admin panel: catalogue, cart, guest or account checkout, manual payment verification, encrypted fulfilment, customer dashboard, support tickets, reviews, coupons, analytics and audit logging.

- **Storefront**: React 19 + TypeScript + Vite + Tailwind CSS + shadcn-style primitives + Motion for React + Lucide.
- **API**: Node + Express + TypeScript, REST under `/api`.
- **Database**: PostgreSQL with Prisma. Money is stored in integer minor units (cents); encrypted inventory and delivery payloads live in the database.
- **Email**: Nodemailer over SMTP, with a file-based outbox in development.
- **Payments**: manual payment verification. No card data is ever collected or stored.

---

## 1. Requirements

| Tool | Version |
| --- | --- |
| [Bun](https://bun.sh) | 1.1+ (used for install, dev scripts and the local database) |
| Node.js | 20+ (production runtime for the built API; Bun can also run it) |
| PostgreSQL | 14+ (production; local dev uses PGlite) |

No PostgreSQL server is required for local development — `bun run db:up` starts **PGlite** (PostgreSQL compiled to WebAssembly) on `127.0.0.1:5433`.

## 2. Install

```bash
git clone <your-repo> devil-store
cd devil-store
bun install
cp .env.example .env
```

Edit `.env`:

- `SESSION_SECRET` and `ENCRYPTION_KEY` — replace both with 32-byte random values:
  ```bash
  bun -e "console.log(crypto.randomBytes(32).toString('hex'))"
  ```
- `APP_URL` / `CORS_ORIGINS` — `http://localhost:5173` in development.
- Leave `SMTP_HOST` empty locally: messages are logged and written to `server/.mail-outbox/`.

## 3. First run

```bash
bun run db:up        # start local PGlite on 127.0.0.1:5433 (leave running)
bun run db:generate  # generate the Prisma client
bun run db:deploy    # apply migrations
bun run db:seed      # store settings and the main owner account
bun run dev          # API on :4000 and Vite on :5173
```

Open <http://localhost:5173>. The API runs on <http://localhost:4000>; Vite proxies `/api` and `/uploads` to it, so cookies stay same-origin in development.

### Owner account

The seed creates the main owner (`dhruv.chaudhary578@gmail.com`) with a temporary password (`TempPassword123!`) — change it after the first sign-in. Additional administrators come from `bun run admin:create`.

The seed writes no catalogue, order, review or coupon rows: the storefront and admin panel start empty until you publish products and take orders. Analytics aggregate real rows only, so a fresh database shows zero.

### Local database notes

PGlite serves one database named `postgres` over one connection, which is why the development `DATABASE_URL` ends in `connection_limit=1&pgbouncer=true` (disables prepared statements). Keep that for PGlite; for a real PostgreSQL server use a normal limit (`connection_limit=5`).

Reset everything and reseed:

```bash
bun run db:reset && bun run db:seed
```

`db:reset` drops and recreates the schema, so it deletes all local data. Stop the API before running it.

## 4. Scripts

| Script | Purpose |
| --- | --- |
| `bun run dev` | API + web together (concurrently) |
| `bun run dev:api` / `bun run dev:web` | Run one side only |
| `bun run build` | Type-check and build API (`server/dist`) and SPA (`client/dist`) |
| `bun run typecheck` | TypeScript for both workspaces |
| `bun run db:up` / `db:down` | Start / stop local PGlite |
| `bun run db:generate` | `prisma generate` |
| `bun run db:migrate` | Create a migration during development (`migrate dev`) |
| `bun run db:deploy` | Apply committed migrations (production) |
| `bun run db:seed` | Seed store settings and the main owner account (no catalogue data) |
| `bun run db:clear` | Remove every product, category, stock item and demo order/review — keep accounts and settings |
| `bun run admin:create` | Create or promote an administrator from `ADMIN_*` env vars |
| `bun run start` | Run the compiled API (`server/dist/index.js`) |

## 5. What is included

### Storefront

- Home with hero, categories, best sellers, new arrivals, featured product, moderated reviews, FAQs.
- Catalogue with search, category, product-type, availability, price filters, sorting and pagination.
- Product pages for six product types (`DIGITAL_KEY`, `AUTHORIZED_ACCOUNT`, `SOFTWARE_LICENSE`, `DOWNLOADABLE`, `MANUAL_DELIVERY`, `SUBSCRIPTION`), variant selection, stock messaging, review submission (verified-purchase flag) and product FAQs.
- Cart drawer and page, coupon codes, guest cart merge on sign-in.
- Checkout for guests (when enabled) and signed-in customers, with manual payment instructions and an order confirmation page.
- Customer account: overview, orders, order detail with delivered payloads and file downloads, deliveries, wishlist, reviews, support tickets, profile/password settings.
- Support centre with a ticket form, FAQ, contact page and policy pages (content edited in admin settings).
- Auth: register, sign in, email verification, forgot/reset password. Sessions are opaque tokens in an httpOnly cookie; passwords are bcrypt hashed.

### Admin panel (`/admin`)

Dashboard, analytics, products (with image upload, variants, FAQs, SEO, publishing), categories, inventory (encrypted payloads, CSV import, availability), orders (status timeline, internal notes, manual payment confirmation, per-item manual fulfilment with optional email), reviews moderation, global FAQs, coupons, customers (suspend/reactivate), support inbox with replies, store settings (identity, announcement, homepage copy, checkout toggles, socials, policies) and the audit log.

Manual fulfilment is the only delivery path for `MANUAL` products: an administrator pastes the payload/instructions (optionally attaching an inventory item) and, if enabled, the customer receives an email. Every admin mutation is written to the audit log with actor, IP and metadata.

### Security

- Server-side RBAC on every `/api/admin/*` route; the client never decides permissions.
- Origin/Referer validation for state-changing requests, plus SameSite=Lax httpOnly cookies.
- Helmet, rate limiting on auth and ticket endpoints, Zod validation on input.
- Inventory payloads and delivery data encrypted at rest with `ENCRYPTION_KEY` (AES-256-GCM).
- Guest order access uses a separate signed cookie token, not guessable order numbers alone.
- Uploads are restricted by MIME type and size, stored outside the SPA bundle.

> Changing `ENCRYPTION_KEY` after data exists makes stored payloads unreadable. Rotate deliberately (decrypt → re-encrypt) or start from a fresh database.

## 6. Testing checklist

Automated checks:

```bash
bun run typecheck
bun run build
```

Manual end-to-end pass against a seeded database:

1. Browse home → shop → a product → add to cart → apply coupon.
2. Guest checkout: place an order, note the order number, confirm the confirmation page and email outbox entry.
3. Admin → Orders: mark the order paid, then fulfil a `MANUAL` item with a payload; the customer’s order page shows the delivery.
4. Signed-in customer: order history, deliveries, reviews (pending → admin approves → appears on product page), wishlist, ticket creation and admin reply.
5. Admin catalogue: create/edit a product, upload an image, publish it, check it appears in the shop.
6. Security spot checks: anonymous `GET /api/admin/dashboard` → 401; cross-origin `POST` → 403; a second customer cannot open another customer’s order.

Email in development: inspect `server/.mail-outbox/` for rendered messages.

## 7. Deploy to an Ubuntu VPS (Nginx + PostgreSQL + systemd)

Assumes Ubuntu 22.04/24.04, a domain pointing at the server, and root/sudo access.

### 7.1 Packages and database

```bash
sudo apt update
sudo apt install -y postgresql nginx curl unzip
curl -fsSL https://bun.sh/install | bash        # installs Bun for the deploy user
```

```bash
sudo -u postgres psql <<'SQL'
CREATE USER devil WITH PASSWORD 'replace-with-a-strong-password';
CREATE DATABASE devil_store OWNER devil;
SQL
```

### 7.2 Application user and code

```bash
sudo adduser --disabled-password --gecos "" devil
sudo -iu devil
git clone <your-repo> /home/devil/app
cd /home/devil/app
bun install
cp .env.example .env
```

Production `.env` essentials:

```ini
NODE_ENV=production
PORT=4000
APP_URL=https://your-domain.example
CORS_ORIGINS=https://your-domain.example
DATABASE_URL=postgresql://devil:replace-with-a-strong-password@127.0.0.1:5432/devil_store?schema=public&connection_limit=5
SESSION_SECRET=<64 hex chars>
ENCRYPTION_KEY=<64 hex chars>
STORE_OPEN=true
SMTP_HOST=smtp.your-provider.example
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=...
SMTP_PASS=...
MAIL_FROM="Devil Store <no-reply@your-domain.example>"
ADMIN_EMAIL=you@your-domain.example
ADMIN_PASSWORD=<strong temporary password>
```

```bash
bun run db:generate
bun run db:deploy          # applies prisma/migrations — do not run db:seed in production
bun run admin:create       # creates the first administrator
bun run build              # server/dist + client/dist
mkdir -p server/uploads/products server/private-uploads
```

### 7.3 systemd service

`/etc/systemd/system/devil-store-api.service`:

```ini
[Unit]
Description=Devil Store API
After=network.target postgresql.service

[Service]
Type=simple
User=devil
WorkingDirectory=/home/devil/app/server
EnvironmentFile=/home/devil/app/.env
ExecStart=/usr/bin/node dist/index.js
Restart=always
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now devil-store-api
sudo systemctl status devil-store-api
curl -s http://127.0.0.1:4000/api/settings | head -c 120
```

Install Node.js 20+ (`sudo apt install nodejs` from NodeSource) if `/usr/bin/node` is missing.

### 7.4 Nginx

`/etc/nginx/sites-available/devil-store`:

```nginx
server {
    listen 80;
    server_name your-domain.example;

    root /home/devil/app/client/dist;
    index index.html;

    client_max_body_size 12m;

    # API
    location /api/ {
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Public product images written by the admin panel
    location /uploads/ {
        alias /home/devil/app/server/uploads/;
        access_log off;
        expires 7d;
        add_header Cache-Control "public";
    }

    # Uploaded private files are NEVER served directly; they go through the API.
    location /private-uploads/ {
        return 404;
    }

    # SPA fallback
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/devil-store /etc/nginx/sites-enabled/devil-store
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.example
```

Nginx must be able to read `/home/devil/app/client/dist` and `/home/devil/app/server/uploads` (ensure the home directory is traversable: `sudo chmod o+x /home/devil`).

### 7.5 Updates

```bash
sudo -iu devil
cd /home/devil/app
git pull
bun install
bun run db:deploy
bun run build
exit
sudo systemctl restart devil-store-api
```

### 7.6 Backups

```bash
sudo -u postgres pg_dump devil_store | gzip > /var/backups/devil_store-$(date +%F).sql.gz
tar czf /var/backups/devil-uploads-$(date +%F).tar.gz -C /home/devil/app server/uploads server/private-uploads
```

Keep `ENCRYPTION_KEY` with your backups — database dumps are useless without it. Uploads are stored on disk, so back them up separately from PostgreSQL.

## 8. Operational notes

- **Payments are manual by design.** Customers see the payment instructions from `PAYMENT_MANUAL_INSTRUCTIONS`; an administrator confirms receipt in Admin → Orders → *Mark paid*. No card data is ever collected or stored.
- **Stock** is decremented when an order is placed and restored on cancellation. Products with unlimited stock ignore inventory.
- **Audit log** entries are append-only from the app; review them in Admin → Audit log.
- **Store status**: `STORE_OPEN` and the maintenance toggle in Admin → Settings both block new orders; existing orders remain accessible.
- **Email failures** are logged but never roll back an order. Check the API log if customers report missing mail.

## 9. Project structure

```
.
├── client/                 # Vite React SPA
│   ├── public/             # favicon and static files
│   └── src/
│       ├── components/     # ui, layout, product, motion, admin primitives
│       ├── pages/          # storefront, auth, account, admin
│       ├── providers/      # auth, cart, store settings
│       └── lib/            # api client, types, formatters
├── server/
│   ├── prisma/             # schema, migrations, seed
│   ├── scripts/            # dev database, prisma wrapper, create-admin
│   ├── src/
│   │   ├── routes/         # catalog, cart, orders, account, support, admin/*
│   │   ├── lib/            # auth, crypto, inventory, money, email, audit
│   │   └── http/           # validation, error handling, rate limits
│   └── uploads/            # public product images (served at /uploads)
└── .env.example
```

## 10. Troubleshooting

| Symptom | Fix |
| --- | --- |
| `Can't reach database server at 127.0.0.1:5433` | The PGlite process is not running: `bun run db:up`. |
| `Prepared statement already exists` | Use `connection_limit=1&pgbouncer=true` with PGlite, and never run parallel Prisma scripts against it. |
| Cookies not set behind HTTPS | `APP_URL` must be the exact https origin; the session cookie is `secure` in production. |
| Images 404 in production | Check the `/uploads/` Nginx alias and that `server/uploads/products` is readable by Nginx. |
| Admin login works but `/admin` redirects | The account’s `role` must be `ADMIN`; use `bun run admin:create` or promote it in the database. |
| Emails missing locally | Expected — open `server/.mail-outbox/` or set SMTP credentials in `.env`. |
