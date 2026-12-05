import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar as CalendarIcon,
  Camera,
  FileText,
  Eye,
  Save,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Navbar } from '@/components/layout/Navbar';
import { LetterEditor } from '@/components/letter/LetterEditor';
import { LetterBox } from '@/components/letter/LetterBox';
import { PhotostripEditor } from '@/components/photostrip/PhotostripEditor';
import { PhotostripViewer } from '@/components/photostrip/PhotostripViewer';
import { useAuth } from '@/features/auth/AuthContext';
import { createMemory, checkMemoryDateExists } from '@/services/memoryService';
import { getFixedDisplayName } from '@/lib/coupleIdentity';
import { StripPhoto, StripSticker, BoundaryStyle, LetterStyling } from '@/types/database';

export const CreateMemoryPage: React.FC = () => {
  const { user, profile } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // Form states
  const initialDate = searchParams.get('date') || new Date().toISOString().split('T')[0];
  const [memoryDate, setMemoryDate] = useState<string>(initialDate);
  const [title, setTitle] = useState<string>('');
  const [letterContent, setLetterContent] = useState<string>('');

  // Letter styling state
  const [letterStyling, setLetterStyling] = useState<LetterStyling>({
    backgroundColor: '#FFFDF9',
    textColor: '#3D3238',
    borderStyle: 'stamp',
    paperStyle: 'lined',
    fontStyle: 'handwriting',
    stickers: [
      { id: 'ls-init-1', stickerId: 'pixel-heart-pink', xPercent: 90, yPercent: 10, scale: 1.1, rotation: 12 },
    ],
  });

  // Photostrip states
  const [photos, setPhotos] = useState<StripPhoto[]>([]);
  const [stickers, setStickers] = useState<StripSticker[]>([]);
  const [boundaryStyle, setBoundaryStyle] = useState<BoundaryStyle>('classic');
  const [stripBgColor, setStripBgColor] = useState<string>('#FFFFFF');

  // UI state
  const [step, setStep] = useState<'details' | 'letter' | 'photostrip' | 'review'>('details');
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Author identity is derived strictly from the signed-in Gmail account
  const authorDisplayName = getFixedDisplayName(user?.email || profile?.email, profile?.display_name, profile?.id);

  const handleSaveMemory = async () => {
    if (!title.trim()) {
      setErrorMessage('Please give this memory a romantic title! 💗');
      setStep('details');
      return;
    }
    if (!letterContent.trim()) {
      setErrorMessage('Please write your memory letter before saving.');
      setStep('letter');
      return;
    }

    setSaving(true);
    setErrorMessage(null);

    try {
      // 1. Enforce one memory per calendar date
      const exists = await checkMemoryDateExists(memoryDate);
      if (exists) {
        throw new Error(
          `A memory already exists for ${memoryDate}. You can only create one memory per calendar date!`
        );
      }

      // 2. Create memory & optional photostrip attributed to the signed-in partner
      const savedMemory = await createMemory(
        {
          memory_date: memoryDate,
          title: title.trim(),
          creator_id: profile?.id || '',
          original_letter: letterContent.trim(),
          letter_styling: letterStyling,
        },
        photos.length > 0
          ? {
              photos,
              stickers,
              boundary_style: boundaryStyle,
              background_color: stripBgColor,
            }
          : undefined
      );

      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#EE4F75', '#FF94B8', '#FFD166', '#FF8DA1'],
      });

      navigate(`/memories/${savedMemory.id}`);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to save memory.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFDF9] flex flex-col pb-24">
      <Navbar />

      <main className="max-w-4xl w-full mx-auto px-4 sm:px-6 pt-6 sm:pt-8 flex flex-col gap-6">
        {/* Back navigation & Header */}
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-scrapbook-softgray hover:text-scrapbook-pink-600 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Memories</span>
          </Link>

          <span className="text-xs font-semibold text-scrapbook-pink-500 bg-scrapbook-pink-50 px-3 py-1 rounded-full">
            New Memory Creation
          </span>
        </div>

        {/* Step Navigation Tabs */}
        <div className="grid grid-cols-4 gap-2 p-1.5 bg-scrapbook-pink-50/80 rounded-2xl border border-scrapbook-pink-100">
          <button
            type="button"
            onClick={() => setStep('details')}
            className={`py-2 px-1 text-center rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
              step === 'details'
                ? 'bg-white text-scrapbook-pink-600 shadow-sm'
                : 'text-scrapbook-softgray hover:text-scrapbook-dark'
            }`}
          >
            <CalendarIcon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">1. Details</span>
          </button>

          <button
            type="button"
            onClick={() => setStep('letter')}
            className={`py-2 px-1 text-center rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
              step === 'letter'
                ? 'bg-white text-scrapbook-pink-600 shadow-sm'
                : 'text-scrapbook-softgray hover:text-scrapbook-dark'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">2. Letter</span>
          </button>

          <button
            type="button"
            onClick={() => setStep('photostrip')}
            className={`py-2 px-1 text-center rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
              step === 'photostrip'
                ? 'bg-white text-scrapbook-pink-600 shadow-sm'
                : 'text-scrapbook-softgray hover:text-scrapbook-dark'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">3. Photostrip</span>
          </button>

          <button
            type="button"
            onClick={() => setStep('review')}
            className={`py-2 px-1 text-center rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
              step === 'review'
                ? 'bg-white text-scrapbook-pink-600 shadow-sm'
                : 'text-scrapbook-softgray hover:text-scrapbook-dark'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">4. Review</span>
          </button>
        </div>

        {/* Error message banner */}
        {errorMessage && (
          <div className="bg-red-50 border border-red-200 text-red-600 text-xs rounded-2xl p-4 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* STEP 1: DETAILS */}
        {step === 'details' && (
          <div className="bg-white rounded-squircle p-6 sm:p-8 shadow-soft border border-scrapbook-pink-100 flex flex-col gap-5">
            <div className="border-b border-gray-100 pb-3">
              <h2 className="text-xl font-bold text-scrapbook-dark">Memory Date & Author</h2>
              <p className="text-xs text-scrapbook-softgray mt-0.5">
                Each calendar date holds exactly one special memory in Cheeku Loves Chikki.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Signed-in Author (Auto-detected from Gmail) */}
              <div>
                <label className="block text-xs font-bold text-scrapbook-dark uppercase tracking-wider mb-2">
                  Writing As
                </label>
                <div className="w-full px-4 py-2.5 rounded-2xl border border-scrapbook-pink-200 text-sm bg-scrapbook-pink-50/70 font-semibold text-scrapbook-dark flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-scrapbook-pink-500" />
                  <span>{authorDisplayName}</span>
                </div>
              </div>

              {/* Memory Date Picker */}
              <div>
                <label className="block text-xs font-bold text-scrapbook-dark uppercase tracking-wider mb-2">
                  Memory Calendar Date
                </label>
                <input
                  type="date"
                  value={memoryDate}
                  onChange={(e) => setMemoryDate(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 rounded-2xl border border-scrapbook-pink-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-scrapbook-pink-400 font-medium text-scrapbook-dark"
                />
              </div>
            </div>

            {/* Memory Title */}
            <div>
              <label className="block text-xs font-bold text-scrapbook-dark uppercase tracking-wider mb-2">
                Memory Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Stargazing on the Hilltop, Our Rainy Cafe Date ☕"
                required
                className="w-full px-4 py-3 rounded-2xl border border-scrapbook-pink-200 text-base bg-white focus:outline-none focus:ring-2 focus:ring-scrapbook-pink-400 placeholder:text-gray-300 font-medium text-scrapbook-dark"
              />
            </div>

            {/* Advance Button */}
            <div className="pt-4 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  if (!title.trim()) {
                    setErrorMessage('Please give this memory a romantic title! 💗');
                    return;
                  }
                  setErrorMessage(null);
                  setStep('letter');
                }}
                className="px-6 py-2.5 rounded-full bg-scrapbook-pink-500 hover:bg-scrapbook-pink-600 text-white font-semibold text-xs shadow-romantic transition-all"
              >
                Next: Write Love Letter →
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: LETTER */}
        {step === 'letter' && (
          <div className="flex flex-col gap-4">
            <LetterEditor
              content={letterContent}
              onContentChange={setLetterContent}
              styling={letterStyling}
              onStylingChange={setLetterStyling}
              creatorName={authorDisplayName}
              memoryDate={memoryDate}
            />

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep('details')}
                className="px-5 py-2 rounded-full border border-gray-200 text-xs font-semibold text-scrapbook-softgray hover:bg-gray-50"
              >
                ← Back to Details
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!letterContent.trim()) {
                    setErrorMessage('Please write your memory letter before proceeding.');
                    return;
                  }
                  setErrorMessage(null);
                  setStep('photostrip');
                }}
                className="px-6 py-2.5 rounded-full bg-scrapbook-pink-500 hover:bg-scrapbook-pink-600 text-white font-semibold text-xs shadow-romantic transition-all"
              >
                Next: Customize Photostrip →
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: PHOTOSTRIP */}
        {step === 'photostrip' && (
          <div className="flex flex-col gap-4">
            <div className="bg-white rounded-squircle p-5 sm:p-7 shadow-soft border border-scrapbook-pink-100">
              <div className="border-b border-gray-100 pb-3 mb-5">
                <h2 className="text-xl font-bold text-scrapbook-dark flex items-center gap-2">
                  <Camera className="w-5 h-5 text-scrapbook-pink-500" />
                  <span>Customize Memory Photostrip</span>
                </h2>
                <p className="text-xs text-scrapbook-softgray mt-0.5">
                  Upload portrait photos (3:4 ratio), choose frames, and place cute pixel-art stickers!
                </p>
              </div>

              <PhotostripEditor
                photos={photos}
                onPhotosChange={setPhotos}
                stickers={stickers}
                onStickersChange={setStickers}
                boundaryStyle={boundaryStyle}
                onBoundaryStyleChange={setBoundaryStyle}
                backgroundColor={stripBgColor}
                onBackgroundColorChange={setStripBgColor}
                title={title || 'Cheeku Loves Chikki 💗'}
                stripDate={memoryDate}
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep('letter')}
                className="px-5 py-2 rounded-full border border-gray-200 text-xs font-semibold text-scrapbook-softgray hover:bg-gray-50"
              >
                ← Back to Letter
              </button>
              <button
                type="button"
                onClick={() => setStep('review')}
                className="px-6 py-2.5 rounded-full bg-scrapbook-pink-500 hover:bg-scrapbook-pink-600 text-white font-semibold text-xs shadow-romantic transition-all"
              >
                Next: Review & Save Memory →
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: REVIEW & SAVE */}
        {step === 'review' && (
          <div className="flex flex-col gap-6">
            <div className="bg-white rounded-squircle p-6 sm:p-8 shadow-soft border border-scrapbook-pink-100 flex flex-col gap-4">
              <div className="border-b border-gray-100 pb-3">
                <span className="text-xs font-bold uppercase text-scrapbook-pink-500 tracking-wider">
                  Memory Overview
                </span>
                <h1 className="text-2xl sm:text-3xl font-bold text-scrapbook-dark mt-1">
                  {title || 'Untitled Memory'}
                </h1>
                <p className="text-xs text-scrapbook-softgray mt-1">
                  Date: <span className="font-semibold text-scrapbook-dark">{memoryDate}</span> • Author:{' '}
                  <span className="font-semibold text-scrapbook-dark">
                    {authorDisplayName}
                  </span>
                </p>
              </div>

              <div className="bg-scrapbook-pink-50/70 border border-scrapbook-pink-200 rounded-2xl p-4 text-xs text-scrapbook-dark flex items-start gap-2.5">
                <span className="text-base">🔒</span>
                <div>
                  <p className="font-bold">Permanent Memory Lock Notice:</p>
                  <p className="text-scrapbook-softgray mt-0.5">
                    Once saved, the original letter, styling, date, creator, and photostrip are locked to preserve the memory faithfully. You will always be able to append additional letters/replies!
                  </p>
                </div>
              </div>
            </div>

            {/* Letter Preview */}
            <div>
              <h3 className="text-sm font-bold text-scrapbook-dark mb-2 flex items-center gap-2">
                <FileText className="w-4 h-4 text-scrapbook-pink-500" />
                <span>Original Letter Preview</span>
              </h3>
              <LetterBox
                content={letterContent}
                styling={letterStyling}
                creatorName={authorDisplayName}
                memoryDate={memoryDate}
              />
            </div>

            {/* Photostrip Preview if photos added */}
            {photos.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-scrapbook-dark mb-2 flex items-center gap-2">
                  <Camera className="w-4 h-4 text-scrapbook-pink-500" />
                  <span>Associated Photostrip Preview</span>
                </h3>
                <div className="bg-white rounded-squircle p-6 shadow-soft border border-scrapbook-pink-100 flex justify-center">
                  <PhotostripViewer
                    strip={{
                      id: 'preview-strip',
                      title: title || 'Cheeku Loves Chikki 💗',
                      strip_date: memoryDate,
                      background_color: stripBgColor,
                      boundary_style: boundaryStyle,
                      created_at: new Date().toISOString(),
                    }}
                    photos={photos}
                    stickers={stickers}
                    showDownloadButton={false}
                  />
                </div>
              </div>
            )}

            {/* Save Buttons */}
            <div className="flex items-center justify-between pt-4 border-t border-scrapbook-pink-100">
              <button
                type="button"
                onClick={() => setStep('photostrip')}
                className="px-5 py-2 rounded-full border border-gray-200 text-xs font-semibold text-scrapbook-softgray hover:bg-gray-50"
              >
                ← Back to Edit
              </button>

              <button
                type="button"
                onClick={handleSaveMemory}
                disabled={saving}
                className="px-8 py-3 rounded-full bg-scrapbook-pink-500 hover:bg-scrapbook-pink-600 text-white font-bold text-sm shadow-romantic transition-all flex items-center gap-2 disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Locking Memory In Database...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save & Lock Memory 💗</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
