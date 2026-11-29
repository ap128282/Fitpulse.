'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ChevronRight, Search, Trophy } from 'lucide-react';
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useHydrated, useStore } from '@/lib/store';
import { exerciseTimeline, summarizeExercises } from '@/lib/exerciseHistory';
import { EXERCISE_BY_SLUG } from '@/lib/exercises';
import { MUSCLE_LABEL } from '@/lib/profile';
import type { Muscle } from '@/lib/types';

const BLUE = '#1A56DB';
const RED = '#E11D48';
const WHITE = '#FFFFFF';

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const fmt = (n: number) => String(Number(n.toFixed(2))).replace('.', ',');
const day = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: '2-digit' });
const shortDay = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });

export default function HistoryPage() {
  const hydrated = useHydrated();
  const history = useStore((s) => s.history);

  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  const [slug, setSlug] = useState<string | null>(null);

  useEffect(() => {
    const e = new URLSearchParams(window.location.search).get('e');
    if (e) setSlug(e);
  }, []);

  const exercises = useMemo(() => summarizeExercises(history), [history]);
  const muscles = useMemo(() => Array.from(new Set(exercises.map((e) => e.muscle))), [exercises]);
  const filtered = useMemo(() => {
    const q = norm(query.trim());
    return exercises.filter((e) => (!muscle || e.muscle === muscle) && (!q || norm(e.name).includes(q)));
  }, [exercises, muscle, query]);

  const rows = useMemo(() => (slug ? exerciseTimeline(history, slug) : []), [history, slug]);

  if (!hydrated) return <div className="panel h-40 animate-pulse" aria-busy="true" />;

  // ---------------------------------------------------------------- Détail d'un exercice
  if (slug) {
    const meta = EXERCISE_BY_SLUG[slug];
    const name = exercises.find((e) => e.slug === slug)?.name ?? meta?.name ?? slug;
    const hold = meta?.unit === 'sec';

    if (rows.length === 0) {
      return (
        <div className="space-y-4">
          <button type="button" onClick={() => setSlug(null)} className="btn-outline !px-3 !py-2 text-sm">
            <ArrowLeft size={16} />
            Tous les exercices
          </button>
          <p className="panel p-5 text-center text-sm text-muted">Aucun historique pour cet exercice.</p>
        </div>
      );
    }

    const first = rows[0];
    const last = rows[rows.length - 1];
    const bestE1 = Math.max(...rows.map((r) => r.bestE1rm));
    const totalVolume = rows.reduce((n, r) => n + r.volume, 0);
    const chart = rows.map((r) => ({
      date: shortDay(r.date),
      charge: r.maxWeight,
      e1rm: r.bestE1rm,
      volume: r.volume,
      duree: r.maxReps,
    }));

    return (
      <div className="space-y-5">
        <button type="button" onClick={() => setSlug(null)} className="btn-outline !px-3 !py-2 text-sm">
          <ArrowLeft size={16} />
          Tous les exercices
        </button>

        <header>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted">{meta ? MUSCLE_LABEL[meta.muscle] : ''}</p>
          <h1 className="font-display text-4xl font-extrabold uppercase leading-none">{name}</h1>
        </header>

        <section className="card-cream overflow-hidden" aria-label="Résumé">
          <div className="tricolor h-1.5" />
          <div className="p-4">
            <p className="text-xs font-bold uppercase tracking-widest text-royal">{hold ? 'Durée maximale tenue' : 'Progression de la charge'}</p>
            <p className="font-display text-4xl font-extrabold tabular-nums">
              {hold ? (
                <>
                  {first.maxReps} s <span className="text-muted-ink">→</span> {last.maxReps} s
                </>
              ) : (
                <>
                  {fmt(first.maxWeight)} kg <span className="text-muted-ink">→</span> {fmt(last.maxWeight)} kg
                </>
              )}
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-white p-2.5 ring-1 ring-line-cream">
                <p className="font-display text-2xl font-bold tabular-nums">{rows.length}</p>
                <p className="text-[11px] text-muted-ink">séances</p>
              </div>
              <div className="rounded-xl bg-ember p-2.5 text-white">
                <p className="flex items-center justify-center gap-1 font-display text-2xl font-bold tabular-nums">
                  {!hold && <Trophy size={14} />}
                  {hold ? '—' : fmt(bestE1)}
                </p>
                <p className="text-[11px] text-white/85">{hold ? 'pas de 1RM' : '1RM estimé (kg)'}</p>
              </div>
              <div className="rounded-xl bg-royal p-2.5 text-white">
                <p className="font-display text-2xl font-bold tabular-nums">{hold ? '—' : totalVolume.toLocaleString('fr-FR')}</p>
                <p className="text-[11px] text-white/85">{hold ? 'sans volume' : 'kg de volume cumulé'}</p>
              </div>
            </div>
          </div>
        </section>

        <section className="panel p-4" aria-label="Graphique de progression">
          <h2 className="mb-3 font-display text-2xl font-bold uppercase">{hold ? 'Durée dans le temps' : 'Charge et 1RM dans le temps'}</h2>
          {rows.length < 2 ? (
            <p className="py-8 text-center text-sm text-muted">Fais cet exercice une deuxième fois pour voir la courbe de progression.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chart} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="#2E3A47" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" stroke="#9AA6B5" fontSize={11} tickLine={false} />
                  <YAxis yAxisId="left" stroke="#9AA6B5" fontSize={11} tickLine={false} axisLine={false} domain={['dataMin - 2', 'dataMax + 2']} />
                  {!hold && <YAxis yAxisId="right" orientation="right" hide />}
                  <Tooltip
                    contentStyle={{ background: '#0B0C10', border: '1px solid #2E3A47', borderRadius: 12, color: '#FFFFFF', fontSize: 12 }}
                    labelStyle={{ color: '#9AA6B5' }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  {hold ? (
                    <Line yAxisId="left" type="monotone" dataKey="duree" name="Durée max (s)" stroke={BLUE} strokeWidth={3} dot={{ r: 3, fill: WHITE }} />
                  ) : (
                    <>
                      <Bar yAxisId="right" dataKey="volume" name="Volume (kg)" fill={WHITE} fillOpacity={0.22} radius={[4, 4, 0, 0]} />
                      <Line yAxisId="left" type="monotone" dataKey="charge" name="Charge max (kg)" stroke={BLUE} strokeWidth={3} dot={{ r: 3, fill: BLUE }} />
                      <Line yAxisId="left" type="monotone" dataKey="e1rm" name="1RM estimé (kg)" stroke={RED} strokeWidth={3} dot={{ r: 3, fill: RED }} />
                    </>
                  )}
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section aria-label="Historique des séances">
          <h2 className="mb-2 font-display text-2xl font-bold uppercase">Historique complet</h2>
          <ul className="space-y-2">
            {[...rows].reverse().map((r, i, arr) => {
              const older = arr[i + 1];
              const delta = older ? Number((r.maxWeight - older.maxWeight).toFixed(2)) : null;
              return (
                <li key={r.sessionId} className="card-cream p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold">{day(r.date)}</p>
                      <p className="truncate text-xs text-muted-ink">{r.sessionName}</p>
                    </div>
                    <div className="text-right">
                      {!hold && <p className="font-display text-xl font-bold tabular-nums">{r.volume.toLocaleString('fr-FR')} kg</p>}
                      {!hold && delta !== null && delta !== 0 && (
                        <p className={`text-xs font-bold tabular-nums ${delta > 0 ? 'text-royal' : 'text-ember'}`}>
                          {delta > 0 ? '+' : ''}
                          {fmt(delta)} kg vs séance précédente
                        </p>
                      )}
                    </div>
                  </div>
                  <ol className="mt-2 space-y-1">
                    {r.sets.map((s, k) => (
                      <li key={k} className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5 text-sm ring-1 ring-line-cream">
                        <span className="font-semibold text-muted-ink">Série {k + 1}</span>
                        <span className="font-bold tabular-nums">{hold ? `${s.reps} s` : `${fmt(s.weight)} kg × ${s.reps}`}</span>
                        <span className={`text-xs font-bold tabular-nums ${s.rir === 0 ? 'text-ember' : s.rir <= 2 ? 'text-royal' : 'text-muted-ink'}`}>RIR {s.rir}</span>
                      </li>
                    ))}
                  </ol>
                  {!hold && <p className="mt-2 text-xs tabular-nums text-muted-ink">1RM estimé de la séance : {fmt(r.bestE1rm)} kg · {r.totalReps} répétitions</p>}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    );
  }

  // ---------------------------------------------------------------- Liste des exercices
  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-5xl font-extrabold uppercase leading-none">Historique</h1>
        <p className="mt-1 text-sm text-muted">Tous les exercices que tu as déjà réalisés</p>
      </header>

      {exercises.length === 0 ? (
        <div className="panel p-6 text-center">
          <p className="font-bold">Pas encore d&apos;historique</p>
          <p className="mt-1 text-sm text-muted">Termine une séance : chaque exercice apparaîtra ici avec ses séries, ses charges et sa courbe de progression.</p>
          <Link href="/dashboard" className="btn-royal mt-4">
            Retour à l&apos;accueil
          </Link>
        </div>
      ) : (
        <>
          <div className="relative">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Rechercher parmi ${exercises.length} exercices`} className="field !pl-9" aria-label="Rechercher un exercice" />
          </div>

          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Filtrer par groupe musculaire">
            <button type="button" aria-pressed={muscle === null} onClick={() => setMuscle(null)} className={`chip shrink-0 !py-1.5 text-xs ${muscle === null ? 'chip-on' : ''}`}>
              Tous
            </button>
            {muscles.map((m) => (
              <button key={m} type="button" aria-pressed={muscle === m} onClick={() => setMuscle(muscle === m ? null : m)} className={`chip shrink-0 !py-1.5 text-xs ${muscle === m ? 'chip-on' : ''}`}>
                {MUSCLE_LABEL[m]}
              </button>
            ))}
          </div>

          <p className="text-xs text-muted" aria-live="polite">
            {filtered.length} exercice{filtered.length > 1 ? 's' : ''}
          </p>

          <ul className="space-y-2">
            {filtered.map((e) => (
              <li key={e.slug}>
                <button type="button" onClick={() => setSlug(e.slug)} className="panel flex w-full items-center gap-3 p-3 text-left">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{e.name}</p>
                    <p className="text-xs text-muted">
                      <span className="mr-1.5 rounded-full bg-ink px-2 py-0.5 font-semibold text-white">{MUSCLE_LABEL[e.muscle]}</span>
                      {e.sessions} séance{e.sessions > 1 ? 's' : ''} · dernière le {day(e.lastDate)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-display text-xl font-bold tabular-nums">{e.hold ? '—' : `${fmt(e.maxWeight)} kg`}</p>
                    <p className="text-[11px] text-muted">{e.hold ? 'maintien' : `1RM ${fmt(e.bestE1rm)}`}</p>
                  </div>
                  <ChevronRight size={18} className="shrink-0 text-muted" />
                </button>
              </li>
            ))}
          </ul>
          {filtered.length === 0 && <p className="panel p-4 text-center text-sm text-muted">Aucun exercice ne correspond.</p>}
        </>
      )}
    </div>
  );
}
