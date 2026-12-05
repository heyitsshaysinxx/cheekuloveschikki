import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { Memory, MemoryEntry, Photostrip, StripPhoto, StripSticker } from '@/types/database';
import { resolvePhotoUrl } from '@/services/storageService';
import { isValidUuid, toValidUuidOrNull } from '@/lib/utils';
import { normalizeProfile } from '@/lib/coupleIdentity';

const LOCAL_STORAGE_MEMORIES_KEY = 'olw_local_memories';
const LOCAL_STORAGE_PHOTOSTRIPS_KEY = 'olw_local_photostrips';

/**
 * Normalizes a photostrip relation returned by PostgREST (which may arrive as an array
 * when the foreign key lacks a UNIQUE constraint) into a single Photostrip with sorted
 * photos/stickers and resolved image URLs.
 */
function normalizePhotostripRelation(rawStrip: any): Photostrip | undefined {
  if (!rawStrip) return undefined;
  const strip = Array.isArray(rawStrip) ? rawStrip[0] : rawStrip;
  if (!strip) return undefined;

  const sortedPhotos: StripPhoto[] = [...(strip.photos || [])]
    .sort((a: StripPhoto, b: StripPhoto) => (a.order_index ?? 0) - (b.order_index ?? 0))
    .map((p: StripPhoto) => ({
      ...p,
      preview_url: resolvePhotoUrl(p.preview_url || p.storage_path),
    }));

  const sortedStickers: StripSticker[] = [...(strip.stickers || [])].sort(
    (a: StripSticker, b: StripSticker) => (a.z_index ?? 0) - (b.z_index ?? 0)
  );

  return {
    ...strip,
    creator: normalizeProfile(strip.creator),
    photos: sortedPhotos,
    stickers: sortedStickers,
  } as Photostrip;
}

/**
 * Normalizes a Memory row from Supabase or local cache: unwraps array relations,
 * resolves creator/reply author names via Gmail rules, and normalizes any attached photostrip.
 */
function normalizeMemory(raw: any): Memory {
  const entries: MemoryEntry[] = [...(raw.entries || [])]
    .sort(
      (a: MemoryEntry, b: MemoryEntry) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    )
    .map((entry: any) => ({
      ...entry,
      author: normalizeProfile(entry.author),
    }));

  return {
    ...raw,
    creator: normalizeProfile(raw.creator),
    photostrip: normalizePhotostripRelation(raw.photostrip),
    entries,
  } as Memory;
}

function getLocalMemories(): Memory[] {
  const raw = localStorage.getItem(LOCAL_STORAGE_MEMORIES_KEY);
  if (!raw) return [];
  try {
    const list: Memory[] = JSON.parse(raw);
    return list
      .filter((m) => !m.id.startsWith('demo-') && m.id !== 'demo-memory-1')
      .map(normalizeMemory);
  } catch {
    return [];
  }
}

function saveLocalMemories(memories: Memory[]) {
  localStorage.setItem(LOCAL_STORAGE_MEMORIES_KEY, JSON.stringify(memories));
}

/**
 * Extracts relative Supabase storage paths (`photostrips/...`) from public photo URLs.
 */
function extractStoragePathsFromPhotoRows(photoRows: { storage_path?: string }[]): string[] {
  return photoRows
    .map((r) => {
      const url = r.storage_path || '';
      if (!url || url.startsWith('data:') || url.startsWith('blob:')) return null;
      const match = url.match(/\/object\/public\/photos\/(.+)$/);
      return match ? match[1] : null;
    })
    .filter((p): p is string => Boolean(p));
}

/**
 * Fallback query that fetches memories and child tables separately when PostgREST
 * nested foreign-key joins fail (e.g., stale schema cache on a newly created database).
 */
async function fetchMemoriesUnjoined(): Promise<Memory[]> {
  const { data: rawMemories, error: memError } = await supabase
    .from('memories')
    .select('*')
    .order('memory_date', { ascending: false });

  if (memError) {
    throw new Error(
      `Database read failed (${memError.message}). Run supabase/migrations/01_fix_grants_and_reload_schema.sql in Supabase SQL Editor.`
    );
  }

  if (!rawMemories || rawMemories.length === 0) return [];

  const memIds = rawMemories.map((m: any) => m.id);
  const [{ data: profiles }, { data: strips }, { data: entries }] = await Promise.all([
    supabase.from('profiles').select('*'),
    supabase.from('photostrips').select('*').in('memory_id', memIds),
    supabase.from('memory_entries').select('*').in('memory_id', memIds),
  ]);

  const stripIds = (strips || []).map((s: any) => s.id);
  const [{ data: stripPhotos }, { data: stripStickers }] =
    stripIds.length > 0
      ? await Promise.all([
          supabase.from('strip_photos').select('*').in('photostrip_id', stripIds),
          supabase.from('strip_stickers').select('*').in('photostrip_id', stripIds),
        ])
      : [{ data: [] }, { data: [] }];

  const profileMap = new Map((profiles || []).map((p: any) => [p.id, p]));

  return rawMemories
    .filter((m: any) => !m.id.startsWith('demo-') && m.id !== 'demo-memory-1')
    .map((m: any) => {
      const strip = (strips || []).find((s: any) => s.memory_id === m.id);
      const hydratedStrip = strip
        ? {
            ...strip,
            photos: (stripPhotos || []).filter((p: any) => p.photostrip_id === strip.id),
            stickers: (stripStickers || []).filter((st: any) => st.photostrip_id === strip.id),
          }
        : undefined;

      const hydratedEntries = (entries || [])
        .filter((e: any) => e.memory_id === m.id)
        .map((e: any) => ({ ...e, author: profileMap.get(e.author_id) }));

      return normalizeMemory({
        ...m,
        creator: profileMap.get(m.creator_id),
        photostrip: hydratedStrip,
        entries: hydratedEntries,
      });
    });
}

/**
 * Fetches all memories ordered newest-first, joining creator, replies, and photostrip metadata.
 */
export async function fetchMemories(): Promise<Memory[]> {
  if (!isSupabaseConfigured) {
    const list = getLocalMemories();
    return [...list].sort((a, b) => b.memory_date.localeCompare(a.memory_date));
  }

  try {
    const { data, error } = await supabase
      .from('memories')
      .select(`
        *,
        creator:profiles!creator_id(*),
        photostrip:photostrips(
          *,
          photos:strip_photos(*),
          stickers:strip_stickers(*)
        ),
        entries:memory_entries(*, author:profiles!author_id(*))
      `)
      .order('memory_date', { ascending: false });

    if (error) {
      console.warn('Supabase nested fetchMemories error, trying unjoined query:', error.message);
      const unjoined = await fetchMemoriesUnjoined();
      saveLocalMemories(unjoined);
      return unjoined;
    }

    const filtered = (data || [])
      .filter((m: any) => !m.id.startsWith('demo-') && m.id !== 'demo-memory-1')
      .map(normalizeMemory);

    // Sync local storage cache to Supabase so deleted rows are purged
    saveLocalMemories(filtered);

    return filtered;
  } catch (err: any) {
    if (err?.message?.includes('Database read failed')) {
      throw err;
    }
    console.warn('fetchMemories exception:', err);
    return getLocalMemories();
  }
}

/**
 * Checks whether a memory already exists for a given calendar date (`YYYY-MM-DD`).
 * Uses Supabase as the source of truth and purges stale local cache entries on mismatch.
 */
export async function checkMemoryDateExists(date: string, excludeId?: string): Promise<boolean> {
  if (isSupabaseConfigured) {
    try {
      let query = supabase
        .from('memories')
        .select('id')
        .eq('memory_date', date);

      if (excludeId && isValidUuid(excludeId)) {
        query = query.neq('id', excludeId);
      }

      const { data, error } = await query;
      if (!error) {
        const existsInDb = Boolean(data && data.length > 0);
        if (!existsInDb) {
          const local = getLocalMemories();
          const purged = local.filter((m) => m.memory_date !== date);
          if (purged.length !== local.length) {
            saveLocalMemories(purged);
          }
        }
        return existsInDb;
      }
    } catch (err) {
      console.warn('checkMemoryDateExists Supabase check failed, checking local:', err);
    }
  }

  const localList = getLocalMemories();
  return localList.some((m) => m.memory_date === date && m.id !== excludeId);
}

/**
 * Fetches a single memory by ID, including its love letter, replies, and attached photostrip.
 */
export async function fetchMemoryById(id: string): Promise<Memory | null> {
  if (!isSupabaseConfigured) {
    const list = getLocalMemories();
    const found = list.find((m) => m.id === id);
    if (!found) return null;

    if (!found.photostrip) {
      const rawStrips = localStorage.getItem(LOCAL_STORAGE_PHOTOSTRIPS_KEY);
      if (rawStrips) {
        try {
          const strips: Photostrip[] = JSON.parse(rawStrips);
          found.photostrip = normalizePhotostripRelation(
            strips.find((s) => s.memory_id === id)
          );
        } catch (e) {
          console.error(e);
        }
      }
    }
    return found;
  }

  try {
    const { data, error } = await supabase
      .from('memories')
      .select(`
        *,
        creator:profiles!creator_id(*),
        photostrip:photostrips(
          *,
          photos:strip_photos(*),
          stickers:strip_stickers(*)
        ),
        entries:memory_entries(*, author:profiles!author_id(*))
      `)
      .eq('id', id)
      .maybeSingle();

    if (error || !data) {
      // Fallback: if nested join failed on schema cache, fetch raw memory + children directly
      if (error && isValidUuid(id)) {
        const list = await fetchMemoriesUnjoined();
        const found = list.find((m) => m.id === id);
        if (found) return found;
      }
      return getLocalMemories().find((m) => m.id === id) || null;
    }

    const normalized = normalizeMemory(data);

    // Defensive fallback: if the nested photostrips relation returned empty, query photostrips directly
    if (!normalized.photostrip && isValidUuid(id)) {
      const { data: stripRows } = await supabase
        .from('photostrips')
        .select(`
          *,
          photos:strip_photos(*),
          stickers:strip_stickers(*)
        `)
        .eq('memory_id', id)
        .limit(1);

      if (stripRows && stripRows.length > 0) {
        normalized.photostrip = normalizePhotostripRelation(stripRows[0]);
      }
    }

    return normalized;
  } catch {
    return getLocalMemories().find((m) => m.id === id) || null;
  }
}

/**
 * Creates a new immutable memory (one per calendar date) along with an optional photostrip.
 */
export async function createMemory(
  memoryInput: Omit<Memory, 'id' | 'created_at' | 'updated_at' | 'is_locked'>,
  photostripInput?: Partial<Photostrip>
): Promise<Memory> {
  // 1. Enforce one-memory-per-day constraint
  const exists = await checkMemoryDateExists(memoryInput.memory_date);
  if (exists) {
    throw new Error(
      `A memory already exists for ${memoryInput.memory_date}. You can only create one memory per calendar date! 💗`
    );
  }

  const validCreatorId = toValidUuidOrNull(memoryInput.creator_id);

  // 2. Prepare local cache backup
  const localNewMemory: Memory = {
    ...memoryInput,
    id: `mem-${Date.now()}`,
    is_locked: true,
    created_at: new Date().toISOString(),
    entries: [],
  };

  let tempLocalStripId: string | null = null;
  if (photostripInput && photostripInput.photos && photostripInput.photos.length > 0) {
    tempLocalStripId = `strip-${Date.now()}`;
    const newStrip: Photostrip = {
      id: tempLocalStripId,
      memory_id: localNewMemory.id,
      title: memoryInput.title,
      strip_date: localNewMemory.memory_date,
      background_color: photostripInput.background_color || '#FFFFFF',
      boundary_style: photostripInput.boundary_style || 'classic',
      photos: photostripInput.photos,
      stickers: photostripInput.stickers || [],
      created_at: new Date().toISOString(),
    };

    const rawStrips = localStorage.getItem(LOCAL_STORAGE_PHOTOSTRIPS_KEY);
    const strips: Photostrip[] = rawStrips ? JSON.parse(rawStrips) : [];
    strips.unshift(newStrip);
    localStorage.setItem(LOCAL_STORAGE_PHOTOSTRIPS_KEY, JSON.stringify(strips));
    localNewMemory.photostrip = newStrip;
  }

  const currentLocal = getLocalMemories();
  currentLocal.unshift(localNewMemory);
  saveLocalMemories(currentLocal);

  if (!isSupabaseConfigured) {
    return localNewMemory;
  }

  // 3. Persist to Supabase
  try {
    const { data: memoryData, error: memoryError } = await supabase
      .from('memories')
      .insert({
        memory_date: memoryInput.memory_date,
        title: memoryInput.title,
        creator_id: validCreatorId,
        original_letter: memoryInput.original_letter,
        letter_styling: memoryInput.letter_styling,
        is_locked: true,
      })
      .select(`*, creator:profiles!creator_id(*)`)
      .single();

    if (memoryError) {
      if (memoryError.code === '23505') {
        throw new Error(
          `A memory already exists for ${memoryInput.memory_date}. Only one memory per calendar date is allowed.`
        );
      }
      console.warn('Supabase memory insert returned warning, saved to local cache:', memoryError.message);
      return localNewMemory;
    }

    let createdPhotostrip: Photostrip | undefined;

    // 4. Persist attached photostrip (at most 1 photostrip per memory; standalone strips live in Album)
    if (photostripInput && photostripInput.photos && photostripInput.photos.length > 0) {
      const { data: existingStrip } = await supabase
        .from('photostrips')
        .select('id')
        .eq('memory_id', memoryData.id)
        .maybeSingle();

      if (existingStrip) {
        throw new Error('This memory already has a photostrip. Each memory can have only one photostrip.');
      }

      const { data: stripData, error: stripError } = await supabase
        .from('photostrips')
        .insert({
          memory_id: memoryData.id,
          title: memoryInput.title,
          strip_date: memoryInput.memory_date,
          background_color: photostripInput.background_color || '#FFFFFF',
          boundary_style: photostripInput.boundary_style || 'classic',
          created_by: validCreatorId,
        })
        .select()
        .single();

      if (stripError?.code === '23505') {
        throw new Error('Each memory can have only one photostrip.');
      }

      if (!stripError && stripData) {
        const photosToInsert = photostripInput.photos.map((p, idx) => ({
          photostrip_id: stripData.id,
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
        if (photostripInput.stickers && photostripInput.stickers.length > 0) {
          const stickersToInsert = photostripInput.stickers.map((s, idx) => ({
            photostrip_id: stripData.id,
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

        createdPhotostrip = normalizePhotostripRelation({
          ...stripData,
          photos: insertedPhotos || photostripInput.photos,
          stickers: insertedStickers.length > 0 ? insertedStickers : photostripInput.stickers || [],
        });

        // Replace temporary local strip cache item with real Supabase strip
        try {
          const rawStrips = localStorage.getItem(LOCAL_STORAGE_PHOTOSTRIPS_KEY);
          const existingStrips: Photostrip[] = rawStrips ? JSON.parse(rawStrips) : [];
          const cleanedStrips = existingStrips.filter((s) => s.id !== tempLocalStripId);
          if (createdPhotostrip) cleanedStrips.unshift(createdPhotostrip);
          localStorage.setItem(LOCAL_STORAGE_PHOTOSTRIPS_KEY, JSON.stringify(cleanedStrips));
        } catch {
          // Ignore local cache sync errors
        }
      }
    }

    const hydratedMemory = normalizeMemory({
      ...memoryData,
      photostrip: createdPhotostrip,
      entries: [],
    });

    // Replace temporary local memory cache entry with real Supabase row
    const current = getLocalMemories().filter(
      (m) => m.id !== localNewMemory.id && m.memory_date !== memoryInput.memory_date
    );
    current.unshift(hydratedMemory);
    saveLocalMemories(current);

    return hydratedMemory;
  } catch (err: any) {
    if (
      err?.message?.includes('Only one memory per calendar date') ||
      err?.message?.includes('only one photostrip')
    ) {
      throw err;
    }
    console.warn('createMemory network error, using local saved version:', err);
    return localNewMemory;
  }
}

/**
 * Appends a new reply/letter to an existing memory without altering the original locked content.
 */
export async function addMemoryReply(
  memoryId: string,
  authorId: string,
  content: string
): Promise<MemoryEntry> {
  if (!content.trim()) {
    throw new Error('Message cannot be empty');
  }

  const validAuthorId = toValidUuidOrNull(authorId);

  const list = getLocalMemories();
  const memory = list.find((m) => m.id === memoryId);
  const newLocalEntry: MemoryEntry = {
    id: `reply-${Date.now()}`,
    memory_id: memoryId,
    author_id: authorId,
    content: content.trim(),
    created_at: new Date().toISOString(),
  };

  if (memory) {
    if (!memory.entries) memory.entries = [];
    memory.entries.push(newLocalEntry);
    saveLocalMemories(list);
  }

  if (!isSupabaseConfigured) {
    return newLocalEntry;
  }

  try {
    const { data, error } = await supabase
      .from('memory_entries')
      .insert({
        memory_id: memoryId,
        author_id: validAuthorId,
        content: content.trim(),
      })
      .select(`*, author:profiles!author_id(*)`)
      .single();

    if (error || !data) {
      return newLocalEntry;
    }

    return {
      ...data,
      author: normalizeProfile((data as any).author),
    } as MemoryEntry;
  } catch {
    return newLocalEntry;
  }
}

/**
 * Permanently deletes a memory, its replies, its attached photostrip rows,
 * and any associated photo files from Supabase Storage.
 */
export async function deleteMemory(id: string): Promise<void> {
  // 1. Purge from local storage caches by ID and memory_date
  const list = getLocalMemories();
  const toDelete = list.find((m) => m.id === id);
  const dateToDelete = toDelete?.memory_date;
  const updated = list.filter(
    (m) => m.id !== id && (!dateToDelete || m.memory_date !== dateToDelete)
  );
  saveLocalMemories(updated);

  const rawStrips = localStorage.getItem(LOCAL_STORAGE_PHOTOSTRIPS_KEY);
  if (rawStrips) {
    try {
      const strips: Photostrip[] = JSON.parse(rawStrips);
      const filteredStrips = strips.filter((s) => s.memory_id !== id);
      localStorage.setItem(LOCAL_STORAGE_PHOTOSTRIPS_KEY, JSON.stringify(filteredStrips));
    } catch {
      // Ignore invalid local JSON
    }
  }

  // 2. Delete from Supabase DB and Storage if configured and ID is a valid UUID
  if (isSupabaseConfigured && isValidUuid(id)) {
    try {
      const { data: memRow } = await supabase
        .from('memories')
        .select('memory_date')
        .eq('id', id)
        .maybeSingle();

      if (memRow?.memory_date) {
        const cleaned = getLocalMemories().filter(
          (m) => m.memory_date !== memRow.memory_date && m.id !== id
        );
        saveLocalMemories(cleaned);
      }

      // Delete attached photostrip children & collect storage paths before removing rows
      const { data: stripData } = await supabase
        .from('photostrips')
        .select('id')
        .eq('memory_id', id);

      if (stripData && stripData.length > 0) {
        for (const st of stripData) {
          const { data: photoRows } = await supabase
            .from('strip_photos')
            .select('storage_path')
            .eq('photostrip_id', st.id);

          await supabase.from('strip_photos').delete().eq('photostrip_id', st.id);
          await supabase.from('strip_stickers').delete().eq('photostrip_id', st.id);
          await supabase.from('photostrips').delete().eq('id', st.id);

          if (photoRows && photoRows.length > 0) {
            const paths = extractStoragePathsFromPhotoRows(photoRows);
            if (paths.length > 0) {
              try {
                await supabase.storage.from('photos').remove(paths);
              } catch (storageErr) {
                console.warn('Storage cleanup warning (non-fatal):', storageErr);
              }
            }
          }
        }
      }

      await supabase.from('memory_entries').delete().eq('memory_id', id);

      const { error } = await supabase.from('memories').delete().eq('id', id);
      if (error) {
        console.error('Supabase delete error:', error);
        throw new Error(`Failed to delete memory: ${error.message}`);
      }
    } catch (err: any) {
      console.warn('deleteMemory exception:', err);
      throw err;
    }
  }
}
