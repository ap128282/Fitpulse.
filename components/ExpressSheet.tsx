'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { BatteryLow, Clock, Info, Play, Plane, RefreshCw, Timer, X, Zap } from 'lucide-react';
import ExerciseDemo from './ExerciseDemo';
import { useStore } from '@/lib/store';
import { EXPRESS_META, ExpressContext, ExpressResult, generateExpress, regenerateExpress } from '@/lib/express';
import { MUSCLE_LABEL } from '@/lib/profile';

const OPTIONS: { id: ExpressContext; Icon: typeof Clock }[] = [
  { id: 'court', Icon: Clock },
  { id: 'fatigue', Icon: BatteryLow },
  { id: 'deplacement', Icon: Plane },
];

const min = (sec: number) => Math.max(1, Math.round(sec / 60));
const fmt = (n: number) => String(Number(n.toFixed(2))).replace('.', ',');

/** Séance Express : un tap sur le contexte génère tout de suite une séance de 15 à 20 minutes. */
export default function ExpressSheet({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const profile = useStore((s) => s.profile);
  const history = useStore((s) => s.history);
  const startWorkout = useStore((s) => s.startWorkout);

  const [context, setContext] = useState<ExpressContext | null>(null);
  const [result, setResult] = useState<ExpressResult | null>(null);

  const pick = (c: ExpressContext) => {
    setContext(c);
    setResult(generateExpress(c, profile, history));
  };

  const launch = () => {
    if (!result) return;
    startWorkout(result.workout);
    onClose();
    router.push('/workout');
  };

  const b = result?.workout.budget;

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 p-3" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Séance Express" className="card-cream max-h-[90vh] w-full max-w-md overflow-y-auto p-4" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-start justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 font-display text-3xl font-extrabold uppercase leading-none">
              <Zap size={22} className="text-royal" />
              Séance Express
            </h3>
            <p className="mt-1 text-xs text-muted-ink">15 à 20 minutes, échauffement, séries et repos inclus.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Fermer" className="rounded-full p-1.5 text-muted-ink">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-2" role="group" aria-label="Contexte">
          {OPTIONS.map(({ id, Icon }) => {
            const on = context === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={on}
                onClick={() => pick(id)}
                className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition ${on ? 'border-royal bg-royal text-white' : 'border-line-cream bg-white text-ink'}`}
              >
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${on ? 'bg-white/20' : 'bg-ink text-white'}`}>
                  <Icon size={20} />
                </span>
                <span className="min-w-0">
                  <span className="block font-bold">{EXPRESS_META[id].title}</span>
                  <span className={`block text-xs ${on ? 'text-white/85' : 'text-muted-ink'}`}>{EXPRESS_META[id].desc}</span>
                </span>
              </button>
            );
          })}
        </div>

        {result && b && (
          <div className="mt-4" aria-live="polite">
            <div className="mb-2 flex items-baseline justify-between">
              <p className="font-display text-2xl font-bold uppercase leading-tight">{result.workout.name}</p>
              <p className="text-sm font-bold tabular-nums text-royal">{min(b.totalSec)} min</p>
            </div>

            <ul className="space-y-2">
              {result.workout.exercises.map((e) => (
                <li key={e.slug} className="flex items-center gap-3">
                  <ExerciseDemo imageId={e.imageId} name={e.name} variant="thumb" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{e.name}</p>
                    <p className="text-xs tabular-nums text-muted-ink">
                      {e.sets.length} × {e.repRange[0]}–{e.repRange[1]}
                      {e.unit === 'sec' ? ' s' : ''} · repos {e.restSeconds} s
                    </p>
                  </div>
                  <p className="shrink-0 text-xs font-bold tabular-nums">{e.unit === 'sec' ? 'maintien' : e.sets[0].weight > 0 ? `${fmt(e.sets[0].weight)} kg` : 'PDC'}</p>
                </li>
              ))}
            </ul>

            <div className="mt-3 rounded-xl bg-ink p-2.5 text-xs text-white">
              <p className="mb-0.5 flex items-center gap-1.5 font-bold">
                <Timer size={13} className="text-royal-light" />
                Budget temps : {min(b.totalSec)} min sur {min(b.targetSec)}
              </p>
              <p className="tabular-nums text-muted">
                Échauffement {min(b.warmupSec)} · séries {min(b.workSec)} · repos {min(b.restSec)} · transitions {min(b.transitionSec)} min
              </p>
              {b.notes.map((n) => (
                <p key={n} className="mt-1 text-royal-light">
                  {n}
                </p>
              ))}
            </div>

            {result.workout.rationale && (
              <p className="mt-2 flex gap-2 text-xs text-muted-ink">
                <Info size={14} className="mt-0.5 shrink-0" />
                {result.workout.rationale}
              </p>
            )}
            {result.avoided.length > 0 && (
              <p className="mt-1 text-xs font-semibold text-muted-ink">
                Fatigue prise en compte : {result.avoided.map((m) => MUSCLE_LABEL[m].toLowerCase()).join(', ')} évité{result.avoided.length > 1 ? 's' : ''} (indicatif).
              </p>
            )}

            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => context && setResult(regenerateExpress(context, profile, history))} className="btn-outline-cream flex-1 !py-2.5 text-sm">
                <RefreshCw size={15} />
                Autre
              </button>
              <button type="button" onClick={launch} className="btn-royal flex-[2] !py-2.5">
                <Play size={16} />
                Lancer
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
