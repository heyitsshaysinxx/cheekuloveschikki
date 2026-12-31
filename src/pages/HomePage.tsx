import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  BookOpen,
  Images,
  Calendar as CalendarIcon,
  ChevronRight,
  MessageSquare,
  Camera,
  Loader2,
  Trash2,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { CalendarModal } from '@/components/calendar/CalendarModal';
import { useAuth } from '@/features/auth/AuthContext';
import { fetchMemories, deleteMemory } from '@/services/memoryService';
import { Memory } from '@/types/database';
import { formatDatePretty } from '@/lib/utils';
import { getFixedDisplayName } from '@/lib/coupleIdentity';

/**
 * Main scrapbook dashboard displaying the chronological timeline of memories,
 * quick navigation cards, and access to the Calendar modal.
 */
export const HomePage: React.FC = () => {
  const { user, profile, loading: authLoading } = useAuth();
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!authLoading && user) {
      loadMemories();
    }
  }, [authLoading, user?.id]);

  const loadMemories = async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const data = await fetchMemories();
      setMemories(data);
    } catch (err: any) {
      console.error('Failed to load memories:', err);
      setLoadError(err?.message || 'Could not load memories from database.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectDateToCreate = (dateStr: string) => {
    navigate(`/create-memory?date=${dateStr}`);
  };

  return (
    <div className="min-h-screen bg-[#FFFDF9] flex flex-col pb-24">
      <Navbar onOpenCalendar={() => setIsCalendarOpen(true)} />

      <main className="max-w-4xl w-full mx-auto px-4 sm:px-6 pt-6 sm:pt-10 flex flex-col gap-8">
        {/* TOP WELCOME SECTION */}
        <section className="relative overflow-hidden bg-gradient-to-r from-scrapbook-pink-100/70 via-scrapbook-blush to-scrapbook-pink-100/50 rounded-squircle-lg p-6 sm:p-10 border border-scrapbook-pink-200/80 shadow-soft">
          <div className="relative z-10 flex flex-col items-center sm:items-start text-center sm:text-left gap-2 sm:gap-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/80 backdrop-blur-sm border border-scrapbook-pink-200 text-xs font-semibold text-scrapbook-pink-600 shadow-sm">
              <span className="animate-pulse">💗</span>
              <span>Our Romantic Scrapbook</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-bold text-scrapbook-dark tracking-tight">
              Welcome back, {getFixedDisplayName(user?.email || profile?.email, profile?.display_name, profile?.id)} 💗
            </h1>

            <p className="text-xs sm:text-sm text-scrapbook-dark/70 max-w-xl leading-relaxed">
              Every smile, every photo, and every letter of our journey together preserved in our cozy digital scrapbook.
            </p>
          </div>

          {/* Cute decorative pixel accents */}
          <div className="absolute right-6 top-6 sm:top-8 text-4xl sm:text-5xl opacity-40 select-none animate-romantic-float pointer-events-none">
            🌸
          </div>
          <div className="absolute right-24 bottom-4 text-3xl opacity-30 select-none pointer-events-none">
            ✨
          </div>
        </section>

        {/* PROMINENT ACTION CARDS */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {/* Card 1: Our Memories */}
          <a
            href="#memories-section"
            className="group relative bg-white rounded-squircle p-6 shadow-soft border border-scrapbook-pink-100 hover:border-scrapbook-pink-300 hover:shadow-romantic transition-all duration-300 flex items-center justify-between overflow-hidden"
          >
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-scrapbook-pink-50 text-scrapbook-pink-500 group-hover:bg-scrapbook-pink-500 group-hover:text-white transition-colors duration-300 flex items-center justify-center shadow-sm shrink-0">
                <BookOpen className="w-7 h-7" />
              </div>
              <div>
                <h3 className="font-bold text-base sm:text-lg text-scrapbook-dark group-hover:text-scrapbook-pink-600 transition-colors">
                  Our Memories
                </h3>
                <p className="text-xs text-scrapbook-softgray mt-0.5">
                  {memories.length} loving memory date{memories.length === 1 ? '' : 's'}
                </p>
              </div>
            </div>
            <div className="w-9 h-9 rounded-full bg-scrapbook-pink-50 flex items-center justify-center text-scrapbook-pink-500 group-hover:translate-x-1 transition-transform shrink-0">
              <ChevronRight className="w-4 h-4" />
            </div>
          </a>

          {/* Card 2: Our Album */}
          <Link
            to="/album"
            className="group relative bg-white rounded-squircle p-6 shadow-soft border border-scrapbook-pink-100 hover:border-scrapbook-pink-300 hover:shadow-romantic transition-all duration-300 flex items-center justify-between overflow-hidden"
          >
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-scrapbook-lavender/60 text-purple-600 group-hover:bg-purple-600 group-hover:text-white transition-colors duration-300 flex items-center justify-center shadow-sm shrink-0">
                <Images className="w-7 h-7" />
              </div>
              <div>
                <h3 className="font-bold text-base sm:text-lg text-scrapbook-dark group-hover:text-purple-600 transition-colors">
                  Our Album
                </h3>
                <p className="text-xs text-scrapbook-softgray mt-0.5">
                  Photostrips & snapshot gallery
                </p>
              </div>
            </div>
            <div className="w-9 h-9 rounded-full bg-scrapbook-pink-50 flex items-center justify-center text-purple-600 group-hover:translate-x-1 transition-transform shrink-0">
              <ChevronRight className="w-4 h-4" />
            </div>
          </Link>

          {/* Card 3: Love Tree */}
          <Link
            to="/love-tree"
            className="group relative sm:col-span-2 lg:col-span-1 rounded-squircle p-6 bg-gradient-to-br from-[#fff5f8] via-[#fdf2ff] to-[#f5ecff] border border-pink-200/90 hover:border-pink-400 shadow-soft hover:shadow-[0_12px_32px_-4px_rgba(238,79,117,0.28),0_4px_14px_-2px_rgba(147,51,234,0.16)] transition-all duration-300 flex items-center justify-between overflow-hidden"
          >
            <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-pink-300/20 blur-2xl group-hover:bg-purple-400/25 transition-colors pointer-events-none" />
            <div className="relative z-10 flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-scrapbook-pink-500 to-purple-500 text-white group-hover:scale-105 transition-transform duration-300 flex items-center justify-center shadow-romantic shrink-0">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-base sm:text-lg bg-gradient-to-r from-scrapbook-pink-600 to-purple-600 bg-clip-text text-transparent">
                  Love Tree
                </h3>
                <p className="text-xs text-scrapbook-softgray mt-0.5">
                  Our growing cherry blossom 🌸
                </p>
              </div>
            </div>
            <div className="relative z-10 w-9 h-9 rounded-full bg-white/80 group-hover:bg-gradient-to-r group-hover:from-scrapbook-pink-500 group-hover:to-purple-500 text-scrapbook-pink-500 group-hover:text-white flex items-center justify-center group-hover:translate-x-1 transition-all shadow-sm shrink-0">
              <ChevronRight className="w-4 h-4" />
            </div>
          </Link>
        </section>

        {/* MEMORIES CHRONOLOGICAL TIMELINE */}
        <section id="memories-section" className="flex flex-col gap-4">
          <div className="flex items-center justify-between pb-2 border-b border-scrapbook-pink-100">
            <div className="flex items-center gap-2">
              <span className="text-lg">💌</span>
              <h2 className="font-bold text-lg sm:text-xl text-scrapbook-dark tracking-tight">
                Chronological Memories
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setIsCalendarOpen(true)}
              className="text-xs font-semibold text-scrapbook-pink-600 hover:text-scrapbook-pink-700 flex items-center gap-1.5 px-3 py-1.5 rounded-full hover:bg-scrapbook-pink-50 transition-colors"
            >
              <CalendarIcon className="w-3.5 h-3.5" />
              <span>Calendar View</span>
            </button>
          </div>

          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-6 h-6 animate-spin text-scrapbook-pink-500" />
              <p className="text-xs text-scrapbook-softgray font-medium">Gathering our memories...</p>
            </div>
          ) : loadError ? (
            <div className="bg-red-50 border border-red-200 rounded-squircle p-6 text-center flex flex-col items-center gap-3">
              <AlertCircle className="w-6 h-6 text-red-500" />
              <p className="text-xs sm:text-sm text-red-700 font-medium max-w-lg">{loadError}</p>
              <button
                type="button"
                onClick={loadMemories}
                className="px-5 py-2 rounded-full bg-red-500 hover:bg-red-600 text-white text-xs font-semibold transition-colors"
              >
                Retry
              </button>
            </div>
          ) : memories.length === 0 ? (
            <div className="bg-white rounded-squircle p-10 border border-dashed border-scrapbook-pink-200 text-center flex flex-col items-center justify-center shadow-soft">
              <div className="w-16 h-16 rounded-full bg-scrapbook-pink-50 flex items-center justify-center text-scrapbook-pink-400 mb-3 text-3xl">
                🌸
              </div>
              <h3 className="font-bold text-scrapbook-dark text-base sm:text-lg">
                No memories recorded yet
              </h3>
              <p className="text-xs text-scrapbook-softgray max-w-sm mt-1 mb-5">
                Start our scrapbook by recording our first memory, adding photos, and writing a love letter!
              </p>
              <Link
                to="/create-memory"
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-scrapbook-pink-500 hover:bg-scrapbook-pink-600 text-white font-semibold text-xs shadow-romantic transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Create Our First Memory</span>
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-3.5">
              {memories.map((mem) => {
                const creatorName = getFixedDisplayName(
                  mem.creator?.email,
                  mem.creator?.display_name,
                  mem.creator_id
                );
                const hasStrip = Boolean(mem.photostrip);
                const replyCount = mem.entries?.length || 0;

                return (
                  <Link
                    key={mem.id}
                    to={`/memories/${mem.id}`}
                    className="group bg-white rounded-2xl sm:rounded-squircle p-5 sm:p-6 shadow-soft border border-scrapbook-pink-100 hover:border-scrapbook-pink-300 hover:shadow-romantic transition-all duration-200 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4">
                      {/* Pixel Heart Badge */}
                      <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-scrapbook-pink-50 group-hover:bg-scrapbook-pink-100 text-scrapbook-pink-500 flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                        <span className="text-xl">💗</span>
                      </div>

                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-semibold text-scrapbook-pink-600 bg-scrapbook-pink-50 px-2.5 py-0.5 rounded-full">
                            {formatDatePretty(mem.memory_date)}
                          </span>
                          <span className="text-xs text-scrapbook-softgray">
                            by <span className="font-medium text-scrapbook-dark">{creatorName}</span>
                          </span>
                        </div>

                        <h3 className="font-bold text-base sm:text-lg text-scrapbook-dark group-hover:text-scrapbook-pink-600 transition-colors">
                          {mem.title}
                        </h3>

                        {/* Extra indicators */}
                        <div className="flex items-center gap-3 text-xs text-scrapbook-softgray mt-0.5">
                          {hasStrip && (
                            <span className="flex items-center gap-1">
                              <Camera className="w-3.5 h-3.5 text-scrapbook-pink-400" />
                              <span>Photostrip included</span>
                            </span>
                          )}
                          {replyCount > 0 && (
                            <span className="flex items-center gap-1">
                              <MessageSquare className="w-3.5 h-3.5 text-scrapbook-pink-400" />
                              <span>{replyCount} additional letter{replyCount === 1 ? '' : 's'}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={async (e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          if (window.confirm(`Are you sure you want to delete "${mem.title}"?`)) {
                            try {
                              await deleteMemory(mem.id);
                              setMemories((prev) => prev.filter((m) => m.id !== mem.id));
                            } catch (err: any) {
                              alert(err.message || 'Failed to delete memory');
                            }
                          }
                        }}
                        className="p-2 rounded-xl text-gray-300 hover:text-red-500 hover:bg-red-50 transition-colors z-10"
                        title="Delete memory"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>

                      <div className="w-8 h-8 rounded-full bg-scrapbook-pink-50 group-hover:bg-scrapbook-pink-500 text-scrapbook-pink-500 group-hover:text-white flex items-center justify-center shrink-0 group-hover:translate-x-1 transition-all">
                        <ChevronRight className="w-4 h-4" />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* FLOATING CIRCULAR PLUS BUTTON */}
      <Link
        to="/create-memory"
        className="fixed bottom-6 right-6 sm:bottom-8 sm:right-8 z-30 w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-scrapbook-pink-500 hover:bg-scrapbook-pink-600 text-white shadow-romantic hover:shadow-2xl flex items-center justify-center transition-all duration-200 transform hover:scale-110 active:scale-95 group"
        title="Create New Memory"
      >
        <Plus className="w-7 h-7 sm:w-8 sm:h-8 group-hover:rotate-90 transition-transform duration-200" />
      </Link>

      {/* CALENDAR POPUP MODAL */}
      <CalendarModal
        isOpen={isCalendarOpen}
        onClose={() => setIsCalendarOpen(false)}
        memories={memories}
        onSelectDateToCreate={handleSelectDateToCreate}
      />
    </div>
  );
};
