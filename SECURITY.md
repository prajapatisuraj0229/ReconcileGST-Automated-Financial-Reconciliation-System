# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in ReconcileGST, please report it privately rather than opening a public issue.

1. Open a private security advisory through GitHub Security Advisories on the repository (or contact the repository maintainer directly via GitHub).
2. Include a clear description of the issue, reproduction steps, affected file(s), and potential impact.
3. Do **not** include real invoices, private GSTINs, tax returns, or personally identifiable information in reports.

Maintainers will acknowledge reports within 7 days and coordinate a fix before public disclosure.

## Data Privacy Architecture

- **Client-side processing:** Uploaded GSTR-2B JSON files and ERP CSV/Excel purchase registers are parsed and reconciled directly in browser memory via `File.arrayBuffer()`, `lib/parser-gstr2b.ts`, `lib/parser-tally.ts`, and `lib/matching-engine.ts`.
- **No backend storage:** The application defines no API routes, databases, or server-side upload endpoints.
- **External navigation:** Launching the WhatsApp notice button opens `https://wa.me/...` in a new browser tab (`noopener,noreferrer`) only when explicitly clicked by the user.

## Security Controls Implemented

- **Spreadsheet Formula Injection Neutralization (CWE-1236):** `lib/excel-exporter.ts` and `lib/excel-export.ts` prefix exported cell strings beginning with `=`, `+`, `-`, `@`, `\t`, or `\r` with a leading single quote (`'`).
- **Upload Validation & Limits:** `components/DropzoneZone.tsx` and `app/page.tsx` enforce allowed file extensions (`.json`, `.xlsx`, `.xls`, `.csv`, `.tsv`), non-empty checks, and a 25 MB client-side file size limit.
- **Security Headers:** `next.config.mjs` sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `X-DNS-Prefetch-Control: off`, and a restrictive `Content-Security-Policy`.
- **Dependency Hygiene:** Uses SheetJS `0.20.3` from the official CDN tarball (`xlsx-0.20.3.tgz`) rather than the outdated npm `0.18.5` release, and Next.js `14.2.35` (patched against 14.2.5 advisories).
- **Container Hardening:** `Dockerfile` runs Next.js standalone output as a non-root user (`nextjs`, UID 1001) with a built-in `HEALTHCHECK`.

## Known Security Limitations

- Next.js `Content-Security-Policy` currently includes `'unsafe-inline'` and `'unsafe-eval'` for Next.js runtime compatibility and font/style hydration.
- Legacy prototype files `index.html` and `public/index.html` load Tailwind, Lucide, and SheetJS `0.18.5` from public CDNs if accessed directly; prefer the main Next.js app route (`/`).
- No authentication, RBAC, or audit-log persistence exists because the app is designed as a stateless single-user browser tool.
- Always test with synthetic datasets during demos; do not commit real financial records to version control.
