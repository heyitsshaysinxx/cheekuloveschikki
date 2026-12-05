-- ====================================================================
-- CHEEKU LOVES CHIKKI 💗 - CLEAN FRESH DATABASE SETUP SCRIPT
-- Run this single script once inside a brand-new Supabase SQL Editor!
-- After running, create your 2 auth users in Authentication -> Users:
--   1. shay.sinxx24@gmail.com      (Cheeku 🥰)
--   2. dikshapanwar2010@gmail.com  (Chikki 🥰)
-- (Disable public signups in Authentication -> Providers -> Email.)
-- ====================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- --------------------------------------------------------------------
-- 1. PROFILES TABLE (Seeded for the two fixed couple Gmail accounts)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  partner_order INT DEFAULT 1 NOT NULL,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

INSERT INTO public.profiles (id, email, display_name, partner_order)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'shay.sinxx24@gmail.com', 'Cheeku 🥰', 1),
  ('00000000-0000-0000-0000-000000000002', 'dikshapanwar2010@gmail.com', 'Chikki 🥰', 2)
ON CONFLICT (id) DO UPDATE
SET email = EXCLUDED.email,
    display_name = EXCLUDED.display_name,
    partner_order = EXCLUDED.partner_order;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow read profiles"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- --------------------------------------------------------------------
-- 2. MEMORIES TABLE (Strictly 1 immutable memory per calendar date)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.memories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  memory_date DATE NOT NULL UNIQUE,
  title TEXT NOT NULL,
  creator_id UUID REFERENCES public.profiles(id),
  original_letter TEXT NOT NULL,
  letter_styling JSONB DEFAULT '{
    "backgroundColor": "#FFFDF9",
    "textColor": "#3D3238",
    "borderStyle": "stamp",
    "paperStyle": "lined",
    "fontStyle": "handwriting",
    "stickers": []
  }'::jsonb,
  is_locked BOOLEAN DEFAULT true NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_memories_date ON public.memories(memory_date DESC);

-- Prevent editing core fields of a locked memory after creation
CREATE OR REPLACE FUNCTION public.check_memory_immutability()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.is_locked = true THEN
    IF (NEW.title <> OLD.title OR
        NEW.memory_date <> OLD.memory_date OR
        NEW.creator_id IS DISTINCT FROM OLD.creator_id OR
        NEW.original_letter <> OLD.original_letter OR
        NEW.letter_styling <> OLD.letter_styling) THEN
      RAISE EXCEPTION 'This memory is locked and its original content cannot be modified. You may append additional letters instead.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_memory_immutability ON public.memories;
CREATE TRIGGER trg_memory_immutability
  BEFORE UPDATE ON public.memories
  FOR EACH ROW
  EXECUTE FUNCTION public.check_memory_immutability();

ALTER TABLE public.memories ENABLE ROW LEVEL SECURITY;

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

-- --------------------------------------------------------------------
-- 3. MEMORY REPLIES / ADDITIONAL LETTERS (Append-only)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.memory_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  memory_id UUID NOT NULL REFERENCES public.memories(id) ON DELETE CASCADE,
  author_id UUID REFERENCES public.profiles(id),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_memory_entries_memory ON public.memory_entries(memory_id, created_at ASC);

ALTER TABLE public.memory_entries ENABLE ROW LEVEL SECURITY;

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

-- --------------------------------------------------------------------
-- 4. PHOTOSTRIPS TABLE
--    - Standalone photostrips (memory_id IS NULL): multiple allowed on the same strip_date
--    - Memory photostrips (memory_id IS NOT NULL): max 1 photostrip per memory
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.photostrips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  memory_id UUID REFERENCES public.memories(id) ON DELETE CASCADE,
  title TEXT,
  strip_date DATE DEFAULT CURRENT_DATE NOT NULL,
  background_color TEXT DEFAULT '#FFFFFF' NOT NULL,
  boundary_style TEXT DEFAULT 'classic' NOT NULL,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_photostrips_date ON public.photostrips(strip_date DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_photostrips_memory ON public.photostrips(memory_id);
-- Enforces 1 photostrip per memory while allowing unlimited standalone strips (memory_id IS NULL) on any date
CREATE UNIQUE INDEX IF NOT EXISTS idx_photostrips_unique_memory
  ON public.photostrips(memory_id)
  WHERE memory_id IS NOT NULL;

ALTER TABLE public.photostrips ENABLE ROW LEVEL SECURITY;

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

-- --------------------------------------------------------------------
-- 5. STRIP PHOTOS TABLE
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.strip_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  photostrip_id UUID NOT NULL REFERENCES public.photostrips(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL,
  original_filename TEXT,
  order_index INT NOT NULL DEFAULT 0,
  crop_x NUMERIC DEFAULT 0 NOT NULL,
  crop_y NUMERIC DEFAULT 0 NOT NULL,
  zoom NUMERIC DEFAULT 1.0 NOT NULL,
  rotation NUMERIC DEFAULT 0 NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_strip_photos_strip ON public.strip_photos(photostrip_id, order_index ASC);

ALTER TABLE public.strip_photos ENABLE ROW LEVEL SECURITY;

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

-- --------------------------------------------------------------------
-- 6. STRIP STICKERS TABLE
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.strip_stickers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  photostrip_id UUID NOT NULL REFERENCES public.photostrips(id) ON DELETE CASCADE,
  sticker_id TEXT NOT NULL,
  x_percent NUMERIC NOT NULL DEFAULT 50,
  y_percent NUMERIC NOT NULL DEFAULT 50,
  scale NUMERIC NOT NULL DEFAULT 1.0,
  rotation NUMERIC NOT NULL DEFAULT 0,
  z_index INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_strip_stickers_strip ON public.strip_stickers(photostrip_id, z_index ASC);

ALTER TABLE public.strip_stickers ENABLE ROW LEVEL SECURITY;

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

-- --------------------------------------------------------------------
-- 7. STORAGE BUCKET ('photos') & AUTHENTICATED ACCESS POLICIES
-- --------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'photos',
  'photos',
  true,
  10485760, -- 10 MB limit per photo
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/jpg']
)
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = 10485760,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];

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
-- 8. EXPLICIT TABLE/SCHEMA GRANTS & POSTGREST SCHEMA CACHE RELOAD
--    Required on new Supabase projects so authenticated users never hit 42501.
-- --------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.memories TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.memory_entries TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.photostrips TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.strip_photos TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.strip_stickers TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

NOTIFY pgrst, 'reload schema';
