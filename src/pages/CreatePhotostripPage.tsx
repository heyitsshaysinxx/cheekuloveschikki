import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react';
import confetti from 'canvas-confetti';
import { Navbar } from '@/components/layout/Navbar';
import { PhotostripEditor } from '@/components/photostrip/PhotostripEditor';
import { useAuth } from '@/features/auth/AuthContext';
import { createStandalonePhotostrip } from '@/services/photostripService';
import { StripPhoto, StripSticker, BoundaryStyle } from '@/types/database';

/**
 * Standalone photostrip creation page allowing partners to add photo strips
 * directly to the Album gallery without creating a memory letter.
 */
export const CreatePhotostripPage: React.FC = () => {
  const { profile } = useAuth();
  const navigate = useNavigate();

  const [title, setTitle] = useState('Our Sweet Moments 💗');
  const [stripDate, setStripDate] = useState(new Date().toISOString().split('T')[0]);
  const [photos, setPhotos] = useState<StripPhoto[]>([]);
  const [stickers, setStickers] = useState<StripSticker[]>([]);
  const [boundaryStyle, setBoundaryStyle] = useState<BoundaryStyle>('classic');
  const [backgroundColor, setBackgroundColor] = useState('#FFFFFF');

  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSave = async () => {
    if (photos.length === 0) {
      setErrorMessage('Please upload at least one photo for your photostrip.');
      return;
    }

    setSaving(true);
    setErrorMessage(null);

    try {
      await createStandalonePhotostrip(
        {
          title: title.trim() || 'Our Sweet Moments',
          strip_date: stripDate,
          background_color: backgroundColor,
          boundary_style: boundaryStyle,
          created_by: profile?.id,
        },
        photos,
        stickers
      );

      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#EE4F75', '#FF94B8', '#FFD166'],
      });

      navigate('/album');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to save photostrip.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFDF9] flex flex-col pb-24">
      <Navbar />

      <main className="max-w-4xl w-full mx-auto px-4 sm:px-6 pt-6 sm:pt-8 flex flex-col gap-6">
        {/* Navigation */}
        <div className="flex items-center justify-between">
          <Link
            to="/album"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-scrapbook-softgray hover:text-scrapbook-pink-600 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Album</span>
          </Link>

          <span className="text-xs font-semibold text-scrapbook-pink-500 bg-scrapbook-pink-50 px-3 py-1 rounded-full">
            Standalone Photostrip • Unlimited per date
          </span>
        </div>

        {/* Photostrip Meta Details */}
        <div className="bg-white rounded-squircle p-6 shadow-soft border border-scrapbook-pink-100 flex flex-col sm:flex-row gap-4 sm:items-center justify-between">
          <div className="flex-1">
            <label className="block text-xs font-bold text-scrapbook-dark uppercase tracking-wider mb-1.5">
              Photostrip Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Autumn Cafe Date, Movie Night Snapshots"
              className="w-full px-4 py-2.5 rounded-2xl border border-scrapbook-pink-200 text-sm focus:outline-none focus:ring-2 focus:ring-scrapbook-pink-400 font-medium text-scrapbook-dark"
            />
          </div>

          <div className="sm:w-48">
            <label className="block text-xs font-bold text-scrapbook-dark uppercase tracking-wider mb-1.5">
              Strip Date
            </label>
            <input
              type="date"
              value={stripDate}
              onChange={(e) => setStripDate(e.target.value)}
              className="w-full px-4 py-2.5 rounded-2xl border border-scrapbook-pink-200 text-sm focus:outline-none focus:ring-2 focus:ring-scrapbook-pink-400 font-medium text-scrapbook-dark"
            />
          </div>
        </div>

        {errorMessage && (
          <div className="bg-red-50 border border-red-200 text-red-600 text-xs rounded-2xl p-4 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Reused Photostrip Editor */}
        <div className="bg-white rounded-squircle p-5 sm:p-7 shadow-soft border border-scrapbook-pink-100">
          <PhotostripEditor
            photos={photos}
            onPhotosChange={setPhotos}
            stickers={stickers}
            onStickersChange={setStickers}
            boundaryStyle={boundaryStyle}
            onBoundaryStyleChange={setBoundaryStyle}
            backgroundColor={backgroundColor}
            onBackgroundColorChange={setBackgroundColor}
            title={title}
            stripDate={stripDate}
          />
        </div>

        {/* Save to Album Action */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Link
            to="/album"
            className="px-6 py-2.5 rounded-full border border-gray-200 text-xs font-semibold text-scrapbook-softgray hover:bg-gray-50"
          >
            Cancel
          </Link>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-8 py-3 rounded-full bg-scrapbook-pink-500 hover:bg-scrapbook-pink-600 text-white font-bold text-sm shadow-romantic transition-all flex items-center gap-2 disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving Photostrip...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Save to Album 📸</span>
              </>
            )}
          </button>
        </div>
      </main>
    </div>
  );
};
