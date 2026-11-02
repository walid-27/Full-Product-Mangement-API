# Stockly — Product Management API + Dashboard

A complete product-management workspace: the original Express/Mongoose API plus a **React dashboard**
that uses every feature of it — authentication, catalogue CRUD with image upload, inventory with an audit
trail, stock alerts, analytics and delivery orders with statuses.

```
 ┌────────────────────────┐        same origin (or Vite proxy)        ┌───────────────────────────┐
 │  React + Vite frontend │  ───────────────────────────────────────▶ │  Express 5 API (Mongoose)  │
 │  frontend/             │   /auth · /api/product · /api/quantity ·  │  app.js + src/             │
 │                        │   /api/order · /uploads                   │                            │
 └────────────────────────┘                                           └───────────────────────────┘
                                                                                  │
                                                                    MongoDB  or  in-memory demo mode
```

---

## Quick start

```bash
# 1 — install API + build the dashboard
npm install
cd frontend && npm install && npm run build && cd ..

# 2 — start everything (frontend + API on one port)
npm start
```

Open **http://localhost:5000**.

With **no `.env`** the API starts in **demo mode**: an in-memory dataset is seeded automatically, so you can
click through every screen without installing a database. Data resets on restart.

```
demo@stockly.dz / demo1234
```

### Use a real MongoDB

```bash
cp .env.example .env      # then set MONGO_URL and SECRET_JWT
npm run seed              # optional: loads the same demo shop into MongoDB
npm start
```

`.env`

```env
MONGO_URL=mongodb://127.0.0.1:27017/full_product_api
SECRET_JWT=change-me-to-a-long-random-string
PORT=5000
```

`MONGO_URL` present → Mongoose services. `MONGO_URL` missing → in-memory demo mode. The frontend code is
identical in both cases.

### Frontend development (hot reload)

```bash
npm start            # terminal 1 — API on :5000
npm run dev:web      # terminal 2 — Vite on :5173
```

Vite proxies `/api`, `/auth` and `/uploads` to `http://127.0.0.1:5000`
(override with `API_TARGET=http://host:port npm run dev:web`), so there is no CORS setup to worry about.

---

## What the dashboard covers

| Page | Features | API endpoints used |
| --- | --- | --- |
| **Login / Register** | JWT sign-in, session restore, validation, demo account shortcut | `POST /auth/login`, `POST /auth/register`, `GET /auth/me` |
| **Dashboard** | KPIs (inventory value, products, orders, alerts), stock-health donut, value by category, recent orders, restock list | `GET /api/product/analysis`, `GET /api/order`, `GET /api/quantity/low-stock`, `GET /api/quantity/out-stock` |
| **Products** | Grid/table views, debounced search, category filter, sorting, pagination, create/edit with drag-and-drop image upload, delete, quick stock in/out | `GET/POST /api/product`, `PATCH/DELETE /api/product/:id` |
| **Inventory** | Movement history with before → after, filter by in/out, low-stock and out-of-stock tabs, restock modal with projected level | `GET /api/quantity/movements`, `POST /api/quantity/stock-in/:id`, `POST /api/quantity/stock-out/:id`, `GET /api/quantity/low-stock`, `GET /api/quantity/out-stock` |
| **Orders** | Status chips with live counts, search by customer/city, sort, pagination, multi-product order builder with stock validation, Algerian phone validation, delivery method (Domicile / Desk), detail drawer, status timeline, inline status changes | `GET/POST /api/order`, `GET/PATCH /api/order/:id` |
| **Settings** | Profile, theme (light/dark), API health/mode, full endpoint reference | `GET /auth/me`, `GET /api/health` |

Other niceties: responsive layout with mobile sidebar, dark mode, toasts, skeleton loaders, empty states,
form-level and API-level error messages, JWT expiry handling that returns you to the login screen.

---

## Project structure

```
.
├── app.js                     # Express app: CORS, JSON, /uploads, health, routes, SPA fallback
├── server.js                  # boot: Mongo (real) or demo mode, listens on 0.0.0.0
├── scripts/seed.js            # seed a real MongoDB with the demo shop
├── uploads/                   # uploaded + demo product images (served at /uploads/…)
├── src/
│   ├── config.js              # mode detection + JWT secret fallback
│   ├── Controllers/           # HTTP layer (unchanged contracts)
│   ├── Services/              # Mongoose services + index.js service locator
│   ├── demo/                  # in-memory twin of the services (no DB required)
│   │   ├── catalogue.js       # shared demo data (also used by scripts/seed.js)
│   │   ├── store.js           # tiny in-memory collections
│   │   ├── seed.js            # seeds products, movements, orders, demo user
│   │   └── *.Service.js       # Auth / Product / Inventory / Orders
│   ├── models/                # Auth, Product, Order, StockMovement
│   ├── middleware/            # Auth (JWT), upload (multer), validation, global errors
│   ├── routes/                # /auth, /api/product, /api/quantity, /api/order
│   └── utils/                 # AppError, setDB, transaction helper
└── frontend/
    ├── vite.config.js         # dev proxy → :5000
    └── src/
        ├── lib/               # api client, formatting, hooks, constants
        ├── context/           # auth, theme, toasts
        ├── components/        # layout, UI kit, product/stock/order modals & drawer
        └── pages/             # Login, Register, Dashboard, Products, Inventory, Orders, Settings
```

---

## API reference

All product / quantity / order routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/auth/register` | Create an account (`name`, `email`, `password`) |
| `POST` | `/auth/login` | Returns `{ register: { name, email, token } }` (12 h JWT) |
| `GET` | `/auth/me` | Current profile |
| `POST` | `/api/product` | Create product — `multipart/form-data`: `name`, `price`, `category`, `stock`, `lowStockThreshold`, `image` (≤ 5 MB, jpg/png/webp) |
| `GET` | `/api/product` | `?search=&category=&page=&limit=&sort=name\|price\|createdAt` → `{ products, pagnition }` |
| `PATCH` | `/api/product/:id` | Update fields and/or replace the image |
| `DELETE` | `/api/product/:id` | Delete product + its image file |
| `GET` | `/api/product/analysis` | Totals, stock value, average price, low/out counts, `byCategory` |
| `GET` | `/api/quantity/movements` | `?action=in\|out&product=&page=&limit=` → stock audit trail |
| `POST` | `/api/quantity/stock-in/:id` | `{ quantity }` → movement |
| `POST` | `/api/quantity/stock-out/:id` | `{ quantity }` → movement (409 when insufficient) |
| `GET` | `/api/quantity/low-stock` | `{ low_Quantity: [...] }` |
| `GET` | `/api/quantity/out-stock` | `{ out_Quantity: [...] }` |
| `POST` | `/api/order` | `{ products: [{ product, quantity }], userInfo: { name, number, city, address, delivery } }` — deducts stock in a transaction |
| `GET` | `/api/order` | `?name=&status=&page=&limit=&sort=totalPrice\|createdAt` → `{ Orders: { orders, pagnition } }` |
| `GET` | `/api/order/:id` | Order with populated product info |
| `PATCH` | `/api/order/:id` | `{ status }` → `pending \| confirmed \| shipped \| delivered \| cancelled` |
| `GET` | `/api/health` | Runtime mode, uptime, demo account (public) |
| `GET` | `/uploads/:file` | Product images |

---

## Backend changes made for this integration

The original routes, payloads and error messages were preserved; these additions/fixes make the whole thing
work end-to-end:

- **Demo mode** (`src/demo`, `src/Services/index.js`, `src/config.js`) — when `MONGO_URL` is absent, the API
  runs against an in-memory twin of the services with the same contracts, seeded with a realistic shop.
- **`GET /auth/me`** — lets the dashboard restore a session on reload.
- **`GET /api/quantity/movements`** — exposes the existing `StockMovement` model as a paginated audit trail.
- **Analysis endpoint enriched** — `totalStockValue`, `averagePrice`, `lowStockCount`, `outOfStockCount` and
  `byCategory` (all previous fields kept).
- **Order status fix** — `PATCH /api/order/:id` used `findOne` with a `$set` projection (never applied and threw
  a `ReferenceError`); it now uses `findOneAndUpdate` + validation. `shipped` was added to the model enum.
- **Transaction fallback** (`src/utils/transaction.js`) — MongoDB transactions need a replica set; on a
  standalone local `mongod` the API now degrades gracefully instead of failing stock-in/orders.
- **Product update** now accepts `stock`, `lowStockThreshold` and `minStock` (the edit form needs them).
- **`404` for unknown API routes**, `401` for malformed/expired tokens (previously `500`), proper error
  propagation from `createProduct` (previously the error was swallowed).
- **Static image hosting** (`/uploads`), **CORS** for the dev server, `/api/health`, and **SPA fallback** so
  deep links such as `/orders` work after `npm run build`.

---

## Scripts

| Command | What it does |
| --- | --- |
| `npm start` | Start the API + built dashboard on `PORT` (5000) |
| `npm run dev` | Same, with nodemon |
| `npm run dev:web` | Vite dev server on :5173 with API proxy |
| `npm run build:web` | Build the dashboard into `frontend/dist` |
| `npm run seed` | Load the demo shop into the MongoDB from `.env` |
| `npm test` | Jest + Supertest suite (needs a local MongoDB) |

---

## Notes

- Uploaded images are stored in `uploads/` and served directly by Express — swap for S3/Cloudinary in
  production if needed.
- Prices are in Algerian dinar (DA) and phone numbers are validated against the API’s Algerian mobile rule
  (`05/06/07…` or `+2135/6/7…`).
- `SECRET_JWT` falls back to a development value when unset, so the app boots out of the box — always set a
  random secret in production.
