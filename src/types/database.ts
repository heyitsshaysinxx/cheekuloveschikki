/**
 * Domain TypeScript interfaces mirroring the Supabase PostgreSQL schema
 * for couple profiles, immutable memories, reply letters, and photostrips.
 */
export interface Profile {
  id: string;
  email: string;
  display_name: string;
  partner_order: number;
  avatar_url?: string | null;
  created_at: string;
  updated_at?: string;
}

export type BorderStyle = 'stamp' | 'dotted' | 'lace' | 'solid-pink' | 'notebook' | 'scalloped' | 'polaroid';
export type PaperStyle = 'lined' | 'grid' | 'parchment' | 'pastel-pink' | 'blush' | 'cream';
export type FontStyle = 'cute' | 'handwriting' | 'pixel';

export interface LetterSticker {
  id: string;
  stickerId: string;
  xPercent: number;
  yPercent: number;
  scale: number;
  rotation: number;
}

export interface LetterStyling {
  backgroundColor: string;
  textColor: string;
  borderStyle: BorderStyle;
  paperStyle: PaperStyle;
  fontStyle: FontStyle;
  stickers: LetterSticker[];
}

export interface Memory {
  id: string;
  memory_date: string; // YYYY-MM-DD
  title: string;
  creator_id: string;
  original_letter: string;
  letter_styling: LetterStyling;
  is_locked: boolean;
  created_at: string;
  updated_at?: string;
  // Joined fields
  creator?: Profile;
  photostrip?: Photostrip;
  entries?: MemoryEntry[];
}

export interface MemoryEntry {
  id: string;
  memory_id: string;
  author_id: string;
  content: string;
  created_at: string;
  author?: Profile;
}

export type BoundaryStyle = 'classic' | 'heart' | 'dotted' | 'floral' | 'pixel' | 'polaroid';

export interface StripPhoto {
  id: string;
  photostrip_id?: string;
  storage_path: string;
  original_filename?: string;
  order_index: number;
  crop_x: number; // percentage offset -50 to 50
  crop_y: number; // percentage offset -50 to 50
  zoom: number;   // 1.0 to 3.0
  rotation: number; // 0, 90, 180, 270 or fine degrees
  created_at?: string;
  // Client temporary preview URL
  preview_url?: string;
  file?: File;
}

export interface StripSticker {
  id: string;
  photostrip_id?: string;
  sticker_id: string;
  x_percent: number; // 0 to 100
  y_percent: number; // 0 to 100
  scale: number;     // 0.5 to 2.5
  rotation: number;  // -180 to 180
  z_index: number;
  created_at?: string;
}

export interface Photostrip {
  id: string;
  memory_id?: string | null;
  title?: string | null;
  strip_date: string;
  background_color: string;
  boundary_style: BoundaryStyle;
  created_by?: string | null;
  created_at: string;
  updated_at?: string;
  // Joined relations
  photos?: StripPhoto[];
  stickers?: StripSticker[];
  creator?: Profile;
}
