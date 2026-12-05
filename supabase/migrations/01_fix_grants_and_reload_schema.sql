-- ====================================================================
-- CHEEKU LOVES CHIKKI 💗 - MIGRATION 01: EXPLICIT GRANTS & POSTGREST RELOAD
-- Run this once in your Supabase SQL Editor if memories/photostrips are
-- saved in DB but fail to load in the app (401 / 42501 permission denied).
-- ====================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.memories TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.memory_entries TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.photostrips TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.strip_photos TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.strip_stickers TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Refresh PostgREST foreign-key schema cache
NOTIFY pgrst, 'reload schema';
