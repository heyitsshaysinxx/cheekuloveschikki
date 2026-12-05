import { Profile } from '@/types/database';

/**
 * Fixed couple identity configuration mapped strictly by authenticated Gmail address.
 * Display names are derived directly from these emails across the entire application.
 */
export const COUPLE_IDENTITIES = [
  {
    id: '00000000-0000-0000-0000-000000000001',
    email: 'shay.sinxx24@gmail.com',
    display_name: 'Cheeku 🥰',
    partner_order: 1,
  },
  {
    id: '00000000-0000-0000-0000-000000000002',
    email: 'dikshapanwar2010@gmail.com',
    display_name: 'Chikki 🥰',
    partner_order: 2,
  },
] as const;

const EMAIL_TO_NAME_MAP: Record<string, string> = {
  'shay.sinxx24@gmail.com': 'Cheeku 🥰',
  'dikshapanwar2010@gmail.com': 'Chikki 🥰',
};

const ID_TO_IDENTITY_MAP: Record<string, (typeof COUPLE_IDENTITIES)[number]> = {
  '00000000-0000-0000-0000-000000000001': COUPLE_IDENTITIES[0],
  '00000000-0000-0000-0000-000000000002': COUPLE_IDENTITIES[1],
};

/**
 * Builds the default fallback Profile objects for offline/local-first safety.
 */
export function getDefaultCoupleProfiles(): Profile[] {
  const now = new Date().toISOString();
  return COUPLE_IDENTITIES.map((identity) => ({
    id: identity.id,
    email: identity.email,
    display_name: identity.display_name,
    partner_order: identity.partner_order,
    created_at: now,
  }));
}

/**
 * Resolves the fixed display name strictly from the user's Gmail or seeded profile ID.
 */
export function getFixedDisplayName(
  email?: string | null,
  fallbackName?: string | null,
  profileId?: string | null
): string {
  const normalizedEmail = email?.trim().toLowerCase();
  if (normalizedEmail && EMAIL_TO_NAME_MAP[normalizedEmail]) {
    return EMAIL_TO_NAME_MAP[normalizedEmail];
  }

  if (profileId && ID_TO_IDENTITY_MAP[profileId]) {
    return ID_TO_IDENTITY_MAP[profileId].display_name;
  }

  // Fallback heuristics for legacy cached records that used Cheeku/Chikki display names
  const lowerFallback = fallbackName?.toLowerCase() || '';
  if (lowerFallback.includes('chikki')) return 'Chikki 🥰';
  if (lowerFallback.includes('cheeku')) return 'Cheeku 🥰';

  return fallbackName || 'My Love';
}

/**
 * Normalizes a database Profile row so its display_name always reflects the fixed Gmail mapping.
 */
export function normalizeProfile(profile?: Profile | null): Profile | undefined {
  if (!profile) return undefined;
  const resolved = Array.isArray(profile) ? (profile[0] as Profile | undefined) : profile;
  if (!resolved) return undefined;

  return {
    ...resolved,
    display_name: getFixedDisplayName(resolved.email, resolved.display_name, resolved.id),
  };
}

/**
 * Matches an authenticated email against a list of database profiles, handling legacy placeholder emails gracefully.
 */
export function matchCoupleProfileByEmail(
  profiles: Profile[],
  userId?: string | null,
  userEmail?: string | null
): Profile | null {
  const normalizedEmail = userEmail?.trim().toLowerCase();

  // 1. Exact UUID match (if profiles.id matches auth.users.id)
  if (userId) {
    const byId = profiles.find((p) => p.id === userId);
    if (byId) return normalizeProfile(byId) || null;
  }

  // 2. Exact Gmail match (preferred when profiles use seeded UUIDs)
  if (normalizedEmail) {
    const byEmail = profiles.find((p) => p.email?.trim().toLowerCase() === normalizedEmail);
    if (byEmail) return normalizeProfile(byEmail) || null;

    // 3. Legacy DB fallback: map known Gmail to seeded partner_order / fixed UUID before SQL migration runs
    const fixedIdentity = COUPLE_IDENTITIES.find(
      (c) => c.email.toLowerCase() === normalizedEmail
    );
    if (fixedIdentity) {
      const byPartnerSlot =
        profiles.find((p) => p.id === fixedIdentity.id) ||
        profiles.find((p) => p.partner_order === fixedIdentity.partner_order);
      if (byPartnerSlot) {
        return {
          ...byPartnerSlot,
          email: fixedIdentity.email,
          display_name: fixedIdentity.display_name,
        };
      }

      return {
        id: fixedIdentity.id,
        email: fixedIdentity.email,
        display_name: fixedIdentity.display_name,
        partner_order: fixedIdentity.partner_order,
        created_at: new Date().toISOString(),
      };
    }
  }

  return normalizeProfile(profiles[0]) || null;
}
