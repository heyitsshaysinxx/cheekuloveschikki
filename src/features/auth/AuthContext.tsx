import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { Profile } from '@/types/database';
import {
  getDefaultCoupleProfiles,
  matchCoupleProfileByEmail,
  normalizeProfile,
} from '@/lib/coupleIdentity';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  allProfiles: Profile[];
  partnerProfile: Profile | null;
  loading: boolean;
  isConfigured: boolean;
  signOut: () => Promise<void>;
  refreshProfiles: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const LOCAL_CACHE_KEYS = [
  'olw_local_memories',
  'olw_local_photostrips',
  'olw_demo_user',
];

/**
 * Clears locally cached memories/photostrips on sign-out so stale session data does not persist.
 */
function clearLocalCaches() {
  try {
    for (const key of LOCAL_CACHE_KEYS) {
      localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage access errors in restricted browsing contexts
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [allProfiles, setAllProfiles] = useState<Profile[]>(() => getDefaultCoupleProfiles());
  const [loading, setLoading] = useState<boolean>(true);

  /**
   * Loads the couple profiles from Supabase and resolves the signed-in partner directly by Gmail.
   */
  const loadProfiles = useCallback(async (currentUserId?: string, currentUserEmail?: string) => {
    const defaults = getDefaultCoupleProfiles();

    if (!isSupabaseConfigured) {
      setAllProfiles(defaults);
      setProfile(matchCoupleProfileByEmail(defaults, currentUserId, currentUserEmail));
      return;
    }

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('partner_order', { ascending: true });

      if (error) {
        console.warn('Could not fetch profiles from Supabase:', error.message);
        setAllProfiles(defaults);
        setProfile(matchCoupleProfileByEmail(defaults, currentUserId, currentUserEmail));
        return;
      }

      if (data && data.length > 0) {
        // Restrict strictly to the two couple profiles so no extraneous auth users appear
        let couple = data
          .filter((p) => {
            const name = (p.display_name || '').toLowerCase();
            const email = (p.email || '').toLowerCase();
            return (
              email === 'shay.sinxx24@gmail.com' ||
              email === 'dikshapanwar2010@gmail.com' ||
              name.includes('cheeku') ||
              name.includes('chikki') ||
              p.id === '00000000-0000-0000-0000-000000000001' ||
              p.id === '00000000-0000-0000-0000-000000000002'
            );
          })
          .map((p) => normalizeProfile(p)!)
          .slice(0, 2);

        if (couple.length === 0) {
          couple = data.slice(0, 2).map((p) => normalizeProfile(p)!);
        } else if (couple.length === 1 && data.length > 1) {
          const second = data.find((p) => p.id !== couple[0].id);
          if (second) couple.push(normalizeProfile(second)!);
        }

        setAllProfiles(couple);

        if (currentUserId || currentUserEmail) {
          setProfile(matchCoupleProfileByEmail(couple, currentUserId, currentUserEmail));
        } else {
          setProfile(couple[0] || defaults[0]);
        }
      } else {
        setAllProfiles(defaults);
        setProfile(matchCoupleProfileByEmail(defaults, currentUserId, currentUserEmail));
      }
    } catch (err) {
      console.error('Error loading profiles:', err);
      setAllProfiles(defaults);
      setProfile(matchCoupleProfileByEmail(defaults, currentUserId, currentUserEmail));
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    // 1. Resolve initial persisted session and matching Gmail profile
    supabase.auth.getSession().then(async ({ data: { session: initialSession } }) => {
      setSession(initialSession);
      setUser(initialSession?.user ?? null);
      if (initialSession?.user) {
        await loadProfiles(initialSession.user.id, initialSession.user.email);
      } else {
        await loadProfiles();
      }
      setLoading(false);
    });

    // 2. Subscribe to auth state transitions (sign-in, token refresh, sign-out)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
      if (event === 'SIGNED_OUT') {
        clearLocalCaches();
      }
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (nextSession?.user) {
        await loadProfiles(nextSession.user.id, nextSession.user.email);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [loadProfiles]);

  const signOut = async () => {
    clearLocalCaches();
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setSession(null);
    setProfile(null);
  };

  const partnerProfile = allProfiles.find((p) => p.id !== profile?.id) || null;

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        allProfiles,
        partnerProfile,
        loading,
        isConfigured: isSupabaseConfigured,
        signOut,
        refreshProfiles: () => loadProfiles(user?.id, user?.email),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
