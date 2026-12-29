'use client';

import { useMemo, useState } from 'react';
import { Check, Play, X } from 'lucide-react';
import { useLaunch } from './useLaunch';
import { useStore } from '@/lib/store';
import { EXERCISE_BY_SLUG } from '@/lib/exercises';
import { MUSCLE_LABEL } from '@/lib/profile';
import { DAY_NAMES, doneThisWeek, estimateMinutes, musclesOf, todayIndex, workoutsOnDay } from '@/lib/myWorkouts';

const fmt = (n: number) => String(Number(n.toFixed(2))).replace('.', ',');

interface Props {
  goToWorkouts: () => void;
}

/** Programme de la semaine : une ou plusieurs séances par jour, déplaçables, lançables en un tap. */
export default function CalendarView({ goToWorkouts }: Props) {
  const workouts = useStore((s) => s.customWorkouts);
  const schedule = useStore((s) => s.schedule);
  const profile = useStore((s) => s.profile);
  const history = useStore((s) => s.history);
  const assign = useStore((s) => s.assignToDay);
  const unassign = useStore((s) => s.unassignFromDay);
  const moveAssignment = useStore((s) => s.moveAssignment);
  const launch = useLaunch();
  const [message, setMessage] = useState('');

  const today = todayIndex();
  const todays = useMemo(() => workoutsOnDay(today, schedule, workouts), [today, schedule, workouts]);
  const planned = useMemo(() => Object.values(schedule).reduce((n, ids) => n + ids.filter((id) => workouts.some((w) => w.id === id)).length, 0), [schedule, workouts]);

  const run = (id: string, name: string) => {
    const r = launch(id);
    setMessage(r === 'empty' ? `« ${name} » est vide : ajoute au moins un exercice.` : '');
  };

  if (workouts.length === 0) {
    return (
      <div className="panel p-6 text-center">
        <p className="font-bold">Crée d&apos;abord une séance</p>
        <p className="mt-1 text-sm text-muted">Ton calendrier se remplit avec les séances que tu as créées.</p>
        <button type="button" onClick={goToWorkouts} className="btn-royal mt-4">
          Créer une séance
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Séance du jour */}
      <section className="card-cream overflow-hidden" aria-label="Séance du jour">
        <div className="tricolor h-1.5" />
        <div className="p-4">
          <p className="text-xs font-bold uppercase tracking-widest text-royal">Aujourd&apos;hui · {DAY_NAMES[today]}</p>
          {todays.length === 0 ? (
            <p className="mt-1 text-sm text-muted-ink">Aucune séance personnelle prévue aujourd&apos;hui.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {todays.map((w) => {
                const done = doneThisWeek(w.id, today, history);
                return (
                  <li key={w.id} className="flex items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-2xl font-bold uppercase leading-tight">{w.name}</p>
                      <p className="text-xs text-muted-ink">
                        {w.exercises.length} exercice{w.exercises.length > 1 ? 's' : ''} · environ {estimateMinutes(w, profile)} min
                        {done && <span className="ml-1 font-bold text-royal">· faite</span>}
                      </p>
                    </div>
                    <button type="button" onClick={() => run(w.id, w.name)} className="btn-royal shrink-0 !px-4 !py-2.5">
                      <Play size={16} />
                      Lancer
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {message && (
        <p role="status" className="text-sm font-semibold text-ember">
          {message}
        </p>
      )}

      <p className="text-xs text-muted" aria-live="polite">
        {planned} séance{planned > 1 ? 's' : ''} programmée{planned > 1 ? 's' : ''} cette semaine
      </p>

      {/* Semaine */}
      <ol className="space-y-3">
        {DAY_NAMES.map((name, day) => {
          const list = workoutsOnDay(day, schedule, workouts);
          const addable = workouts.filter((w) => !list.some((x) => x.id === w.id));
          const isToday = day === today;
          return (
            <li key={name} className={`panel p-3 ${isToday ? 'ring-2 ring-royal' : ''}`}>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="font-display text-xl font-bold uppercase">
                  {name}
                  {isToday && <span className="ml-2 rounded-full bg-royal px-2 py-0.5 align-middle font-sans text-[10px] font-bold normal-case">aujourd&apos;hui</span>}
                </h3>
                <span className="text-xs text-muted">{list.length === 0 ? 'Repos' : `${list.length} séance${list.length > 1 ? 's' : ''}`}</span>
              </div>

              <ul className="space-y-2">
                {list.map((w) => {
                  const done = doneThisWeek(w.id, day, history);
                  const muscles = musclesOf(w).slice(0, 3);
                  return (
                    <li key={w.id} className="rounded-xl bg-ink p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-bold">{w.name}</p>
                          <p className="text-xs text-muted">
                            {w.exercises.length} exercice{w.exercises.length > 1 ? 's' : ''} · ~{estimateMinutes(w, profile)} min
                            {muscles.length > 0 && ` · ${muscles.map((m) => MUSCLE_LABEL[m].toLowerCase()).join(', ')}`}
                          </p>
                        </div>
                        {done && (
                          <span className="flex shrink-0 items-center gap-1 rounded-full bg-royal px-2 py-0.5 text-[11px] font-bold">
                            <Check size={11} strokeWidth={3} />
                            Faite
                          </span>
                        )}
                      </div>

                      <details className="mt-2">
                        <summary className="cursor-pointer list-none text-xs font-semibold text-royal-light">Voir les exercices prévus</summary>
                        <ul className="mt-1.5 space-y-1 text-xs text-muted">
                          {w.exercises.map((ce) => {
                            const e = EXERCISE_BY_SLUG[ce.slug];
                            if (!e) return null;
                            return (
                              <li key={ce.id} className="flex justify-between gap-2">
                                <span className="truncate text-white/90">{e.name}</span>
                                <span className="shrink-0 tabular-nums">
                                  {ce.sets} × {ce.reps}
                                  {e.unit === 'sec' ? ' s' : ''}
                                  {ce.weight > 0 ? ` · ${fmt(ce.weight)} kg` : ''}
                                </span>
                              </li>
                            );
                          })}
                          {w.exercises.length === 0 && <li>Séance vide.</li>}
                        </ul>
                      </details>

                      <div className="mt-3 flex items-center gap-2">
                        <button type="button" onClick={() => run(w.id, w.name)} className="btn-royal !px-3 !py-2 text-xs">
                          <Play size={13} />
                          Lancer
                        </button>
                        <label className="flex-1">
                          <span className="sr-only">Déplacer {w.name} vers un autre jour</span>
                          <select
                            value=""
                            onChange={(e) => {
                              if (e.target.value !== '') moveAssignment(w.id, day, Number(e.target.value));
                            }}
                            className="w-full rounded-xl border border-line bg-panel px-2 py-2 text-xs font-semibold text-white"
                          >
                            <option value="">Déplacer vers…</option>
                            {DAY_NAMES.map((n, d) => (d === day ? null : <option key={n} value={d}>{n}</option>))}
                          </select>
                        </label>
                        <button type="button" onClick={() => unassign(day, w.id)} aria-label={`Retirer ${w.name} de ${name}`} className="rounded-xl border border-line p-2 text-muted">
                          <X size={15} />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {addable.length > 0 && (
                <label className="mt-2 block">
                  <span className="sr-only">Ajouter une séance le {name}</span>
                  <select
                    value=""
                    onChange={(e) => {
                      if (e.target.value) assign(day, e.target.value);
                    }}
                    className="w-full rounded-xl border border-dashed border-line bg-transparent px-3 py-2.5 text-sm font-semibold text-royal-light"
                  >
                    <option value="">+ Ajouter une séance</option>
                    {addable.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </li>
          );
        })}
      </ol>

      <p className="text-center text-xs text-muted">Ce programme est indépendant du planning du Coach IA, qui n&apos;est jamais modifié.</p>
    </div>
  );
}
