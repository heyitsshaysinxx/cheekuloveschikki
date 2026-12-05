-- ====================================================================
-- CHEEKU LOVES CHIKKI 💗 - MIGRATION 06: GMAIL IDENTITY & MEMORY PHOTOSTRIP FIX
-- Run this once in your CURRENT Supabase SQL Editor to update existing data & policies.
-- ====================================================================

-- --------------------------------------------------------------------
-- 1. BIND PROFILES TO EXACT GMAIL IDENTITIES
--    - shay.sinxx24@gmail.com       -> Cheeku 🥰
--    - dikshapanwar2010@gmail.com   -> Chikki 🥰
-- --------------------------------------------------------------------
ALTER TABLE IF EXISTS public.profiles DROP CONSTRAINT IF EXISTS profiles_id_fkey;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Ensure the two canonical couple profiles exist with their exact Gmail & display names
INSERT INTO public.profiles (id, email, display_name, partner_order)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'shay.sinxx24@gmail.com', 'Cheeku 🥰', 1),
  ('00000000-0000-0000-0000-000000000002', 'dikshapanwar2010@gmail.com', 'Chikki 🥰', 2)
ON CONFLICT (id) DO UPDATE
SET email = EXCLUDED.email,
    display_name = EXCLUDED.display_name,
    partner_order = EXCLUDED.partner_order;

-- Remap any existing memories/entries/photostrips pointing to auth.users UUIDs back to the canonical couple IDs
UPDATE public.memories m
SET creator_id = '00000000-0000-0000-0000-000000000001'
FROM public.profiles p
WHERE m.creator_id = p.id
  AND lower(p.email) = 'shay.sinxx24@gmail.com'
  AND p.id <> '00000000-0000-0000-0000-000000000001';

UPDATE public.memories m
SET creator_id = '00000000-0000-0000-0000-000000000002'
FROM public.profiles p
WHERE m.creator_id = p.id
  AND lower(p.email) = 'dikshapanwar2010@gmail.com'
  AND p.id <> '00000000-0000-0000-0000-000000000002';

UPDATE public.memory_entries e
SET author_id = '00000000-0000-0000-0000-000000000001'
FROM public.profiles p
WHERE e.author_id = p.id
  AND lower(p.email) = 'shay.sinxx24@gmail.com'
  AND p.id <> '00000000-0000-0000-0000-000000000001';

UPDATE public.memory_entries e
SET author_id = '00000000-0000-0000-0000-000000000002'
FROM public.profiles p
WHERE e.author_id = p.id
  AND lower(p.email) = 'dikshapanwar2010@gmail.com'
  AND p.id <> '00000000-0000-0000-0000-000000000002';

UPDATE public.photostrips s
SET created_by = '00000000-0000-0000-0000-000000000001'
FROM public.profiles p
WHERE s.created_by = p.id
  AND lower(p.email) = 'shay.sinxx24@gmail.com'
  AND p.id <> '00000000-0000-0000-0000-000000000001';

UPDATE public.photostrips s
SET created_by = '00000000-0000-0000-0000-000000000002'
FROM public.profiles p
WHERE s.created_by = p.id
  AND lower(p.email) = 'dikshapanwar2010@gmail.com'
  AND p.id <> '00000000-0000-0000-0000-000000000002';

-- Remove any duplicate/extra profile rows outside the two canonical couple accounts
DELETE FROM public.profiles
WHERE id NOT IN ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002');

-- --------------------------------------------------------------------
-- 2. PHOTOSTRIP DATE & MEMORY RULES
--    - Multiple STANDALONE photostrips (memory_id IS NULL) are allowed on the same strip_date.
--    - Each memory (memory_id IS NOT NULL) can have at most ONE photostrip.
-- --------------------------------------------------------------------
-- Ensure no accidental unique constraint exists on strip_date
ALTER TABLE IF EXISTS public.photostrips DROP CONSTRAINT IF EXISTS photostrips_strip_date_key;
DROP INDEX IF EXISTS public.idx_photostrips_unique_date;

-- Remove accidental duplicate photostrips on the same memory_id (keeping the newest)
DELETE FROM public.photostrips a
USING public.photostrips b
WHERE a.memory_id IS NOT NULL
  AND a.memory_id = b.memory_id
  AND a.created_at < b.created_at;

CREATE UNIQUE INDEX IF NOT EXISTS idx_photostrips_unique_memory
  ON public.photostrips(memory_id)
  WHERE memory_id IS NOT NULL;

-- --------------------------------------------------------------------
-- 3. AUTHENTICATED-ONLY RLS POLICIES ACROSS ALL TABLES & STORAGE
-- --------------------------------------------------------------------
ALTER TABLE public.memories ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow read memories" ON public.memories;
DROP POLICY IF EXISTS "Allow create memories" ON public.memories;
DROP POLICY IF EXISTS "Allow delete memories" ON public.memories;
CREATE POLICY "Allow read memories" ON public.memories FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "Allow create memories" ON public.memories FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Allow delete memories" ON public.memories FOR DELETE TO authenticated USING (auth.uid() IS NOT NULL);

ALTER TABLE public.memory_entries ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow read memory entries" ON public.memory_entries;
DROP POLICY IF EXISTS "Allow insert memory entries" ON public.memory_entries;
DROP POLICY IF EXISTS "Allow delete memory entries" ON public.memory_entries;
CREATE POLICY "Allow read memory entries" ON public.memory_entries FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "Allow insert memory entries" ON public.memory_entries FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Allow delete memory entries" ON public.memory_entries FOR DELETE TO authenticated USING (auth.uid() IS NOT NULL);

ALTER TABLE public.photostrips ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow read photostrips" ON public.photostrips;
DROP POLICY IF EXISTS "Allow insert photostrips" ON public.photostrips;
DROP POLICY IF EXISTS "Allow update photostrips" ON public.photostrips;
DROP POLICY IF EXISTS "Allow delete photostrips" ON public.photostrips;
CREATE POLICY "Allow read photostrips" ON public.photostrips FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "Allow insert photostrips" ON public.photostrips FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Allow update photostrips" ON public.photostrips FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "Allow delete photostrips" ON public.photostrips FOR DELETE TO authenticated USING (auth.uid() IS NOT NULL);

ALTER TABLE public.strip_photos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow read strip photos" ON public.strip_photos;
DROP POLICY IF EXISTS "Allow insert strip photos" ON public.strip_photos;
DROP POLICY IF EXISTS "Allow update strip photos" ON public.strip_photos;
DROP POLICY IF EXISTS "Allow delete strip photos" ON public.strip_photos;
CREATE POLICY "Allow read strip photos" ON public.strip_photos FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "Allow insert strip photos" ON public.strip_photos FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Allow update strip photos" ON public.strip_photos FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "Allow delete strip photos" ON public.strip_photos FOR DELETE TO authenticated USING (auth.uid() IS NOT NULL);

ALTER TABLE public.strip_stickers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow read strip stickers" ON public.strip_stickers;
DROP POLICY IF EXISTS "Allow insert strip stickers" ON public.strip_stickers;
DROP POLICY IF EXISTS "Allow update strip stickers" ON public.strip_stickers;
DROP POLICY IF EXISTS "Allow delete strip stickers" ON public.strip_stickers;
CREATE POLICY "Allow read strip stickers" ON public.strip_stickers FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "Allow insert strip stickers" ON public.strip_stickers FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Allow update strip stickers" ON public.strip_stickers FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "Allow delete strip stickers" ON public.strip_stickers FOR DELETE TO authenticated USING (auth.uid() IS NOT NULL);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow read profiles" ON public.profiles;
DROP POLICY IF EXISTS "Allow update profiles" ON public.profiles;
CREATE POLICY "Allow read profiles" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "Allow update profiles" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL);

-- Ensure 'photos' bucket exists with 10 MB limit and authenticated-only write/delete policies
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('photos', 'photos', true, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/jpg'])
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = 10485760,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];

DROP POLICY IF EXISTS "Allow all photo uploads" ON storage.objects;
DROP POLICY IF EXISTS "Allow all photo reads" ON storage.objects;
DROP POLICY IF EXISTS "Allow all photo updates" ON storage.objects;
DROP POLICY IF EXISTS "Allow all photo deletes" ON storage.objects;

CREATE POLICY "Allow all photo uploads" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'photos' AND auth.uid() IS NOT NULL);
CREATE POLICY "Allow all photo reads" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'photos');
CREATE POLICY "Allow all photo updates" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'photos' AND auth.uid() IS NOT NULL);
CREATE POLICY "Allow all photo deletes" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'photos' AND auth.uid() IS NOT NULL);
