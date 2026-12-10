import { EXERCISE_BY_SLUG } from './exercises';
import type { HistorySession, Muscle } from './types';

export type FatigueLevel = 'frais' | 'leger' | 'modere' | 'eleve';

export interface MuscleFatigue {
  muscle: Muscle;
  /** Charge de fatigue estimée (séries pondérées, décroissante sur 72 h). */
  score: number;
  level: FatigueLevel;
  /** Heures depuis le dernier travail du muscle (null si aucun dans les 96 dernières heures). */
  hoursSince: number | null;
  /** Heures estimées avant un retour au vert. */
  hoursToFresh: number;
  /** Séries de travail sur les 72 dernières heures. */
  sets72h: number;
}

export const LEVEL_META: Record<FatigueLevel, { label: string; color: string; advice: string }> = {
  frais: { label: 'Récupéré', color: '#22C55E', advice: 'Prêt à être retravaillé.' },
  leger: { label: 'Légèrement fatigué', color: '#EAB308', advice: 'Tu peux le retravailler, avec un volume normal.' },
  modere: { label: 'Fatigué', color: '#F97316', advice: 'Mieux vaut un volume réduit ou un autre groupe musculaire.' },
  eleve: { label: 'Très sollicité', color: '#E11D48', advice: 'Risque de surcharge : repos conseillé. Tu restes libre de t\'entraîner.' },
};

/** Muscles qui travaillent en renfort : ils reçoivent une partie de la fatigue du muscle principal. */
const SYNERGISTS: Partial<Record<Muscle, [Muscle, number][]>> = {
  pectoraux: [['triceps', 0.5], ['epaules', 0.4]],
  dos: [['biceps', 0.5]],
  epaules: [['triceps', 0.3]],
  quadriceps: [['fessiers', 0.4]],
  ischios: [['fessiers', 0.3]],
  fessiers: [['ischios', 0.25]],
};

const WINDOW_H = 72;

export const ALL_FATIGUE_MUSCLES: Muscle[] = ['pectoraux', 'dos', 'epaules', 'biceps', 'triceps', 'quadriceps', 'ischios', 'fessiers', 'mollets', 'abdos'];

function levelOf(score: number): FatigueLevel {
  if (score < 1) return 'frais';
  if (score < 3) return 'leger';
  if (score < 6) return 'modere';
  return 'eleve';
}

interface Contribution {
  muscle: Muscle;
  value: number;
  atHours: number; // âge de la séance au moment du calcul
}

/**
 * Indicateur 72 h : chaque série validée apporte de la fatigue qui diminue linéairement jusqu'à 0 en 72 h.
 * Séries proches de l'échec (RIR 0-1) et travail excentrique pèsent plus. Purement indicatif.
 */
export function computeFatigue(history: HistorySession[], now: Date = new Date()): Record<Muscle, MuscleFatigue> {
  const contributions: Contribution[] = [];
  const last: Partial<Record<Muscle, number>> = {};

  for (const s of history) {
    const age = (now.getTime() - new Date(s.date).getTime()) / 3600000;
    if (age < 0 || age > WINDOW_H + 24) continue;
    for (const e of s.exercises) {
      const meta = EXERCISE_BY_SLUG[e.slug];
      const technique = meta?.technique === 'excentrique' ? 1.2 : 1;
      let weighted = 0;
      for (const set of e.sets) weighted += (set.rir <= 1 ? 1.25 : set.rir >= 3 ? 0.8 : 1) * technique;
      contributions.push({ muscle: e.muscle, value: weighted, atHours: age });
      const secondary: [Muscle, number][] = meta?.secondary?.length ? meta.secondary.map((m) => [m, 0.35]) : SYNERGISTS[e.muscle] ?? [];
      for (const [m, k] of secondary) contributions.push({ muscle: m, value: weighted * k, atHours: age });
      last[e.muscle] = Math.min(last[e.muscle] ?? Infinity, age);
    }
  }

  const scoreAt = (muscle: Muscle, extraHours: number) =>
    contributions
      .filter((c) => c.muscle === muscle)
      .reduce((acc, c) => acc + c.value * Math.max(0, 1 - (c.atHours + extraHours) / WINDOW_H), 0);

  const out = {} as Record<Muscle, MuscleFatigue>;
  for (const muscle of ALL_FATIGUE_MUSCLES) {
    const score = scoreAt(muscle, 0);
    let hoursToFresh = 0;
    if (score >= 1) {
      hoursToFresh = 96;
      for (let t = 1; t <= 96; t++) {
        if (scoreAt(muscle, t) < 1) {
          hoursToFresh = t;
          break;
        }
      }
    }
    const sets72h = history
      .filter((s) => (now.getTime() - new Date(s.date).getTime()) / 3600000 <= WINDOW_H)
      .reduce((n, s) => n + s.exercises.filter((e) => e.muscle === muscle).reduce((m, e) => m + e.sets.length, 0), 0);
    out[muscle] = {
      muscle,
      score: Math.round(score * 10) / 10,
      level: levelOf(score),
      hoursSince: last[muscle] !== undefined ? Math.round(last[muscle]!) : null,
      hoursToFresh,
      sets72h,
    };
  }
  return out;
}

/** Muscles d'une séance qui sont encore fatigués (orange ou rouge). Avertissement seulement : jamais un blocage. */
export function fatigueWarnings(muscles: Muscle[], fatigue: Record<Muscle, MuscleFatigue>): MuscleFatigue[] {
  return Array.from(new Set(muscles))
    .map((m) => fatigue[m])
    .filter((f) => f && (f.level === 'modere' || f.level === 'eleve'));
}

export function hoursLabel(h: number): string {
  if (h <= 0) return 'maintenant';
  if (h < 24) return `${h} h`;
  const d = Math.floor(h / 24);
  const r = h % 24;
  return r === 0 ? `${d} j` : `${d} j ${r} h`;
}
