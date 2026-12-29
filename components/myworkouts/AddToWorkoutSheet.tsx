'use client';

import { useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { useStore } from '@/lib/store';
import { EXERCISE_BY_SLUG } from '@/lib/exercises';

interface Props {
  slug: string;
  onClose: () => void;
  /** Ouvre l'éditeur de la séance (vue « Mes séances »). */
  onOpenWorkout: (id: string) => void;
}

/** « + Ajouter à une séance » : ajoute l'exercice à une séance existante ou crée une nouvelle séance avec lui. */
export default function AddToWorkoutSheet({ slug, onClose, onOpenWorkout }: Props) {
  const workouts = useStore((s) => s.customWorkouts);
  const addExerciseToCustom = useStore((s) => s.addExerciseToCustom);
  const createCustomWorkout = useStore((s) => s.createCustomWorkout);
  const [added, setAdded] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [created, setCreated] = useState<{ id: string; name: string } | null>(null);
  const exercise = EXERCISE_BY_SLUG[slug];

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 p-3" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Ajouter à une séance" className="card-cream max-h-[85vh] w-full max-w-md overflow-y-auto p-4" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-start justify-between gap-2">
          <div>
            <h3 className="font-display text-2xl font-bold uppercase leading-tight">Ajouter à une séance</h3>
            <p className="text-xs text-muted-ink">{exercise?.name}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Fermer" className="rounded-full p-1.5 text-muted-ink">
            <X size={20} />
          </button>
        </div>

        {workouts.length > 0 && (
          <>
            <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-muted-ink">Mes séances</p>
            <ul className="mb-4 space-y-1.5">
              {workouts.map((w) => {
                const done = added.includes(w.id);
                return (
                  <li key={w.id}>
                    <button
                      type="button"
                      onClick={() => {
                        if (addExerciseToCustom(w.id, slug)) setAdded((a) => [...a, w.id]);
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left ${done ? 'border-royal bg-royal text-white' : 'border-line-cream bg-white'}`}
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-bold">{w.name}</span>
                        <span className={`block text-xs ${done ? 'text-white/85' : 'text-muted-ink'}`}>
                          {w.exercises.length + (done ? 0 : 0)} exercice{w.exercises.length > 1 ? 's' : ''}
                        </span>
                      </span>
                      {done ? <Check size={18} strokeWidth={3} /> : <Plus size={18} className="text-royal" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}

        <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-muted-ink">Nouvelle séance avec cet exercice</p>
        {created ? (
          <div className="rounded-xl bg-white p-3 ring-1 ring-royal">
            <p className="text-sm font-bold">« {created.name} » créée.</p>
            <button
              type="button"
              className="btn-royal mt-2 w-full"
              onClick={() => {
                onOpenWorkout(created.id);
                onClose();
              }}
            >
              Ouvrir la séance
            </button>
          </div>
        ) : (
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const finalName = name.trim() || 'Nouvelle séance';
              const id = createCustomWorkout(finalName, slug);
              setCreated({ id, name: finalName });
            }}
          >
            <input
              value={name}
              onChange={(e) => setName(e.target.value.slice(0, 60))}
              placeholder="Nom (ex : Push maison)"
              aria-label="Nom de la nouvelle séance"
              className="min-w-0 flex-1 rounded-xl border border-line-cream bg-white px-3 py-3 text-ink focus:border-royal focus:outline-none focus:ring-2 focus:ring-royal/30"
            />
            <button type="submit" className="btn-royal !px-4">
              Créer
            </button>
          </form>
        )}

        <button type="button" onClick={onClose} className="btn-outline-cream mt-4 w-full">
          Terminé
        </button>
      </div>
    </div>
  );
}
