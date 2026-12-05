import { supabase, isSupabaseConfigured } from '@/lib/supabase';

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

/**
 * Resolves any storage path into a reliable, directly displayable image URL.
 * Handles full URLs, base64 data URLs, blobs, and relative Supabase bucket paths.
 */
export function resolvePhotoUrl(path?: string | null): string {
  if (!path) return '';

  // Already a full HTTP/HTTPS URL, Data URL, or Blob URL
  if (
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('data:') ||
    path.startsWith('blob:')
  ) {
    return path;
  }

  if (!isSupabaseConfigured) {
    return path;
  }

  try {
    // Strip redundant bucket prefix if present
    const cleanPath = path.replace(/^photos\//, '').replace(/^\//, '');
    const { data } = supabase.storage.from('photos').getPublicUrl(cleanPath);
    return data?.publicUrl || path;
  } catch (err) {
    console.warn('Could not resolve photo URL from Supabase:', err);
    return path;
  }
}

/**
 * Uploads an image (JPEG, PNG, or WebP up to 10 MB) to the Supabase `photos` bucket
 * and returns its public display URL. Falls back to Base64 data URL if storage fails.
 */
export async function uploadPhoto(file: File): Promise<{ storagePath: string; url: string }> {
  // Validate file type
  const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
  if (!validTypes.includes(file.type)) {
    throw new Error('Unsupported image format. Please upload JPEG, PNG, or WebP images.');
  }

  // Validate 10MB size limit
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Image size exceeds 10MB limit.');
  }

  // If Supabase is not configured, convert to permanent Base64 data URL
  if (!isSupabaseConfigured) {
    try {
      const base64 = await fileToBase64(file);
      return { storagePath: base64, url: base64 };
    } catch {
      const objectUrl = URL.createObjectURL(file);
      return { storagePath: objectUrl, url: objectUrl };
    }
  }

  const fileExt = file.name.split('.').pop() || 'jpg';
  const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
  const filePath = `photostrips/${fileName}`;

  try {
    const { error: uploadError } = await supabase.storage
      .from('photos')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: true,
      });

    if (uploadError) {
      console.warn('Supabase storage upload error, saving resilient Base64 copy:', uploadError.message);
      // Fallback to permanent base64 so image never breaks even if storage failed
      const base64 = await fileToBase64(file);
      return {
        storagePath: base64,
        url: base64,
      };
    }

    // Storage succeeded: retrieve public URL
    const { data: publicData } = supabase.storage
      .from('photos')
      .getPublicUrl(filePath);

    const publicUrl = publicData?.publicUrl || filePath;

    return {
      storagePath: publicUrl, // Save complete public URL so it displays anywhere without resolution issues
      url: publicUrl,
    };
  } catch (err) {
    console.warn('Storage exception, saving resilient Base64 copy:', err);
    try {
      const base64 = await fileToBase64(file);
      return { storagePath: base64, url: base64 };
    } catch {
      const objectUrl = URL.createObjectURL(file);
      return { storagePath: objectUrl, url: objectUrl };
    }
  }
}

export async function getSignedPhotoUrl(storagePath: string): Promise<string> {
  return resolvePhotoUrl(storagePath);
}
