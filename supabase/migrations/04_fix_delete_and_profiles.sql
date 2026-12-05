-- ====================================================================
-- OUR LITTLE WORLD 💗 - MIGRATION 04: FIX DELETE POLICIES, PROFILE CLEANUP & STORAGE
-- Paste and run this once in Supabase SQL Editor!
-- ====================================================================

-- 1. DROP RESTRICTIVE FOREIGN KEY ON PROFILES SO CUSTOM/SEEDED IDS NEVER FAIL
ALTER TABLE IF EXISTS public.profiles DROP CONSTRAINT IF EXISTS profiles_id_fkey;

-- 2. DISABLE AUTO-USER CREATION TRIGGER TO PREVENT EXTRA "LIVE SYNC" USERS
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- 3. ENSURE CHEEKU & CHIKKI PROFILES EXIST AND REMOVE UNWANTED EXTRA AUTO-SYNCED USERS
-- Clean up any extra rows that are not Cheeku or Chikki
DELETE FROM public.profiles 
WHERE lower(display_name) NOT LIKE '%cheeku%' 
  AND lower(display_name) NOT LIKE '%chikki%'
  AND id NOT IN ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002');

-- Ensure the two profiles have display names Cheeku & Chikki if not already set
INSERT INTO public.profiles (id, email, display_name, partner_order)
VALUES 
  ('00000000-0000-0000-0000-000000000001', 'cheeku@ourlittleworld.love', 'Cheeku 💗', 1),
  ('00000000-0000-0000-0000-000000000002', 'chikki@ourlittleworld.love', 'Chikki 💗', 2)
ON CONFLICT (id) DO UPDATE
SET display_name = COALESCE(public.profiles.display_name, EXCLUDED.display_name);

-- 4. AUTHENTICATED-ONLY DELETE POLICIES FOR ALL TABLES (MEMORIES, REPLIES, PHOTOSTRIPS, PHOTOS, STICKERS)

-- Memories Delete Policy
ALTER TABLE public.memories ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow delete memories" ON public.memories;
CREATE POLICY "Allow delete memories"
  ON public.memories FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- Memory Replies / Entries Delete Policy
ALTER TABLE public.memory_entries ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow delete memory entries" ON public.memory_entries;
CREATE POLICY "Allow delete memory entries"
  ON public.memory_entries FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- Photostrips Delete Policy
ALTER TABLE public.photostrips ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow delete photostrips" ON public.photostrips;
CREATE POLICY "Allow delete photostrips"
  ON public.photostrips FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- Strip Photos Delete Policy
ALTER TABLE public.strip_photos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow delete strip photos" ON public.strip_photos;
CREATE POLICY "Allow delete strip photos"
  ON public.strip_photos FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- Strip Stickers Delete Policy
ALTER TABLE public.strip_stickers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow delete strip stickers" ON public.strip_stickers;
CREATE POLICY "Allow delete strip stickers"
  ON public.strip_stickers FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- 5. ENSURE PUBLIC STORAGE BUCKET & OPEN STORAGE POLICIES
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'photos',
  'photos',
  true,
  10485760,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/jpg']
)
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = 10485760,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];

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
