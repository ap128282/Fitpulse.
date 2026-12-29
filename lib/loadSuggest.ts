// Suggestion de charges : Gemini d'abord (profil + historique), moteur local en secours.

import { availableWeightsFor, buildPlannedExercise } from './ai-engine';
import { EXERCISE_BY_SLUG } from './exercises';
import type { HistorySession, LoadSuggestion, UserProfile } from './types';

export interface LoadItemInput {
  slug: string;
  sets: number;
  reps: number;
}

export interface LoadResult {
  suggestions: LoadSuggestion[];
  /** « gemini » si au moins une suggestion vient de l'IA, « local » si tout vient du moteur interne. */
  source: 'gemini' | 'local';
}

/** Performance récente d'un exercice, envoyée à l'IA pour qu'elle propose des charges cohérentes. */
function perfOf(slug: string, history: HistorySession[]) {
  let best = 0;
  let last: { date: string; sets: { weight: number; reps: number; rir: number }[] } | null = null;
  for (const s of history) {
    const e = s.exercises.find((x) => x.slug === slug);
    if (!e) continue;
    if (!last) last = { date: s.date.slice(0, 10), sets: e.sets.slice(0, 8) };
    for (const set of e.sets) best = Math.max(best, set.weight);
  }
  return { last, bestWeight: best };
}

function nearest(target: number, list: number[]): number {
  return [...list].sort((a, b) => a - b).reduce((b, w) => (Math.abs(w - target) < Math.abs(b - target) ? w : b));
}

/** Estimation du moteur interne : progression sur l'historique (RIR) ou charge de départ selon ton niveau. */
export function localSuggestion(item: LoadItemInput, profile: UserProfile, history: HistorySession[]): LoadSuggestion | null {
  const e = EXERCISE_BY_SLUG[item.slug];
  if (!e) return null;
  const planned = buildPlannedExercise(e, { goal: profile.goal, history, profile }, { sets: item.sets, repRange: [item.reps, item.reps] });
  return { slug: item.slug, weight: planned.sets[0].weight, why: `Estimation automatique : ${planned.reason.charAt(0).toLowerCase()}${planned.reason.slice(1)}` };
}

export async function suggestLoads(items: LoadItemInput[], profile: UserProfile, history: HistorySession[]): Promise<LoadResult> {
  const local = new Map<string, LoadSuggestion>();
  for (const it of items) {
    const s = localSuggestion(it, profile, history);
    if (s) local.set(it.slug, s);
  }

  const merged = new Map(local);
  let fromAi = false;
  try {
    const res = await fetch('/api/coach', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'loads',
        profile,
        items: items.map((it) => ({ ...it, ...perfOf(it.slug, history) })),
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { suggestions?: LoadSuggestion[]; source?: string };
      for (const s of data.suggestions ?? []) {
        const meta = EXERCISE_BY_SLUG[s.slug];
        if (!meta) continue;
        const available = availableWeightsFor(meta.gear, profile);
        const weight = s.weight > 0 && available.length > 0 ? nearest(s.weight, available) : s.weight;
        merged.set(s.slug, { ...s, weight });
        fromAi = true;
      }
    }
  } catch {
    /* le moteur local prend le relais */
  }
  return { suggestions: Array.from(merged.values()), source: fromAi ? 'gemini' : 'local' };
}
