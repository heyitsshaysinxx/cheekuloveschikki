import React, { useState, useRef } from 'react';
import {
  Palette,
  Type,
  Sparkles,
  X,
  Copy,
  Trash2,
  Plus,
} from 'lucide-react';
import { LetterStyling, BorderStyle, PaperStyle, FontStyle, LetterSticker } from '@/types/database';
import { PIXEL_STICKERS, PixelStickerDef, getStickerById } from '@/components/stickers/pixelStickers';
import { InteractiveSticker } from '@/components/stickers/InteractiveSticker';
import { usePinchGesture } from '@/hooks/usePinchGesture';
import { LetterBox } from './LetterBox';

interface LetterEditorProps {
  content: string;
  onContentChange: (content: string) => void;
  styling: LetterStyling;
  onStylingChange: (styling: LetterStyling) => void;
  creatorName?: string;
  memoryDate?: string;
}

const PAPER_OPTIONS: { id: PaperStyle; label: string }[] = [
  { id: 'lined', label: 'Lined Notebook' },
  { id: 'grid', label: 'Grid Paper' },
  { id: 'parchment', label: 'Vintage Parchment' },
  { id: 'blush', label: 'Blush Pink' },
  { id: 'cream', label: 'Warm Cream' },
];

const BORDER_OPTIONS: { id: BorderStyle; label: string }[] = [
  { id: 'stamp', label: 'Stamp Edge' },
  { id: 'notebook', label: 'Spiral Notebook' },
  { id: 'lace', label: 'Lace Border' },
  { id: 'scalloped', label: 'Scalloped' },
  { id: 'solid-pink', label: 'Pink Border' },
  { id: 'dotted', label: 'Dotted' },
];

const FONT_OPTIONS: { id: FontStyle; label: string }[] = [
  { id: 'handwriting', label: 'Handwritten Script' },
  { id: 'cute', label: 'Cute & Clean' },
  { id: 'pixel', label: 'Retro Pixel' },
];

const TEXT_COLORS = [
  { name: 'Dark Mocha', hex: '#3D3238' },
  { name: 'Romantic Berry', hex: '#8C2444' },
  { name: 'Deep Rose', hex: '#C7254E' },
  { name: 'Navy Plum', hex: '#2C344E' },
];

export const LetterEditor: React.FC<LetterEditorProps> = ({
  content,
  onContentChange,
  styling,
  onStylingChange,
  creatorName,
  memoryDate,
}) => {
  const [activeTab, setActiveTab] = useState<'write' | 'customize' | 'preview'>('write');
  const [isStickerPickerOpen, setIsStickerPickerOpen] = useState(false);
  const [selectedStickerId, setSelectedStickerId] = useState<string | null>(null);

  const letterCanvasRef = useRef<HTMLDivElement>(null);

  const addLetterSticker = (def: PixelStickerDef) => {
    const newStk: LetterSticker = {
      id: `ls-${Date.now()}`,
      stickerId: def.id,
      xPercent: 50,
      yPercent: Math.min(85, 20 + styling.stickers.length * 15),
      scale: 1.0,
      rotation: 0,
    };
    onStylingChange({
      ...styling,
      stickers: [...styling.stickers, newStk],
    });
    setSelectedStickerId(newStk.id);
    setIsStickerPickerOpen(false);
  };

  const removeSticker = (id: string) => {
    onStylingChange({
      ...styling,
      stickers: styling.stickers.filter((s) => s.id !== id),
    });
    if (selectedStickerId === id) setSelectedStickerId(null);
  };

  const duplicateSticker = (id: string) => {
    const target = styling.stickers.find((s) => s.id === id);
    if (!target) return;
    const duplicated: LetterSticker = {
      ...target,
      id: `ls-${Date.now()}`,
      xPercent: Math.min(92, target.xPercent + 5),
      yPercent: Math.min(92, target.yPercent + 5),
    };
    onStylingChange({
      ...styling,
      stickers: [...styling.stickers, duplicated],
    });
    setSelectedStickerId(duplicated.id);
  };

  const updateSelectedSticker = (updates: Partial<LetterSticker>) => {
    if (!selectedStickerId) return;
    onStylingChange({
      ...styling,
      stickers: styling.stickers.map((s) =>
        s.id === selectedStickerId ? { ...s, ...updates } : s
      ),
    });
  };

  // Two-Finger Pinch-to-Zoom gesture on mobile/touch screen for selected sticker
  usePinchGesture({
    containerRef: letterCanvasRef,
    enabled: selectedStickerId !== null,
    onPinch: (multiplier: number) => {
      if (!selectedStickerId) return;
      const cur = styling.stickers.find((s) => s.id === selectedStickerId);
      if (cur) {
        const currentScale = cur.scale || 1.0;
        const nextScale = parseFloat(Math.max(0.4, Math.min(3.0, currentScale * multiplier)).toFixed(2));
        updateSelectedSticker({ scale: nextScale });
      }
    },
  });

  const selectedSticker = styling.stickers.find((s) => s.id === selectedStickerId);

  const getPaperClass = () => {
    switch (styling.paperStyle) {
      case 'lined': return 'paper-lined';
      case 'grid': return 'paper-grid';
      case 'parchment': return 'paper-parchment';
      case 'pastel-pink': return 'paper-pastel-pink';
      case 'blush': return 'paper-blush';
      case 'cream':
      default: return 'paper-cream';
    }
  };

  const getBorderClass = () => {
    switch (styling.borderStyle) {
      case 'stamp': return 'border-stamp';
      case 'notebook': return 'border-notebook';
      case 'lace': return 'border-lace';
      case 'scalloped': return 'border-scalloped';
      case 'polaroid': return 'border-polaroid';
      case 'dotted': return 'border-4 border-dashed border-scrapbook-pink-300 rounded-3xl';
      case 'solid-pink':
      default: return 'border-solid-pink';
    }
  };

  const getFontFamilyClass = () => {
    switch (styling.fontStyle) {
      case 'handwriting': return 'font-handwriting text-2xl sm:text-3xl leading-relaxed sm:leading-loose';
      case 'pixel': return 'font-pixel text-xs sm:text-sm leading-loose';
      case 'cute':
      default: return 'font-cute text-base sm:text-lg leading-relaxed';
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 shadow-soft border border-scrapbook-pink-100 flex flex-col gap-5">
      {/* Tab Switcher & Quick Add Sticker Button */}
      <div className="flex items-center justify-between border-b border-gray-100 pb-3 flex-wrap gap-2">
        <div className="flex gap-1.5 p-1 bg-scrapbook-pink-50 rounded-2xl">
          <button
            type="button"
            onClick={() => setActiveTab('write')}
            className={`px-4 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'write'
                ? 'bg-white text-scrapbook-pink-600 shadow-sm'
                : 'text-scrapbook-softgray hover:text-scrapbook-dark'
            }`}
          >
            ✏️ Write Letter
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('customize')}
            className={`px-4 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'customize'
                ? 'bg-white text-scrapbook-pink-600 shadow-sm'
                : 'text-scrapbook-softgray hover:text-scrapbook-dark'
            }`}
          >
            🎨 Letter Styling & Stickers
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            className={`px-4 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'preview'
                ? 'bg-white text-scrapbook-pink-600 shadow-sm'
                : 'text-scrapbook-softgray hover:text-scrapbook-dark'
            }`}
          >
            👀 Letter Preview
          </button>
        </div>

        <button
          type="button"
          onClick={() => setIsStickerPickerOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-scrapbook-pink-500 hover:bg-scrapbook-pink-600 text-white text-xs font-semibold shadow-romantic transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Add Sticker to Letter</span>
        </button>
      </div>

      {/* TAB 1: WRITE */}
      {activeTab === 'write' && (
        <div className="flex flex-col gap-2">
          <label className="text-xs font-bold text-scrapbook-dark uppercase tracking-wider">
            Your Romantic Memory Letter
          </label>
          <textarea
            value={content}
            onChange={(e) => onContentChange(e.target.value)}
            rows={10}
            placeholder="My dearest love,&#10;&#10;Write down every detail of this special day together, the way we laughed, the sweet moments we shared, and everything you want us to remember forever... 💗"
            className="w-full p-4 rounded-2xl border border-scrapbook-pink-200 focus:outline-none focus:ring-2 focus:ring-scrapbook-pink-400 font-cute text-sm sm:text-base leading-relaxed bg-[#FFFDF9] placeholder:text-gray-400 resize-y"
          />
          <p className="text-[11px] text-scrapbook-softgray text-right">
            {content.length} characters • Once saved, the original letter becomes permanent 🔒
          </p>
        </div>
      )}

      {/* TAB 2: CUSTOMIZE STYLING & INTERACTIVE STICKERS */}
      {activeTab === 'customize' && (
        <div className="flex flex-col gap-6">
          {/* Top Options Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-4 rounded-2xl bg-scrapbook-cream/40 border border-scrapbook-pink-100">
            {/* Paper Texture */}
            <div>
              <label className="text-xs font-bold text-scrapbook-dark mb-2 block flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-scrapbook-pink-500" />
                <span>Paper Texture & Pattern</span>
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {PAPER_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onStylingChange({ ...styling, paperStyle: opt.id })}
                    className={`p-2 rounded-xl text-xs font-medium border text-left transition-all ${
                      styling.paperStyle === opt.id
                        ? 'border-scrapbook-pink-500 bg-scrapbook-pink-50 text-scrapbook-pink-600 font-bold'
                        : 'border-gray-200 hover:border-scrapbook-pink-200 text-scrapbook-dark bg-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Border Style */}
            <div>
              <label className="text-xs font-bold text-scrapbook-dark mb-2 block">Border Edge Style</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {BORDER_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onStylingChange({ ...styling, borderStyle: opt.id })}
                    className={`p-2 rounded-xl text-xs font-medium border text-left transition-all ${
                      styling.borderStyle === opt.id
                        ? 'border-scrapbook-pink-500 bg-scrapbook-pink-50 text-scrapbook-pink-600 font-bold'
                        : 'border-gray-200 hover:border-scrapbook-pink-200 text-scrapbook-dark bg-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Typography */}
            <div>
              <label className="text-xs font-bold text-scrapbook-dark mb-2 block flex items-center gap-1.5">
                <Type className="w-4 h-4 text-scrapbook-pink-500" />
                <span>Typography</span>
              </label>
              <div className="flex gap-2">
                {FONT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onStylingChange({ ...styling, fontStyle: opt.id })}
                    className={`flex-1 p-2 rounded-xl text-xs font-medium border text-center transition-all ${
                      styling.fontStyle === opt.id
                        ? 'border-scrapbook-pink-500 bg-scrapbook-pink-50 text-scrapbook-pink-600 font-bold'
                        : 'border-gray-200 hover:border-scrapbook-pink-200 text-scrapbook-dark bg-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Text Ink Color */}
            <div>
              <label className="text-xs font-bold text-scrapbook-dark mb-2 block">Text Ink Color</label>
              <div className="flex flex-wrap gap-2.5 items-center">
                {TEXT_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => onStylingChange({ ...styling, textColor: c.hex })}
                    title={c.name}
                    className={`w-7 h-7 rounded-full border border-gray-300 shadow-sm transition-transform ${
                      styling.textColor === c.hex
                        ? 'scale-110 ring-2 ring-scrapbook-pink-500 ring-offset-2'
                        : 'hover:scale-105'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Sticker Controls Bar */}
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-scrapbook-pink-200 flex flex-col gap-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-scrapbook-pink-500" />
                <span className="font-semibold text-xs text-scrapbook-dark">
                  Letter Stickers ({styling.stickers.length})
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsStickerPickerOpen(true)}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-scrapbook-pink-50 hover:bg-scrapbook-pink-100 text-scrapbook-pink-600 text-xs font-semibold transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Stamp Sticker</span>
                </button>
                {selectedSticker && (
                  <>
                    <button
                      type="button"
                      onClick={() => duplicateSticker(selectedSticker.id)}
                      className="p-1 rounded-lg text-scrapbook-softgray hover:text-scrapbook-pink-600 hover:bg-scrapbook-pink-50 transition-colors"
                      title="Duplicate sticker"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSticker(selectedSticker.id)}
                      className="p-1 rounded-lg text-red-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                      title="Remove sticker"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Sticker Chips */}
            {styling.stickers.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {styling.stickers.map((stk, idx) => {
                  const sDef = getStickerById(stk.stickerId);
                  const isCur = selectedStickerId === stk.id;
                  return (
                    <button
                      key={stk.id}
                      type="button"
                      onClick={() => setSelectedStickerId(stk.id)}
                      className={`px-2.5 py-1 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-all ${
                        isCur
                          ? 'bg-scrapbook-pink-500 text-white border-scrapbook-pink-500 shadow-sm'
                          : 'bg-scrapbook-pink-50 text-scrapbook-dark border-scrapbook-pink-200 hover:bg-scrapbook-pink-100'
                      }`}
                    >
                      <span>#{idx + 1} {sDef?.name || 'Sticker'}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Selected Sticker Size Slider */}
            {selectedSticker && (
              <div className="pt-2 border-t border-gray-100 flex flex-col gap-1.5">
                <div className="flex justify-between text-xs text-scrapbook-dark">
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
            )}

            <p className="text-[11px] text-scrapbook-pink-600 bg-scrapbook-pink-50/70 p-2 rounded-xl">
              💡 <span className="font-semibold">Interactive Positioning & Rotation:</span> Click & drag any sticker on the letter below to move it. Click & hold the top knob 🔄 to rotate freely!
            </p>
          </div>

          {/* Interactive Letter Canvas with Drag & PowerPoint Rotate Stickers */}
          <div className="flex flex-col items-center">
            <span className="text-xs font-bold text-scrapbook-softgray uppercase tracking-wider mb-2">
              Interactive Letter Surface
            </span>
            <div
              ref={letterCanvasRef}
              onClick={() => setSelectedStickerId(null)}
              className={`relative w-full max-w-2xl min-h-[380px] p-6 sm:p-10 shadow-soft transition-all overflow-hidden ${getBorderClass()} ${getPaperClass()}`}
              style={{
                backgroundColor: styling.backgroundColor || '#FFFDF9',
                color: styling.textColor || '#3D3238',
              }}
            >
              {/* Decorative Header */}
              <div className="flex items-center justify-between border-b border-black/5 pb-3 mb-6 select-none pointer-events-none">
                <div className="flex items-center gap-2">
                  <span className="text-xl">💌</span>
                  <span className="text-xs font-semibold uppercase tracking-wider text-scrapbook-softgray">
                    A letter from {creatorName || 'My Love'}
                  </span>
                </div>
                {memoryDate && (
                  <span className="text-xs text-scrapbook-softgray font-medium tracking-wider">
                    {memoryDate}
                  </span>
                )}
              </div>

              {/* Letter Text Content */}
              <div className={`whitespace-pre-wrap select-none pointer-events-none ${getFontFamilyClass()}`}>
                {content || 'Write your heart out in the "Write Letter" tab, and your letter will appear here... 💗'}
              </div>

              {/* Letter Sign-off */}
              <div className="mt-8 text-right font-handwriting text-2xl text-scrapbook-pink-600 select-none pointer-events-none">
                With all my love,
                <br />
                <span className="font-bold">{creatorName || 'Forever Yours'} 💗</span>
              </div>

              {/* Interactive Stickers on Letter */}
              {styling.stickers.map((stk) => (
                <InteractiveSticker
                  key={stk.id}
                  data={{
                    id: stk.id,
                    stickerId: stk.stickerId,
                    xPercent: stk.xPercent,
                    yPercent: stk.yPercent,
                    scale: stk.scale || 1.0,
                    rotation: stk.rotation || 0,
                  }}
                  isSelected={selectedStickerId === stk.id}
                  onSelect={() => setSelectedStickerId(stk.id)}
                  onChange={(updates) => {
                    onStylingChange({
                      ...styling,
                      stickers: styling.stickers.map((s) =>
                        s.id === stk.id
                          ? {
                              ...s,
                              ...(updates.xPercent !== undefined ? { xPercent: updates.xPercent } : {}),
                              ...(updates.yPercent !== undefined ? { yPercent: updates.yPercent } : {}),
                              ...(updates.scale !== undefined ? { scale: updates.scale } : {}),
                              ...(updates.rotation !== undefined ? { rotation: updates.rotation } : {}),
                            }
                          : s
                      ),
                    });
                  }}
                  onDelete={() => removeSticker(stk.id)}
                  containerRef={letterCanvasRef}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: LIVE PREVIEW */}
      {activeTab === 'preview' && (
        <div className="p-2">
          <LetterBox
            content={content}
            styling={styling}
            creatorName={creatorName}
            memoryDate={memoryDate}
          />
        </div>
      )}

      {/* MODAL: Sticker Picker */}
      {isStickerPickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-scrapbook-pink-100 flex flex-col max-h-[80vh]">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="font-bold text-scrapbook-dark text-lg flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-scrapbook-pink-500" />
                <span>Stamp a Sticker on the Letter</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsStickerPickerOpen(false)}
                className="p-1.5 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto py-4 grid grid-cols-3 sm:grid-cols-4 gap-3">
              {PIXEL_STICKERS.map((stk) => (
                <button
                  key={stk.id}
                  type="button"
                  onClick={() => addLetterSticker(stk)}
                  className="p-3 rounded-2xl bg-scrapbook-pink-50/50 hover:bg-scrapbook-pink-100/70 border border-scrapbook-pink-100 hover:border-scrapbook-pink-300 flex flex-col items-center justify-center gap-2 transition-all hover:scale-105 group"
                >
                  <div
                    className="w-10 h-10 flex items-center justify-center group-hover:scale-110 transition-transform"
                    dangerouslySetInnerHTML={{ __html: stk.svgString }}
                  />
                  <span className="text-[11px] font-medium text-scrapbook-dark text-center line-clamp-1">
                    {stk.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
