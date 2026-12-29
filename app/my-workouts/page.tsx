'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Play } from 'lucide-react';
import CalendarView from '@/components/myworkouts/CalendarView';
import CatalogueView from '@/components/myworkouts/CatalogueView';
import WorkoutsView from '@/components/myworkouts/WorkoutsView';
import { useHydrated, useStore } from '@/lib/store';

type View = 'catalogue' | 'seances' | 'calendrier';

const TABS: { id: View; label: string }[] = [
  { id: 'catalogue', label: 'Catalogue' },
  { id: 'seances', label: 'Mes séances' },
  { id: 'calendrier', label: 'Calendrier' },
];

export default function MyWorkoutsPage() {
  const hydrated = useHydrated();
  const active = useStore((s) => s.active);
  const [view, setView] = useState<View>('seances');
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const v = q.get('view');
    if (v === 'catalogue' || v === 'seances' || v === 'calendrier') setView(v);
    const w = q.get('w');
    if (w) {
      setView('seances');
      setEditingId(w);
    }
  }, []);

  if (!hydrated) return <div className="panel h-40 animate-pulse" aria-busy="true" />;

  const openWorkout = (id: string) => {
    setView('seances');
    setEditingId(id);
  };

  return (
    <div className="space-y-4">
      <header>
        <h1 className="font-display text-5xl font-extrabold uppercase leading-none">Mes séances</h1>
        <p className="mt-1 text-sm text-muted">Crée tes propres séances et programme ta semaine. Le Coach IA reste indépendant.</p>
      </header>

      {active && (
        <Link href="/workout" className="flex items-center justify-between gap-3 rounded-2xl border border-royal bg-panel p-3">
          <span className="min-w-0">
            <span className="block text-xs font-bold uppercase tracking-widest text-royal-light">Séance en cours</span>
            <span className="block truncate text-sm font-bold">{active.name}</span>
          </span>
          <span className="btn-royal shrink-0 !px-3 !py-2 text-xs">
            <Play size={14} />
            Reprendre
          </span>
        </Link>
      )}

      <div role="tablist" aria-label="Sections de Mes séances" className="grid grid-cols-3 gap-1 rounded-2xl border border-line bg-panel p-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={view === t.id}
            onClick={() => {
              setView(t.id);
              if (t.id !== 'seances') setEditingId(null);
            }}
            className={`rounded-xl py-2.5 text-sm font-bold transition ${view === t.id ? 'bg-royal text-white' : 'text-muted'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {view === 'catalogue' && <CatalogueView mode="browse" onOpenWorkout={openWorkout} />}
      {view === 'seances' && <WorkoutsView editingId={editingId} setEditingId={setEditingId} goToCatalogue={() => setView('catalogue')} />}
      {view === 'calendrier' && <CalendarView goToWorkouts={() => setView('seances')} />}
    </div>
  );
}
