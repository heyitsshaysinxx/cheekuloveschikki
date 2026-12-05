import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Images,
  Plus,
  Loader2,
  X,
  ExternalLink,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { PhotostripViewer } from '@/components/photostrip/PhotostripViewer';
import { useAuth } from '@/features/auth/AuthContext';
import { fetchAlbumPhotostrips, deletePhotostrip } from '@/services/photostripService';
import { resolvePhotoUrl } from '@/services/storageService';
import { Photostrip } from '@/types/database';
import { formatDatePretty } from '@/lib/utils';

/**
 * Photostrip gallery page listing all standalone and memory-attached photostrips
 * with full preview modal, high-res PNG export, and storage-backed deletion.
 */
export const AlbumPage: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const [strips, setStrips] = useState<Photostrip[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedStripForModal, setSelectedStripForModal] = useState<Photostrip | null>(null);

  useEffect(() => {
    if (!authLoading && user) {
      loadStrips();
    }
  }, [authLoading, user?.id]);

  const loadStrips = async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const data = await fetchAlbumPhotostrips();
      setStrips(data);
    } catch (err: any) {
      console.error('Failed to load album strips:', err);
      setLoadError(err?.message || 'Could not load photostrips from database.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFDF9] flex flex-col pb-24">
      <Navbar />

      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 pt-6 sm:pt-10 flex flex-col gap-8">
        {/* Album Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-scrapbook-pink-100 pb-5">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-scrapbook-pink-50 text-xs font-semibold text-scrapbook-pink-600 mb-2">
              <Images className="w-3.5 h-3.5" />
              <span>Snapshot Gallery</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-scrapbook-dark tracking-tight">
              Our Photostrip Album 📸
            </h1>
            <p className="text-xs sm:text-sm text-scrapbook-softgray mt-1">
              All our memories and standalone romantic photostrips in one gallery.
            </p>
          </div>

          <Link
            to="/album/new"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-scrapbook-pink-500 hover:bg-scrapbook-pink-600 text-white font-semibold text-xs shadow-romantic transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Create Standalone Photostrip</span>
          </Link>
        </div>

        {/* Photostrip Grid */}
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-7 h-7 animate-spin text-scrapbook-pink-500" />
            <p className="text-xs text-scrapbook-softgray font-medium">Developing our photostrips...</p>
          </div>
        ) : loadError ? (
          <div className="bg-red-50 border border-red-200 rounded-squircle p-6 text-center flex flex-col items-center gap-3">
            <AlertCircle className="w-6 h-6 text-red-500" />
            <p className="text-xs sm:text-sm text-red-700 font-medium max-w-lg">{loadError}</p>
            <button
              type="button"
              onClick={loadStrips}
              className="px-5 py-2 rounded-full bg-red-500 hover:bg-red-600 text-white text-xs font-semibold transition-colors"
            >
              Retry
            </button>
          </div>
        ) : strips.length === 0 ? (
          <div className="bg-white rounded-squircle p-12 text-center flex flex-col items-center justify-center border border-dashed border-scrapbook-pink-200 shadow-soft">
            <div className="w-16 h-16 rounded-full bg-scrapbook-pink-50 text-scrapbook-pink-400 flex items-center justify-center text-3xl mb-3">
              🎞️
            </div>
            <h3 className="font-bold text-scrapbook-dark text-lg">Our album is waiting for photos</h3>
            <p className="text-xs text-scrapbook-softgray max-w-sm mt-1 mb-5">
              Create a standalone photostrip with your favorite photos, or create a memory with an attached strip!
            </p>
            <Link
              to="/album/new"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-scrapbook-pink-500 text-white font-semibold text-xs shadow-romantic hover:bg-scrapbook-pink-600 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Create Photostrip</span>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 sm:gap-8">
            {strips.map((strip) => {
              const firstPhoto = strip.photos?.[0];
              const photoCount = strip.photos?.length || 0;
              const photoThumb = resolvePhotoUrl(firstPhoto?.preview_url || firstPhoto?.storage_path);

              return (
                <div
                  key={strip.id}
                  className="group bg-white rounded-3xl p-4 shadow-soft hover:shadow-romantic border border-scrapbook-pink-100 hover:border-scrapbook-pink-300 transition-all duration-300 flex flex-col"
                >
                  {/* Thumbnail Container (fits uncropped image with ambient backdrop) */}
                  <div
                    onClick={() => setSelectedStripForModal(strip)}
                    className="relative aspect-3-4 w-full rounded-2xl overflow-hidden bg-[#2E2833] cursor-pointer shadow-inner flex items-center justify-center"
                  >
                    {photoThumb ? (
                      <>
                        <img
                          src={photoThumb}
                          alt=""
                          aria-hidden="true"
                          className="absolute inset-0 w-full h-full object-cover blur-md opacity-35 scale-110 pointer-events-none"
                        />
                        <img
                          src={photoThumb}
                          alt={strip.title || 'Photostrip'}
                          className="relative max-w-full max-h-full object-contain group-hover:scale-105 transition-transform duration-300 drop-shadow-sm"
                          loading="lazy"
                        />
                      </>
                    ) : (
                      <div className="text-scrapbook-pink-400 text-xs">Empty Strip</div>
                    )}

                    {/* Badge: photo count */}
                    <span className="absolute top-3 left-3 bg-black/60 backdrop-blur-sm text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                      {photoCount} Photo{photoCount === 1 ? '' : 's'}
                    </span>

                    {/* Attached Memory Tag */}
                    {strip.memory_id && (
                      <span className="absolute top-3 right-3 bg-scrapbook-pink-500 text-white text-[10px] font-semibold px-2 py-0.5 rounded-full shadow-sm">
                        Memory Strip
                      </span>
                    )}

                    {/* Hover overlay hint */}
                    <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="px-3.5 py-1.5 rounded-full bg-white text-scrapbook-dark font-bold text-xs shadow-md">
                        View Strip
                      </span>
                    </div>
                  </div>

                  {/* Card Info */}
                  <div className="mt-3.5 flex flex-col gap-1">
                    <h3 className="font-bold text-sm text-scrapbook-dark group-hover:text-scrapbook-pink-600 transition-colors line-clamp-1">
                      {strip.title || 'Our Sweet Moments 💗'}
                    </h3>

                    <div className="flex items-center justify-between text-xs text-scrapbook-softgray mt-1">
                      <span>{formatDatePretty(strip.strip_date)}</span>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={async (e) => {
                            e.stopPropagation();
                            if (window.confirm(`Delete photostrip "${strip.title || 'Untitled'}"?`)) {
                              try {
                                await deletePhotostrip(strip.id);
                                setStrips((prev) => prev.filter((s) => s.id !== strip.id));
                              } catch (err: any) {
                                alert(err.message || 'Failed to delete photostrip');
                              }
                            }
                          }}
                          className="p-1 rounded-md text-gray-300 hover:text-red-500 hover:bg-red-50 transition-colors"
                          title="Delete photostrip"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedStripForModal(strip);
                          }}
                          className="text-scrapbook-pink-600 hover:text-scrapbook-pink-700 font-semibold text-xs inline-flex items-center gap-1"
                        >
                          <span>Inspect & Download</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* MODAL: Photostrip Viewer */}
      {selectedStripForModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[92vh] overflow-y-auto p-6 sm:p-8 shadow-2xl border border-scrapbook-pink-100 flex flex-col items-center relative">
            <button
              type="button"
              onClick={() => setSelectedStripForModal(null)}
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-bold text-lg text-scrapbook-dark mb-4">
              {selectedStripForModal.title || 'Our Photostrip 💗'}
            </h3>

            <PhotostripViewer
              strip={selectedStripForModal}
              photos={selectedStripForModal.photos}
              stickers={selectedStripForModal.stickers}
              showDownloadButton={true}
            />

            {/* If attached to memory, link to memory */}
            {selectedStripForModal.memory_id && (
              <Link
                to={`/memories/${selectedStripForModal.memory_id}`}
                className="mt-4 inline-flex items-center gap-1.5 text-xs text-scrapbook-pink-600 hover:text-scrapbook-pink-700 font-medium"
              >
                <span>Read the love letter attached to this strip</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            )}

            {/* Delete button */}
            <button
              type="button"
              onClick={async () => {
                if (window.confirm('Delete this photostrip? This cannot be undone.')) {
                  try {
                    await deletePhotostrip(selectedStripForModal.id);
                    setStrips((prev) => prev.filter((s) => s.id !== selectedStripForModal.id));
                    setSelectedStripForModal(null);
                  } catch (err: any) {
                    alert(err.message || 'Failed to delete photostrip');
                  }
                }
              }}
              className="mt-5 inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-red-500 py-1 px-3 rounded-lg hover:bg-red-50 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete this photostrip</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
