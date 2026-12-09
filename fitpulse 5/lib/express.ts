// Séance Express : une séance complète de 15 à 20 minutes (échauffement, séries et repos inclus) en un tap.

import { alternativesFor, availableWeightsFor, finalizeWorkout, generateWorkout, roundStep, suggestedFocus } from './ai-engine';
import { computeFatigue, FatigueLevel, MuscleFatigue } from './fatigue';
import { MUSCLE_LABEL } from './profile';
import type { HistorySession, Muscle, PlannedWorkout, UserProfile } from './types';

export type ExpressContext = 'court' | 'fatigue' | 'deplacement';

export const EXPRESS_MINUTES = 18;

export const EXPRESS_META: Record<ExpressContext, { title: string; desc: string }> = {
  court: { title: 'Temps court', desc: "Un full body efficace : tes priorités d'abord, les gros mouvements en premier." },
  fatigue: { title: 'Fatigué', desc: 'Séance légère : 2 séries par exercice, charges -10 %, RIR 3, muscles fatigués évités.' },
  deplacement: { title: 'En déplacement / sans matériel', desc: 'Uniquement au poids du corps, faisable dans une chambre d\'hôtel.' },
};

export interface ExpressResult {
  workout: PlannedWorkout;
  /** Muscles évités à cause de la fatigue (indicatif). */
  avoided: Muscle[];
}

const LEVEL_RANK: Record<FatigueLevel, number> = { frais: 0, leger: 1, modere: 2, eleve: 3 };

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Génère la séance express adaptée au contexte, au profil et à la carte de fatigue. */
export function generateExpress(
  context: ExpressContext,
  profile: UserProfile,
  history: HistorySession[],
  seed = Date.now(),
  fatigue: Record<Muscle, MuscleFatigue> = computeFatigue(history)
): ExpressResult {
  // « Fatigué » évite dès la fatigue légère ; les autres contextes évitent à partir de « fatigué ».
  const threshold = context === 'fatigue' ? LEVEL_RANK.leger : LEVEL_RANK.modere;
  const avoided = (Object.values(fatigue) as MuscleFatigue[]).filter((f) => LEVEL_RANK[f.level] >= threshold).map((f) => f.muscle);

  // Sans matériel : on garde le profil (niveau, zones sensibles, sport) mais plus aucun équipement.
  const effective: UserProfile = context === 'deplacement' ? { ...profile, place: 'maison', equipment: { ...profile.equipment, home: [] } } : profile;

  const focus = context === 'fatigue' ? suggestedFocus(profile, history) : 'full';
  const base = generateWorkout({
    focus,
    duration: EXPRESS_MINUTES,
    goal: profile.goal,
    profile: effective,
    history,
    emphasis: context === 'fatigue' ? undefined : profile.priorityMuscles.slice(0, 2),
    avoidMuscles: avoided,
    minExercises: 3,
    seed,
  });

  let exercises = base.exercises;
  if (context === 'fatigue') {
    // Séance légère : 2 séries, -10 % de charge, repos conservés (récupération).
    exercises = exercises.map((e) => {
      const available = availableWeightsFor(e.gear, effective);
      const lighten = (w: number) => {
        if (w <= 0) return w;
        const lowered = Math.max(e.step, roundStep(w * 0.9, e.step));
        if (available.length === 0) return lowered;
        const below = [...available].sort((a, b) => a - b).filter((x) => x <= lowered);
        return below.length > 0 ? below[below.length - 1] : Math.min(...available);
      };
      return {
        ...e,
        sets: e.sets.slice(0, 2).map((s) => ({ ...s, weight: lighten(s.weight) })),
        warmups: e.warmups.map((w) => ({ ...w, weight: Math.min(w.weight, lighten(e.sets[0].weight)) })),
        reason: 'Séance légère : charge -10 %, vise un RIR de 3 (reste loin de l\'échec).',
      };
    });
  }

  const label = EXPRESS_META[context].title;
  const workout = finalizeWorkout(
    { name: `Express · ${label}`, focus: base.focus, goal: base.goal, duration: EXPRESS_MINUTES, rationale: expressRationale(context, avoided, effective) },
    exercises
  );
  return { workout, avoided };
}

function expressRationale(context: ExpressContext, avoided: Muscle[], profile: UserProfile): string {
  const tired = avoided.length > 0 ? ` Muscles encore fatigués et évités : ${avoided.map((m) => MUSCLE_LABEL[m].toLowerCase()).join(', ')}.` : '';
  if (context === 'court') return `Full body de ${EXPRESS_MINUTES} min : gros mouvements d'abord pour un maximum d'effet en peu de temps.${tired}`;
  if (context === 'fatigue') return `Séance d'entretien : volume réduit pour stimuler sans accumuler de fatigue.${tired}`;
  return `Séance au poids du corps, sans aucun matériel, adaptée à ton niveau (${profile.level}).${tired}`;
}

/** Autre proposition : relance la génération avec une nouvelle graine. */
export function regenerateExpress(context: ExpressContext, profile: UserProfile, history: HistorySession[]): ExpressResult {
  return generateExpress(context, profile, history, Math.floor(mulberry(Date.now())() * 1e9));
}

// Les alternatives restent disponibles pendant la séance via le bouton de remplacement.
export { alternativesFor };
