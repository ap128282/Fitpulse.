'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertTriangle, CalendarDays, Check, Play, RefreshCw, Share2, Timer, Trophy } from 'lucide-react';
import ExerciseDemo from '@/components/ExerciseDemo';
import ShareCardModal from '@/components/ShareCardModal';
import { useHydrated, useStore } from '@/lib/store';
import { buildWeekPlan, sportMuscles } from '@/lib/ai-engine';
import { computeFatigue, fatigueWarnings, hoursLabel } from '@/lib/fatigue';
import { isReportTime, weekReport } from '@/lib/report';
import { DAY_LABELS, MUSCLE_LABEL, SPORT_LABEL } from '@/lib/profile';
import type { ShareData } from '@/lib/shareCard';
import type { TimeBudget } from '@/lib/types';

const DAY_FULL = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const min = (sec: number) => `${Math.max(1, Math.round(sec / 60))} min`;

function mondayKey(d: Date): string {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}

function BudgetLine({ budget }: { budget: TimeBudget }) {
  return (
    <div className="rounded-xl bg-ink p-2.5 text-xs text-white">
      <p className="mb-1 flex items-center gap-1.5 font-bold">
        <Timer size={13} className="text-royal-light" />
        Budget temps : {min(budget.totalSec)} sur {min(budget.targetSec)} prévues
      </p>
      <p className="tabular-nums text-muted">
        Échauffement {min(budget.warmupSec)} · séries {min(budget.workSec)} · repos {min(budget.restSec)} · transitions {min(budget.transitionSec)}
      </p>
      {budget.notes.map((n) => (
        <p key={n} className="mt-1 text-royal-light">
          {n}
        </p>
      ))}
    </div>
  );
}

export default function WeekPage() {
  const router = useRouter();
  const hydrated = useHydrated();
  const history = useStore((s) => s.history);
  const profile = useStore((s) => s.profile);
  const weekPlan = useStore((s) => s.weekPlan);
  const setWeekPlan = useStore((s) => s.setWeekPlan);
  const startWorkout = useStore((s) => s.startWorkout);

  const [offset, setOffset] = useState(0);
  const [share, setShare] = useState<ShareData | null>(null);

  const fatigue = useMemo(() => computeFatigue(history), [history]);
  const report = useMemo(() => weekReport(history, profile.sessionsPerWeek, new Date(), offset), [history, profile.sessionsPerWeek, offset]);

  if (!hydrated) return <div className="panel h-40 animate-pulse" aria-busy="true" />;

  const now = new Date();
  const todayDow = (now.getDay() + 6) % 7;
  const currentWeek = mondayKey(now);
  const stale = weekPlan !== null && weekPlan.weekStart !== currentWeek;
  const doneDays = new Set(
    history.filter((s) => mondayKey(new Date(s.date)) === currentWeek).map((s) => (new Date(s.date).getDay() + 6) % 7)
  );
  const sunday = isReportTime(now);
  const maxSets = Math.max(1, ...report.muscles.map((m) => m.sets));
  const [y, m, d] = report.weekStart.split('-').map(Number);
  const weekLabel = new Date(y, m - 1, d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });

  const openShare = () => {
    const badges: string[] = [];
    if (report.volumeDelta !== null && report.volumeDelta > 0) badges.push(`+${report.volumeDelta} % de volume vs semaine précédente`);
    if (report.streakWeeks > 1) badges.push(`${report.streakWeeks} semaines d'affilée`);
    if (report.muscles[0]) badges.push(`Muscle le plus travaillé : ${MUSCLE_LABEL[report.muscles[0].muscle]}`);
    setShare({
      kind: 'week',
      title: `Semaine du ${weekLabel}`,
      subtitle: `${report.sessions} séance${report.sessions > 1 ? 's' : ''} · ${report.sets} séries`,
      hero: report.volume > 0 ? { label: 'Volume total déplacé', value: `${report.volume.toLocaleString('fr-FR')} kg` } : { label: 'Séries validées', value: String(report.sets) },
      stats: [
        { label: 'Séances', value: `${report.sessions}/${report.target}` },
        { label: 'Records', value: String(report.prs) },
        { label: 'Minutes', value: String(report.minutes) },
      ],
      badges,
      footer: profile.name ? `${profile.name} · FitPulse` : 'FitPulse',
    });
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-5xl font-extrabold uppercase leading-none">Ma semaine</h1>
        <p className="mt-1 text-sm text-muted">Bilan et planning intelligent</p>
      </header>

      {/* ------------------------------ Bilan ------------------------------ */}
      <section aria-label="Bilan hebdomadaire" className="space-y-3">
        {sunday && offset === 0 && (
          <p role="status" className="rounded-2xl border border-royal bg-panel p-3 text-sm font-semibold">
            C&apos;est dimanche soir : voici le bilan de ta semaine.
          </p>
        )}
        <div className="flex gap-1 rounded-2xl border border-line bg-panel p-1" role="group" aria-label="Semaine affichée">
          {[
            { v: 0, l: 'Cette semaine' },
            { v: 1, l: 'Semaine dernière' },
          ].map((o) => (
            <button key={o.v} type="button" aria-pressed={offset === o.v} onClick={() => setOffset(o.v)} className={`flex-1 rounded-xl py-2 text-sm font-bold ${offset === o.v ? 'bg-royal text-white' : 'text-muted'}`}>
              {o.l}
            </button>
          ))}
        </div>

        <div className="card-cream overflow-hidden">
          <div className="tricolor h-1.5" />
          <div className="p-4">
            <p className="text-xs font-bold uppercase tracking-widest text-royal">Semaine du {weekLabel}</p>
            <p className="font-display text-6xl font-extrabold leading-none tabular-nums">
              {report.volume.toLocaleString('fr-FR')} <span className="text-2xl text-muted-ink">kg</span>
            </p>
            <p className="mt-1 text-sm text-muted-ink">
              {report.volumeDelta === null ? 'Volume total déplacé' : `Volume total déplacé (${report.volumeDelta >= 0 ? '+' : ''}${report.volumeDelta} % vs semaine précédente)`}
            </p>

            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-royal p-3 text-white">
                <p className="font-display text-3xl font-bold tabular-nums">
                  {report.sessions}/{report.target}
                </p>
                <p className="text-xs text-white/80">séances</p>
              </div>
              <div className="rounded-xl bg-white p-3 ring-1 ring-line-cream">
                <p className="flex items-center justify-center gap-1 font-display text-3xl font-bold tabular-nums">
                  <Trophy size={16} className="text-ember" />
                  {report.prs}
                </p>
                <p className="text-xs text-muted-ink">records</p>
              </div>
              <div className="rounded-xl bg-ember p-3 text-white">
                <p className="font-display text-3xl font-bold tabular-nums">{report.minutes}</p>
                <p className="text-xs text-white/85">minutes</p>
              </div>
            </div>

            {report.muscles.length > 0 && (
              <div className="mt-4">
                <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-muted-ink">Muscles travaillés (séries)</p>
                <ul className="space-y-1.5">
                  {report.muscles.slice(0, 5).map((mu) => (
                    <li key={mu.muscle} className="flex items-center gap-2 text-sm">
                      <span className="w-24 shrink-0 font-semibold">{MUSCLE_LABEL[mu.muscle]}</span>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-white ring-1 ring-line-cream">
                        <span className="block h-full rounded-full bg-royal" style={{ width: `${(mu.sets / maxSets) * 100}%` }} />
                      </span>
                      <span className="w-6 text-right tabular-nums text-muted-ink">{mu.sets}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {report.sessions === 0 && <p className="mt-3 text-sm text-muted-ink">Aucune séance enregistrée sur cette semaine.</p>}
            {report.streakWeeks > 1 && offset === 0 && <p className="mt-3 text-sm font-semibold text-royal">{report.streakWeeks} semaines d&apos;affilée : bravo pour la régularité.</p>}

            <button type="button" onClick={openShare} disabled={report.sessions === 0} className="btn-royal mt-4 w-full disabled:opacity-40">
              <Share2 size={16} />
              Créer la carte à partager
            </button>
          </div>
        </div>
      </section>

      {/* ----------------------------- Planning ----------------------------- */}
      <section aria-label="Planning de la semaine" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-3xl font-bold uppercase leading-none">Planning</h2>
          <button type="button" onClick={() => setWeekPlan(buildWeekPlan(profile, history, Date.now()))} className="btn-outline !px-3 !py-2 text-xs">
            <RefreshCw size={14} />
            {weekPlan ? 'Régénérer' : 'Générer'}
          </button>
        </div>

        <p className="text-xs text-muted">
          {profile.sessionsPerWeek} séance{profile.sessionsPerWeek > 1 ? 's' : ''}, {profile.duration} min chacune.
          {profile.priorityMuscles.length > 0 && <> Priorités : {profile.priorityMuscles.map((x) => MUSCLE_LABEL[x].toLowerCase()).join(', ')}.</>}
          {sportMuscles(profile).length > 0 && <> Sport : {SPORT_LABEL[profile.sport].toLowerCase()}.</>}
        </p>

        {!weekPlan && (
          <div className="panel p-5 text-center">
            <CalendarDays size={26} className="mx-auto mb-2 text-royal-light" />
            <p className="font-bold">Pas encore de planning</p>
            <p className="mt-1 text-sm text-muted">FitPulse répartit tes séances sur tes jours disponibles : tes muscles prioritaires et les besoins de ton sport en priorité, le reste pour l&apos;équilibre.</p>
            <button type="button" onClick={() => setWeekPlan(buildWeekPlan(profile, history, Date.now()))} className="btn-royal mt-4">
              Générer ma semaine
            </button>
          </div>
        )}

        {stale && <p role="status" className="rounded-2xl border border-line bg-panel p-3 text-xs text-muted">Ce planning date d&apos;une semaine précédente : régénère-le pour cette semaine.</p>}

        {weekPlan && (
          <>
            {weekPlan.split.emphasis === 0 ? (
              <p className="panel p-3 text-xs text-muted">Planning équilibré : aucun muscle prioritaire ni sport spécifique n&apos;est renseigné. Choisis jusqu&apos;à 3 muscles dans ton profil pour en faire la priorité de la semaine.</p>
            ) : (
            <div className="panel p-3">
              <div className="mb-1.5 flex justify-between text-xs">
                <span className="font-semibold">Répartition du volume</span>
                <span className="tabular-nums text-muted">
                  {weekPlan.split.emphasis} % priorités et sport · {weekPlan.split.balance} % équilibre
                </span>
              </div>
              <div className="flex h-2.5 overflow-hidden rounded-full bg-ink" role="img" aria-label={`${weekPlan.split.emphasis} % sur les priorités et le sport, ${weekPlan.split.balance} % pour l'équilibre`}>
                <span className="bg-royal" style={{ width: `${weekPlan.split.emphasis}%` }} />
                <span className="bg-white" style={{ width: `${weekPlan.split.balance}%` }} />
              </div>
            </div>
            )}

            <ul className="space-y-3">
              {weekPlan.sessions.map((s) => {
                const isToday = s.day === todayDow;
                const done = doneDays.has(s.day);
                const warnings = isToday ? fatigueWarnings(s.workout.exercises.map((e) => e.muscle), fatigue) : [];
                return (
                  <li key={s.day} className={`card-cream overflow-hidden ${isToday ? 'ring-2 ring-royal' : ''}`}>
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold uppercase tracking-widest text-royal">
                            {DAY_FULL[s.day]}
                            {isToday ? " · aujourd'hui" : ''}
                          </p>
                          <h3 className="font-display text-2xl font-bold uppercase leading-tight">{s.workout.name}</h3>
                        </div>
                        {done && (
                          <span className="flex shrink-0 items-center gap-1 rounded-full bg-royal px-2 py-1 text-xs font-bold text-white">
                            <Check size={12} strokeWidth={3} />
                            Fait
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-muted-ink">{s.why}</p>

                      <ul className="mt-3 space-y-2">
                        {s.workout.exercises.slice(0, 4).map((e) => (
                          <li key={e.slug} className="flex items-center gap-3">
                            <ExerciseDemo imageId={e.imageId} name={e.name} variant="thumb" />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-bold">{e.name}</p>
                              <p className="text-xs tabular-nums text-muted-ink">
                                {e.sets.length} × {e.repRange[0]}–{e.repRange[1]}
                                {e.unit === 'sec' ? ' s' : ''}
                                {s.emphasis.includes(e.muscle) ? ' · priorité' : ''}
                              </p>
                            </div>
                          </li>
                        ))}
                        {s.workout.exercises.length > 4 && <li className="pl-[68px] text-xs text-muted-ink">+ {s.workout.exercises.length - 4} autres exercices</li>}
                      </ul>

                      {s.workout.budget && (
                        <div className="mt-3">
                          <BudgetLine budget={s.workout.budget} />
                        </div>
                      )}

                      {warnings.length > 0 && (
                        <p role="status" className="mt-3 flex items-start gap-2 rounded-xl bg-white p-2.5 text-xs ring-1 ring-ember">
                          <AlertTriangle size={15} className="mt-0.5 shrink-0 text-ember" />
                          <span>
                            <span className="font-bold">Risque de surcharge (indicatif) : </span>
                            {warnings.map((w) => `${MUSCLE_LABEL[w.muscle].toLowerCase()} (prêt dans ${hoursLabel(w.hoursToFresh)})`).join(', ')}. Tu restes libre de t&apos;entraîner, ou demande une variante au coach.
                          </span>
                        </p>
                      )}

                      <button
                        type="button"
                        className="btn-royal mt-3 w-full"
                        onClick={() => {
                          startWorkout(s.workout);
                          router.push('/workout');
                        }}
                      >
                        <Play size={16} />
                        Lancer cette séance
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-muted" aria-hidden="true">
              {DAY_LABELS.map((dl, i) => (
                <span key={dl} className={`rounded-lg py-1 ${weekPlan.sessions.some((x) => x.day === i) ? 'bg-royal font-bold text-white' : 'bg-panel'}`}>
                  {dl}
                </span>
              ))}
            </div>
          </>
        )}

        <Link href="/coach" className="btn-outline w-full text-sm">
          Demander une séance précise au coach
        </Link>
      </section>

      <ShareCardModal data={share} onClose={() => setShare(null)} />
    </div>
  );
}
