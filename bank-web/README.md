# Sadhya Mudra — `bank-web`

React + TypeScript + Vite frontend for the **Sadhya Mudra** digital banking platform.

## Features

- **HttpOnly session cookies + CSRF protection** (`JSESSIONID` + `XSRF-TOKEN` / `X-XSRF-TOKEN`)
- **Role-based routes** via React Router:
  - `/signin` — split-screen sign-in
  - `/accounts` — customer overview with multi-currency totals & hide/show balance toggle
  - `/transactions/:accountId` — searchable transaction ledger
  - `/profile` — customer profile view & editor (`PATCH /api/customers/me`)
  - `/staff` — Branch Oversight (`Overview`, `Customers`, `Accounts`, `Transactions`) + step-up elevated **Branch Admin Tools** (`Operations`, `Staff access`, `Reports`, `Audit log`)

## Local Development

1. Start the Spring Boot backend (`bank-api`) on `http://localhost:8080`.
2. Install dependencies and start the dev server:

```bash
npm install
npm run dev
```

Vite proxies `/api/*` requests to `http://localhost:8080` automatically (`vite.config.ts`), so cookies stay first-party with no CORS setup needed in dev.

## Environment Variables

Copy `.env.example` to `.env` if you need to override defaults:

```env
# Leave empty when /api is proxied on the same origin (recommended).
VITE_API_BASE_URL=
```

## Scripts

- `npm run dev` — start Vite dev server
- `npm run build` — typecheck (`tsc -b`) and build production bundle (`vite build`)
- `npm run lint` — run ESLint
- `npm run preview` — preview the production build locally

## Production Hosting Notes

- Proxy `/api/*` from the same origin as the static frontend so `HttpOnly` session cookies and `XSRF-TOKEN` remain first-party (`SameSite=Lax; Secure`).
- Configure SPA fallback routing so refreshes on `/accounts`, `/transactions/:id`, `/profile`, and `/staff` serve `index.html`.
- Store all backend passwords and database credentials in environment variables / a secrets manager (never commit them to `application.properties`).
