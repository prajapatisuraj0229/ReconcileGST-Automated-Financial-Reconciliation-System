# Deployment Guide

## Recommended Primary Platform: Vercel

ReconcileGST is a Next.js 14 (App Router) client-side application with no database, no API routes, and no required runtime secrets or C++/Emscripten toolchain. **Vercel** is the recommended primary hosting platform and supports `next.config.mjs` HTTP security headers out of the box on its free Hobby tier (for personal/non-commercial portfolio use).

> Note: Standalone output (`output: 'standalone'`) is enabled via `NEXT_OUTPUT_STANDALONE=true` in `Dockerfile` so local `npm start` runs cleanly without Next.js standalone warnings while Docker produces minimal self-contained images. Vercel ignores standalone output automatically and deploys standard Next.js builds.

### Hosting Compatibility Matrix

| Platform | Compatible | Notes |
| :--- | :--- | :--- |
| **Vercel** | Yes (Recommended) | Zero-config Next.js 14 builds, custom HTTP headers supported. |
| **Docker (self-hosted / Fly.io / Render / Railway)** | Yes | Multi-stage non-root Alpine image on port `3000` with `HEALTHCHECK`. |
| **Netlify** | Yes | `netlify.toml` present (`npm run build`, publish `.next`); use `@netlify/plugin-nextjs`. |
| **Pure static export (`output: 'export'`)** | Not configured | `async headers()` in `next.config.mjs` requires a Next.js server or platform header rules. |

## Prerequisites

- Node.js 20 LTS (or newer compatible LTS)
- `npm` (`package-lock.json` committed for reproducible `npm ci`)
- No environment secrets or API keys required (see `.env.example`)
- No C++ / Emscripten compiler required (matching runs in pure TypeScript)

## Deploy to Vercel

1. Push the repository to GitHub (`main` branch).
2. Sign in to Vercel and click **Add New Project**, then import `reconcile-gst`.
3. Confirm settings:
   - **Framework Preset:** Next.js
   - **Install Command:** `npm ci`
   - **Build Command:** `npm run build`
   - **Output Directory:** `.next` (default)
4. Optional environment variable: `NEXT_TELEMETRY_DISABLED=1`.
5. Click **Deploy**.

## Docker Deployment

Build and run the multi-stage non-root container:

```bash
docker build -t reconcile-gst:2.4.1 .
docker run --rm -p 3000:3000 reconcile-gst:2.4.1
```

Or with Docker Compose:

```bash
docker compose up --build -d
```

- Exposed port: `3000`
- Health check endpoint: `http://127.0.0.1:3000/` (checked every 30s inside container)
- Runtime user: `nextjs` (UID 1001, non-root)

## Troubleshooting

- **Font/network errors in offline builds:** Resolved — `app/layout.tsx` uses local system font stacks and does not fetch Google Fonts at build time.
- **CSP blocking local testing or extensions:** Security headers are configured in `next.config.mjs`. Keep `connect-src 'self'` to preserve local-only processing.
- **Large Excel uploads feeling slow:** Uploads are capped at 25 MB client-side (`app/page.tsx` and `components/DropzoneZone.tsx`). Split annual registers into monthly files if needed.

## Rollback

- **Vercel:** Promote a previous verified deployment from the Deployments tab.
- **Docker:** Re-tag and run the prior container image digest/tag (`docker run -p 3000:3000 reconcile-gst:<prev-tag>`).

## Live Deployment Status

No public live deployment URL is configured yet because deploying requires external hosting account credentials and approval.
