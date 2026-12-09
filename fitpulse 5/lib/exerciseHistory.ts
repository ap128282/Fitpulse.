import { epley1RM } from './ai-engine';
import { EXERCISE_BY_SLUG } from './exercises';
import type { HistorySession, LoggedSet, Muscle } from './types';

export interface ExerciseSummary {
  slug: string;
  name: string;
  muscle: Muscle;
  sessions: number;
  /** Date ISO de la dernière séance. */
  lastDate: string;
  maxWeight: number;
  bestE1rm: number;
  hold: boolean;
}

export interface ExerciseRow {
  sessionId: string;
  date: string;
  sessionName: string;
  sets: LoggedSet[];
  /** Volume total (charge × répétitions) ; 0 pour les maintiens. */
  volume: number;
  totalReps: number;
  maxWeight: number;
  maxReps: number;
  bestE1rm: number;
}

/** Tous les exercices déjà réalisés, du plus récent au plus ancien. */
export function summarizeExercises(history: HistorySession[]): ExerciseSummary[] {
  const map = new Map<string, ExerciseSummary>();
  for (const s of history) {
    for (const e of s.exercises) {
      const prev = map.get(e.slug);
      const weight = Math.max(0, ...e.sets.map((x) => x.weight));
      const e1 = Math.max(0, ...e.sets.map((x) => epley1RM(x.weight, x.reps, x.rir)));
      if (!prev) {
        map.set(e.slug, {
          slug: e.slug,
          name: e.name,
          muscle: e.muscle,
          sessions: 1,
          lastDate: s.date,
          maxWeight: weight,
          bestE1rm: e1,
          hold: EXERCISE_BY_SLUG[e.slug]?.unit === 'sec',
        });
      } else {
        prev.sessions += 1;
        if (s.date > prev.lastDate) prev.lastDate = s.date;
        prev.maxWeight = Math.max(prev.maxWeight, weight);
        prev.bestE1rm = Math.max(prev.bestE1rm, e1);
      }
    }
  }
  return Array.from(map.values()).sort((a, b) => b.lastDate.localeCompare(a.lastDate));
}

/** Historique chronologique (du plus ancien au plus récent) d'un exercice. */
export function exerciseTimeline(history: HistorySession[], slug: string): ExerciseRow[] {
  const hold = EXERCISE_BY_SLUG[slug]?.unit === 'sec';
  const rows: ExerciseRow[] = [];
  for (const s of history) {
    const e = s.exercises.find((x) => x.slug === slug);
    if (!e || e.sets.length === 0) continue;
    rows.push({
      sessionId: s.id,
      date: s.date,
      sessionName: s.name,
      sets: e.sets,
      volume: hold ? 0 : Math.round(e.sets.reduce((n, x) => n + x.weight * x.reps, 0)),
      totalReps: e.sets.reduce((n, x) => n + x.reps, 0),
      maxWeight: Math.max(...e.sets.map((x) => x.weight)),
      maxReps: Math.max(...e.sets.map((x) => x.reps)),
      bestE1rm: Math.max(...e.sets.map((x) => epley1RM(x.weight, x.reps, x.rir))),
    });
  }
  return rows.sort((a, b) => a.date.localeCompare(b.date));
}
