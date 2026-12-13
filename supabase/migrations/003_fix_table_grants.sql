-- ============================================================================
-- ROYALE BATTLE - Migration 003: Explicit PostgreSQL Table Grants
-- Ensures anon & authenticated roles have SQL-level privileges (enforced by RLS)
-- ============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Publicly readable tables (RLS controls row visibility)
GRANT SELECT ON public.tournaments TO anon, authenticated;
GRANT SELECT ON public.public_matches TO anon, authenticated;
GRANT SELECT ON public.match_results TO anon, authenticated;
GRANT SELECT ON public.announcements TO anon, authenticated;

-- Authenticated operations (RLS enforces ownership & is_admin())
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT ON public.admin_roles TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.tournaments TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tournament_registrations TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.matches TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.match_results TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.announcements TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.notifications TO authenticated;
