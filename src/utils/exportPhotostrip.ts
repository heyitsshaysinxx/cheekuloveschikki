import { Photostrip, StripPhoto, StripSticker, BoundaryStyle } from '@/types/database';
import { getStickerById, getStickerDataUrl } from '@/components/stickers/pixelStickers';
import { resolvePhotoUrl } from '@/services/storageService';

/**
 * Preloads Caveat & Quicksand web fonts into document.fonts before drawing Canvas text,
 * falling back to explicit FontFace loading if not yet loaded by CSS.
 */
async function ensureCanvasFontsLoaded(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;

  const fontSpecs = ['600 44px "Caveat"', '500 28px "Quicksand"'];
  const loadWithTimeout = async (promise: Promise<unknown>, ms = 2000) => {
    await Promise.race([
      promise,
      new Promise<void>((resolve) => setTimeout(resolve, ms)),
    ]);
  };

  try {
    await loadWithTimeout(
      Promise.all(fontSpecs.map((spec) => document.fonts.load(spec)))
    );

    // If fonts weren't registered yet in document.fonts, try fetching stylesheet woff2 via FontFace API
    const loadedFamilies = new Set(
      Array.from(document.fonts)
        .filter((f) => f.status === 'loaded')
        .map((f) => f.family.replace(/['"]/g, ''))
    );

    const missing = (['Caveat', 'Quicksand'] as const).filter((name) => !loadedFamilies.has(name));
    if (missing.length > 0 && typeof FontFace !== 'undefined') {
      const sheetUrls: Record<string, string> = {
        Caveat: 'https://fonts.googleapis.com/css2?family=Caveat:wght@600&display=swap',
        Quicksand: 'https://fonts.googleapis.com/css2?family=Quicksand:wght@500&display=swap',
      };

      await loadWithTimeout(
        Promise.all(
          missing.map(async (family) => {
            try {
              const css = await fetch(sheetUrls[family]).then((r) => r.text());
              const urlMatch = css.match(/url\((https:\/\/[^)]+\.woff2)\)/);
              if (urlMatch?.[1]) {
                const face = new FontFace(family, `url(${urlMatch[1]})`, {
                  weight: family === 'Caveat' ? '600' : '500',
                });
                const loadedFace = await face.load();
                document.fonts.add(loadedFace);
              }
            } catch {
              // Ignore offline/network font errors; canvas falls back to system font
            }
          })
        )
      );
    }

    await loadWithTimeout(document.fonts.ready);
  } catch {
    // Non-fatal: export still proceeds with fallback system fonts
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => {
      // If CORS or loading failed, retry without crossOrigin as fallback
      const fallbackImg = new Image();
      fallbackImg.onload = () => resolve(fallbackImg);
      fallbackImg.onerror = (err) => reject(err);
      fallbackImg.src = src;
    };
    img.src = src;
  });
}

export async function exportPhotostripToPng(
  strip: Photostrip,
  photos: StripPhoto[],
  stickers: StripSticker[]
): Promise<void> {
  if (!photos || photos.length === 0) {
    throw new Error('Photostrip has no photos to export.');
  }

  // High-resolution Canvas Dimensions (Base width = 1200px)
  const STRIP_WIDTH = 1200;
  const PADDING_X = 80;
  const PHOTO_WIDTH = STRIP_WIDTH - PADDING_X * 2; // 1040px
  const PHOTO_HEIGHT = Math.round(PHOTO_WIDTH * (4 / 3)); // 1386.67 -> 1387px (3:4 ratio)
  const PHOTO_GAP = 60;
  const TOP_PADDING = 100;
  
  // Footer padding (extra height for polaroid style)
  const isPolaroid = strip.boundary_style === 'polaroid';
  const BOTTOM_PADDING = isPolaroid ? 220 : 140;

  const totalPhotos = photos.length;
  const STRIP_HEIGHT = TOP_PADDING + (totalPhotos * PHOTO_HEIGHT) + ((totalPhotos - 1) * PHOTO_GAP) + BOTTOM_PADDING;

  // Create off-screen canvas
  const canvas = document.createElement('canvas');
  canvas.width = STRIP_WIDTH;
  canvas.height = STRIP_HEIGHT;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('Failed to create canvas context.');
  }

  // Ensure Google Fonts (Caveat / Quicksand) are loaded for Canvas rendering
  await ensureCanvasFontsLoaded();

  // 1. Draw Background
  ctx.fillStyle = strip.background_color || '#FFFFFF';
  ctx.fillRect(0, 0, STRIP_WIDTH, STRIP_HEIGHT);

  // 2. Draw Boundary / Frames
  drawBoundaryBackground(ctx, strip.boundary_style, STRIP_WIDTH, STRIP_HEIGHT);

  // 3. Load & Render Photos
  for (let i = 0; i < photos.length; i++) {
    const photo = photos[i];
    const photoSrc = resolvePhotoUrl(photo.preview_url || photo.storage_path);
    if (!photoSrc) continue;

    const photoX = PADDING_X;
    const photoY = TOP_PADDING + i * (PHOTO_HEIGHT + PHOTO_GAP);

    try {
      const img = await loadImage(photoSrc);

      ctx.save();

      // Clip to rounded 3:4 portrait photo box
      const radius = isPolaroid ? 0 : 20;
      roundedRect(ctx, photoX, photoY, PHOTO_WIDTH, PHOTO_HEIGHT, radius);
      ctx.clip();

      // Background behind photo
      ctx.fillStyle = '#2E2833';
      ctx.fillRect(photoX, photoY, PHOTO_WIDTH, PHOTO_HEIGHT);

      const centerX = photoX + PHOTO_WIDTH / 2;
      const centerY = photoY + PHOTO_HEIGHT / 2;

      // Draw subtle ambient background so non-3:4 ratios blend seamlessly
      const imgAspect = img.naturalWidth / img.naturalHeight;
      const frameAspect = PHOTO_WIDTH / PHOTO_HEIGHT;
      let ambientW = PHOTO_WIDTH;
      let ambientH = PHOTO_HEIGHT;
      if (imgAspect > frameAspect) {
        ambientH = PHOTO_HEIGHT;
        ambientW = ambientH * imgAspect;
      } else {
        ambientW = PHOTO_WIDTH;
        ambientH = ambientW / imgAspect;
      }

      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.drawImage(
        img,
        centerX - ambientW / 2,
        centerY - ambientH / 2,
        ambientW,
        ambientH
      );
      ctx.restore();

      // Main image with transformations
      ctx.translate(centerX, centerY);

      // Rotation
      if (photo.rotation) {
        ctx.rotate((photo.rotation * Math.PI) / 180);
      }

      // Zoom & Crop offsets
      const zoom = photo.zoom || 1;
      const cropOffsetX = ((photo.crop_x || 0) / 100) * PHOTO_WIDTH;
      const cropOffsetY = ((photo.crop_y || 0) / 100) * PHOTO_HEIGHT;

      // Calculate fit (contain) dimensions without automatic cropping
      let baseW: number;
      let baseH: number;

      if (imgAspect > frameAspect) {
        // Image is wider than 3:4 frame -> fit to width
        baseW = PHOTO_WIDTH;
        baseH = PHOTO_WIDTH / imgAspect;
      } else {
        // Image is taller than 3:4 frame -> fit to height
        baseH = PHOTO_HEIGHT;
        baseW = PHOTO_HEIGHT * imgAspect;
      }

      const drawW = baseW * zoom;
      const drawH = baseH * zoom;

      ctx.drawImage(
        img,
        -drawW / 2 + cropOffsetX,
        -drawH / 2 + cropOffsetY,
        drawW,
        drawH
      );

      ctx.restore();

      // Subtle photo border
      ctx.save();
      ctx.strokeStyle = 'rgba(0,0,0,0.06)';
      ctx.lineWidth = 4;
      roundedRect(ctx, photoX, photoY, PHOTO_WIDTH, PHOTO_HEIGHT, radius);
      ctx.stroke();
      ctx.restore();

    } catch (err) {
      console.warn(`Could not load photo at index ${i}:`, err);
      // Fallback placeholder rectangle
      ctx.save();
      ctx.fillStyle = '#FFE4E9';
      ctx.fillRect(photoX, photoY, PHOTO_WIDTH, PHOTO_HEIGHT);
      ctx.fillStyle = '#EE4F75';
      ctx.font = '32px Quicksand, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('💗 Photo', photoX + PHOTO_WIDTH / 2, photoY + PHOTO_HEIGHT / 2);
      ctx.restore();
    }
  }

  // 4. Render Stickers
  if (stickers && stickers.length > 0) {
    // Sort stickers by z_index
    const sortedStickers = [...stickers].sort((a, b) => (a.z_index || 0) - (b.z_index || 0));

    for (const sticker of sortedStickers) {
      const def = getStickerById(sticker.sticker_id);
      if (!def) continue;

      try {
        const svgUrl = getStickerDataUrl(def);
        const stickerImg = await loadImage(svgUrl);

        // Calculate absolute position on the strip canvas
        const posX = (sticker.x_percent / 100) * STRIP_WIDTH;
        const posY = (sticker.y_percent / 100) * STRIP_HEIGHT;

        // Base sticker display size: 120px * scale
        const baseSize = 120;
        const stickerWidth = baseSize * (sticker.scale || 1);
        const stickerHeight = baseSize * (sticker.scale || 1);

        ctx.save();
        ctx.translate(posX, posY);

        if (sticker.rotation) {
          ctx.rotate((sticker.rotation * Math.PI) / 180);
        }

        // Crisp pixel rendering
        ctx.imageSmoothingEnabled = false;

        ctx.drawImage(
          stickerImg,
          -stickerWidth / 2,
          -stickerHeight / 2,
          stickerWidth,
          stickerHeight
        );

        ctx.restore();
      } catch (err) {
        console.warn('Could not render sticker:', sticker.sticker_id, err);
      }
    }
  }

  // 5. Draw Romantic Footer Text / Branding
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#3D3238';
  ctx.font = isPolaroid ? '600 44px "Caveat", cursive' : '500 28px "Quicksand", sans-serif';

  const footerText = strip.title 
    ? `${strip.title} • ${strip.strip_date || ''}` 
    : `Cheeku Loves Chikki 💗 • ${strip.strip_date || ''}`;

  ctx.fillText(footerText, STRIP_WIDTH / 2, STRIP_HEIGHT - (isPolaroid ? 80 : 50));
  ctx.restore();

  // 6. Export to PNG and trigger download
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Canvas export failed'));
        return;
      }
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `CheekuLovesChikki-Photostrip-${strip.strip_date || 'memory'}.png`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
      resolve();
    }, 'image/png', 1.0);
  });
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawBoundaryBackground(
  ctx: CanvasRenderingContext2D,
  boundary: BoundaryStyle,
  width: number,
  height: number
) {
  ctx.save();

  if (boundary === 'classic') {
    // CSS: border: 8px solid #FFFFFF; border-radius: 12px; box-shadow subtle
    // Draw white rounded border frame
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 24;
    roundedRect(ctx, 12, 12, width - 24, height - 24, 24);
    ctx.stroke();
    // Inner soft pink accent line
    ctx.strokeStyle = 'rgba(238, 79, 117, 0.18)';
    ctx.lineWidth = 4;
    roundedRect(ctx, 26, 26, width - 52, height - 52, 18);
    ctx.stroke();

  } else if (boundary === 'heart') {
    // CSS: border: 10px solid #FFE4E9; box-shadow: 0 0 0 2px #EE4F75; border-radius: 16px
    // Outer pink accent ring
    ctx.strokeStyle = '#EE4F75';
    ctx.lineWidth = 8;
    roundedRect(ctx, 10, 10, width - 20, height - 20, 32);
    ctx.stroke();
    // Inner blush border
    ctx.strokeStyle = '#FFE4E9';
    ctx.lineWidth = 28;
    roundedRect(ctx, 20, 20, width - 40, height - 40, 26);
    ctx.stroke();
    // Second pink ring inside
    ctx.strokeStyle = '#EE4F75';
    ctx.lineWidth = 4;
    roundedRect(ctx, 36, 36, width - 72, height - 72, 18);
    ctx.stroke();

  } else if (boundary === 'dotted') {
    // CSS: border: 8px solid #FFFFFF; outline: 4px dotted #F87B96; border-radius: 12px
    // White base border
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 24;
    roundedRect(ctx, 12, 12, width - 24, height - 24, 24);
    ctx.stroke();
    // Dotted pink outline
    ctx.strokeStyle = '#F87B96';
    ctx.lineWidth = 10;
    ctx.setLineDash([22, 18]);
    ctx.lineDashOffset = 0;
    roundedRect(ctx, 30, 30, width - 60, height - 60, 16);
    ctx.stroke();
    ctx.setLineDash([]);

  } else if (boundary === 'floral') {
    // CSS: border: 12px solid #FFF5F7; border-image: repeating-linear-gradient diagonal; border-radius: 14px
    // Outer thick blush border
    ctx.strokeStyle = '#FFF5F7';
    ctx.lineWidth = 36;
    roundedRect(ctx, 18, 18, width - 36, height - 36, 28);
    ctx.stroke();
    // Diagonal stripe accent (simulate border-image)
    ctx.save();
    // Draw repeating diagonal dash on the border area
    ctx.strokeStyle = '#F87B96';
    ctx.lineWidth = 6;
    ctx.setLineDash([18, 18]);
    roundedRect(ctx, 18, 18, width - 36, height - 36, 28);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    // Inner double line
    ctx.strokeStyle = '#F87B96';
    ctx.lineWidth = 4;
    roundedRect(ctx, 50, 50, width - 100, height - 100, 14);
    ctx.stroke();

  } else if (boundary === 'pixel') {
    // CSS: border: 8px solid #3D3238; box-shadow: 6px 6px 0px #EE4F75; border-radius: 0
    // Shadow offset block (simulate box-shadow: 6px 6px 0px #EE4F75)
    ctx.strokeStyle = '#EE4F75';
    ctx.lineWidth = 24;
    ctx.strokeRect(30, 30, width - 36, height - 36);
    // Main crisp dark border
    ctx.strokeStyle = '#3D3238';
    ctx.lineWidth = 24;
    ctx.strokeRect(18, 18, width - 36, height - 36);
    // Pixel corner accent squares
    ctx.fillStyle = '#EE4F75';
    ctx.fillRect(6, 6, 42, 42);
    ctx.fillRect(width - 48, 6, 42, 42);
    ctx.fillRect(6, height - 48, 42, 42);
    ctx.fillRect(width - 48, height - 48, 42, 42);

  } else if (boundary === 'polaroid') {
    // CSS: border: 12px solid #FFFFFF; border-bottom: 40px solid #FFFFFF; border-radius: 4px; box-shadow
    // Large white Polaroid frame — white sides + extra thick bottom
    const sideW = 36;
    const topH = 36;
    const bottomH = 100; // extra thick bottom like a Polaroid
    // Top bar
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, topH);
    // Bottom bar
    ctx.fillRect(0, height - bottomH, width, bottomH);
    // Left bar
    ctx.fillRect(0, topH, sideW, height - topH - bottomH);
    // Right bar
    ctx.fillRect(width - sideW, topH, sideW, height - topH - bottomH);
    // Subtle inner shadow line
    ctx.strokeStyle = '#F0E6EC';
    ctx.lineWidth = 3;
    ctx.strokeRect(sideW, topH, width - sideW * 2, height - topH - bottomH);
  }

  ctx.restore();
}
