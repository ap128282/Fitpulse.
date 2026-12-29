'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/lib/store';

export type LaunchResult = 'ok' | 'empty' | 'cancel';

/**
 * Lance une séance personnalisée dans le lecteur existant (WorkoutLogger) : même chrono de repos,
 * même écran maintenu allumé, même sauvegarde anti-crash, même calculateur de disques.
 */
export function useLaunch(): (id: string) => LaunchResult {
  const router = useRouter();
  const active = useStore((s) => s.active);
  const startCustomWorkout = useStore((s) => s.startCustomWorkout);

  return useCallback(
    (id: string) => {
      if (active && !window.confirm('Une séance est déjà en cours. La remplacer par celle-ci ? Les séries déjà saisies seront perdues.')) return 'cancel';
      if (!startCustomWorkout(id)) return 'empty';
      router.push('/workout');
      return 'ok';
    },
    [active, router, startCustomWorkout]
  );
}
