'use client';

import { useMemo, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, Plus, Play, Sparkles, Trash2, X } from 'lucide-react';
import ExerciseDemo from '@/components/ExerciseDemo';
import CatalogueView from './CatalogueView';
import NumInput from './NumInput';
import { useLaunch } from './useLaunch';
import { useStore } from '@/lib/store';
import { DIFFICULTY_LABEL, EXERCISE_BY_SLUG, GEAR_LABEL } from '@/lib/exercises';
import { MUSCLE_LABEL } from '@/lib/profile';
import { DAY_SHORT, daysOf, estimateMinutes } from '@/lib/myWorkouts';
import { LoadItemInput, suggestLoads } from '@/lib/loadSuggest';
import type { CustomExercise, LoadSuggestion } from '@/lib/types';

interface Props {
  id: string;
  onClose: () => void;
}

export default function WorkoutEditor({ id, onClose }: Props) {
  const workout = useStore((s) => s.customWorkouts.find((w) => w.id === id));
  const profile = useStore((s) => s.profile);
  const history = useStore((s) => s.history);
  const schedule = useStore((s) => s.schedule);
  const rename = useStore((s) => s.renameCustomWorkout);
  const update = useStore((s) => s.updateCustomExercise);
  const remove = useStore((s) => s.removeCustomExercise);
  const move = useStore((s) => s.moveCustomExercise);
  const addExercise = useStore((s) => s.addExerciseToCustom);
  const assign = useStore((s) => s.assignToDay);
  const unassign = useStore((s) => s.unassignFromDay);
  const launch = useLaunch();

  const [picker, setPicker] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const minutes = useMemo(() => (workout ? estimateMinutes(workout, profile) : 0), [workout, profile]);

  if (!workout) {
    return (
      <div className="space-y-3">
        <button type="button" onClick={onClose} className="btn-outline !px-3 !py-2 text-sm">
          <ArrowLeft size={16} />
          Mes séances
        </button>
        <p className="panel p-4 text-center text-sm text-muted">Cette séance n&apos;existe plus.</p>
      </div>
    );
  }

  const days = daysOf(workout.id, schedule);
  const totalSets = workout.exercises.reduce((n, e) => n + e.sets, 0);

  const apply = (list: LoadSuggestion[], only?: string) => {
    for (const ex of workout.exercises) {
      if (only && ex.id !== only) continue;
      const s = list.find((x) => x.slug === ex.slug);
      if (!s) continue;
      update(workout.id, ex.id, {
        weight: s.weight,
        mode: 'ia',
        aiReason: s.why,
        ...(s.sets ? { sets: s.sets } : {}),
        ...(s.reps ? { reps: s.reps } : {}),
        ...(s.restSeconds ? { restSeconds: s.restSeconds } : {}),
      });
    }
  };

  const ask = async (only?: CustomExercise) => {
    const source = only ? [only] : workout.exercises;
    const seen = new Set<string>();
    const items: LoadItemInput[] = [];
    for (const ex of source) {
      if (seen.has(ex.slug)) continue;
      seen.add(ex.slug);
      items.push({ slug: ex.slug, sets: ex.sets, reps: ex.reps });
    }
    if (items.length === 0) return;
    setBusy(only ? only.id : 'all');
    setMessage('');
    const res = await suggestLoads(items, profile, history);
    apply(res.suggestions, only?.id);
    setMessage(
      res.source === 'gemini'
        ? 'Charges suggérées par le coach IA d’après ton profil et ton historique. Tu peux toutes les modifier.'
        : 'Coach IA indisponible : estimation automatique appliquée (ton niveau et ton historique). Tu peux la modifier.'
    );
    setBusy(null);
  };

  const run = () => {
    const r = launch(workout.id);
    if (r === 'empty') setMessage('Ajoute au moins un exercice avant de lancer la séance.');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={onClose} className="btn-outline !px-3 !py-2 text-sm">
          <ArrowLeft size={16} />
          Mes séances
        </button>
        <button type="button" onClick={run} className="btn-royal !px-4 !py-2 text-sm">
          <Play size={16} />
          Lancer
        </button>
      </div>

      <section className="panel space-y-3 p-4">
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-muted">Nom de la séance</span>
          <input value={workout.name} onChange={(e) => rename(workout.id, e.target.value)} className="field font-display text-2xl font-bold uppercase" maxLength={60} placeholder="Ex : Push maison" />
        </label>
        <p className="text-xs text-muted tabular-nums">
          {workout.exercises.length} exercice{workout.exercises.length > 1 ? 's' : ''} · {totalSets} séries · environ {minutes} min (échauffement et repos compris)
        </p>

        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted">Programmer cette séance</p>
          <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="Jours de la semaine">
            {DAY_SHORT.map((d, i) => {
              const on = days.includes(i);
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={on}
                  onClick={() => (on ? unassign(i, workout.id) : assign(i, workout.id))}
                  className={`rounded-xl border py-2.5 text-xs font-bold transition ${on ? 'border-royal bg-royal text-white' : 'border-line text-muted'}`}
                >
                  {d}
                </button>
              );
            })}
          </div>
        </div>

        <button type="button" onClick={() => ask()} disabled={busy !== null || workout.exercises.length === 0} className="btn-white w-full disabled:opacity-40">
          <Sparkles size={16} className="text-royal" />
          {busy === 'all' ? 'Le coach calcule…' : 'Remplir toute la séance avec l’IA'}
        </button>
        {message && (
          <p role="status" className="text-xs text-royal-light">
            {message}
          </p>
        )}
      </section>

      {workout.exercises.length === 0 && (
        <p className="panel p-5 text-center text-sm text-muted">Cette séance est vide. Ajoute ton premier exercice depuis le catalogue.</p>
      )}

      <ul className="space-y-3">
        {workout.exercises.map((ex, i) => {
          const meta = EXERCISE_BY_SLUG[ex.slug];
          if (!meta) return null;
          const hold = meta.unit === 'sec';
          const patch = (p: Partial<Omit<CustomExercise, 'id' | 'slug'>>) => update(workout.id, ex.id, p);
          return (
            <li key={ex.id} className="card-cream p-3">
              <div className="flex items-start gap-3">
                <ExerciseDemo imageId={meta.imageId} name={meta.name} variant="thumb" />
                <div className="min-w-0 flex-1">
                  <p className="font-display text-xl font-bold uppercase leading-tight">{meta.name}</p>
                  <p className="text-xs text-muted-ink">
                    {MUSCLE_LABEL[meta.muscle]} · {GEAR_LABEL[meta.gear]} · {DIFFICULTY_LABEL[meta.difficulty]}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col gap-1">
                  <div className="flex gap-1">
                    <button type="button" onClick={() => move(workout.id, ex.id, -1)} disabled={i === 0} aria-label="Monter" className="rounded-lg border border-line-cream bg-white p-1.5 disabled:opacity-30">
                      <ArrowUp size={14} />
                    </button>
                    <button type="button" onClick={() => move(workout.id, ex.id, 1)} disabled={i === workout.exercises.length - 1} aria-label="Descendre" className="rounded-lg border border-line-cream bg-white p-1.5 disabled:opacity-30">
                      <ArrowDown size={14} />
                    </button>
                    <button type="button" onClick={() => remove(workout.id, ex.id)} aria-label={`Retirer ${meta.name}`} className="rounded-lg border border-line-cream bg-white p-1.5 text-ember">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2">
                <label className="block">
                  <span className="mb-1 block text-[11px] font-bold uppercase text-muted-ink">Séries</span>
                  <NumInput value={ex.sets} min={1} max={10} onChange={(v) => patch({ sets: v })} label={`Séries : ${meta.name}`} />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11px] font-bold uppercase text-muted-ink">{hold ? 'Secondes' : 'Reps'}</span>
                  <NumInput value={ex.reps} min={1} max={hold ? 300 : 100} onChange={(v) => patch({ reps: v })} label={`${hold ? 'Secondes' : 'Répétitions'} : ${meta.name}`} />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11px] font-bold uppercase text-muted-ink">Repos (s)</span>
                  <NumInput value={ex.restSeconds} min={15} max={600} onChange={(v) => patch({ restSeconds: v })} label={`Repos en secondes : ${meta.name}`} />
                </label>
              </div>

              <div className="mt-3 rounded-xl bg-white p-2.5 ring-1 ring-line-cream">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase text-muted-ink">Charge</p>
                  <div role="group" aria-label={`Mode de charge : ${meta.name}`} className="flex gap-1 rounded-lg bg-cream p-0.5">
                    {(['manuel', 'ia'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        aria-pressed={ex.mode === m}
                        onClick={() => patch({ mode: m })}
                        className={`rounded-md px-2.5 py-1 text-xs font-bold ${ex.mode === m ? 'bg-royal text-white' : 'text-muted-ink'}`}
                      >
                        {m === 'manuel' ? 'Manuelle' : 'Suggérée IA'}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <div className="w-24">
                    <NumInput value={ex.weight} min={0} max={600} decimals onChange={(v) => patch({ weight: v, mode: 'manuel', aiReason: undefined })} label={`Charge en kg : ${meta.name}`} />
                  </div>
                  <span className="text-sm text-muted-ink">kg {ex.weight === 0 ? '(poids du corps)' : ''}</span>
                  <button type="button" onClick={() => ask(ex)} disabled={busy !== null} className="btn-outline-cream ml-auto !px-3 !py-2 text-xs disabled:opacity-40">
                    <Sparkles size={14} className="text-royal" />
                    {busy === ex.id ? 'Calcul…' : 'Suggérer par l’IA'}
                  </button>
                </div>
                {ex.mode === 'ia' && ex.aiReason && <p className="mt-2 text-xs text-royal">{ex.aiReason}</p>}
              </div>

              <label className="mt-3 block">
                <span className="mb-1 block text-[11px] font-bold uppercase text-muted-ink">Notes</span>
                <textarea
                  value={ex.note}
                  onChange={(e) => patch({ note: e.target.value.slice(0, 200) })}
                  rows={2}
                  placeholder="Ex : tempo lent, prise serrée, banc à 30°…"
                  className="w-full rounded-lg border border-line-cream bg-white px-2.5 py-2 text-sm text-ink focus:border-royal focus:outline-none focus:ring-2 focus:ring-royal/30"
                />
              </label>
            </li>
          );
        })}
      </ul>

      <button type="button" onClick={() => setPicker(true)} className="btn-outline w-full">
        <Plus size={16} />
        Ajouter un exercice
      </button>

      {picker && (
        <div className="fixed inset-0 z-[60] overflow-y-auto bg-ink p-4" role="dialog" aria-modal="true" aria-label="Ajouter un exercice">
          <div className="mx-auto max-w-md pb-24">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-3xl font-extrabold uppercase">Ajouter un exercice</h2>
              <button type="button" onClick={() => setPicker(false)} aria-label="Fermer" className="rounded-full p-2 text-muted">
                <X size={22} />
              </button>
            </div>
            <CatalogueView mode="pick" onPick={(slug) => addExercise(workout.id, slug)} />
            <button type="button" onClick={() => setPicker(false)} className="btn-royal fixed inset-x-4 bottom-4 mx-auto max-w-md">
              Terminé ({workout.exercises.length} exercice{workout.exercises.length > 1 ? 's' : ''})
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
