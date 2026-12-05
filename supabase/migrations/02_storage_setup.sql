-- ====================================================================
-- SUPABASE STORAGE CONFIGURATION: 'photos' Bucket
-- ====================================================================

-- 1. Create the 'photos' storage bucket if it doesn't exist (public: true for seamless display)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'photos',
  'photos',
  true,
  10485760, -- 10MB limit per image
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/jpg']
)
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = 10485760,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];

-- 2. Drop any old policies
DROP POLICY IF EXISTS "Allow authenticated users to upload photos" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to read photos" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to update photos" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to delete photos" ON storage.objects;
DROP POLICY IF EXISTS "Allow all photo uploads" ON storage.objects;
DROP POLICY IF EXISTS "Allow all photo reads" ON storage.objects;
DROP POLICY IF EXISTS "Allow all photo updates" ON storage.objects;
DROP POLICY IF EXISTS "Allow all photo deletes" ON storage.objects;

-- 3. Storage security policies for 'photos' bucket (covers both anon & authenticated)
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
