import React, { useState } from 'react';
import { Download, FileText, Sparkles, Loader2 } from 'lucide-react';
import confetti from 'canvas-confetti';
import { Photostrip, StripPhoto, StripSticker, BoundaryStyle } from '@/types/database';
import { getStickerById } from '@/components/stickers/pixelStickers';
import { exportPhotostripToPng, exportPhotostripToPdf } from '@/utils/exportPhotostrip';
import { resolvePhotoUrl } from '@/services/storageService';

interface PhotostripViewerProps {
  strip: Photostrip;
  photos?: StripPhoto[];
  stickers?: StripSticker[];
  showDownloadButton?: boolean;
  className?: string;
}

/**
 * Read-only vertical photostrip renderer displaying stacked 3:4 photo frames,
 * decorative CSS borders, positioned pixel stickers, caption footer, and PNG/PDF export buttons.
 */
export const PhotostripViewer: React.FC<PhotostripViewerProps> = ({
  strip,
  photos = strip.photos || [],
  stickers = strip.stickers || [],
  showDownloadButton = true,
  className = '',
}) => {
  const [exportMode, setExportMode] = useState<'png' | 'pdf' | null>(null);

  const handleDownload = async (format: 'png' | 'pdf') => {
    try {
      setExportMode(format);
      if (format === 'pdf') {
        await exportPhotostripToPdf(strip, photos, stickers);
      } else {
        await exportPhotostripToPng(strip, photos, stickers);
      }
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.7 },
        colors: ['#EE4F75', '#FF94B8', '#FFD166', '#B388FF'],
      });
    } catch (err: any) {
      console.error('Download error:', err);
      alert(err?.message || `Could not export photostrip as ${format.toUpperCase()}. Please try again.`);
    } finally {
      setExportMode(null);
    }
  };

  const getBoundaryClass = (boundary: BoundaryStyle) => {
    switch (boundary) {
      case 'heart':
        return 'strip-frame-heart';
      case 'dotted':
        return 'strip-frame-dotted';
      case 'floral':
        return 'strip-frame-floral';
      case 'pixel':
        return 'strip-frame-pixel';
      case 'polaroid':
        return 'strip-frame-polaroid';
      case 'classic':
      default:
        return 'strip-frame-classic';
    }
  };

  return (
    <div className={`flex flex-col items-center ${className}`}>
      {/* Photostrip Container */}
      <div
        className={`relative w-full max-w-[340px] sm:max-w-[360px] p-5 sm:p-6 transition-all duration-300 ${getBoundaryClass(
          strip.boundary_style
        )}`}
        style={{ backgroundColor: strip.background_color || '#FFFFFF' }}
      >
        {/* Photos Stacked Vertically with 3:4 Frame Slot */}
        <div className="flex flex-col gap-4 sm:gap-5">
          {photos.length === 0 ? (
            <div className="aspect-3-4 w-full rounded-xl bg-scrapbook-pink-100/60 border-2 border-dashed border-scrapbook-pink-300 flex items-center justify-center text-scrapbook-softgray text-sm">
              No photos added yet
            </div>
          ) : (
            photos.map((photo, idx) => {
              const src = resolvePhotoUrl(photo.preview_url || photo.storage_path);
              const zoom = photo.zoom || 1;
              const cropX = photo.crop_x || 0;
              const cropY = photo.crop_y || 0;
              const rotation = photo.rotation || 0;

              return (
                <div
                  key={photo.id || idx}
                  className="relative aspect-3-4 w-full overflow-hidden rounded-lg bg-[#2E2833] shadow-inner flex items-center justify-center"
                >
                  {src ? (
                    <>
                      {/* Ambient blurred backdrop so letterboxed margins look beautiful */}
                      <img
                        src={src}
                        alt=""
                        aria-hidden="true"
                        className="absolute inset-0 w-full h-full object-cover blur-md opacity-35 scale-110 pointer-events-none"
                      />
                      {/* Full uncropped image fitted naturally with user pan/zoom */}
                      <img
                        src={src}
                        alt={`Moment ${idx + 1}`}
                        className="relative max-w-full max-h-full object-contain transition-transform duration-100 drop-shadow-sm select-none"
                        style={{
                          transform: `scale(${zoom}) translate(${cropX}%, ${cropY}%) rotate(${rotation}deg)`,
                          transformOrigin: 'center center',
                        }}
                        loading="lazy"
                      />
                    </>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-scrapbook-pink-400">
                      Empty Photo
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Stickers Overlay */}
        {stickers.map((stk) => {
          const stickerDef = getStickerById(stk.sticker_id);
          if (!stickerDef) return null;

          return (
            <div
              key={stk.id}
              className="absolute pointer-events-none select-none transition-transform"
              style={{
                left: `${stk.x_percent}%`,
                top: `${stk.y_percent}%`,
                transform: `translate(-50%, -50%) rotate(${stk.rotation || 0}deg) scale(${stk.scale || 1})`,
                zIndex: (stk.z_index || 1) + 10,
              }}
              dangerouslySetInnerHTML={{ __html: stickerDef.svgString }}
            />
          );
        })}

        {/* Photostrip Bottom Caption / Date */}
        <div className="mt-4 sm:mt-5 text-center">
          <p className="font-handwriting font-bold text-2xl sm:text-3xl text-scrapbook-dark/90 tracking-wide">
            {strip.title || 'Cheeku Loves Chikki 💗'}
          </p>
          <p className="text-xs sm:text-sm text-scrapbook-softgray font-semibold tracking-wider uppercase mt-0.5">
            {strip.strip_date}
          </p>
        </div>
      </div>

      {/* Download Actions (PNG + On-Demand High-Res PDF) */}
      {showDownloadButton && photos.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => handleDownload('png')}
            disabled={exportMode !== null}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-scrapbook-pink-500 hover:bg-scrapbook-pink-600 text-white font-medium text-sm shadow-romantic transition-all duration-200 transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50"
          >
            {exportMode === 'png' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Exporting PNG...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Download PNG</span>
                <Sparkles className="w-3.5 h-3.5 text-yellow-200" />
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleDownload('pdf')}
            disabled={exportMode !== null}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white hover:bg-scrapbook-pink-50 text-scrapbook-pink-600 border-2 border-scrapbook-pink-300 font-semibold text-sm shadow-soft transition-all duration-200 transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50"
          >
            {exportMode === 'pdf' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Creating High-Res PDF...</span>
              </>
            ) : (
              <>
                <FileText className="w-4 h-4" />
                <span>Download PDF</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};
