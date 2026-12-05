-- ====================================================================
-- OUR LITTLE WORLD 💗 - COMPLETE DATABASE & STORAGE REPAIR SCRIPT
-- Paste and run this once in Supabase SQL Editor to fix all RLS policies!
-- ====================================================================

-- 1. FIX STORAGE BUCKET & PERMISSIONS
-- Creates or updates 'photos' bucket to allow public read & easy uploads
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'photos',
  'photos',
  true, -- Setting public to true ensures uploaded photos are immediately viewable without 403 errors
  10485760, -- 10MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/jpg']
)
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = 10485760,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];

-- Remove old restrictive storage policies
DROP POLICY IF EXISTS "Allow authenticated users to upload photos" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to read photos" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to update photos" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to delete photos" ON storage.objects;
DROP POLICY IF EXISTS "Allow all photo uploads" ON storage.objects;
DROP POLICY IF EXISTS "Allow all photo reads" ON storage.objects;
DROP POLICY IF EXISTS "Allow all photo updates" ON storage.objects;
DROP POLICY IF EXISTS "Allow all photo deletes" ON storage.objects;

-- Create open RLS policies on storage.objects for photos bucket
CREATE POLICY "Allow all photo uploads"
  ON storage.objects FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id = 'photos');

CREATE POLICY "Allow all photo reads"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'photos');

CREATE POLICY "Allow all photo updates"
  ON storage.objects FOR UPDATE
  TO anon, authenticated
  USING (bucket_id = 'photos');

CREATE POLICY "Allow all photo deletes"
  ON storage.objects FOR DELETE
  TO anon, authenticated
  USING (bucket_id = 'photos');


-- 2. MAKE FOREIGN KEYS FLEXIBLE & SEED DEFAULT COUPLE PROFILES
ALTER TABLE IF EXISTS public.profiles DROP CONSTRAINT IF EXISTS profiles_id_fkey;
ALTER TABLE IF EXISTS public.memories ALTER COLUMN creator_id DROP NOT NULL;
ALTER TABLE IF EXISTS public.photostrips ALTER COLUMN created_by DROP NOT NULL;
ALTER TABLE IF EXISTS public.memory_entries ALTER COLUMN author_id DROP NOT NULL;

-- Insert two default profiles so foreign keys are always satisfied
INSERT INTO public.profiles (id, email, display_name, partner_order)
VALUES 
  ('00000000-0000-0000-0000-000000000001', 'partner1@ourlittleworld.love', 'Shaurya 💗', 1),
  ('00000000-0000-0000-0000-000000000002', 'partner2@ourlittleworld.love', 'Sweetheart 💖', 2)
ON CONFLICT (id) DO UPDATE
SET display_name = EXCLUDED.display_name;


-- 3. FIX TABLE RLS POLICIES FOR MEMORIES & PHOTOSTRIPS
-- Drop old restrictive table policies
DROP POLICY IF EXISTS "Allow authenticated users to read memories" ON public.memories;
DROP POLICY IF EXISTS "Allow authenticated users to create memories" ON public.memories;
DROP POLICY IF EXISTS "Allow read memories" ON public.memories;
DROP POLICY IF EXISTS "Allow create memories" ON public.memories;

CREATE POLICY "Allow read memories"
  ON public.memories FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow create memories"
  ON public.memories FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow delete memories" ON public.memories;
CREATE POLICY "Allow delete memories"
  ON public.memories FOR DELETE
  TO anon, authenticated
  USING (true);

-- Memory Entries (replies)
DROP POLICY IF EXISTS "Allow authenticated users to read memory entries" ON public.memory_entries;
DROP POLICY IF EXISTS "Allow authenticated users to insert memory entries" ON public.memory_entries;
DROP POLICY IF EXISTS "Allow read memory entries" ON public.memory_entries;
DROP POLICY IF EXISTS "Allow insert memory entries" ON public.memory_entries;

CREATE POLICY "Allow read memory entries"
  ON public.memory_entries FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow insert memory entries"
  ON public.memory_entries FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow delete memory entries" ON public.memory_entries;
CREATE POLICY "Allow delete memory entries"
  ON public.memory_entries FOR DELETE
  TO anon, authenticated
  USING (true);

-- Photostrips
DROP POLICY IF EXISTS "Allow authenticated users to read photostrips" ON public.photostrips;
DROP POLICY IF EXISTS "Allow authenticated users to insert photostrips" ON public.photostrips;
DROP POLICY IF EXISTS "Allow authenticated users to update photostrips" ON public.photostrips;
DROP POLICY IF EXISTS "Allow read photostrips" ON public.photostrips;
DROP POLICY IF EXISTS "Allow insert photostrips" ON public.photostrips;
DROP POLICY IF EXISTS "Allow update photostrips" ON public.photostrips;

CREATE POLICY "Allow read photostrips"
  ON public.photostrips FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow insert photostrips"
  ON public.photostrips FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Allow update photostrips"
  ON public.photostrips FOR UPDATE
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Allow delete photostrips" ON public.photostrips;
CREATE POLICY "Allow delete photostrips"
  ON public.photostrips FOR DELETE
  TO anon, authenticated
  USING (true);

-- Strip Photos
DROP POLICY IF EXISTS "Allow authenticated users to read strip photos" ON public.strip_photos;
DROP POLICY IF EXISTS "Allow authenticated users to insert strip photos" ON public.strip_photos;
DROP POLICY IF EXISTS "Allow authenticated users to update strip photos" ON public.strip_photos;
DROP POLICY IF EXISTS "Allow authenticated users to delete strip photos" ON public.strip_photos;
DROP POLICY IF EXISTS "Allow read strip photos" ON public.strip_photos;
DROP POLICY IF EXISTS "Allow insert strip photos" ON public.strip_photos;
DROP POLICY IF EXISTS "Allow update strip photos" ON public.strip_photos;
DROP POLICY IF EXISTS "Allow delete strip photos" ON public.strip_photos;

CREATE POLICY "Allow read strip photos"
  ON public.strip_photos FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow insert strip photos"
  ON public.strip_photos FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Allow update strip photos"
  ON public.strip_photos FOR UPDATE
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow delete strip photos"
  ON public.strip_photos FOR DELETE
  TO anon, authenticated
  USING (true);

-- Strip Stickers
DROP POLICY IF EXISTS "Allow authenticated users to read strip stickers" ON public.strip_stickers;
DROP POLICY IF EXISTS "Allow authenticated users to insert strip stickers" ON public.strip_stickers;
DROP POLICY IF EXISTS "Allow authenticated users to update strip stickers" ON public.strip_stickers;
DROP POLICY IF EXISTS "Allow authenticated users to delete strip stickers" ON public.strip_stickers;
DROP POLICY IF EXISTS "Allow read strip stickers" ON public.strip_stickers;
DROP POLICY IF EXISTS "Allow insert strip stickers" ON public.strip_stickers;
DROP POLICY IF EXISTS "Allow update strip stickers" ON public.strip_stickers;
DROP POLICY IF EXISTS "Allow delete strip stickers" ON public.strip_stickers;

CREATE POLICY "Allow read strip stickers"
  ON public.strip_stickers FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow insert strip stickers"
  ON public.strip_stickers FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Allow update strip stickers"
  ON public.strip_stickers FOR UPDATE
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow delete strip stickers"
  ON public.strip_stickers FOR DELETE
  TO anon, authenticated
  USING (true);

-- Profiles
DROP POLICY IF EXISTS "Allow authenticated users to read all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Allow users to update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Allow read profiles" ON public.profiles;
DROP POLICY IF EXISTS "Allow update profiles" ON public.profiles;

CREATE POLICY "Allow read profiles"
  ON public.profiles FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow update profiles"
  ON public.profiles FOR UPDATE
  TO anon, authenticated
  USING (true);
