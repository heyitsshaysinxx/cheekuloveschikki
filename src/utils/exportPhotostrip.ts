import { Photostrip, StripPhoto, StripSticker, BoundaryStyle } from '@/types/database';
import { getStickerById, getStickerDataUrl } from '@/components/stickers/pixelStickers';
import { resolvePhotoUrl } from '@/services/storageService';

/** Reference width (in CSS px) of the on-screen PhotostripEditor / PhotostripViewer preview. */
const PREVIEW_STRIP_WIDTH = 360;

/**
 * Preloads Caveat & Quicksand web fonts into document.fonts before drawing Canvas text,
 * falling back to explicit FontFace loading if not yet loaded by CSS.
 */
async function ensureCanvasFontsLoaded(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;

  const fontSpecs = ['700 150px "Caveat"', '600 72px "Quicksand"'];
  const loadWithTimeout = async (promise: Promise<unknown>, ms = 2500) => {
    await Promise.race([
      promise,
      new Promise<void>((resolve) => setTimeout(resolve, ms)),
    ]);
  };

  try {
    await loadWithTimeout(
      Promise.all(fontSpecs.map((spec) => document.fonts.load(spec)))
    );

    const loadedFamilies = new Set(
      Array.from(document.fonts)
        .filter((f) => f.status === 'loaded')
        .map((f) => f.family.replace(/['"]/g, ''))
    );

    const missing = (['Caveat', 'Quicksand'] as const).filter((name) => !loadedFamilies.has(name));
    if (missing.length > 0 && typeof FontFace !== 'undefined') {
      const sheetUrls: Record<string, string> = {
        Caveat: 'https://fonts.googleapis.com/css2?family=Caveat:wght@700&display=swap',
        Quicksand: 'https://fonts.googleapis.com/css2?family=Quicksand:wght@600&display=swap',
      };

      await loadWithTimeout(
        Promise.all(
          missing.map(async (family) => {
            try {
              const css = await fetch(sheetUrls[family]).then((r) => r.text());
              const urlMatch = css.match(/url\((https:\/\/[^)]+\.woff2)\)/);
              if (urlMatch?.[1]) {
                const face = new FontFace(family, `url(${urlMatch[1]})`, {
                  weight: family === 'Caveat' ? '700' : '600',
                });
                const loadedFace = await face.load();
                document.fonts.add(loadedFace);
              }
            } catch {
              // Ignore offline/network font errors; canvas falls back gracefully
            }
          })
        )
      );
    }

    await loadWithTimeout(document.fonts.ready);
  } catch {
    // Non-fatal: export still proceeds with system fonts
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => {
      const fallbackImg = new Image();
      fallbackImg.onload = () => resolve(fallbackImg);
      fallbackImg.onerror = (err) => reject(err);
      fallbackImg.src = src;
    };
    img.src = src;
  });
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

/**
 * Renders the full photostrip (background, boundary frame, uncropped photos with ambient
 * backdrop, enlarged crisp footer caption, and 1:1 scaled pixel stickers) onto an off-screen
 * high-resolution HTML5 Canvas.
 */
async function renderPhotostripCanvas(
  strip: Photostrip,
  photos: StripPhoto[],
  stickers: StripSticker[],
  stripWidth = 1800
): Promise<HTMLCanvasElement> {
  if (!photos || photos.length === 0) {
    throw new Error('Photostrip has no photos to export.');
  }

  // Uniform scale factor relative to the 360px on-screen preview so every element matches 1:1
  const SCALE = stripWidth / PREVIEW_STRIP_WIDTH;
  const isPolaroid = strip.boundary_style === 'polaroid';

  // Match preview proportions: 8-12px frame border + 24px inner padding = ~32px horizontal inset
  const PADDING_X = Math.round(32 * SCALE);
  const PHOTO_WIDTH = stripWidth - PADDING_X * 2;
  const PHOTO_HEIGHT = Math.round(PHOTO_WIDTH * (4 / 3)); // 3:4 portrait frame
  const PHOTO_GAP = Math.round(20 * SCALE);
  const TOP_PADDING = Math.round(32 * SCALE);
  const BOTTOM_PADDING = isPolaroid ? Math.round(158 * SCALE) : Math.round(122 * SCALE);

  const totalPhotos = photos.length;
  const STRIP_HEIGHT =
    TOP_PADDING + totalPhotos * PHOTO_HEIGHT + (totalPhotos - 1) * PHOTO_GAP + BOTTOM_PADDING;

  const canvas = document.createElement('canvas');
  canvas.width = stripWidth;
  canvas.height = STRIP_HEIGHT;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('Failed to create canvas context.');
  }

  // Ensure web fonts (Caveat / Quicksand) are loaded before measuring/drawing text
  await ensureCanvasFontsLoaded();

  // 1. Draw strip background fill
  ctx.fillStyle = strip.background_color || '#FFFFFF';
  ctx.fillRect(0, 0, stripWidth, STRIP_HEIGHT);

  // 2. Draw boundary / decorative frame scaled cleanly to canvas width
  drawBoundaryBackground(ctx, strip.boundary_style, stripWidth, STRIP_HEIGHT, SCALE);

  // 3. Load & render each photo frame (uncropped contain + blurred ambient backdrop)
  for (let i = 0; i < photos.length; i++) {
    const photo = photos[i];
    const photoSrc = resolvePhotoUrl(photo.preview_url || photo.storage_path);
    if (!photoSrc) continue;

    const photoX = PADDING_X;
    const photoY = TOP_PADDING + i * (PHOTO_HEIGHT + PHOTO_GAP);

    try {
      const img = await loadImage(photoSrc);

      ctx.save();

      const radius = isPolaroid ? 0 : Math.round(8 * SCALE);
      roundedRect(ctx, photoX, photoY, PHOTO_WIDTH, PHOTO_HEIGHT, radius);
      ctx.clip();

      ctx.fillStyle = '#2E2833';
      ctx.fillRect(photoX, photoY, PHOTO_WIDTH, PHOTO_HEIGHT);

      const centerX = photoX + PHOTO_WIDTH / 2;
      const centerY = photoY + PHOTO_HEIGHT / 2;

      // Blurred ambient backdrop matching preview `blur-md opacity-35 scale-110`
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
      if ('filter' in ctx) {
        (ctx as CanvasRenderingContext2D).filter = `blur(${Math.round(6 * SCALE)}px)`;
      }
      ctx.drawImage(
        img,
        centerX - (ambientW * 1.1) / 2,
        centerY - (ambientH * 1.1) / 2,
        ambientW * 1.1,
        ambientH * 1.1
      );
      ctx.restore();

      // Main uncropped image with user pan, zoom, and rotation
      ctx.translate(centerX, centerY);

      if (photo.rotation) {
        ctx.rotate((photo.rotation * Math.PI) / 180);
      }

      const zoom = photo.zoom || 1;
      const cropOffsetX = ((photo.crop_x || 0) / 100) * PHOTO_WIDTH;
      const cropOffsetY = ((photo.crop_y || 0) / 100) * PHOTO_HEIGHT;

      let baseW: number;
      let baseH: number;
      if (imgAspect > frameAspect) {
        baseW = PHOTO_WIDTH;
        baseH = PHOTO_WIDTH / imgAspect;
      } else {
        baseH = PHOTO_HEIGHT;
        baseW = PHOTO_HEIGHT * imgAspect;
      }

      const drawW = baseW * zoom;
      const drawH = baseH * zoom;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(
        img,
        -drawW / 2 + cropOffsetX,
        -drawH / 2 + cropOffsetY,
        drawW,
        drawH
      );

      ctx.restore();

      // Subtle inner photo slot border
      ctx.save();
      ctx.strokeStyle = 'rgba(0,0,0,0.06)';
      ctx.lineWidth = Math.max(2, Math.round(1 * SCALE));
      roundedRect(ctx, photoX, photoY, PHOTO_WIDTH, PHOTO_HEIGHT, radius);
      ctx.stroke();
      ctx.restore();
    } catch (err) {
      console.warn(`Could not load photo at index ${i}:`, err);
      ctx.save();
      ctx.fillStyle = '#FFE4E9';
      ctx.fillRect(photoX, photoY, PHOTO_WIDTH, PHOTO_HEIGHT);
      ctx.fillStyle = '#EE4F75';
      ctx.font = `600 ${Math.round(16 * SCALE)}px "Quicksand", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('💗 Photo', photoX + PHOTO_WIDTH / 2, photoY + PHOTO_HEIGHT / 2);
      ctx.restore();
    }
  }

  // 4. Render footer caption (two clear, enlarged lines matching preview styling & sharp on zoom)
  const lastPhotoBottom =
    TOP_PADDING + totalPhotos * PHOTO_HEIGHT + (totalPhotos - 1) * PHOTO_GAP;
  const footerCenterY =
    lastPhotoBottom + (BOTTOM_PADDING - (isPolaroid ? Math.round(28 * SCALE) : Math.round(10 * SCALE))) / 2;

  const titleText = strip.title?.trim() || 'Cheeku Loves Chikki 💗';
  const dateText = (strip.strip_date || '').toUpperCase();

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Line 1: Handwritten title (enlarged to 32px preview-equivalent for crisp legibility on zoom)
  let titleSize = Math.round(32 * SCALE);
  ctx.font = `700 ${titleSize}px "Caveat", cursive`;
  const maxTextWidth = PHOTO_WIDTH - Math.round(16 * SCALE);
  while (titleSize > Math.round(18 * SCALE) && ctx.measureText(titleText).width > maxTextWidth) {
    titleSize -= Math.round(2 * SCALE);
    ctx.font = `700 ${titleSize}px "Caveat", cursive`;
  }

  ctx.fillStyle = '#3D3238';
  const titleY = dateText ? footerCenterY - Math.round(14 * SCALE) : footerCenterY;
  ctx.fillText(titleText, stripWidth / 2, titleY);

  // Line 2: Clear uppercase date subtitle
  if (dateText) {
    const dateSize = Math.round(15 * SCALE);
    ctx.font = `600 ${dateSize}px "Quicksand", sans-serif`;
    ctx.fillStyle = '#786F74';
    if ('letterSpacing' in ctx) {
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${Math.round(
        1.5 * SCALE
      )}px`;
    }
    ctx.fillText(dateText, stripWidth / 2, footerCenterY + Math.round(20 * SCALE));
  }
  ctx.restore();

  // 5. Render pixel-art stickers on top (exact 1:1 ratio with 64px SVGs on the 360px preview)
  if (stickers && stickers.length > 0) {
    const sortedStickers = [...stickers].sort((a, b) => (a.z_index || 0) - (b.z_index || 0));

    for (const sticker of sortedStickers) {
      const def = getStickerById(sticker.sticker_id);
      if (!def) continue;

      try {
        const baseSize = 64 * SCALE; // Matches 64px SVG size in preview 1:1
        const stickerWidth = baseSize * (sticker.scale || 1);
        const stickerHeight = baseSize * (sticker.scale || 1);

        // Rasterize SVG at high resolution so pixel edges stay razor-sharp even on deep zoom
        const svgRenderSize = Math.max(512, Math.ceil(stickerWidth * 2));
        const svgUrl = getStickerDataUrl(def, svgRenderSize);
        const stickerImg = await loadImage(svgUrl);

        const posX = (sticker.x_percent / 100) * stripWidth;
        const posY = (sticker.y_percent / 100) * STRIP_HEIGHT;

        ctx.save();
        ctx.translate(posX, posY);

        if (sticker.rotation) {
          ctx.rotate((sticker.rotation * Math.PI) / 180);
        }

        // Preserve crisp pixel-art edges without blurring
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

  return canvas;
}

/**
 * Exports the photostrip directly to a high-resolution PNG file in the browser.
 */
export async function exportPhotostripToPng(
  strip: Photostrip,
  photos: StripPhoto[],
  stickers: StripSticker[]
): Promise<void> {
  const canvas = await renderPhotostripCanvas(strip, photos, stickers, 1800);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Canvas export failed'));
          return;
        }
        triggerBlobDownload(
          blob,
          `CheekuLovesChikki-Photostrip-${strip.strip_date || 'memory'}.png`
        );
        resolve();
      },
      'image/png',
      1.0
    );
  });
}

function canvasToJpegBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to encode photostrip JPEG'));
          return;
        }
        resolve(blob);
      },
      'image/jpeg',
      quality
    );
  });
}

/**
 * Renders the photostrip to a high-resolution JPEG in memory, sends it to the backend
 * `/api/export-pdf` endpoint to convert into a print-ready PDF on demand (nothing saved to DB),
 * and immediately downloads the PDF to the user.
 */
export async function exportPhotostripToPdf(
  strip: Photostrip,
  photos: StripPhoto[],
  stickers: StripSticker[]
): Promise<void> {
  // Render crisp high-resolution strip and encode as high-quality JPEG
  let canvas = await renderPhotostripCanvas(strip, photos, stickers, 1800);
  let jpgBlob = await canvasToJpegBlob(canvas, 0.95);

  // Keep payload safely under Vercel's 4.5 MB serverless request limit for very tall multi-photo strips
  if (jpgBlob.size > 3.9 * 1024 * 1024) {
    jpgBlob = await canvasToJpegBlob(canvas, 0.88);
  }
  if (jpgBlob.size > 3.9 * 1024 * 1024) {
    canvas = await renderPhotostripCanvas(strip, photos, stickers, 1440);
    jpgBlob = await canvasToJpegBlob(canvas, 0.9);
  }

  const filename = `CheekuLovesChikki-Photostrip-${strip.strip_date || 'memory'}.pdf`;
  const title = strip.title?.trim() || 'Cheeku Loves Chikki Photostrip';

  const response = await fetch('/api/export-pdf', {
    method: 'POST',
    headers: {
      'Content-Type': 'image/jpeg',
      'X-Filename': filename,
      'X-Title': encodeURIComponent(title),
    },
    body: jpgBlob,
  });

  if (!response.ok) {
    let message = `PDF generation failed (${response.status})`;
    try {
      const errData = await response.json();
      if (errData?.error) message = errData.error;
    } catch {
      // Ignore non-JSON error body
    }
    throw new Error(message);
  }

  const pdfBlob = await response.blob();
  triggerBlobDownload(pdfBlob, filename);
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

/**
 * Draws the strip border frame scaled proportionally from the CSS `.strip-frame-*` rules.
 */
function drawBoundaryBackground(
  ctx: CanvasRenderingContext2D,
  boundary: BoundaryStyle,
  width: number,
  height: number,
  scale: number
) {
  ctx.save();

  if (boundary === 'classic') {
    const bw = Math.round(8 * scale);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = bw;
    roundedRect(ctx, bw / 2, bw / 2, width - bw, height - bw, Math.round(12 * scale));
    ctx.stroke();

    ctx.strokeStyle = 'rgba(238, 79, 117, 0.16)';
    ctx.lineWidth = Math.max(2, Math.round(1.5 * scale));
    roundedRect(ctx, bw, bw, width - bw * 2, height - bw * 2, Math.round(8 * scale));
    ctx.stroke();
  } else if (boundary === 'heart') {
    const bw = Math.round(10 * scale);
    ctx.strokeStyle = '#EE4F75';
    ctx.lineWidth = Math.round(4 * scale);
    roundedRect(
      ctx,
      Math.round(2 * scale),
      Math.round(2 * scale),
      width - Math.round(4 * scale),
      height - Math.round(4 * scale),
      Math.round(16 * scale)
    );
    ctx.stroke();

    ctx.strokeStyle = '#FFE4E9';
    ctx.lineWidth = bw;
    roundedRect(
      ctx,
      bw / 2 + Math.round(2 * scale),
      bw / 2 + Math.round(2 * scale),
      width - bw - Math.round(4 * scale),
      height - bw - Math.round(4 * scale),
      Math.round(14 * scale)
    );
    ctx.stroke();

    ctx.strokeStyle = '#EE4F75';
    ctx.lineWidth = Math.max(2, Math.round(1.5 * scale));
    const innerOff = bw + Math.round(2 * scale);
    roundedRect(ctx, innerOff, innerOff, width - innerOff * 2, height - innerOff * 2, Math.round(10 * scale));
    ctx.stroke();
  } else if (boundary === 'dotted') {
    const bw = Math.round(8 * scale);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = bw;
    roundedRect(ctx, bw / 2, bw / 2, width - bw, height - bw, Math.round(12 * scale));
    ctx.stroke();

    ctx.strokeStyle = '#F87B96';
    ctx.lineWidth = Math.round(4 * scale);
    ctx.setLineDash([Math.round(6 * scale), Math.round(6 * scale)]);
    ctx.lineCap = 'round';
    roundedRect(ctx, bw, bw, width - bw * 2, height - bw * 2, Math.round(10 * scale));
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (boundary === 'floral') {
    const bw = Math.round(12 * scale);
    ctx.strokeStyle = '#FFF5F7';
    ctx.lineWidth = bw;
    roundedRect(ctx, bw / 2, bw / 2, width - bw, height - bw, Math.round(14 * scale));
    ctx.stroke();

    ctx.strokeStyle = '#F87B96';
    ctx.lineWidth = Math.round(4 * scale);
    ctx.setLineDash([Math.round(8 * scale), Math.round(8 * scale)]);
    roundedRect(ctx, bw / 2, bw / 2, width - bw, height - bw, Math.round(14 * scale));
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = '#FFC2D1';
    ctx.lineWidth = Math.max(2, Math.round(1.5 * scale));
    roundedRect(ctx, bw, bw, width - bw * 2, height - bw * 2, Math.round(8 * scale));
    ctx.stroke();
  } else if (boundary === 'pixel') {
    const bw = Math.round(8 * scale);
    const shadowOff = Math.round(6 * scale);
    ctx.strokeStyle = '#EE4F75';
    ctx.lineWidth = bw;
    ctx.strokeRect(bw / 2 + shadowOff, bw / 2 + shadowOff, width - bw - shadowOff, height - bw - shadowOff);

    ctx.strokeStyle = '#3D3238';
    ctx.lineWidth = bw;
    ctx.strokeRect(bw / 2, bw / 2, width - bw - shadowOff, height - bw - shadowOff);

    // Pixel corner accent blocks
    const cornerSize = Math.round(14 * scale);
    ctx.fillStyle = '#EE4F75';
    ctx.fillRect(0, 0, cornerSize, cornerSize);
    ctx.fillRect(width - cornerSize - shadowOff, 0, cornerSize, cornerSize);
    ctx.fillRect(0, height - cornerSize - shadowOff, cornerSize, cornerSize);
    ctx.fillRect(width - cornerSize - shadowOff, height - cornerSize - shadowOff, cornerSize, cornerSize);
  } else if (boundary === 'polaroid') {
    const sideW = Math.round(12 * scale);
    const topH = Math.round(12 * scale);
    const bottomH = Math.round(40 * scale);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, topH);
    ctx.fillRect(0, height - bottomH, width, bottomH);
    ctx.fillRect(0, topH, sideW, height - topH - bottomH);
    ctx.fillRect(width - sideW, topH, sideW, height - topH - bottomH);

    ctx.strokeStyle = '#ECE4E8';
    ctx.lineWidth = Math.max(2, Math.round(1 * scale));
    ctx.strokeRect(sideW, topH, width - sideW * 2, height - topH - bottomH);
  }

  ctx.restore();
}
