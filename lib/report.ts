import type { HistorySession, Muscle } from './types';

export interface WeekReport {
  /** YYYY-MM-DD du lundi */
  weekStart: string;
  sessions: number;
  target: number;
  volume: number;
  prevVolume: number;
  /** Variation du volume en % par rapport à la semaine précédente (null si pas de référence). */
  volumeDelta: number | null;
  prs: number;
  minutes: number;
  sets: number;
  muscles: { muscle: Muscle; sets: number }[];
  /** Semaines consécutives (jusqu'à celle-ci) avec au moins une séance. */
  streakWeeks: number;
  best: HistorySession | null;
}

function mondayOf(d: Date): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}

const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Bilan d'une semaine (lundi à dimanche) ; offsetWeeks = 1 pour la semaine dernière. */
export function weekReport(history: HistorySession[], targetSessions: number, ref: Date = new Date(), offsetWeeks = 0): WeekReport {
  const start = mondayOf(ref);
  start.setDate(start.getDate() - offsetWeeks * 7);
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  const prevStart = new Date(start);
  prevStart.setDate(prevStart.getDate() - 7);

  const inRange = (s: HistorySession, a: Date, b: Date) => {
    const t = new Date(s.date).getTime();
    return t >= a.getTime() && t < b.getTime();
  };
  const week = history.filter((s) => inRange(s, start, end));
  const prev = history.filter((s) => inRange(s, prevStart, start));

  const volume = week.reduce((n, s) => n + s.volume, 0);
  const prevVolume = prev.reduce((n, s) => n + s.volume, 0);

  const byMuscle = new Map<Muscle, number>();
  for (const s of week) for (const e of s.exercises) byMuscle.set(e.muscle, (byMuscle.get(e.muscle) ?? 0) + e.sets.length);

  const weeksWith = new Set(history.map((s) => key(mondayOf(new Date(s.date)))));
  let streak = 0;
  const cursor = new Date(start);
  while (weeksWith.has(key(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 7);
  }

  return {
    weekStart: key(start),
    sessions: week.length,
    target: targetSessions,
    volume,
    prevVolume,
    volumeDelta: prevVolume > 0 ? Math.round(((volume - prevVolume) / prevVolume) * 100) : null,
    prs: week.reduce((n, s) => n + s.prs, 0),
    minutes: week.reduce((n, s) => n + s.durationMin, 0),
    sets: week.reduce((n, s) => n + s.sets, 0),
    muscles: Array.from(byMuscle, ([muscle, sets]) => ({ muscle, sets })).sort((a, b) => b.sets - a.sets),
    streakWeeks: streak,
    best: week.length > 0 ? [...week].sort((a, b) => b.volume - a.volume)[0] : null,
  };
}

/** Le récapitulatif est mis en avant le dimanche à partir de 17 h. */
export function isReportTime(now: Date = new Date()): boolean {
  return now.getDay() === 0 && now.getHours() >= 17;
}

/** Jours écoulés depuis une date YYYY-MM-DD (null si absente). */
export function daysSince(date: string | undefined, now: Date = new Date()): number | null {
  if (!date) return null;
  const [y, m, d] = date.split('-').map(Number);
  return Math.floor((now.getTime() - new Date(y, m - 1, d).getTime()) / 86400000);
}
