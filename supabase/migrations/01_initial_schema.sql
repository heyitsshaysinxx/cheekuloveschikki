-- ====================================================================
-- OUR LITTLE WORLD 💗
-- Database Schema & Security Policies (Supabase PostgreSQL)
-- ====================================================================

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- --------------------------------------------------------------------
-- 1. PROFILES TABLE
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  display_name TEXT NOT NULL,
  partner_order INT DEFAULT 1,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Row Level Security (RLS) for profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated users to read all profiles"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow users to update their own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);

-- --------------------------------------------------------------------
-- 2. MEMORIES TABLE (One memory per calendar date!)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.memories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  memory_date DATE NOT NULL UNIQUE,
  title TEXT NOT NULL,
  creator_id UUID NOT NULL REFERENCES public.profiles(id),
  original_letter TEXT NOT NULL,
  letter_styling JSONB DEFAULT '{
    "backgroundColor": "#FFF9FB",
    "textColor": "#4A363D",
    "borderStyle": "stamp",
    "paperStyle": "lined",
    "fontStyle": "handwriting",
    "stickers": []
  }'::jsonb,
  is_locked BOOLEAN DEFAULT true NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Index for chronological queries
CREATE INDEX IF NOT EXISTS idx_memories_date ON public.memories(memory_date DESC);

-- RLS for memories
ALTER TABLE public.memories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated users to read memories"
  ON public.memories FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated users to create memories"
  ON public.memories FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

-- Enforce memory immutability at database level: once created, core fields cannot be changed
CREATE OR REPLACE FUNCTION check_memory_immutability()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.is_locked = true THEN
    -- Prevent modification of locked memory content
    IF (NEW.title <> OLD.title OR 
        NEW.memory_date <> OLD.memory_date OR 
        NEW.creator_id <> OLD.creator_id OR 
        NEW.original_letter <> OLD.original_letter OR
        NEW.letter_styling <> OLD.letter_styling) THEN
      RAISE EXCEPTION 'This memory is locked and its original content cannot be modified. You may add replies/additional letters instead.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_memory_immutability ON public.memories;
CREATE TRIGGER trg_memory_immutability
  BEFORE UPDATE ON public.memories
  FOR EACH ROW
  EXECUTE FUNCTION check_memory_immutability();

-- --------------------------------------------------------------------
-- 3. MEMORY REPLIES / ADDITIONAL LETTERS (Append-only)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.memory_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  memory_id UUID NOT NULL REFERENCES public.memories(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES public.profiles(id),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_memory_entries_memory ON public.memory_entries(memory_id, created_at ASC);

ALTER TABLE public.memory_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated users to read memory entries"
  ON public.memory_entries FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated users to insert memory entries"
  ON public.memory_entries FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

-- --------------------------------------------------------------------
-- 4. PHOTOSTRIPS TABLE (Belongs to memory or standalone in album)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.photostrips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  memory_id UUID REFERENCES public.memories(id) ON DELETE CASCADE,
  title TEXT,
  strip_date DATE DEFAULT CURRENT_DATE NOT NULL,
  background_color TEXT DEFAULT '#FFFFFF' NOT NULL,
  boundary_style TEXT DEFAULT 'classic' NOT NULL, -- 'classic', 'heart', 'dotted', 'floral', 'pixel', 'polaroid'
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_photostrips_date ON public.photostrips(strip_date DESC);
CREATE INDEX IF NOT EXISTS idx_photostrips_memory ON public.photostrips(memory_id);

ALTER TABLE public.photostrips ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated users to read photostrips"
  ON public.photostrips FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated users to insert photostrips"
  ON public.photostrips FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Allow authenticated users to update photostrips"
  ON public.photostrips FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- --------------------------------------------------------------------
-- 5. STRIP PHOTOS (3:4 portrait photo slots with transformations)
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

CREATE POLICY "Allow authenticated users to read strip photos"
  ON public.strip_photos FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated users to insert strip photos"
  ON public.strip_photos FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Allow authenticated users to update strip photos"
  ON public.strip_photos FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Allow authenticated users to delete strip photos"
  ON public.strip_photos FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- --------------------------------------------------------------------
-- 6. STRIP STICKERS (Stickers placed on photostrip)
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

CREATE POLICY "Allow authenticated users to read strip stickers"
  ON public.strip_stickers FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated users to insert strip stickers"
  ON public.strip_stickers FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Allow authenticated users to update strip stickers"
  ON public.strip_stickers FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Allow authenticated users to delete strip stickers"
  ON public.strip_stickers FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- --------------------------------------------------------------------
-- 7. AUTO-PROFILE CREATION ON USER SIGNUP TRIGGER
-- --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  user_count INT;
  chosen_name TEXT;
BEGIN
  SELECT COUNT(*) INTO user_count FROM public.profiles;
  
  -- Default friendly display names for the two partners
  IF user_count = 0 THEN
    chosen_name := COALESCE(NEW.raw_user_meta_data->>'display_name', 'Partner 1 💗');
  ELSIF user_count = 1 THEN
    chosen_name := COALESCE(NEW.raw_user_meta_data->>'display_name', 'Partner 2 💖');
  ELSE
    chosen_name := COALESCE(NEW.raw_user_meta_data->>'display_name', 'Romantic Companion');
  END IF;

  INSERT INTO public.profiles (id, email, display_name, partner_order)
  VALUES (
    NEW.id,
    NEW.email,
    chosen_name,
    user_count + 1
  )
  ON CONFLICT (id) DO UPDATE
  SET email = EXCLUDED.email,
      display_name = COALESCE(EXCLUDED.display_name, public.profiles.display_name);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
