import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { Photostrip, StripPhoto, StripSticker } from '@/types/database';
import { resolvePhotoUrl } from '@/services/storageService';
import { isValidUuid, toValidUuidOrNull } from '@/lib/utils';
import { normalizeProfile } from '@/lib/coupleIdentity';

const LOCAL_STORAGE_PHOTOSTRIPS_KEY = 'olw_local_photostrips';
const LOCAL_STORAGE_MEMORIES_KEY = 'olw_local_memories';

function sortStripsNewestFirst(strips: Photostrip[]): Photostrip[] {
  return [...strips].sort((a, b) => {
    const dateCmp = b.strip_date.localeCompare(a.strip_date);
    if (dateCmp !== 0) return dateCmp;
    return (b.created_at || '').localeCompare(a.created_at || '');
  });
}

/**
 * Normalizes a photostrip record by sorting photos/stickers in display order,
 * resolving image URLs, and normalizing the creator profile.
 */
function normalizePhotostrip(raw: any): Photostrip {
  const photos: StripPhoto[] = [...(raw.photos || [])]
    .sort((a: StripPhoto, b: StripPhoto) => (a.order_index ?? 0) - (b.order_index ?? 0))
    .map((p: StripPhoto) => ({
      ...p,
      preview_url: resolvePhotoUrl(p.preview_url || p.storage_path),
    }));

  const stickers: StripSticker[] = [...(raw.stickers || [])].sort(
    (a: StripSticker, b: StripSticker) => (a.z_index ?? 0) - (b.z_index ?? 0)
  );

  return {
    ...raw,
    creator: normalizeProfile(raw.creator),
    photos,
    stickers,
  } as Photostrip;
}

function getLocalStrips(): Photostrip[] {
  const raw = localStorage.getItem(LOCAL_STORAGE_PHOTOSTRIPS_KEY);
  if (!raw) return [];
  try {
    const list: Photostrip[] = JSON.parse(raw);
    return list
      .filter((s) => !s.id.startsWith('demo-') && s.id !== 'demo-strip-1')
      .map(normalizePhotostrip);
  } catch {
    return [];
  }
}

function saveLocalStrips(strips: Photostrip[]) {
  localStorage.setItem(LOCAL_STORAGE_PHOTOSTRIPS_KEY, JSON.stringify(strips));
}

/**
 * Fallback query fetching photostrips and child photos/stickers separately
 * when PostgREST nested joins fail (e.g., stale schema cache on a fresh DB).
 */
async function fetchAlbumPhotostripsUnjoined(): Promise<Photostrip[]> {
  const { data: rawStrips, error: stripError } = await supabase
    .from('photostrips')
    .select('*')
    .order('strip_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (stripError) {
    throw new Error(
      `Database read failed (${stripError.message}). Run supabase/migrations/01_fix_grants_and_reload_schema.sql in Supabase SQL Editor.`
    );
  }

  if (!rawStrips || rawStrips.length === 0) return [];

  const stripIds = rawStrips.map((s: any) => s.id);
  const [{ data: profiles }, { data: photos }, { data: stickers }] = await Promise.all([
    supabase.from('profiles').select('*'),
    supabase.from('strip_photos').select('*').in('photostrip_id', stripIds),
    supabase.from('strip_stickers').select('*').in('photostrip_id', stripIds),
  ]);

  const profileMap = new Map((profiles || []).map((p: any) => [p.id, p]));

  return rawStrips
    .filter((s: any) => !s.id.startsWith('demo-') && s.id !== 'demo-strip-1')
    .map((s: any) =>
      normalizePhotostrip({
        ...s,
        creator: profileMap.get(s.created_by),
        photos: (photos || []).filter((p: any) => p.photostrip_id === s.id),
        stickers: (stickers || []).filter((st: any) => st.photostrip_id === s.id),
      })
    );
}

/**
 * Fetches all photostrips (standalone and memory-linked) for the Album view, ordered newest-first.
 */
export async function fetchAlbumPhotostrips(): Promise<Photostrip[]> {
  if (!isSupabaseConfigured) {
    return sortStripsNewestFirst(getLocalStrips());
  }

  try {
    const { data, error } = await supabase
      .from('photostrips')
      .select(`
        *,
        photos:strip_photos(*),
        stickers:strip_stickers(*),
        creator:profiles!created_by(*)
      `)
      .order('strip_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('Error fetching photostrips with joins, trying unjoined query:', error.message);
      const unjoined = await fetchAlbumPhotostripsUnjoined();
      saveLocalStrips(unjoined);
      return unjoined;
    }

    const filtered = (data || [])
      .filter((s: any) => !s.id.startsWith('demo-') && s.id !== 'demo-strip-1')
      .map(normalizePhotostrip);

    // Sync local storage cache to Supabase so deleted strips are purged
    saveLocalStrips(filtered);

    return filtered;
  } catch (err: any) {
    if (err?.message?.includes('Database read failed')) {
      throw err;
    }
    return sortStripsNewestFirst(getLocalStrips());
  }
}

/**
 * Fetches a single photostrip with sorted photos and stickers.
 */
export async function fetchPhotostripById(id: string): Promise<Photostrip | null> {
  if (!isSupabaseConfigured) {
    const strips = getLocalStrips();
    return strips.find((s) => s.id === id) || null;
  }

  try {
    const { data, error } = await supabase
      .from('photostrips')
      .select(`
        *,
        photos:strip_photos(*),
        stickers:strip_stickers(*),
        creator:profiles!created_by(*)
      `)
      .eq('id', id)
      .maybeSingle();

    if (error || !data) {
      return getLocalStrips().find((s) => s.id === id) || null;
    }

    return normalizePhotostrip(data);
  } catch {
    return getLocalStrips().find((s) => s.id === id) || null;
  }
}

/**
 * Creates a standalone photostrip directly in the Album gallery (`memory_id = null`).
 * Unlike memories (1 per calendar date) or memory-attached photostrips (1 per memory),
 * multiple standalone photostrips can share the same `strip_date`.
 */
export async function createStandalonePhotostrip(
  stripData: {
    title: string;
    strip_date: string;
    background_color: string;
    boundary_style: string;
    created_by?: string;
  },
  photos: StripPhoto[],
  stickers: StripSticker[]
): Promise<Photostrip> {
  if (!photos || photos.length === 0) {
    throw new Error('Please add at least one photo to your photostrip.');
  }

  const validCreatorId = toValidUuidOrNull(stripData.created_by);

  // Save optimistic local cache entry
  const newLocalStrip: Photostrip = {
    id: `standalone-${Date.now()}`,
    memory_id: null,
    title: stripData.title || 'Our Sweet Moments',
    strip_date: stripData.strip_date || new Date().toISOString().split('T')[0],
    background_color: stripData.background_color || '#FFFFFF',
    boundary_style: (stripData.boundary_style as any) || 'classic',
    created_by: validCreatorId,
    created_at: new Date().toISOString(),
    photos,
    stickers,
  };

  const strips = getLocalStrips();
  strips.unshift(newLocalStrip);
  saveLocalStrips(strips);

  if (!isSupabaseConfigured) {
    return newLocalStrip;
  }

  try {
    const { data: createdStrip, error: stripError } = await supabase
      .from('photostrips')
      .insert({
        memory_id: null,
        title: stripData.title || 'Our Sweet Moments',
        strip_date: stripData.strip_date || new Date().toISOString().split('T')[0],
        background_color: stripData.background_color || '#FFFFFF',
        boundary_style: stripData.boundary_style || 'classic',
        created_by: validCreatorId,
      })
      .select()
      .single();

    if (stripError || !createdStrip) {
      // Purge optimistic entry so stale data does not linger if DB rejected the insert
      saveLocalStrips(getLocalStrips().filter((s) => s.id !== newLocalStrip.id));
      if (stripError?.code === '23505') {
        throw new Error(
          'Your database has a unique constraint on strip_date. Run supabase/schema_fresh_setup.sql (or drop the strip_date constraint) to allow multiple standalone photostrips per date.'
        );
      }
      throw new Error(stripError?.message || 'Failed to save standalone photostrip.');
    }

    const photosToInsert = photos.map((p, idx) => ({
      photostrip_id: createdStrip.id,
      storage_path: p.storage_path,
      original_filename: p.original_filename || null,
      order_index: idx,
      crop_x: p.crop_x ?? 0,
      crop_y: p.crop_y ?? 0,
      zoom: p.zoom ?? 1,
      rotation: p.rotation ?? 0,
    }));

    const { data: insertedPhotos } = await supabase
      .from('strip_photos')
      .insert(photosToInsert)
      .select();

    let insertedStickers: any[] = [];
    if (stickers && stickers.length > 0) {
      const stickersToInsert = stickers.map((s, idx) => ({
        photostrip_id: createdStrip.id,
        sticker_id: s.sticker_id,
        x_percent: s.x_percent,
        y_percent: s.y_percent,
        scale: s.scale,
        rotation: s.rotation,
        z_index: idx + 1,
      }));
      const { data: stkData } = await supabase
        .from('strip_stickers')
        .insert(stickersToInsert)
        .select();
      insertedStickers = stkData || [];
    }

    const hydrated = normalizePhotostrip({
      ...createdStrip,
      photos: insertedPhotos || photos,
      stickers: insertedStickers.length > 0 ? insertedStickers : stickers,
    });

    // Replace optimistic local entry with real Supabase strip
    const updatedLocal = getLocalStrips().filter((s) => s.id !== newLocalStrip.id);
    updatedLocal.unshift(hydrated);
    saveLocalStrips(updatedLocal);

    return hydrated;
  } catch (err: any) {
    if (err?.message?.includes('strip_date') || err?.message?.includes('Failed to save standalone')) {
      throw err;
    }
    console.warn('createStandalonePhotostrip exception:', err);
    return newLocalStrip;
  }
}

/**
 * Extracts the relative storage path from a full Supabase public URL.
 * Returns null for base64/blob URLs since they have no bucket object to delete.
 */
function extractStorageFilePath(url: string): string | null {
  if (!url || url.startsWith('data:') || url.startsWith('blob:')) return null;
  const match = url.match(/\/object\/public\/photos\/(.+)$/);
  return match ? match[1] : null;
}

/**
 * Deletes uploaded files from the Supabase `photos` bucket for the given public URLs.
 */
async function deleteStorageFiles(urls: string[]): Promise<void> {
  const paths = urls.map(extractStorageFilePath).filter((p): p is string => Boolean(p));
  if (paths.length === 0) return;
  try {
    const { error } = await supabase.storage.from('photos').remove(paths);
    if (error) {
      console.warn('Storage file delete warning (non-fatal):', error.message);
    }
  } catch (err) {
    console.warn('Storage file delete exception (non-fatal):', err);
  }
}

/**
 * Deletes a photostrip from local cache, Supabase DB tables, and Supabase Storage.
 */
export async function deletePhotostrip(id: string): Promise<void> {
  const strips = getLocalStrips();
  const updated = strips.filter((s) => s.id !== id);
  saveLocalStrips(updated);

  // If this strip was linked to a cached memory, clear that cached reference too
  try {
    const rawMem = localStorage.getItem(LOCAL_STORAGE_MEMORIES_KEY);
    if (rawMem) {
      const memories = JSON.parse(rawMem);
      const nextMemories = memories.map((m: any) =>
        m.photostrip?.id === id ? { ...m, photostrip: undefined } : m
      );
      localStorage.setItem(LOCAL_STORAGE_MEMORIES_KEY, JSON.stringify(nextMemories));
    }
  } catch {
    // Ignore invalid local JSON
  }

  if (isSupabaseConfigured && isValidUuid(id)) {
    try {
      // Fetch photo URLs before deleting child DB rows
      const { data: photoRows } = await supabase
        .from('strip_photos')
        .select('storage_path')
        .eq('photostrip_id', id);

      await supabase.from('strip_photos').delete().eq('photostrip_id', id);
      await supabase.from('strip_stickers').delete().eq('photostrip_id', id);

      const { error } = await supabase.from('photostrips').delete().eq('id', id);
      if (error) {
        console.error('Supabase delete photostrip error:', error);
        throw new Error(`Failed to delete photostrip: ${error.message}`);
      }

      if (photoRows && photoRows.length > 0) {
        const urls = photoRows.map((r: any) => r.storage_path).filter(Boolean);
        await deleteStorageFiles(urls);
      }
    } catch (err: any) {
      console.warn('deletePhotostrip exception:', err);
      throw err;
    }
  }
}
