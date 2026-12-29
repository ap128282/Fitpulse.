'use client';

import { useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { pullPrograms, pullProfile, pushPrograms, pushProfile } from '@/lib/sync';
import { sanitizeProfile } from '@/lib/profile';
import { useHydrated, useStore } from '@/lib/store';

const OWNER_KEY = 'fitpulse-owner';

/**
 * Relie le profil au compte :
 * - à la connexion, le profil du compte est chargé (on saute le questionnaire de départ) ;
 * - sans profil sur le compte, le profil de cet appareil est envoyé ;
 * - si un AUTRE compte se connecte sur le même appareil, les données locales de l'ancien compte sont effacées,
 *   pour que deux personnes ne voient jamais les données de l'autre ;
 * - ensuite, chaque modification est sauvegardée.
 */
export default function AuthSync() {
  const hydrated = useHydrated();
  const profile = useStore((s) => s.profile);
  const customWorkouts = useStore((s) => s.customWorkouts);
  const schedule = useStore((s) => s.schedule);
  const userId = useRef<string | null>(null);
  const ready = useRef(false);

  useEffect(() => {
    if (!supabase || !hydrated) return;
    let active = true;

    const handle = async (uid: string | null) => {
      if (uid === userId.current) return;
      userId.current = uid;
      ready.current = false;
      if (!uid) return;

      let owner: string | null = null;
      try {
        owner = localStorage.getItem(OWNER_KEY);
      } catch {
        /* stockage indisponible */
      }
      if (owner && owner !== uid) {
        useStore.setState({
          history: [],
          bodyMetrics: [],
          profile: sanitizeProfile(undefined),
          active: null,
          restEndsAt: null,
          meals: [],
          plan: null,
          shoppingChecked: {},
          customWorkouts: [],
          schedule: {},
        });
      }
      try {
        localStorage.setItem(OWNER_KEY, uid);
      } catch {
        /* ignore */
      }

      const remote = await pullProfile();
      if (!active || userId.current !== uid) return;
      if (remote && typeof remote === 'object') {
        useStore.setState({ profile: sanitizeProfile({ ...(remote as object), onboarded: true }) });
      } else if (useStore.getState().profile.onboarded) {
        await pushProfile(useStore.getState().profile);
      }
      // Séances personnalisées : le compte fait foi ; sinon on envoie celles de cet appareil.
      const programs = (await pullPrograms()) as { customWorkouts?: unknown; schedule?: unknown } | null;
      if (!active || userId.current !== uid) return;
      if (programs && Array.isArray(programs.customWorkouts)) {
        useStore.getState().setCustomWorkouts(
          programs.customWorkouts as ReturnType<typeof useStore.getState>['customWorkouts'],
          (programs.schedule && typeof programs.schedule === 'object' ? programs.schedule : {}) as ReturnType<typeof useStore.getState>['schedule']
        );
      } else if (useStore.getState().customWorkouts.length > 0) {
        await pushPrograms({ customWorkouts: useStore.getState().customWorkouts, schedule: useStore.getState().schedule });
      }
      ready.current = true;
    };

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN' || event === 'SIGNED_OUT') {
        void handle(session?.user?.id ?? null);
      }
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [hydrated]);

  useEffect(() => {
    if (!supabase || !ready.current || !userId.current || !profile.onboarded) return;
    const id = setTimeout(() => void pushProfile(profile), 1500);
    return () => clearTimeout(id);
  }, [profile]);

  useEffect(() => {
    if (!supabase || !ready.current || !userId.current) return;
    const id = setTimeout(() => void pushPrograms({ customWorkouts, schedule }), 1500);
    return () => clearTimeout(id);
  }, [customWorkouts, schedule]);

  return null;
}
