-- ====================================================================
-- CHEEKU LOVES CHIKKI 💗 - FLUSH USER/TEST DATA ONLY (RESET TO CLEAN STATE)
-- Safe to run anytime after testing!
--
-- WHAT THIS FLUSHES:
--   1. All memories, reply letters, photostrips, strip photos metadata, and strip stickers
--   2. Uploaded photo records in the 'photos' bucket ('photostrips/' folder)
--
-- WHAT THIS PRESERVES:
--   - All tables, indexes, triggers, and RLS policies
--   - Seeded couple profiles ('Cheeku 🥰' & 'Chikki 🥰')
--   - Auth login accounts in auth.users
--   - The 'photos' storage bucket itself & its policies
-- ====================================================================

-- 1. Flush all app/user data rows from public tables
BEGIN;

TRUNCATE TABLE
  public.strip_stickers,
  public.strip_photos,
  public.photostrips,
  public.memory_entries,
  public.memories
RESTART IDENTITY CASCADE;

COMMIT;

-- 2. Attempt to clear uploaded files inside the 'photos' bucket ('photostrips/' folder)
-- Note: Some newer Supabase projects enforce a protect_delete trigger on storage.objects
-- requiring deletion via Storage UI/API so underlying S3 blobs are also removed.
DO $$
BEGIN
  DELETE FROM storage.objects
  WHERE bucket_id = 'photos'
    AND name LIKE 'photostrips/%';
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'DB tables flushed, but direct SQL delete on storage.objects was blocked by Supabase (%). Clear files via Storage -> photos -> Empty bucket.', SQLERRM;
END $$;
