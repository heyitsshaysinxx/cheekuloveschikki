import React, { useRef } from 'react';
import { RotateCw, Trash2 } from 'lucide-react';
import { getStickerById } from '@/components/stickers/pixelStickers';

export interface InteractiveStickerData {
  id: string;
  stickerId: string;
  xPercent: number;
  yPercent: number;
  scale: number;
  rotation: number;
  zIndex?: number;
}

interface InteractiveStickerProps {
  data: InteractiveStickerData;
  isSelected: boolean;
  onSelect: () => void;
  onChange: (updates: Partial<InteractiveStickerData>) => void;
  onDelete?: () => void;
  containerRef: React.RefObject<HTMLElement>;
}

/**
 * Draggable, rotatable pixel-art sticker overlay used in both the Letter and Photostrip editors.
 * Supports direct pointer dragging on the body and PowerPoint-style knob rotation.
 */
export const InteractiveSticker: React.FC<InteractiveStickerProps> = ({
  data,
  isSelected,
  onSelect,
  onChange,
  onDelete,
  containerRef,
}) => {
  const stickerDef = getStickerById(data.stickerId);
  const elementRef = useRef<HTMLDivElement>(null);

  if (!stickerDef) return null;

  // 1. DRAG TO REPOSITION (Click & Hold anywhere on sticker body)
  const handleBodyPointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    onSelect();

    const container = containerRef.current;
    if (!container) return;

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const initialX = data.xPercent;
    const initialY = data.yPercent;
    const rect = container.getBoundingClientRect();

    const onPointerMove = (moveEvt: PointerEvent) => {
      const deltaPxX = moveEvt.clientX - startClientX;
      const deltaPxY = moveEvt.clientY - startClientY;

      let newX = initialX + (deltaPxX / rect.width) * 100;
      let newY = initialY + (deltaPxY / rect.height) * 100;

      // Clamp so sticker stays on the surface
      newX = Math.round(Math.max(4, Math.min(96, newX)));
      newY = Math.round(Math.max(4, Math.min(96, newY)));

      onChange({ xPercent: newX, yPercent: newY });
    };

    const onPointerUp = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  // 2. POWERPOINT-STYLE ROTATE HANDLE (Click & Hold the top rotate icon)
  const handleRotatePointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();

    const el = elementRef.current;
    if (!el) return;

    const elRect = el.getBoundingClientRect();
    const centerX = elRect.left + elRect.width / 2;
    const centerY = elRect.top + elRect.height / 2;

    const onPointerMove = (moveEvt: PointerEvent) => {
      const dx = moveEvt.clientX - centerX;
      const dy = moveEvt.clientY - centerY;

      // Handle is positioned 12 o'clock (top), so angle is Math.atan2(dy, dx) + 90 deg
      const radians = Math.atan2(dy, dx);
      let degrees = Math.round(radians * (180 / Math.PI)) + 90;

      // Normalize to -180 to 180 degrees
      if (degrees > 180) degrees -= 360;
      if (degrees < -180) degrees += 360;

      onChange({ rotation: degrees });
    };

    const onPointerUp = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  return (
    <div
      ref={elementRef}
      onPointerDown={handleBodyPointerDown}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      className={`absolute select-none touch-none cursor-grab active:cursor-grabbing transition-shadow ${
        isSelected ? 'z-30' : 'hover:scale-105'
      }`}
      style={{
        left: `${data.xPercent}%`,
        top: `${data.yPercent}%`,
        transform: `translate(-50%, -50%) rotate(${data.rotation || 0}deg) scale(${data.scale || 1})`,
        transformOrigin: 'center center',
        zIndex: (data.zIndex || 1) + (isSelected ? 50 : 20),
      }}
    >
      {/* Selection Boundary Box */}
      <div
        className={`relative p-2 rounded-xl transition-all ${
          isSelected
            ? 'ring-2 ring-scrapbook-pink-500 ring-dashed bg-scrapbook-pink-50/40 shadow-sm'
            : ''
        }`}
      >
        {/* The Pixel Sticker SVG */}
        <div
          className="pointer-events-none drop-shadow-sm flex items-center justify-center"
          dangerouslySetInnerHTML={{ __html: stickerDef.svgString }}
        />

        {/* CONTROLS ATTACHED TO SELECTION BOUNDARY (PowerPoint style) */}
        {isSelected && (
          <>
            {/* Top Rotate Stem and Handle 🔄 */}
            <div className="absolute left-1/2 -top-8 -translate-x-1/2 flex flex-col items-center pointer-events-auto">
              <div
                onPointerDown={handleRotatePointerDown}
                className="w-7 h-7 rounded-full bg-white border-2 border-scrapbook-pink-500 shadow-md text-scrapbook-pink-600 flex items-center justify-center cursor-alias active:scale-110 hover:bg-scrapbook-pink-50 transition-transform"
                title="Click and drag to rotate"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </div>
              <div className="w-0.5 h-2 bg-scrapbook-pink-500" />
            </div>

            {/* Top-Right Quick Delete Button */}
            {onDelete && (
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete();
                }}
                className="absolute -right-2.5 -top-2.5 w-5 h-5 rounded-full bg-red-500 border border-white text-white shadow-md flex items-center justify-center hover:bg-red-600 transition-colors pointer-events-auto text-xs"
                title="Remove sticker"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};
