import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  Send,
  MessageSquare,
  Camera,
  Loader2,
  Lock,
  Trash2,
  X,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Navbar } from '@/components/layout/Navbar';
import { LetterBox } from '@/components/letter/LetterBox';
import { PhotostripViewer } from '@/components/photostrip/PhotostripViewer';
import { useAuth } from '@/features/auth/AuthContext';
import { fetchMemoryById, addMemoryReply, deleteMemory } from '@/services/memoryService';
import { Memory } from '@/types/database';
import { formatDatePretty } from '@/lib/utils';
import { getFixedDisplayName } from '@/lib/coupleIdentity';

export const MemoryViewerPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [memory, setMemory] = useState<Memory | null>(null);
  const [loading, setLoading] = useState(true);

  // New reply/letter form state
  const [replyContent, setReplyContent] = useState('');
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [isReplyFormOpen, setIsReplyFormOpen] = useState(false);

  // Delete modal state
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadMemory(id);
    }
  }, [id]);

  // Reply author name derived strictly from signed-in Gmail
  const currentAuthorName = getFixedDisplayName(
    user?.email || profile?.email,
    profile?.display_name,
    profile?.id
  );

  const loadMemory = async (memoryId: string) => {
    try {
      setLoading(true);
      const data = await fetchMemoryById(memoryId);
      setMemory(data);
    } catch (err) {
      console.error('Failed to load memory:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyContent.trim() || !memory) return;

    setIsSubmittingReply(true);
    setReplyError(null);

    try {
      const newEntry = await addMemoryReply(
        memory.id,
        profile?.id || '',
        replyContent.trim()
      );

      // Attach resolved Gmail profile for immediate UI display
      newEntry.author = profile || {
        id: '',
        email: user?.email || '',
        display_name: currentAuthorName,
        partner_order: 1,
        created_at: new Date().toISOString(),
      };

      setMemory((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          entries: [...(prev.entries || []), newEntry],
        };
      });

      setReplyContent('');
      setIsReplyFormOpen(false);

      confetti({
        particleCount: 50,
        spread: 45,
        origin: { y: 0.8 },
        colors: ['#EE4F75', '#FFB7C5', '#FFD166'],
      });
    } catch (err: any) {
      setReplyError(err.message || 'Failed to add reply');
    } finally {
      setIsSubmittingReply(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FFFDF9] flex flex-col">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-scrapbook-pink-500" />
          <p className="text-xs text-scrapbook-softgray font-medium">Unfolding this memory letter...</p>
        </div>
      </div>
    );
  }

  if (!memory) {
    return (
      <div className="min-h-screen bg-[#FFFDF9] flex flex-col">
        <Navbar />
        <div className="flex-1 max-w-lg mx-auto px-4 py-16 text-center flex flex-col items-center justify-center">
          <div className="text-4xl mb-3">💔</div>
          <h2 className="text-xl font-bold text-scrapbook-dark">Memory not found</h2>
          <p className="text-xs text-scrapbook-softgray mt-1 mb-6">
            This memory could not be located or may have been moved.
          </p>
          <Link
            to="/"
            className="px-6 py-2.5 rounded-full bg-scrapbook-pink-500 text-white font-semibold text-xs shadow-romantic"
          >
            Return to Our Memories
          </Link>
        </div>
      </div>
    );
  }

  const creatorName = getFixedDisplayName(
    memory.creator?.email,
    memory.creator?.display_name,
    memory.creator_id
  );
  const replies = memory.entries || [];

  return (
    <div className="min-h-screen bg-[#FFFDF9] flex flex-col pb-24">
      <Navbar />

      <main className="max-w-4xl w-full mx-auto px-4 sm:px-6 pt-6 sm:pt-8 flex flex-col gap-8">
        {/* Top Back Navigation */}
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-scrapbook-softgray hover:text-scrapbook-pink-600 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to All Memories</span>
          </Link>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-scrapbook-pink-600 bg-scrapbook-pink-50 px-3 py-1 rounded-full border border-scrapbook-pink-200">
              <Lock className="w-3 h-3 text-scrapbook-pink-500" />
              <span>Permanent Record</span>
            </span>

            <button
              type="button"
              onClick={() => setIsDeleteModalOpen(true)}
              className="p-1.5 rounded-full text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
              title="Delete this memory"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Memory Header Card */}
        <div className="bg-white rounded-squircle p-6 sm:p-8 shadow-soft border border-scrapbook-pink-100 flex flex-col gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-scrapbook-pink-600 bg-scrapbook-pink-100/70 px-3 py-1 rounded-full">
              {formatDatePretty(memory.memory_date)}
            </span>
            <span className="text-xs text-scrapbook-softgray">
              Originally penned by <span className="font-bold text-scrapbook-dark">{creatorName}</span>
            </span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-bold text-scrapbook-dark tracking-tight mt-1">
            {memory.title}
          </h1>
        </div>

        {/* 1. ORIGINAL MEMORY LETTER */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <span className="text-lg">💌</span>
            <h2 className="font-bold text-base sm:text-lg text-scrapbook-dark">
              Original Love Letter
            </h2>
          </div>

          <LetterBox
            content={memory.original_letter}
            styling={memory.letter_styling}
            creatorName={creatorName}
            memoryDate={formatDatePretty(memory.memory_date)}
          />
        </section>

        {/* 2. ADDITIONAL LETTERS & REPLIES (Append-only) */}
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-scrapbook-pink-100 pb-2">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-scrapbook-pink-500" />
              <h2 className="font-bold text-base sm:text-lg text-scrapbook-dark">
                Additional Letters & Replies ({replies.length})
              </h2>
            </div>

            {!isReplyFormOpen && (
              <button
                type="button"
                onClick={() => setIsReplyFormOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-scrapbook-pink-500 hover:bg-scrapbook-pink-600 text-white text-xs font-semibold shadow-romantic transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Another Letter</span>
              </button>
            )}
          </div>

          {/* List of Replies */}
          {replies.length > 0 ? (
            <div className="flex flex-col gap-3">
              {replies.map((reply, idx) => {
                const authorName = getFixedDisplayName(
                  reply.author?.email,
                  reply.author?.display_name,
                  reply.author_id
                );

                return (
                  <div
                    key={reply.id || idx}
                    className="bg-white rounded-2xl sm:rounded-squircle p-5 sm:p-6 shadow-soft border border-scrapbook-pink-100 flex flex-col gap-2 relative overflow-hidden"
                  >
                    <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                      <span className="text-xs font-bold text-scrapbook-dark flex items-center gap-1.5">
                        <span className="text-sm">💖</span>
                        <span>{authorName} wrote:</span>
                      </span>
                      <span className="text-[11px] text-scrapbook-softgray">
                        {new Date(reply.created_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    <p className="font-cute text-sm sm:text-base text-scrapbook-dark leading-relaxed whitespace-pre-wrap pt-1">
                      {reply.content}
                    </p>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-scrapbook-softgray italic">
              No additional letters added yet. Click "+ Add Another Letter" to leave a reply!
            </p>
          )}

          {/* Form to Append New Letter */}
          {isReplyFormOpen && (
            <form
              onSubmit={handleAddReply}
              className="bg-scrapbook-pink-50/70 border border-scrapbook-pink-200 rounded-3xl p-5 sm:p-6 flex flex-col gap-4 animate-fadeIn"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-scrapbook-dark uppercase tracking-wider">
                  Write an Additional Letter
                </span>
                <button
                  type="button"
                  onClick={() => setIsReplyFormOpen(false)}
                  className="text-xs text-scrapbook-softgray hover:text-scrapbook-dark"
                >
                  Cancel
                </button>
              </div>

              {replyError && (
                <p className="text-xs text-red-500 bg-red-50 p-2 rounded-xl border border-red-200">
                  {replyError}
                </p>
              )}

              {/* Signed-in Reply Author Badge (Auto-detected from Gmail) */}
              <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-white border border-scrapbook-pink-200 text-xs font-semibold text-scrapbook-dark">
                <span className="w-2 h-2 rounded-full bg-scrapbook-pink-500" />
                <span>Replying as {currentAuthorName}</span>
              </div>

              {/* Content textarea */}
              <textarea
                value={replyContent}
                onChange={(e) => setReplyContent(e.target.value)}
                rows={4}
                placeholder="Write your loving response or add more thoughts to this day's memory... 💗"
                required
                className="w-full p-4 rounded-2xl border border-scrapbook-pink-200 text-sm focus:outline-none focus:ring-2 focus:ring-scrapbook-pink-400 bg-white placeholder:text-gray-400 resize-y"
              />

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isSubmittingReply}
                  className="px-6 py-2.5 rounded-full bg-scrapbook-pink-500 hover:bg-scrapbook-pink-600 text-white font-semibold text-xs shadow-romantic flex items-center gap-1.5 disabled:opacity-50 transition-all"
                >
                  {isSubmittingReply ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving letter...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Append Letter 💗</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </section>

        {/* 3. PHOTOSTRIP (Placed below letters) */}
        {memory.photostrip && (
          <section className="flex flex-col items-center gap-4 pt-6 border-t border-scrapbook-pink-100">
            <div className="text-center">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-scrapbook-pink-600 mb-1">
                <Camera className="w-4 h-4" />
                <span>Memory Photostrip</span>
              </div>
              <h2 className="font-bold text-lg sm:text-xl text-scrapbook-dark">
                Our Captured Moments
              </h2>
            </div>

            <PhotostripViewer
              strip={memory.photostrip}
              photos={memory.photostrip.photos}
              stickers={memory.photostrip.stickers}
              showDownloadButton={true}
            />
          </section>
        )}
      </main>

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-red-100 flex flex-col gap-4">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h3 className="font-bold text-scrapbook-dark text-base flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-red-500" />
                <span>Delete Memory?</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-scrapbook-softgray leading-relaxed">
              Are you sure you want to delete <span className="font-semibold text-scrapbook-dark">"{memory.title}"</span>? This will permanently remove its love letter, all replies, and attached photostrip.
            </p>

            {deleteError && (
              <p className="text-xs text-red-500 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                {deleteError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => { setIsDeleteModalOpen(false); setDeleteError(null); }}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-scrapbook-softgray hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={async () => {
                  setIsDeleting(true);
                  setDeleteError(null);
                  try {
                    await deleteMemory(memory.id);
                    navigate('/');
                  } catch (err: any) {
                    setDeleteError(err.message || 'Delete failed — please try again.');
                  } finally {
                    setIsDeleting(false);
                  }
                }}
                className="px-5 py-2 rounded-xl bg-red-500 hover:bg-red-600 text-white text-xs font-semibold shadow-sm flex items-center gap-1.5 disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Yes, Delete Memory'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
