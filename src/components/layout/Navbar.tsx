import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LogOut, BookOpen, Images, Calendar as CalendarIcon } from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';

interface NavbarProps {
  onOpenCalendar?: () => void;
}

/**
 * Top navigation header displaying the brand icon, main navigation tabs,
 * the active partner's Gmail-derived badge, and the sign-out action.
 */
export const Navbar: React.FC<NavbarProps> = ({ onOpenCalendar }) => {
  const { user, profile, signOut } = useAuth();
  const location = useLocation();

  const isMemoriesActive = location.pathname === '/' || location.pathname.startsWith('/memories');
  const isAlbumActive = location.pathname.startsWith('/album');

  return (
    <header className="sticky top-0 z-40 bg-[#FFFDF9]/90 backdrop-blur-md border-b border-scrapbook-pink-100">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between">
        {/* Logo and Brand */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <img
            src="/favicon.png"
            alt="Cheeku Loves Chikki"
            className="w-9 h-9 sm:w-10 sm:h-10 object-contain drop-shadow-sm transform group-hover:scale-105 transition-transform"
            style={{ imageRendering: 'pixelated' }}
          />
          <div>
            <span className="font-bold text-base sm:text-lg text-scrapbook-dark tracking-tight flex items-center gap-1.5">
              <span>Cheeku Loves Chikki</span>
              <span className="text-xs">💗</span>
            </span>
            <p className="text-[10px] sm:text-xs text-scrapbook-pink-500 font-medium -mt-0.5">
              Our Romantic Scrapbook
            </p>
          </div>
        </Link>

        {/* Center Nav Links */}
        <nav className="hidden md:flex items-center gap-1.5 bg-scrapbook-pink-50/80 p-1.5 rounded-2xl border border-scrapbook-pink-100">
          <Link
            to="/"
            className={`px-4 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
              isMemoriesActive
                ? 'bg-white text-scrapbook-pink-600 shadow-sm'
                : 'text-scrapbook-softgray hover:text-scrapbook-dark'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Our Memories</span>
          </Link>

          <Link
            to="/album"
            className={`px-4 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
              isAlbumActive
                ? 'bg-white text-scrapbook-pink-600 shadow-sm'
                : 'text-scrapbook-softgray hover:text-scrapbook-dark'
            }`}
          >
            <Images className="w-3.5 h-3.5" />
            <span>Our Album</span>
          </Link>

          {onOpenCalendar && (
            <button
              type="button"
              onClick={onOpenCalendar}
              className="px-4 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 text-scrapbook-softgray hover:text-scrapbook-dark hover:bg-white/60 transition-all"
            >
              <CalendarIcon className="w-3.5 h-3.5 text-scrapbook-pink-500" />
              <span>Calendar</span>
            </button>
          )}
        </nav>

        {/* Right Controls: Signed-in Partner Badge & Sign Out */}
        <div className="flex items-center gap-2 sm:gap-3">
          {onOpenCalendar && (
            <button
              type="button"
              onClick={onOpenCalendar}
              className="md:hidden p-2 rounded-xl bg-scrapbook-pink-50 text-scrapbook-pink-600 border border-scrapbook-pink-100"
              title="Open Calendar"
            >
              <CalendarIcon className="w-4 h-4" />
            </button>
          )}

          {profile && (
            <div
              className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-scrapbook-pink-50 border border-scrapbook-pink-200 text-xs font-medium text-scrapbook-dark select-none"
              title={user?.email || profile.email}
            >
              <span className="w-2 h-2 rounded-full bg-scrapbook-pink-500 animate-pulse" />
              <span className="max-w-[120px] sm:max-w-none truncate">{profile.display_name}</span>
            </div>
          )}

          <button
            onClick={() => signOut()}
            className="p-2 sm:px-3 sm:py-1.5 rounded-full hover:bg-scrapbook-pink-50 text-scrapbook-softgray hover:text-scrapbook-pink-600 border border-transparent hover:border-scrapbook-pink-200 transition-colors flex items-center gap-1.5 text-xs font-medium"
            title="Sign Out"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
};
