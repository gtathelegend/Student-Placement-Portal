# CampusConnect — Supabase Environment Configuration Guide

This guide explains how to connect CampusConnect to your personal or institutional **Supabase** project.

---

## 1. Where to Find Your Supabase Project Credentials

1. Open your web browser and sign in to the [Supabase Dashboard](https://app.supabase.com/).
2. Select your CampusConnect project.
3. In the left navigation sidebar, click on **Project Settings** (gear icon at bottom left).
4. Navigate to **API** (or **Configuration** → **API & Auth** depending on your Supabase UI version).
5. Locate the **Project API keys** and **Project URL** sections:

| Credential Name | Supabase Dashboard Location | Format / Example | Scope & Permitted Layer |
|---|---|---|---|
| **Project URL** | *Project Settings → API → Project URL* | `https://[your-project-ref].supabase.co` | **Public** (Frontend & Backend) |
| **Publishable / Anon Key** | *Project Settings → API → Project API Keys → `anon public`* (or `publishable key`) | `eyJhbGciOi...` or `sbp_...` | **Public** (Frontend & Backend user-scoped) |
| **Service Role / Secret Key** | *Project Settings → API → Project API Keys → `service_role`* (or `secret key`) | `eyJhbGciOi...` or `sbs_...` | **CONFIDENTIAL: Backend ONLY** |

> [!CAUTION]
> **CRITICAL SECURITY RULE — NEVER EXPOSE THE SERVICE-ROLE KEY:**
> The `SUPABASE_SERVICE_ROLE_KEY` (secret key) bypasses PostgreSQL Row-Level Security (RLS).
> - **NEVER** put this key into any frontend file, browser bundle, or client repository.
> - **ONLY** enter it into the backend environment (`.env`).
> - The Angular frontend only needs and accepts `SUPABASE_URL` and `SUPABASE_ANON_KEY`.

---

## 2. Where to Enter Your Credentials

You have two options for configuring your credentials:

### Method A (Recommended — Central `.env` File)
Enter your credentials once in the root `.env` file, and CampusConnect will automatically sync public variables to the Angular frontend:

1. Open the root `.env` file in your editor:
   ```env
   # .env (in project root)

   # 1. Project URL (Frontend & Backend)
   SUPABASE_URL=https://your-project-id.supabase.co

   # 2. Anon / Publishable Key (Frontend & Backend user-scoped)
   SUPABASE_ANON_KEY=eyJhbGciOi...

   # 3. Service Role Key (Backend administrative ONLY)
   SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...
   ```

2. Run the environment sync script:
   ```bash
   npm run env:sync
   ```
   *(Note: `npm start` and `npm run frontend:dev` execute `npm run env:sync` automatically before launching).*

   This script safely creates [`frontend/src/environments/environment.development.ts`](../frontend/src/environments/environment.development.example.ts) injecting **only** `SUPABASE_URL` and `SUPABASE_ANON_KEY`. It completely ignores `SUPABASE_SERVICE_ROLE_KEY`, guaranteeing zero leakage to the browser.

---

### Method B (Direct Angular Environment File)
If you prefer not to use a root `.env` file for the frontend:

1. Copy the frontend template:
   ```bash
   cp frontend/src/environments/environment.development.example.ts frontend/src/environments/environment.development.ts
   ```

2. Open `frontend/src/environments/environment.development.ts` and fill in the values:
   ```typescript
   export const environment = {
     production: false,
     apiUrl: 'http://localhost:5000/api/v1',
     supabase: {
       url: 'https://your-project-id.supabase.co',
       anonKey: 'your-anon-or-publishable-key',
     },
     appName: 'CampusConnect',
     institutionName: 'Vivekananda Global University'
   };
   ```

*(Note: `frontend/src/environments/environment.development.ts` is explicitly listed in `.gitignore` and will never be tracked by Git).*

---

## 3. Key Differences: Legacy vs Newer Supabase Key Formats

Supabase supports two key formats depending on when your project was provisioned:

1. **Legacy JWT Format:**
   - **Anon key:** Starts with `eyJhbGciOi...`
   - **Service-role key:** Starts with `eyJhbGciOi...` (contains `"role": "service_role"` claim)
2. **Newer Secret Key Format (Supabase 2024+):**
   - **Publishable key:** Starts with `sbp_...`
   - **Secret key:** Starts with `sbs_...`

Both formats are fully supported by CampusConnect. The frontend client uses the publishable or anon key, and the backend admin client uses the secret or service-role key.

---

## 4. How to Run the Frontend

1. Ensure frontend dependencies are installed:
   ```bash
   npm install --prefix frontend
   ```

2. Start the development server:
   ```bash
   npm start
   ```
   *(Or `npm run frontend:dev`)*

3. Open your browser at:
   ```
   http://localhost:4200/
   ```

---

## 5. How to Run the Backend (When Ready)

1. Ensure backend dependencies are installed:
   ```bash
   cd backend
   npm install
   ```

2. Ensure the root `.env` (or `backend/.env`) has `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.

3. Launch the development server:
   ```bash
   npm run dev
   ```

---

## 6. How to Verify Configuration

### Frontend Verification
1. Open the Angular app at `http://localhost:4200/`.
2. Open the browser Developer Tools (`F12` or `Ctrl+Shift+I`) and inspect the **Console**:
   - If credentials are empty or missing, you will see a non-blocking diagnostic:
     `[SupabaseService] Configuration incomplete. Missing: Supabase Project URL, Supabase Anon/Publishable Key...`
   - Once credentials are provided in `.env` (and synced via `npm run env:sync`), the warning disappears and `SupabaseService.isConfigured()` returns `true`.
   - No secret keys are ever printed to the console.

### Automated Test Suite Verification
Run the unit test suite to verify that `SupabaseService` initializes and validates configurations cleanly:
```bash
npm test
```
All specs should pass with 0 errors.

---

## 7. Security Summary & Safeguards

| Layer | Environment File | Committed to Git? | Permitted Keys |
|---|---|:---:|---|
| **Root / Shared** | `.env` | ❌ **NO** (`.gitignore`) | `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` |
| **Root Example** | `.env.example` | ✅ **YES** | Empty placeholders only |
| **Angular Local** | `frontend/src/environments/environment.development.ts` | ❌ **NO** (`.gitignore`) | `url`, `anonKey` (Public keys only) |
| **Angular Example** | `frontend/src/environments/environment.development.example.ts` | ✅ **YES** | Empty placeholders only |
| **Backend Local** | `backend/.env` | ❌ **NO** (`.gitignore`) | `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` |
| **Backend Example** | `backend/.env.example` | ✅ **YES** | Empty placeholders only |
