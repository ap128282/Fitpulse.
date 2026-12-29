'use client';

import { useState } from 'react';
import { CalendarDays, Copy, Pencil, Play, Plus, Trash2 } from 'lucide-react';
import WorkoutEditor from './WorkoutEditor';
import { useLaunch } from './useLaunch';
import { useStore } from '@/lib/store';
import { MUSCLE_LABEL } from '@/lib/profile';
import { DAY_SHORT, daysOf, estimateMinutes, musclesOf } from '@/lib/myWorkouts';

interface Props {
  editingId: string | null;
  setEditingId: (id: string | null) => void;
  goToCatalogue: () => void;
}

export default function WorkoutsView({ editingId, setEditingId, goToCatalogue }: Props) {
  const workouts = useStore((s) => s.customWorkouts);
  const schedule = useStore((s) => s.schedule);
  const profile = useStore((s) => s.profile);
  const create = useStore((s) => s.createCustomWorkout);
  const duplicate = useStore((s) => s.duplicateCustomWorkout);
  const remove = useStore((s) => s.deleteCustomWorkout);
  const launch = useLaunch();
  const [message, setMessage] = useState('');

  if (editingId) return <WorkoutEditor id={editingId} onClose={() => setEditingId(null)} />;

  return (
    <div className="space-y-4">
      <button type="button" onClick={() => setEditingId(create())} className="btn-royal w-full">
        <Plus size={16} />
        Nouvelle séance
      </button>

      {message && (
        <p role="status" className="text-sm font-semibold text-ember">
          {message}
        </p>
      )}

      {workouts.length === 0 ? (
        <div className="panel p-6 text-center">
          <p className="font-bold">Aucune séance créée</p>
          <p className="mt-1 text-sm text-muted">Crée une séance vide, ou parcours le catalogue et ajoute-y tes exercices préférés : « Push maison », « Renfo jambes trail », « Full body express »…</p>
          <button type="button" onClick={goToCatalogue} className="btn-outline mt-4">
            Parcourir le catalogue
          </button>
        </div>
      ) : (
        <ul className="space-y-3">
          {workouts.map((w) => {
            const days = daysOf(w.id, schedule);
            const muscles = musclesOf(w).slice(0, 3);
            return (
              <li key={w.id} className="card-cream p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-2xl font-bold uppercase leading-tight">{w.name}</h3>
                    <p className="text-xs text-muted-ink tabular-nums">
                      {w.exercises.length} exercice{w.exercises.length > 1 ? 's' : ''} · environ {estimateMinutes(w, profile)} min
                    </p>
                  </div>
                </div>

                <div className="mt-2 flex flex-wrap gap-1.5">
                  {muscles.map((m) => (
                    <span key={m} className="rounded-full bg-ink px-2 py-0.5 text-[11px] font-semibold text-white">
                      {MUSCLE_LABEL[m]}
                    </span>
                  ))}
                  {days.length > 0 && (
                    <span className="flex items-center gap-1 rounded-full bg-royal px-2 py-0.5 text-[11px] font-semibold text-white">
                      <CalendarDays size={11} />
                      {days.map((d) => DAY_SHORT[d]).join(' · ')}
                    </span>
                  )}
                </div>

                <div className="mt-3 grid grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const r = launch(w.id);
                      setMessage(r === 'empty' ? `« ${w.name} » est vide : ajoute au moins un exercice.` : '');
                    }}
                    className="btn-royal col-span-2 !px-2 !py-2.5 text-sm"
                  >
                    <Play size={15} />
                    Lancer
                  </button>
                  <button type="button" onClick={() => setEditingId(w.id)} className="btn-outline-cream !px-2 !py-2.5" aria-label={`Modifier ${w.name}`}>
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const id = duplicate(w.id);
                      if (id) setEditingId(id);
                    }}
                    className="btn-outline-cream !px-2 !py-2.5"
                    aria-label={`Dupliquer ${w.name}`}
                  >
                    <Copy size={15} />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Supprimer la séance « ${w.name} » ? Elle sera aussi retirée de ton calendrier.`)) remove(w.id);
                  }}
                  className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-ember"
                >
                  <Trash2 size={13} />
                  Supprimer
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
