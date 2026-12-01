# CampusConnect — Project Cleanup and React Removal Audit

**Date:** November 29, 2026  
**Auditor:** Lead Software Architect  
**Repository:** `Student-Placement-Portal`  
**Status:** APPROVED FOR EXECUTION  

---

## Executive Summary

CampusConnect has undergone a complete migration from a prototype React/Vite/TypeScript frontend to an enterprise-grade Angular 19 standalone architecture with Signals, Reactive Forms, Tailwind CSS, Lucide icons, and Chart.js. In addition, a comprehensive Supabase PostgreSQL database schema (5 migration files, 15 relational tables, triggers, business rules, RLS policies, and seed data) has been authored and verified.

The goal of this cleanup operation is to permanently remove the legacy React application, React-specific dependencies, and build artifacts from the repository root, elevating the Angular 19 application in `frontend/` as the sole frontend, while preparing the repository for the upcoming Node.js/Express backend service.

---

## 1. Inventory & Classification

### 1.1 Files and Directories to Preserve

| Path | Category | Justification |
|---|---|---|
| `frontend/` | Application | The active, production-ready Angular 19 standalone application containing all student and admin modules, guards, services, and models. |
| `frontend/src/` | Source Code | Complete Angular application source (`app/`, `environments/`, `index.html`, `styles.css`, `main.ts`). |
| `frontend/public/` | Static Assets | Contains Angular public assets, icons, and configuration. |
| `frontend/package.json` | Dependencies | Dedicated Angular 19 dependencies (`@angular/*`, `lucide-angular`, `ng2-charts`, `chart.js`, `tailwindcss`, etc.). |
| `frontend/angular.json` | Configuration | Angular CLI workspace configuration and build targets. |
| `frontend/tsconfig*.json` | Configuration | Angular TypeScript compiler options and project references. |
| `frontend/tailwind.config.js` | Styling | Tailwind CSS configuration tailored for Angular component templates. |
| `supabase/` | Database | Complete PostgreSQL database schema, migrations, config, and seed data. |
| `supabase/config.toml` | Database Config | Supabase CLI local development configuration (ports, auth, storage, API). |
| `supabase/migrations/` | Migrations | 5 production SQL migration files (`20261129000001` through `20261129000005`). |
| `supabase/seed.sql` | Database Seed | Master idempotent seed data for profiles, companies, drives, applications, interviews, etc. |
| `docs/` | Documentation | Core architectural blueprints (`database-schema.md`, `api-contract.md`, `security-and-rls-plan.md`, `database-setup-guide.md`, etc.). |
| `.git/` | Version Control | Complete Git commit history and branch metadata. |
| `.gitignore` | Project Config | Git ignore rules for node_modules, build outputs, environments, and caches. |
| `.gitattributes` | Project Config | Git line-ending and diff configurations. |
| `README.md` | Documentation | Master repository README (to be updated to reflect Angular + Supabase + Node.js architecture). |

### 1.2 Files and Directories to Safely Remove

| Path | Type | Reason for Removal |
|---|---|---|
| `src/` | Directory | Legacy React source directory. Contains React components, hooks, React contexts (`AuthContext.tsx`), React router pages, and React mock data. Completely migrated to `frontend/src/app/`. |
| `src/components/` | Subdirectory | React presentation components (`Navbar.tsx`, `Sidebar.tsx`, etc.). Visual and functional parity achieved in Angular standalone components. |
| `src/contexts/` | Subdirectory | React Context API implementation (`AuthContext.tsx`). Fully replaced by Angular signals-based `AuthService`. |
| `src/data/` | Subdirectory | React static mock data (`mockData.ts`). Migrated and centralized in `frontend/src/app/core/mock/mock-data.ts` and `MockDataStoreService`. |
| `src/pages/` | Subdirectory | React page views (Student and Admin modules). All 18 pages migrated to Angular standalone components. |
| `src/types/` | Subdirectory | React TypeScript type definitions. Replaced by strongly-typed interfaces in `frontend/src/app/core/models/`. |
| `src/utils/` | Subdirectory | React utility functions (`cn.ts`, class merging). Replaced by Angular signals, Tailwind classes, and TypeScript helpers. |
| `src/App.tsx` | File | Legacy React root component and router setup. |
| `src/main.tsx` | File | Legacy React entrypoint (`ReactDOM.createRoot`). |
| `src/index.css` | File | Legacy React Tailwind directives. Replaced by `frontend/src/styles.css`. |
| `dist/` | Directory | Obsolete Vite build artifacts from the React application (`index-*.js`, `index-*.css`). |
| `public/` | Directory | Legacy React public directory. Contains `favicon.svg` (copied to `frontend/public/` prior to deletion). |
| `index.html` (root) | File | Legacy Vite HTML host page with `<div id="root"></div>` and `<script src="/src/main.tsx">`. Replaced by `frontend/src/index.html`. |
| `vite.config.ts` | File | Vite bundler configuration for React. Not used by Angular CLI. |
| `tsconfig.json` (root) | File | TypeScript configuration configured for React JSX (`react-jsx`). |
| `tsconfig.node.json` | File | Vite node TypeScript configuration. |
| `postcss.config.js` (root) | File | PostCSS config for root React app. Angular has its own configuration in `frontend/`. |
| `tailwind.config.js` (root) | File | Tailwind configuration targeting `./src/**/*.{js,ts,jsx,tsx}`. Angular has its own in `frontend/tailwind.config.js`. |

---

## 2. Shared Assets and Resources Verification

Prior to deleting root assets, an audit was conducted to identify any assets required by Angular:

1. **Favicon SVG (`public/favicon.svg`)**:
   - The root `public/favicon.svg` contains the custom CampusConnect brand icon (indigo rounded square with graduation cap / arrow emblem).
   - `frontend/public/` currently contains a default `favicon.ico`.
   - **Action**: Copy `public/favicon.svg` to `frontend/public/favicon.svg` and link it in `frontend/src/index.html` to preserve brand identity before deleting the root `public/` directory.

2. **Design Tokens & Fonts**:
   - Font references (`Inter` and `Plus Jakarta Sans`) are already declared in `frontend/src/index.html`.
   - Color palette (`#172554`, `#4F46E5`, `#6366F1`, etc.) is fully declared in `frontend/tailwind.config.js` and `frontend/src/styles.css`.
   - Lucide icons are powered natively by `lucide-angular` in `frontend/`.

3. **Mock Datasets**:
   - All student profiles, company records, placement drives, applications, interviews, notifications, and announcements were ported into `frontend/src/app/core/mock/mock-data.ts`.
   - Furthermore, SQL seed inserts for all entities are captured in `supabase/seed.sql`.

---

## 3. Dependency Cleanup Plan

### 3.1 Dependencies to Remove (Root React Ecosystem)
The following npm packages in root `package.json` are strictly React/Vite-specific and will be removed:

**Production Dependencies:**
- `react` (`^18.2.0`)
- `react-dom` (`^18.2.0`)
- `react-router-dom` (`^6.22.0`)
- `lucide-react` (`^0.344.0`)
- `recharts` (`^2.12.0`)
- `clsx` (`^2.1.0`)
- `tailwind-merge` (`^2.2.1`)
- `date-fns` (`^3.3.1`)
- `react-hot-toast` (`^2.4.1`)

**Development Dependencies:**
- `@types/react` (`^18.2.56`)
- `@types/react-dom` (`^18.2.19`)
- `@typescript-eslint/eslint-plugin` (`^7.0.2`)
- `@typescript-eslint/parser` (`^7.0.2`)
- `@vitejs/plugin-react` (`^4.2.1`)
- `eslint` (`^8.56.0`)
- `eslint-plugin-react-hooks` (`^4.6.0`)
- `eslint-plugin-react-refresh` (`^0.4.5`)
- `vite` (`^5.1.4`)
- `autoprefixer` (`^10.4.17`)
- `postcss` (`^8.4.35`)
- `tailwindcss` (`^3.4.1`)
- `typescript` (`^5.2.2`)

### 3.2 Root `package.json` Strategy
Rather than maintaining conflicting React dependencies in the root:
- The root `package.json` will be transformed into a **Workspace Orchestrator**.
- It will define high-level developer convenience scripts delegating to `frontend/` and `supabase/`:
  - `npm run frontend:dev` -> starts Angular dev server (`ng serve`)
  - `npm run frontend:build` -> executes Angular production build (`ng build`)
  - `npm run frontend:test` -> runs Angular Karma unit tests (`ng test`)
  - `npm run supabase:start` -> starts local Supabase stack
  - `npm run supabase:stop` -> stops local Supabase stack
  - `npm run supabase:reset` -> resets and re-seeds local database
- Root React `node_modules` will be purged, freeing disk space and eliminating version collisions.

---

## 4. Potential Risks & Mitigation Strategies

| Risk | Likelihood | Impact | Mitigation Strategy |
|---|---|---|---|
| **Accidental loss of custom assets or styles** | Low | Low | `public/favicon.svg` copied to `frontend/public/` prior to folder deletion. Tailwind color definitions already validated in `frontend/tailwind.config.js`. |
| **Broken references in Angular code** | None | High | Full codebase search performed: 0 occurrences of imports pointing to root `src/` or `dist/`. All Angular paths are self-contained. |
| **Build failure post-cleanup** | Very Low | High | Automated verification step: `npm run build --prefix frontend` will be executed immediately after file removal to verify zero compilation errors. |
| **Unit test failures** | Very Low | Medium | Automated verification step: `npm test --prefix frontend -- --watch=false --browsers=ChromeHeadless` will be run to confirm all 8 test suites pass. |
| **Loss of Git history** | None | Critical | All operations will use standard file system deletions (`Remove-Item`) without hard git resets or history rewriting. |
| **Accidental deletion of database migrations** | None | Critical | `supabase/` directory is explicitly excluded from cleanup and verified untouched. |

---

## 5. Audit Approval

- **Target Frontend:** Angular 19 Standalone (`frontend/`)
- **Target Backend:** Node.js / Express (Planned) + Supabase PostgreSQL (`supabase/`)
- **Verification Plan:**
  1. Copy `public/favicon.svg` to `frontend/public/favicon.svg`.
  2. Remove root React files (`src/`, `dist/`, `public/`, `vite.config.ts`, `tsconfig.json`, `tsconfig.node.json`, `postcss.config.js`, `tailwind.config.js`, `index.html`).
  3. Transform root `package.json` to workspace script runner.
  4. Update `README.md` with complete Angular 19 and Supabase documentation.
  5. Run Angular build and test verification suite.
