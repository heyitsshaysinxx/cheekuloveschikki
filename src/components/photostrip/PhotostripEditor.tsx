import React, { useState, useRef } from 'react';
import {
  Upload,
  Trash2,
  RotateCw,
  ZoomIn,
  MoveUp,
  MoveDown,
  Palette,
  Sparkles,
  Layers,
  Copy,
  Sliders,
  X,
  Plus,
  Maximize2,
  Minimize2,
  Move,
} from 'lucide-react';
import { StripPhoto, StripSticker, BoundaryStyle } from '@/types/database';
import { PIXEL_STICKERS, PixelStickerDef, getStickerById } from '@/components/stickers/pixelStickers';
import { InteractiveSticker } from '@/components/stickers/InteractiveSticker';
import { usePinchGesture } from '@/hooks/usePinchGesture';
import { uploadPhoto } from '@/services/storageService';

interface PhotostripEditorProps {
  photos: StripPhoto[];
  onPhotosChange: (photos: StripPhoto[]) => void;
  stickers: StripSticker[];
  onStickersChange: (stickers: StripSticker[]) => void;
  boundaryStyle: BoundaryStyle;
  onBoundaryStyleChange: (style: BoundaryStyle) => void;
  backgroundColor: string;
  onBackgroundColorChange: (color: string) => void;
  title?: string;
  stripDate?: string;
}

const BOUNDARY_OPTIONS: { id: BoundaryStyle; label: string; previewClass: string }[] = [
  { id: 'classic', label: 'Classic', previewClass: 'border-2 border-scrapbook-pink-300' },
  { id: 'heart', label: 'Heart', previewClass: 'border-2 border-scrapbook-pink-500 bg-scrapbook-pink-50' },
  { id: 'dotted', label: 'Dotted', previewClass: 'border-2 border-dashed border-scrapbook-pink-400' },
  { id: 'floral', label: 'Floral', previewClass: 'border-2 border-double border-scrapbook-pink-400' },
  { id: 'pixel', label: 'Pixel', previewClass: 'border-2 border-scrapbook-dark shadow-[2px_2px_0px_#EE4F75]' },
  { id: 'polaroid', label: 'Polaroid', previewClass: 'border-2 border-white shadow-sm' },
];

const PASTEL_COLORS = [
  { name: 'Pure White', hex: '#FFFFFF' },
  { name: 'Warm Cream', hex: '#FFFDF9' },
  { name: 'Blush Pink', hex: '#FFE4E9' },
  { name: 'Soft Lavender', hex: '#F3E8FF' },
  { name: 'Pastel Peach', hex: '#FFE8DB' },
  { name: 'Rose Petal', hex: '#FFD0DA' },
  { name: 'Mint Dream', hex: '#E6F4EA' },
];

export const PhotostripEditor: React.FC<PhotostripEditorProps> = ({
  photos,
  onPhotosChange,
  stickers,
  onStickersChange,
  boundaryStyle,
  onBoundaryStyleChange,
  backgroundColor,
  onBackgroundColorChange,
  title = 'Cheeku Loves Chikki 💗',
  stripDate = new Date().toISOString().split('T')[0],
}) => {
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);
  const [selectedStickerId, setSelectedStickerId] = useState<string | null>(null);
  const [isStickerPickerOpen, setIsStickerPickerOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const photostripRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Photo Upload Handler
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadError(null);
    setIsUploading(true);

    try {
      const newPhotos: StripPhoto[] = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const res = await uploadPhoto(file);
        newPhotos.push({
          id: `photo-${Date.now()}-${i}`,
          storage_path: res.storagePath,
          preview_url: res.url,
          original_filename: file.name,
          order_index: photos.length + i,
          crop_x: 0,
          crop_y: 0,
          zoom: 1, // Default 1.0x fits the entire photo without automatic cropping!
          rotation: 0,
        });
      }

      onPhotosChange([...photos, ...newPhotos]);
      if (photos.length === 0 && newPhotos.length > 0) {
        setSelectedPhotoIndex(0);
      }
    } catch (err: any) {
      setUploadError(err.message || 'Failed to upload photo');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Reorder Photos
  const movePhoto = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= photos.length) return;

    const updated = [...photos];
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;

    updated.forEach((p, idx) => (p.order_index = idx));
    onPhotosChange(updated);
    setSelectedPhotoIndex(targetIndex);
  };

  // Delete Photo
  const deletePhoto = (index: number) => {
    const updated = photos.filter((_, idx) => idx !== index);
    updated.forEach((p, idx) => (p.order_index = idx));
    onPhotosChange(updated);
    if (selectedPhotoIndex === index) {
      setSelectedPhotoIndex(updated.length > 0 ? 0 : null);
    } else if (selectedPhotoIndex !== null && selectedPhotoIndex > index) {
      setSelectedPhotoIndex(selectedPhotoIndex - 1);
    }
  };

  // Transform Photo
  const updateSelectedPhoto = (partial: Partial<StripPhoto>) => {
    if (selectedPhotoIndex === null) return;
    const updated = [...photos];
    updated[selectedPhotoIndex] = { ...updated[selectedPhotoIndex], ...partial };
    onPhotosChange(updated);
  };

  // Photo Move / Pan by Clicking & Holding
  const handlePhotoPointerDown = (e: React.PointerEvent, photoIdx: number) => {
    e.stopPropagation();
    setSelectedPhotoIndex(photoIdx);
    setSelectedStickerId(null);

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const currentPhoto = photos[photoIdx];
    const initialCropX = currentPhoto.crop_x || 0;
    const initialCropY = currentPhoto.crop_y || 0;
    const target = e.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();

    const onPointerMove = (moveEvt: PointerEvent) => {
      const dx = moveEvt.clientX - startClientX;
      const dy = moveEvt.clientY - startClientY;

      // Convert pixel movement to crop percentage
      const deltaPercentX = (dx / rect.width) * 100;
      const deltaPercentY = (dy / rect.height) * 100;

      const newCropX = Math.round(Math.max(-80, Math.min(80, initialCropX + deltaPercentX)));
      const newCropY = Math.round(Math.max(-80, Math.min(80, initialCropY + deltaPercentY)));

      onPhotosChange(
        photos.map((p, idx) =>
          idx === photoIdx ? { ...p, crop_x: newCropX, crop_y: newCropY } : p
        )
      );
    };

    const onPointerUp = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  // Sticker Handlers
  const addSticker = (stickerDef: PixelStickerDef) => {
    const newSticker: StripSticker = {
      id: `stk-${Date.now()}`,
      sticker_id: stickerDef.id,
      x_percent: 50,
      y_percent: Math.min(85, 20 + stickers.length * 15),
      scale: 1.0,
      rotation: 0,
      z_index: stickers.length + 1,
    };
    onStickersChange([...stickers, newSticker]);
    setSelectedStickerId(newSticker.id);
    setSelectedPhotoIndex(null);
    setIsStickerPickerOpen(false);
  };

  const updateSelectedSticker = (partial: Partial<StripSticker>) => {
    if (!selectedStickerId) return;
    const updated = stickers.map((s) => (s.id === selectedStickerId ? { ...s, ...partial } : s));
    onStickersChange(updated);
  };

  const duplicateSticker = () => {
    if (!selectedStickerId) return;
    const current = stickers.find((s) => s.id === selectedStickerId);
    if (!current) return;

    const dup: StripSticker = {
      ...current,
      id: `stk-${Date.now()}`,
      x_percent: Math.min(90, current.x_percent + 5),
      y_percent: Math.min(90, current.y_percent + 5),
      z_index: stickers.length + 1,
    };
    onStickersChange([...stickers, dup]);
    setSelectedStickerId(dup.id);
  };

  const deleteSticker = () => {
    if (!selectedStickerId) return;
    const updated = stickers.filter((s) => s.id !== selectedStickerId);
    onStickersChange(updated);
    setSelectedStickerId(null);
  };

  // Two-Finger Pinch-to-Zoom gesture on mobile/touch screen for whichever element is selected
  usePinchGesture({
    containerRef: photostripRef,
    enabled: selectedStickerId !== null || selectedPhotoIndex !== null,
    onPinch: (multiplier: number) => {
      if (selectedStickerId) {
        const cur = stickers.find((s) => s.id === selectedStickerId);
        if (cur) {
          const currentScale = cur.scale || 1.0;
          const nextScale = parseFloat(Math.max(0.4, Math.min(3.0, currentScale * multiplier)).toFixed(2));
          updateSelectedSticker({ scale: nextScale });
        }
      } else if (selectedPhotoIndex !== null) {
        const curPhoto = photos[selectedPhotoIndex];
        if (curPhoto) {
          const currentZoom = curPhoto.zoom || 1.0;
          const nextZoom = parseFloat(Math.max(0.5, Math.min(3.0, currentZoom * multiplier)).toFixed(2));
          updateSelectedPhoto({ zoom: nextZoom });
        }
      }
    },
  });

  const selectedPhoto = selectedPhotoIndex !== null ? photos[selectedPhotoIndex] : null;
  const selectedSticker = stickers.find((s) => s.id === selectedStickerId);

  return (
    <div className="flex flex-col lg:flex-row gap-8 items-start justify-center">
      {/* LEFT: Live Photostrip Preview & Interactive Canvas */}
      <div className="w-full lg:w-auto flex flex-col items-center">
        <div className="text-xs font-semibold uppercase tracking-wider text-scrapbook-softgray mb-2 flex items-center gap-1.5">
          <span>Live Photostrip</span>
          <span className="text-[10px] bg-scrapbook-pink-100 text-scrapbook-pink-600 px-2 py-0.5 rounded-full">
            {photos.length} Photo{photos.length === 1 ? '' : 's'}
          </span>
          {stickers.length > 0 && (
            <span className="text-[10px] bg-yellow-100 text-amber-700 px-2 py-0.5 rounded-full">
              {stickers.length} Sticker{stickers.length === 1 ? '' : 's'}
            </span>
          )}
        </div>

        {/* Photostrip Container */}
        <div
          ref={photostripRef}
          className={`relative w-full max-w-[340px] sm:max-w-[360px] p-5 sm:p-6 transition-all duration-200 select-none ${
            boundaryStyle === 'heart'
              ? 'strip-frame-heart'
              : boundaryStyle === 'dotted'
              ? 'strip-frame-dotted'
              : boundaryStyle === 'floral'
              ? 'strip-frame-floral'
              : boundaryStyle === 'pixel'
              ? 'strip-frame-pixel'
              : boundaryStyle === 'polaroid'
              ? 'strip-frame-polaroid'
              : 'strip-frame-classic'
          }`}
          style={{ backgroundColor }}
        >
          {/* Vertical Stack of 3:4 Photos */}
          <div className="flex flex-col gap-4">
            {photos.length === 0 ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="aspect-3-4 w-full rounded-xl border-2 border-dashed border-scrapbook-pink-300 bg-scrapbook-pink-50/70 hover:bg-scrapbook-pink-100/60 transition-colors flex flex-col items-center justify-center p-6 text-center cursor-pointer group"
              >
                <div className="w-12 h-12 rounded-full bg-white shadow-soft flex items-center justify-center text-scrapbook-pink-500 mb-3 group-hover:scale-110 transition-transform">
                  <Upload className="w-5 h-5" />
                </div>
                <p className="font-medium text-scrapbook-dark text-sm">Upload Photos</p>
                <p className="text-xs text-scrapbook-softgray mt-1">JPEG, PNG, or WebP</p>
              </div>
            ) : (
              photos.map((photo, idx) => {
                const isSelected = selectedPhotoIndex === idx;
                const src = photo.preview_url || photo.storage_path;

                return (
                  <div
                    key={photo.id || idx}
                    onPointerDown={(e) => handlePhotoPointerDown(e, idx)}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedPhotoIndex(idx);
                      setSelectedStickerId(null);
                    }}
                    className={`relative aspect-3-4 w-full overflow-hidden rounded-lg bg-[#2E2833] select-none touch-none cursor-grab active:cursor-grabbing transition-all flex items-center justify-center ${
                      isSelected
                        ? 'ring-4 ring-scrapbook-pink-500 shadow-romantic scale-[1.01]'
                        : 'hover:opacity-95'
                    }`}
                  >
                    {src ? (
                      <>
                        {/* Ambient blurred backdrop so any aspect ratio blends gorgeously */}
                        <img
                          src={src}
                          alt=""
                          aria-hidden="true"
                          className="absolute inset-0 w-full h-full object-cover blur-md opacity-35 scale-110 pointer-events-none"
                        />
                        {/* Main uncropped photo fitted naturally */}
                        <img
                          src={src}
                          alt={`Photo ${idx + 1}`}
                          className="relative max-w-full max-h-full object-contain transition-transform pointer-events-none drop-shadow-sm select-none"
                          style={{
                            transform: `scale(${photo.zoom || 1}) translate(${photo.crop_x || 0}%, ${photo.crop_y || 0}%) rotate(${photo.rotation || 0}deg)`,
                            transformOrigin: 'center center',
                          }}
                        />
                      </>
                    ) : null}

                    {/* Badge index */}
                    <span className="absolute top-2 left-2 bg-black/60 backdrop-blur-sm text-white text-[11px] font-bold px-2 py-0.5 rounded-full pointer-events-none">
                      #{idx + 1}
                    </span>

                    {/* Hint on selected photo */}
                    {isSelected && (
                      <span className="absolute bottom-2 inset-x-2 text-center bg-black/75 backdrop-blur-sm text-white text-[10px] font-semibold py-1 px-2 rounded-full pointer-events-none shadow-sm flex items-center justify-center gap-1">
                        <Move className="w-3 h-3 text-scrapbook-pink-400" />
                        <span>Click & hold to drag / reposition</span>
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Stickers Layer (Interactive with PowerPoint-style rotate handle) */}
          {stickers.map((stk) => (
            <InteractiveSticker
              key={stk.id}
              data={{
                id: stk.id,
                stickerId: stk.sticker_id,
                xPercent: stk.x_percent,
                yPercent: stk.y_percent,
                scale: stk.scale || 1.0,
                rotation: stk.rotation || 0,
                zIndex: stk.z_index,
              }}
              isSelected={selectedStickerId === stk.id}
              onSelect={() => {
                setSelectedStickerId(stk.id);
                setSelectedPhotoIndex(null);
              }}
              onChange={(updates) => {
                onStickersChange(
                  stickers.map((s) =>
                    s.id === stk.id
                      ? {
                          ...s,
                          ...(updates.xPercent !== undefined ? { x_percent: updates.xPercent } : {}),
                          ...(updates.yPercent !== undefined ? { y_percent: updates.yPercent } : {}),
                          ...(updates.scale !== undefined ? { scale: updates.scale } : {}),
                          ...(updates.rotation !== undefined ? { rotation: updates.rotation } : {}),
                        }
                      : s
                  )
                );
              }}
              onDelete={deleteSticker}
              containerRef={photostripRef}
            />
          ))}

          {/* Bottom Caption */}
          <div className="mt-4 text-center">
            <p className="font-handwriting font-bold text-2xl sm:text-3xl text-scrapbook-dark/90">{title}</p>
            <p className="text-xs sm:text-sm text-scrapbook-softgray tracking-wider uppercase font-semibold">
              {stripDate}
            </p>
          </div>
        </div>

        {/* Quick Buttons below strip */}
        <div className="mt-3.5 flex gap-2">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            multiple
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-scrapbook-pink-200 text-scrapbook-pink-600 hover:bg-scrapbook-pink-50 text-xs font-semibold shadow-soft transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Photos</span>
          </button>
          <button
            type="button"
            onClick={() => setIsStickerPickerOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-scrapbook-pink-500 text-white hover:bg-scrapbook-pink-600 text-xs font-semibold shadow-romantic transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Add Stickers</span>
          </button>
        </div>

        {uploadError && (
          <p className="text-xs text-red-500 mt-2 bg-red-50 px-3 py-1.5 rounded-2xl border border-red-200 text-center max-w-xs">
            {uploadError}
          </p>
        )}
      </div>

      {/* RIGHT: Customization Control Panels */}
      <div className="w-full lg:w-[420px] flex flex-col gap-5">
        {/* PANEL 1: Boundary & Background Customization */}
        <div className="bg-white rounded-2xl p-5 shadow-soft border border-scrapbook-pink-100">
          <div className="flex items-center gap-2 mb-3 text-scrapbook-dark font-semibold text-sm">
            <Palette className="w-4 h-4 text-scrapbook-pink-500" />
            <span>Frame & Boundary Style</span>
          </div>

          <div className="grid grid-cols-3 gap-2 mb-4">
            {BOUNDARY_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onBoundaryStyleChange(opt.id)}
                className={`py-2 px-2.5 rounded-xl text-xs font-medium border flex flex-col items-center gap-1.5 transition-all ${
                  boundaryStyle === opt.id
                    ? 'border-scrapbook-pink-500 bg-scrapbook-pink-50 text-scrapbook-pink-600 font-bold shadow-sm'
                    : 'border-gray-200 hover:border-scrapbook-pink-300 text-scrapbook-dark'
                }`}
              >
                <div className={`w-6 h-6 rounded ${opt.previewClass}`} />
                <span>{opt.label}</span>
              </button>
            ))}
          </div>

          <p className="text-xs font-semibold text-scrapbook-softgray mb-2">Strip Background Colour</p>
          <div className="flex flex-wrap gap-2 items-center">
            {PASTEL_COLORS.map((c) => (
              <button
                key={c.hex}
                type="button"
                onClick={() => onBackgroundColorChange(c.hex)}
                title={c.name}
                className={`w-7 h-7 rounded-full border border-gray-300 shadow-sm transition-transform ${
                  backgroundColor.toLowerCase() === c.hex.toLowerCase()
                    ? 'scale-110 ring-2 ring-scrapbook-pink-500 ring-offset-2'
                    : 'hover:scale-105'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
            <label className="relative cursor-pointer w-7 h-7 rounded-full border border-gray-300 flex items-center justify-center text-xs overflow-hidden">
              <input
                type="color"
                value={backgroundColor}
                onChange={(e) => onBackgroundColorChange(e.target.value)}
                className="opacity-0 absolute inset-0 cursor-pointer w-full h-full"
              />
              <span className="text-[10px]">🎨</span>
            </label>
          </div>
        </div>

        {/* PANEL 2: Selected Photo Adjustments (Crop, Zoom, Pan, Fit/Fill) */}
        {selectedPhoto ? (
          <div className="bg-white rounded-2xl p-5 shadow-soft border-2 border-scrapbook-pink-200">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-scrapbook-dark font-semibold text-sm">
                <Sliders className="w-4 h-4 text-scrapbook-pink-500" />
                <span>Photo #{selectedPhotoIndex! + 1} Positioning & Fit</span>
              </div>
              <button
                type="button"
                onClick={() => deletePhoto(selectedPhotoIndex!)}
                className="text-red-500 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50 transition-colors"
                title="Remove photo"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Fit Mode Buttons */}
            <div className="flex gap-2 mb-3.5">
              <button
                type="button"
                onClick={() => updateSelectedPhoto({ zoom: 1.0, crop_x: 0, crop_y: 0 })}
                className="flex-1 py-1.5 px-3 rounded-xl bg-scrapbook-pink-50 hover:bg-scrapbook-pink-100 border border-scrapbook-pink-200 text-scrapbook-pink-600 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Fit Entire Photo (1.0x)</span>
              </button>
              <button
                type="button"
                onClick={() => updateSelectedPhoto({ zoom: 1.35 })}
                className="flex-1 py-1.5 px-3 rounded-xl bg-white hover:bg-gray-50 border border-gray-200 text-scrapbook-dark text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Fill Frame (1.35x)</span>
              </button>
            </div>

            {/* Zoom Slider */}
            <div className="mb-3.5">
              <div className="flex justify-between text-xs text-scrapbook-dark mb-1">
                <span className="flex items-center gap-1 font-semibold">
                  <ZoomIn className="w-3.5 h-3.5 text-scrapbook-pink-500" /> Zoom Level
                </span>
                <span className="text-scrapbook-pink-600 font-bold">{(selectedPhoto.zoom || 1).toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="3.0"
                step="0.05"
                value={selectedPhoto.zoom || 1}
                onChange={(e) => updateSelectedPhoto({ zoom: parseFloat(e.target.value) })}
                className="w-full accent-scrapbook-pink-500 h-2 bg-gray-200 rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-scrapbook-softgray mt-0.5">
                <span>0.5x (Fit out)</span>
                <span>1.0x (Standard)</span>
                <span>3.0x (Close-up)</span>
              </div>
            </div>

            {/* Quick guidance instead of Pan X / Pan Y sliders */}
            <div className="bg-scrapbook-pink-50/70 border border-scrapbook-pink-200 rounded-xl p-3 mb-3.5 flex items-center gap-2">
              <Move className="w-4 h-4 text-scrapbook-pink-500 shrink-0" />
              <p className="text-[11px] text-scrapbook-dark leading-tight">
                <span className="font-semibold text-scrapbook-pink-600">Free Drag to Move:</span> Click & hold directly on this photo on the strip to pan it in any direction.
              </p>
            </div>

            {/* Reorder and Rotation */}
            <div className="flex items-center justify-between pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() =>
                  updateSelectedPhoto({
                    rotation: (((selectedPhoto.rotation || 0) + 90) % 360),
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-scrapbook-pink-50 hover:bg-scrapbook-pink-100 text-scrapbook-pink-600 text-xs font-semibold transition-colors"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Rotate 90° ({selectedPhoto.rotation || 0}°)</span>
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={selectedPhotoIndex === 0}
                  onClick={() => movePhoto(selectedPhotoIndex!, 'up')}
                  className="p-1.5 rounded-lg bg-white border border-scrapbook-pink-200 text-scrapbook-dark hover:bg-scrapbook-pink-100 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                  title="Move photo up"
                >
                  <MoveUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={selectedPhotoIndex === photos.length - 1}
                  onClick={() => movePhoto(selectedPhotoIndex!, 'down')}
                  className="p-1.5 rounded-lg bg-white border border-scrapbook-pink-200 text-scrapbook-dark hover:bg-scrapbook-pink-100 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                  title="Move photo down"
                >
                  <MoveDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          photos.length > 0 && (
            <div className="bg-scrapbook-cream/80 border border-dashed border-scrapbook-pink-200 rounded-2xl p-4 text-center text-xs text-scrapbook-softgray">
              Click on any photo in the photostrip to adjust zoom level, Pan X, and Pan Y.
            </div>
          )
        )}

        {/* PANEL 3: Sticker Controls */}
        {stickers.length > 0 && (
          <div className="bg-white rounded-2xl p-5 shadow-soft border-2 border-scrapbook-pink-300">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-scrapbook-dark font-semibold text-sm">
                <Sparkles className="w-4 h-4 text-scrapbook-pink-500" />
                <span>Sticker Controls</span>
              </div>
              {selectedSticker && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={duplicateSticker}
                    className="p-1.5 rounded-lg text-scrapbook-softgray hover:text-scrapbook-pink-600 hover:bg-scrapbook-pink-50 transition-colors"
                    title="Duplicate sticker"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={deleteSticker}
                    className="p-1.5 rounded-lg text-red-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                    title="Delete sticker"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Sticker Chip Selector */}
            <div className="mb-3.5">
              <span className="text-xs text-scrapbook-softgray font-medium block mb-1.5">
                Stickers on photostrip (click to edit):
              </span>
              <div className="flex flex-wrap gap-1.5">
                {stickers.map((stk, idx) => {
                  const sDef = getStickerById(stk.sticker_id);
                  const isCurSelected = selectedStickerId === stk.id;
                  return (
                    <button
                      key={stk.id}
                      type="button"
                      onClick={() => {
                        setSelectedStickerId(stk.id);
                        setSelectedPhotoIndex(null);
                      }}
                      className={`px-2.5 py-1 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-all ${
                        isCurSelected
                          ? 'bg-scrapbook-pink-500 text-white border-scrapbook-pink-500 shadow-sm'
                          : 'bg-scrapbook-pink-50 text-scrapbook-dark border-scrapbook-pink-200 hover:bg-scrapbook-pink-100'
                      }`}
                    >
                      <span>#{idx + 1} {sDef?.name || 'Sticker'}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedSticker ? (
              <div className="flex flex-col gap-3 pt-3 border-t border-gray-100">
                <p className="text-[11px] text-scrapbook-pink-600 font-medium bg-scrapbook-pink-50 p-2.5 rounded-xl leading-relaxed">
                  🔄 <span className="font-bold">Rotate & Pinch:</span> Click & hold the circular knob 🔄 above the sticker to rotate. On phone, pinch with two fingers to zoom/resize smoothly! Or use the slider below.
                </p>

                {/* Sticker Scale */}
                <div>
                  <div className="flex justify-between text-xs text-scrapbook-dark mb-1">
                    <span className="font-semibold">Sticker Size</span>
                    <span className="text-scrapbook-pink-600 font-bold">{(selectedSticker.scale || 1).toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="2.5"
                    step="0.1"
                    value={selectedSticker.scale || 1}
                    onChange={(e) => updateSelectedSticker({ scale: parseFloat(e.target.value) })}
                    className="w-full accent-scrapbook-pink-500 h-2 bg-gray-200 rounded-lg cursor-pointer"
                  />
                </div>

                {/* Layer order */}
                <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                  <span className="text-xs text-scrapbook-dark flex items-center gap-1 font-semibold">
                    <Layers className="w-3.5 h-3.5 text-scrapbook-pink-500" /> Layer Depth
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedSticker({
                          z_index: Math.max(1, (selectedSticker.z_index || 1) - 1),
                        })
                      }
                      className="px-3 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs text-scrapbook-dark font-medium"
                    >
                      Send Back
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedSticker({
                          z_index: (selectedSticker.z_index || 1) + 1,
                        })
                      }
                      className="px-3 py-1 rounded-lg bg-scrapbook-pink-100 hover:bg-scrapbook-pink-200 text-xs text-scrapbook-pink-600 font-bold"
                    >
                      Bring Forward
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-scrapbook-softgray italic pt-2">
                Click a sticker on the strip or select one above to adjust size and rotation.
              </p>
            )}
          </div>
        )}
      </div>

      {/* MODAL: Sticker Picker */}
      {isStickerPickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-scrapbook-pink-100 flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-scrapbook-pink-500" />
                <h3 className="font-bold text-scrapbook-dark text-lg">Pick a Pixel Sticker</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsStickerPickerOpen(false)}
                className="p-1.5 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Sticker Grid */}
            <div className="overflow-y-auto py-4 grid grid-cols-3 sm:grid-cols-4 gap-3">
              {PIXEL_STICKERS.map((stk) => (
                <button
                  key={stk.id}
                  type="button"
                  onClick={() => addSticker(stk)}
                  className="p-3 rounded-2xl bg-scrapbook-pink-50/50 hover:bg-scrapbook-pink-100/70 border border-scrapbook-pink-100 hover:border-scrapbook-pink-300 flex flex-col items-center justify-center gap-2 transition-all hover:scale-105 group"
                >
                  <div
                    className="w-12 h-12 flex items-center justify-center group-hover:scale-110 transition-transform"
                    dangerouslySetInnerHTML={{ __html: stk.svgString }}
                  />
                  <span className="text-[11px] font-medium text-scrapbook-dark text-center line-clamp-1">
                    {stk.name}
                  </span>
                </button>
              ))}
            </div>

            <div className="pt-3 border-t border-gray-100 text-right">
              <button
                type="button"
                onClick={() => setIsStickerPickerOpen(false)}
                className="px-5 py-2 rounded-full bg-scrapbook-pink-500 hover:bg-scrapbook-pink-600 text-white text-xs font-semibold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
