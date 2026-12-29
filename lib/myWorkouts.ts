// « Mes séances » : logique pure (aucun appel réseau) pour créer, convertir et planifier des séances personnalisées.

import { buildPlannedExercise, buildWarmups, computeBudget, explainExercise } from './ai-engine';
import { EXERCISE_BY_SLUG } from './exercises';
import type {
  CustomExercise,
  CustomWorkout,
  Focus,
  HistorySession,
  Muscle,
  PlannedExercise,
  PlannedWorkout,
  UserProfile,
  WeekSchedule,
} from './types';

export const DAY_NAMES = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
export const DAY_SHORT = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** Jour de la semaine, 0 = lundi ... 6 = dimanche. */
export function todayIndex(now: Date = new Date()): number {
  return (now.getDay() + 6) % 7;
}

/**
 * Valeurs de départ d'un exercice ajouté à une séance : séries, répétitions, repos et charge conseillée
 * calculés par le moteur (progression sur ton historique, ou estimation selon ton niveau la première fois).
 * Tout reste modifiable.
 */
export function defaultCustomExercise(slug: string, profile: UserProfile, history: HistorySession[]): CustomExercise | null {
  const e = EXERCISE_BY_SLUG[slug];
  if (!e) return null;
  const planned = buildPlannedExercise(e, { goal: profile.goal, history, profile });
  return {
    id: uid(),
    slug,
    sets: planned.sets.length,
    reps: planned.sets[0].reps,
    restSeconds: planned.restSeconds,
    weight: planned.sets[0].weight,
    mode: 'manuel',
    note: '',
  };
}

const PUSH: Muscle[] = ['pectoraux', 'epaules', 'triceps'];
const PULL: Muscle[] = ['dos', 'biceps'];
const LEGS: Muscle[] = ['quadriceps', 'ischios', 'fessiers', 'mollets'];

/** Déduit le type de séance (push, pull, jambes, haut du corps, full body) d'après les muscles travaillés. */
export function inferFocus(exercises: { muscle: Muscle; sets: unknown[] }[]): Focus {
  let push = 0, pull = 0, legs = 0, total = 0;
  for (const e of exercises) {
    const n = e.sets.length;
    total += n;
    if (PUSH.includes(e.muscle)) push += n;
    else if (PULL.includes(e.muscle)) pull += n;
    else if (LEGS.includes(e.muscle)) legs += n;
  }
  if (total === 0) return 'full';
  if (legs / total >= 0.7) return 'legs';
  if (legs / total >= 0.25) return 'full';
  if (push > 0 && pull === 0) return 'push';
  if (pull > 0 && push === 0) return 'pull';
  return 'upper';
}

/**
 * Convertit une séance personnalisée en séance lançable dans le lecteur existant (WorkoutLogger).
 * Les choix de l'utilisateur sont respectés tels quels : aucune compression automatique du volume ou des repos.
 */
export function toPlannedWorkout(cw: CustomWorkout, profile: UserProfile): PlannedWorkout | null {
  const exercises: PlannedExercise[] = [];
  for (const ce of cw.exercises) {
    const e = EXERCISE_BY_SLUG[ce.slug];
    if (!e) continue;
    const reps = clamp(Math.round(ce.reps), 1, 300);
    const sets = clamp(Math.round(ce.sets), 1, 10);
    const weight = Math.max(0, Number.isFinite(ce.weight) ? ce.weight : 0);
    const work = Array.from({ length: sets }, () => ({ weight, reps }));
    exercises.push({
      slug: e.slug,
      name: e.name,
      muscle: e.muscle,
      gear: e.gear,
      mechanic: e.mechanic,
      step: e.step,
      repRange: [reps, reps],
      warmups: buildWarmups(e, work[0], profile),
      sets: work,
      reason: ce.mode === 'ia' ? ce.aiReason ?? 'Charge suggérée par le coach.' : 'Charge choisie par toi.',
      restSeconds: clamp(Math.round(ce.restSeconds), 15, 600),
      imageId: e.imageId,
      cue: e.cue,
      unit: e.unit,
      technique: e.technique,
      tempo: e.tempo,
      note: ce.note.trim() || undefined,
      why: explainExercise(e, profile),
    });
  }
  if (exercises.length === 0) return null;
  const total = computeBudget(exercises, 0).totalSec;
  const budget = computeBudget(exercises, total);
  const minutes = Math.max(1, Math.round(budget.totalSec / 60));
  return {
    name: cw.name,
    focus: inferFocus(exercises),
    goal: profile.goal,
    duration: minutes,
    estimatedMin: minutes,
    exercises,
    budget,
    customId: cw.id,
  };
}

export function estimateMinutes(cw: CustomWorkout, profile: UserProfile): number {
  return toPlannedWorkout(cw, profile)?.estimatedMin ?? 0;
}

/** Muscles principaux d'une séance, du plus travaillé au moins travaillé. */
export function musclesOf(cw: CustomWorkout): Muscle[] {
  const count = new Map<Muscle, number>();
  for (const ce of cw.exercises) {
    const e = EXERCISE_BY_SLUG[ce.slug];
    if (e) count.set(e.muscle, (count.get(e.muscle) ?? 0) + ce.sets);
  }
  return Array.from(count, ([m, n]) => ({ m, n })).sort((a, b) => b.n - a.n).map((x) => x.m);
}

/** Jours (0 = lundi) auxquels une séance est programmée. */
export function daysOf(workoutId: string, schedule: WeekSchedule): number[] {
  return Object.entries(schedule)
    .filter(([, ids]) => ids.includes(workoutId))
    .map(([d]) => Number(d))
    .sort((a, b) => a - b);
}

/** Séances programmées pour un jour, sans celles qui ont été supprimées. */
export function workoutsOnDay(day: number, schedule: WeekSchedule, workouts: CustomWorkout[]): CustomWorkout[] {
  return (schedule[String(day)] ?? []).map((id) => workouts.find((w) => w.id === id)).filter((w): w is CustomWorkout => Boolean(w));
}

/** Une séance personnalisée a-t-elle été terminée ce jour-là, cette semaine ? */
export function doneThisWeek(workoutId: string, day: number, history: HistorySession[], now: Date = new Date()): boolean {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  start.setDate(start.getDate() - todayIndex(now));
  return history.some((s) => {
    if (s.customId !== workoutId) return false;
    const d = new Date(s.date);
    const diff = Math.floor((new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - start.getTime()) / 86400000);
    return diff === day;
  });
}
