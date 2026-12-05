-- ====================================================================
-- CHEEKU LOVES CHIKKI 💗 - MIGRATION 05: SECURITY & PROFILE RLS FIXES
-- Run this once in Supabase SQL Editor!
-- ====================================================================

-- --------------------------------------------------------------------
-- 1. TIGHTEN ALL TABLE RLS POLICIES TO AUTHENTICATED USERS ONLY
--    Removes anonymous (`anon`) access from DELETE/INSERT/UPDATE/SELECT.
-- --------------------------------------------------------------------

-- Memories
ALTER TABLE public.memories ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow read memories" ON public.memories;
DROP POLICY IF EXISTS "Allow create memories" ON public.memories;
DROP POLICY IF EXISTS "Allow delete memories" ON public.memories;

CREATE POLICY "Allow read memories"
  ON public.memories FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Allow create memories"
  ON public.memories FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Allow delete memories"
  ON public.memories FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- Memory Replies / Entries
ALTER TABLE public.memory_entries ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow read memory entries" ON public.memory_entries;
DROP POLICY IF EXISTS "Allow insert memory entries" ON public.memory_entries;
DROP POLICY IF EXISTS "Allow delete memory entries" ON public.memory_entries;

CREATE POLICY "Allow read memory entries"
  ON public.memory_entries FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Allow insert memory entries"
  ON public.memory_entries FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Allow delete memory entries"
  ON public.memory_entries FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- Photostrips
ALTER TABLE public.photostrips ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow read photostrips" ON public.photostrips;
DROP POLICY IF EXISTS "Allow insert photostrips" ON public.photostrips;
DROP POLICY IF EXISTS "Allow update photostrips" ON public.photostrips;
DROP POLICY IF EXISTS "Allow delete photostrips" ON public.photostrips;

CREATE POLICY "Allow read photostrips"
  ON public.photostrips FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Allow insert photostrips"
  ON public.photostrips FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Allow update photostrips"
  ON public.photostrips FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Allow delete photostrips"
  ON public.photostrips FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- Strip Photos
ALTER TABLE public.strip_photos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow read strip photos" ON public.strip_photos;
DROP POLICY IF EXISTS "Allow insert strip photos" ON public.strip_photos;
DROP POLICY IF EXISTS "Allow update strip photos" ON public.strip_photos;
DROP POLICY IF EXISTS "Allow delete strip photos" ON public.strip_photos;

CREATE POLICY "Allow read strip photos"
  ON public.strip_photos FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Allow insert strip photos"
  ON public.strip_photos FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Allow update strip photos"
  ON public.strip_photos FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Allow delete strip photos"
  ON public.strip_photos FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- Strip Stickers
ALTER TABLE public.strip_stickers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow read strip stickers" ON public.strip_stickers;
DROP POLICY IF EXISTS "Allow insert strip stickers" ON public.strip_stickers;
DROP POLICY IF EXISTS "Allow update strip stickers" ON public.strip_stickers;
DROP POLICY IF EXISTS "Allow delete strip stickers" ON public.strip_stickers;

CREATE POLICY "Allow read strip stickers"
  ON public.strip_stickers FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Allow insert strip stickers"
  ON public.strip_stickers FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Allow update strip stickers"
  ON public.strip_stickers FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Allow delete strip stickers"
  ON public.strip_stickers FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- Profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow read profiles" ON public.profiles;
DROP POLICY IF EXISTS "Allow update profiles" ON public.profiles;

CREATE POLICY "Allow read profiles"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Allow update profiles"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- Storage Objects ('photos' bucket)
DROP POLICY IF EXISTS "Allow all photo uploads" ON storage.objects;
DROP POLICY IF EXISTS "Allow all photo reads" ON storage.objects;
DROP POLICY IF EXISTS "Allow all photo updates" ON storage.objects;
DROP POLICY IF EXISTS "Allow all photo deletes" ON storage.objects;

CREATE POLICY "Allow all photo uploads"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'photos' AND auth.uid() IS NOT NULL);

CREATE POLICY "Allow all photo reads"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'photos');

CREATE POLICY "Allow all photo updates"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'photos' AND auth.uid() IS NOT NULL);

CREATE POLICY "Allow all photo deletes"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'photos' AND auth.uid() IS NOT NULL);

-- --------------------------------------------------------------------
-- 2. VERIFY / SYNC PROFILE EMAILS WITH REAL SUPABASE AUTH EMAILS
--    Uncomment and replace with your real Gmail addresses, then run!
-- --------------------------------------------------------------------
-- SELECT id, email, display_name FROM public.profiles ORDER BY partner_order;
-- SELECT id, email FROM auth.users;
--
-- UPDATE public.profiles
--   SET email = 'your-cheeku-email@gmail.com'
--   WHERE id = '00000000-0000-0000-0000-000000000001';
--
-- UPDATE public.profiles
--   SET email = 'her-chikki-email@gmail.com'
--   WHERE id = '00000000-0000-0000-0000-000000000002';
