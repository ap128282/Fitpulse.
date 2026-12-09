'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Play, X } from 'lucide-react';
import { useHydrated, useStore, ActiveWorkout } from '@/lib/store';
import { clearSnapshot, loadSnapshot, saveSnapshot } from '@/lib/backup';

interface Snapshot {
  savedAt: number;
  active: ActiveWorkout;
  restEndsAt: number | null;
  restTotal: number;
  restLabel: string;
}

const KEY = 'active-workout';
const MAX_AGE_MS = 12 * 3600 * 1000;

/**
 * Anti-crash : chaque modification de la séance est déjà enregistrée dans le localStorage (Zustand).
 * Ici on ajoute une copie de secours dans IndexedDB, on restaure la séance si elle a disparu
 * et on affiche un bandeau « Reprendre la séance » sur toutes les pages.
 */
export default function RecoveryGuard() {
  const hydrated = useHydrated();
  const pathname = usePathname();
  const active = useStore((s) => s.active);
  const restEndsAt = useStore((s) => s.restEndsAt);
  const restTotal = useStore((s) => s.restTotal);
  const restLabel = useStore((s) => s.restLabel);
  const [restored, setRestored] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  // Vrai une fois la vérification de la copie de secours terminée : on ne supprime rien avant, sinon on effacerait la copie qu'on veut lire.
  const [ready, setReady] = useState(false);
  const started = useRef(false);

  // 1) Au démarrage : restaurer la copie de secours si la séance en cours a disparu.
  useEffect(() => {
    if (!hydrated || started.current) return;
    started.current = true;
    if (useStore.getState().active) {
      setReady(true);
      return;
    }
    void loadSnapshot<Snapshot>(KEY)
      .then((snap) => {
        if (!snap || !snap.active || Date.now() - snap.savedAt > MAX_AGE_MS) return;
        if (useStore.getState().active) return;
        useStore.setState({
          active: snap.active,
          restEndsAt: snap.restEndsAt,
          restTotal: snap.restTotal,
          restLabel: snap.restLabel,
        });
        setRestored(true);
      })
      .finally(() => setReady(true));
  }, [hydrated]);

  // 2) À chaque modification : copie de secours (ou suppression quand la séance est terminée).
  useEffect(() => {
    if (!hydrated || !ready) return;
    if (!active) {
      void clearSnapshot(KEY);
      return;
    }
    const id = setTimeout(() => void saveSnapshot(KEY, { savedAt: Date.now(), active, restEndsAt, restTotal, restLabel } satisfies Snapshot), 250);
    return () => clearTimeout(id);
  }, [hydrated, ready, active, restEndsAt, restTotal, restLabel]);

  // 3) Quand l'application passe en arrière-plan ou se ferme : sauvegarde immédiate.
  useEffect(() => {
    const flush = () => {
      const s = useStore.getState();
      if (s.active) void saveSnapshot(KEY, { savedAt: Date.now(), active: s.active, restEndsAt: s.restEndsAt, restTotal: s.restTotal, restLabel: s.restLabel } satisfies Snapshot);
    };
    const onHide = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', flush);
    };
  }, []);

  if (!hydrated || !active || pathname.startsWith('/workout') || pathname.startsWith('/onboarding') || pathname.startsWith('/login') || dismissed) return null;

  const done = active.exercises.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0);
  const total = active.exercises.reduce((n, e) => n + e.sets.length, 0);

  return (
    <div className="fixed inset-x-3 top-3 z-50 mx-auto max-w-md" role="status">
      <div className="flex items-center gap-3 rounded-2xl border border-royal bg-panel p-3 shadow-2xl">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-widest text-royal-light">{restored ? 'Séance restaurée' : 'Séance en cours'}</p>
          <p className="truncate text-sm font-bold">
            {active.name} · {done}/{total} séries
          </p>
        </div>
        <Link href="/workout" className="btn-royal !px-3 !py-2 text-xs">
          <Play size={14} />
          Reprendre
        </Link>
        <button type="button" onClick={() => setDismissed(true)} aria-label="Masquer" className="rounded-full p-1 text-muted">
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
