# PayG Web and Health Insurance Monorepo

PayG contains the marketing website, the health-insurance customer frontend, and its Express API. Root `src/` and `public/` belong to the marketing site; `health-insurance/frontend/` and `health-insurance/backend/` contain the insurance app and API.

## Run locally

```sh
# From the repository root
npm ci
npm run dev

# In another terminal
cd health-insurance/frontend
npm ci
npm run dev -- --port 5174
```

Start the backend with `npm run dev` from `health-insurance/backend` in a third terminal. Open the health frontend at `http://localhost:5174/health-insurance/`. Its Vite dev server proxies `/api` to the backend on port 5000.

Configure each package's environment from its `.env.example` before connecting external services. See the package scripts for build and backend commands.

## Vercel Services deployment

The repository root is one Vercel Services project with three independently built services: the marketing site at `/`, the insurance app at `/health-insurance/`, and the Express API at `/api/`. Keep the Vercel Root Directory at the repository root and set the project framework to **Services**. `vercel.json` declares each service and routes requests on the shared domain. The health frontend uses same-origin `/api` requests by default, so it needs no separate API hostname.

Set `VITE_PAYSTACK_PUBLIC_KEY` on the `payg_health` Vercel service for the insurance frontend build (or on the separate `payg-health` project if deployed independently). Use the matching test/live public key for the environment and redeploy after changing it; Vite embeds this value at build time. Leave `VITE_API_BASE_URL` unset so the insurance app uses same-origin `/api`. Configure the API service's Supabase, JWT, admin, Paystack secret, Africa's Talking, and `FRONTEND_URL` values in Vercel's environment settings. Keep server secrets out of all `VITE_` variables.

### Separate health-insurance frontend

Alternatively, deploy `health-insurance/frontend` as its own Vercel project. Use that folder as the Root Directory, choose the Vite framework, use `npm run build` as the Build Command, and `dist` as the Output Directory. Set:

```text
VITE_APP_BASE_PATH=/
VITE_API_BASE_URL=https://payg-brown.vercel.app/api
VITE_PAYSTACK_PUBLIC_KEY=<public-key>
```

In the marketing-site project, set `VITE_HEALTH_INSURANCE_URL=https://payg-health.vercel.app`. Set the API's `FRONTEND_URL=https://payg-health.vercel.app` so cross-origin authentication requests are allowed.

## Environments and release workflow

Vercel is the only deployment target. The current production URL is `https://payg-brown.vercel.app/`; `payginsure.com` is a planned custom domain and should be documented as live only after DNS and Vercel verification. The production project deploys `main`; pull requests receive Vercel previews. Use separate Supabase projects and Paystack test credentials for previews. Configure production and preview variables in Vercel for each service, with backend secrets limited to `payg_api`.

1. Branch from `main` and open a pull request into `main`. CI and a Vercel preview run on the pull request.
2. Verify `/`, `/health-insurance/`, and `/health` on the preview, then test the customer and admin flows against preview data.
3. Merge after review and green checks. Vercel deploys the three services together to production.

Insurance plan prices, benefits, policy issuance, and the meaning of active coverage require confirmation from the insurer before live customer payments or coverage claims are enabled. The current wallet and plan logic alone does not issue a policy.
