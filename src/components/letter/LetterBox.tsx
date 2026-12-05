import React from 'react';
import { LetterStyling } from '@/types/database';
import { getStickerById } from '@/components/stickers/pixelStickers';

interface LetterBoxProps {
  content: string;
  styling: LetterStyling;
  creatorName?: string;
  memoryDate?: string;
  className?: string;
}

/**
 * Read-only love letter card rendering the chosen paper texture, decorative border,
 * handwriting/cute/pixel font style, author sign-off, and placed pixel stickers.
 */
export const LetterBox: React.FC<LetterBoxProps> = ({
  content,
  styling,
  creatorName,
  memoryDate,
  className = '',
}) => {
  const getPaperClass = () => {
    switch (styling.paperStyle) {
      case 'lined':
        return 'paper-lined';
      case 'grid':
        return 'paper-grid';
      case 'parchment':
        return 'paper-parchment';
      case 'pastel-pink':
        return 'paper-pastel-pink';
      case 'blush':
        return 'paper-blush';
      case 'cream':
      default:
        return 'paper-cream';
    }
  };

  const getBorderClass = () => {
    switch (styling.borderStyle) {
      case 'stamp':
        return 'border-stamp';
      case 'notebook':
        return 'border-notebook';
      case 'lace':
        return 'border-lace';
      case 'scalloped':
        return 'border-scalloped';
      case 'polaroid':
        return 'border-polaroid';
      case 'dotted':
        return 'border-4 border-dashed border-scrapbook-pink-300 rounded-3xl';
      case 'solid-pink':
      default:
        return 'border-solid-pink';
    }
  };

  const getFontFamilyClass = () => {
    switch (styling.fontStyle) {
      case 'handwriting':
        return 'font-handwriting text-2xl sm:text-3xl leading-relaxed sm:leading-loose';
      case 'pixel':
        return 'font-pixel text-xs sm:text-sm leading-loose';
      case 'cute':
      default:
        return 'font-cute text-base sm:text-lg leading-relaxed';
    }
  };

  return (
    <div
      className={`relative w-full p-6 sm:p-10 shadow-soft transition-all overflow-hidden ${getBorderClass()} ${getPaperClass()} ${className}`}
      style={{
        backgroundColor: styling.backgroundColor || '#FFFDF9',
        color: styling.textColor || '#3D3238',
      }}
    >
      {/* Decorative Stamp or Header Ribbon */}
      <div className="flex items-center justify-between border-b border-black/5 pb-3 mb-6">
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

      {/* Main Letter Body */}
      <div className={`whitespace-pre-wrap ${getFontFamilyClass()}`}>
        {content || 'Write your heart out here...'}
      </div>

      {/* Letter Sign-off */}
      <div className="mt-8 text-right font-handwriting text-2xl text-scrapbook-pink-600">
        With all my love,
        <br />
        <span className="font-bold">{creatorName || 'Forever Yours'} 💗</span>
      </div>

      {/* Embedded Pixel Stickers on Letter */}
      {styling.stickers &&
        styling.stickers.map((stk) => {
          const stickerDef = getStickerById(stk.stickerId);
          if (!stickerDef) return null;

          return (
            <div
              key={stk.id}
              className="absolute pointer-events-none select-none"
              style={{
                left: `${stk.xPercent}%`,
                top: `${stk.yPercent}%`,
                transform: `translate(-50%, -50%) rotate(${stk.rotation || 0}deg) scale(${stk.scale || 1})`,
                transformOrigin: 'center center',
              }}
              dangerouslySetInnerHTML={{ __html: stickerDef.svgString }}
            />
          );
        })}
    </div>
  );
};
