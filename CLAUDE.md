# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Advanced Vault is a local-only password manager. No database — all data lives in `vault-api/vault.json` (gitignored). The app has two independently-run services:

- **`vault-api/`** — Node.js/Express REST API on port 5001
- **`vault-frontend/`** — Next.js 16 + React 19 + Tailwind CSS v4 on port 3000

## Running the Project

**Backend** (run from `vault-api/`):
```bash
cd vault-api
npm install
node server.js          # production
node --watch server.js  # dev with auto-restart
```

**Frontend** (run from `vault-frontend/`):
```bash
cd vault-frontend
npm install
npm run dev    # dev server
npm run build  # production build
npm run lint   # ESLint
```

**First-time vault setup** — initialize before first login:
```bash
curl -X POST http://localhost:5001/api/init \
  -H "Content-Type: application/json" \
  -d '{"masterPassword":"YourPassword"}'
```

## Architecture

### Backend (`vault-api/`)

Three files, no framework magic:

- **`server.js`** — All 8 Express routes. Security middleware applied at the top: CORS (localhost:3000 only), 16KB body cap, hardening headers, in-memory rate limiter (10 failures → 15-min lockout per IP). `authenticateAndGetKey()` is the central auth function used by all write/read endpoints — it derives the scrypt key and verifies via canary decryption.
- **`crypto.js`** — All cryptographic primitives: `deriveKey` (scrypt, N=16384), `encryptPassword`/`decryptPassword` (AES-256-GCM, 12B random IV + 16B auth tag per encryption), `generateSecurePassword` (rejection sampling to eliminate modulo bias).
- **`db.js`** — Synchronous JSON read/write to `vault.json`. Includes auto-migration from v1 (flat hex strings keyed by service name) to v2 (UUID-keyed entry objects).

**vault.json schema (v2):**
```json
{
  "vault_config": { "salt": "hex", "canary": "hex", "version": 2, "createdAt": "iso" },
  "passwords": {
    "<uuid>": { "id": "uuid", "service": "...", "password": "hex", "notes": "hex|null",
                "category": "General", "url": "...|null", "createdAt": "iso", "updatedAt": "iso" }
  }
}
```

Password and notes fields are stored as hex-encoded `[12B IV][ciphertext][16B GCM tag]`.

**API endpoints:**
| Method | Path | Auth required |
|--------|------|---------------|
| POST | `/api/init` | No (one-time setup) |
| POST | `/api/verify` | Yes (login screen) |
| GET | `/api/passwords/list` | No (metadata only, no decrypt) |
| GET | `/api/passwords/categories` | No |
| POST | `/api/passwords` | Yes (add or update by `id`) |
| POST | `/api/passwords/get` | Yes (decrypt single entry) |
| DELETE | `/api/passwords/:id` | Yes |
| POST | `/api/generate-password` | No |

### Frontend (`vault-frontend/`)

Next.js App Router. All components are client components (`"use client"`).

- **`app/page.tsx`** — Root orchestrator. Manages `isUnlocked`/`masterPassword` state. Implements 5-min inactivity auto-lock (mouse/keyboard/touch/scroll events) and immediate lock on `visibilitychange` (tab hidden).
- **`app/components/LoginScreen.tsx`** — Calls `POST /api/verify` to validate password before unlocking. Shows rate-limit errors.
- **`app/components/Dashboard.tsx`** — Fetches entry list and categories in parallel. Filters by search text and active category pill. Opens `EntryModal` for add/edit.
- **`app/components/EntryCard.tsx`** — Fetches and copies decrypted password via `POST /api/passwords/get`. Starts a 30-second countdown that wipes clipboard on expiry. Color-coded by category. Hover-reveal edit/delete.
- **`app/components/EntryModal.tsx`** — Add/edit form. On edit, pre-fetches decrypted data via `POST /api/passwords/get`. Auto-generate button calls `POST /api/generate-password`.
- **`app/components/PasswordStrength.tsx`** — 4-bar strength indicator (Weak/Fair/Good/Strong).

**Tailwind CSS v4** — Uses `@import "tailwindcss"` in `globals.css`, not the old `@tailwind` directives.

All API calls hardcode `http://localhost:5001`. The `masterPassword` is held in React state in `page.tsx` and passed as a prop down to all components that need to decrypt.

## Key Constraints

- No database dependency — `vault.json` is the entire data store.
- Rate limiter state is in-memory — restarting the server clears all lockouts.
- The `masterPassword` is never stored; it's held in memory only while the vault is unlocked.
- `.env.example` is outdated (references PostgreSQL) — actual config is `PORT=5001` in `vault-api/.env`.
