# Royale Battle — Supabase Setup & Environment Guide

## 1. Environment Variables

Create a `.env` file in the project root (copy `.env.example`):

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

> **Security Note:** Never expose `SUPABASE_SERVICE_ROLE_KEY` in `VITE_*` variables or any frontend code. All database access is secured via PostgreSQL Row Level Security (RLS) and `SECURITY DEFINER` RPCs.

## 2. Database Migrations

Run the migration scripts in order in your Supabase SQL Editor (or via `supabase db push`):

1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_remove_phone_otp.sql`

This creates:
- `profiles`
- `admin_roles`
- `tournaments`
- `tournament_registrations`
- `matches` + `public_matches` view
- `match_results`
- `announcements`
- `notifications`
- All RLS policies, unique constraints, indexes, and atomic registration/notification functions.

## 3. Granting Admin Access

Only users present in `public.admin_roles` can access the Admin Panel and perform admin mutations (enforced by RLS).

1. Create an admin user in **Supabase Dashboard → Authentication → Users** (Email/Password).
2. Copy their `User UID` and run in the SQL Editor:

```sql
INSERT INTO public.admin_roles (user_id, role)
VALUES ('<USER-UUID-HERE>', 'super_admin');
```
