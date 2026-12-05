import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthContext';
import { Loader2 } from 'lucide-react';

/**
 * Route guard that redirects unauthenticated visitors to `/login`
 * while preserving their target path for post-login navigation.
 */
export const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#FFFDF9] gap-3">
        <img
          src="/favicon.png"
          alt="Cheeku Loves Chikki"
          className="w-14 h-14 object-contain animate-bounce"
          style={{ imageRendering: 'pixelated' }}
        />
        <p className="text-xs text-scrapbook-softgray font-medium flex items-center gap-2">
          <Loader2 className="w-3.5 h-3.5 animate-spin text-scrapbook-pink-500" />
          <span>Opening our world of love...</span>
        </p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};
