# CampusConnect: Supabase PostgreSQL Database Setup Guide

This guide provides instructions for deploying and running the CampusConnect PostgreSQL database migrations and seed data, either on a **local Supabase instance** or a **remote Supabase cloud project**.

---

## 1. Directory Structure

```
supabase/
├── config.toml                     # Supabase project configuration
├── seed.sql                        # Initial development seed data (companies, drives, skills, settings)
└── migrations/
    ├── 20261129000001_initial_schema.sql                # 16 tables, custom enums, primary/foreign keys, indexes
    ├── 20261129000002_auth_triggers_and_functions.sql   # auth.users sync, updated_at, security helpers, profile calc
    ├── 20261129000003_business_rules_and_history.sql    # Eligibility validation, status audit log, notifications
    ├── 20261129000004_row_level_security.sql            # Comprehensive non-recursive RLS policies
    └── 20261129000005_storage_buckets_and_policies.sql  # Storage buckets (resumes, logos, avatars) and policies
```

---

## 2. Option A: Local Development Setup (Supabase CLI)

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running.
- Node.js 18+ and `npx`.

### Steps

1. **Start Supabase Local Stack**:
   From the repository root, start the local PostgreSQL, Auth, and Storage services:
   ```bash
   npx supabase start
   ```
   This will start local Docker containers:
   - PostgreSQL: `localhost:54322`
   - API / PostgREST: `http://localhost:54321`
   - Supabase Studio Dashboard: `http://localhost:54323`

2. **Apply Migrations and Seed Data**:
   Supabase CLI automatically runs all files in `supabase/migrations/` in alphabetical order, followed by `supabase/seed.sql`:
   ```bash
   npx supabase db reset
   ```

3. **Verify Local Migration Status**:
   ```bash
   npx supabase migration list
   ```

4. **Access Supabase Studio**:
   Open `http://localhost:54323` in your browser to inspect tables, view rows, and test RLS policies.

---

## 3. Option B: Cloud Project Deployment (Supabase Cloud)

### Prerequisites
- A free or Pro project created at [supabase.com](https://supabase.com).

### Method 1: Using Supabase CLI (Recommended)

1. **Login to Supabase**:
   ```bash
   npx supabase login
   ```

2. **Link to Your Project**:
   Retrieve your Project Reference ID from your Supabase Project Settings -> General.
   ```bash
   npx supabase link --project-ref <your-project-id>
   ```

3. **Push Migrations to Cloud**:
   ```bash
   npx supabase db push
   ```

4. **Seed Development Data (Optional for Staging)**:
   ```bash
   psql -h db.<your-project-id>.supabase.co -U postgres -d postgres -f supabase/seed.sql
   ```

---

### Method 2: Manual SQL Editor Deployment (Without CLI)

If you prefer using the Supabase Cloud Web Dashboard directly:

1. Open your project on **[supabase.com](https://supabase.com)**.
2. Navigate to **SQL Editor** -> **New Query**.
3. Copy and execute the migration files sequentially:
   - `supabase/migrations/20261129000001_initial_schema.sql`
   - `supabase/migrations/20261129000002_auth_triggers_and_functions.sql`
   - `supabase/migrations/20261129000003_business_rules_and_history.sql`
   - `supabase/migrations/20261129000004_row_level_security.sql`
   - `supabase/migrations/20261129000005_storage_buckets_and_policies.sql`
4. Copy and execute `supabase/seed.sql` to populate initial skills, company partners, and active placement drives.

---

## 4. Admin Account Provisioning Procedure

> [!IMPORTANT]
> The database enforces that public sign-ups are **strictly students**. Admin privileges cannot be acquired via public API registration.

To promote an initial user to Administrator:

1. Register the administrator email through the portal (e.g. `admin@vgu.ac.in`).
2. Run the following command in the SQL Editor:
   ```sql
   UPDATE public.profiles
   SET role = 'admin'
   WHERE email = 'admin@vgu.ac.in';
   ```
3. To provision a Placement Officer:
   ```sql
   UPDATE public.profiles
   SET role = 'placement_officer'
   WHERE email = 'officer@vgu.ac.in';
   ```

---

## 5. Storage Buckets Verification

After executing migration `20261129000005_storage_buckets_and_policies.sql`, check **Storage** in your Supabase dashboard:

| Bucket Name | Visibility | Allowed MIME Types | Max Size |
|---|---|---|---|
| `resumes` | **Private** | `application/pdf`, `.docx` | 5 MB |
| `company-logos` | **Public** | `image/png`, `image/jpeg`, `image/svg+xml`, `image/webp` | 2 MB |
| `avatars` | **Public** | `image/png`, `image/jpeg`, `image/webp` | 2 MB |
