import { MUSCLE_LABEL } from './profile';
import type { HistorySession, Muscle, ReportAnalysis, UserProfile } from './types';

export type BalanceKey = 'push' | 'pull' | 'legs' | 'core';

export interface BalanceGroup {
  key: BalanceKey;
  label: string;
  sets: number;
  /** Part des séries (%) */
  share: number;
  /** Part idéale approximative (%) */
  ideal: number;
}

const GROUPS: Record<BalanceKey, { label: string; muscles: Muscle[]; ideal: number }> = {
  push: { label: 'Poussée (pecs, épaules, triceps)', muscles: ['pectoraux', 'epaules', 'triceps'], ideal: 28 },
  pull: { label: 'Tirage (dos, biceps)', muscles: ['dos', 'biceps'], ideal: 28 },
  legs: { label: 'Jambes', muscles: ['quadriceps', 'ischios', 'fessiers', 'mollets'], ideal: 34 },
  core: { label: 'Gainage et abdos', muscles: ['abdos'], ideal: 10 },
};

export interface WeekReport {
  /** Libellé de la période affichée, ex : « du 10/11 au 16/11 » */
  rangeLabel: string;
  /** YYYY-MM-DD du premier jour de la période */
  weekStart: string;
  days: number;
  sessions: number;
  target: number;
  volume: number;
  prevVolume: number;
  /** Variation du volume en % par rapport à la période précédente (null si pas de référence). */
  volumeDelta: number | null;
  prs: number;
  minutes: number;
  sets: number;
  muscles: { muscle: Muscle; sets: number }[];
  /** Équilibre entre poussée, tirage, jambes et gainage. */
  balance: BalanceGroup[];
  /** 0 à 100 : proximité avec la répartition idéale. */
  balanceScore: number;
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
const short = (d: Date) => d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });

export function balanceOf(muscles: { muscle: Muscle; sets: number }[]): { groups: BalanceGroup[]; score: number } {
  const total = muscles.reduce((n, m) => n + m.sets, 0);
  const groups = (Object.keys(GROUPS) as BalanceKey[]).map((k) => {
    const sets = muscles.filter((m) => GROUPS[k].muscles.includes(m.muscle)).reduce((n, m) => n + m.sets, 0);
    return { key: k, label: GROUPS[k].label, sets, share: total > 0 ? Math.round((sets / total) * 100) : 0, ideal: GROUPS[k].ideal };
  });
  const score = total === 0 ? 0 : Math.max(0, Math.round(100 - groups.reduce((n, g) => n + Math.abs(g.share - g.ideal), 0) / 2));
  return { groups, score };
}

function streakFrom(history: HistorySession[], ref: Date): number {
  const weeksWith = new Set(history.map((s) => key(mondayOf(new Date(s.date)))));
  let streak = 0;
  const cursor = mondayOf(ref);
  while (weeksWith.has(key(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 7);
  }
  return streak;
}

function build(
  week: HistorySession[],
  prev: HistorySession[],
  history: HistorySession[],
  target: number,
  start: Date,
  rangeLabel: string,
  days: number,
  ref: Date
): WeekReport {
  const volume = week.reduce((n, s) => n + s.volume, 0);
  const prevVolume = prev.reduce((n, s) => n + s.volume, 0);
  const byMuscle = new Map<Muscle, number>();
  for (const s of week) for (const e of s.exercises) byMuscle.set(e.muscle, (byMuscle.get(e.muscle) ?? 0) + e.sets.length);
  const muscles = Array.from(byMuscle, ([muscle, sets]) => ({ muscle, sets })).sort((a, b) => b.sets - a.sets);
  const { groups, score } = balanceOf(muscles);

  return {
    rangeLabel,
    weekStart: key(start),
    days,
    sessions: week.length,
    target,
    volume,
    prevVolume,
    volumeDelta: prevVolume > 0 ? Math.round(((volume - prevVolume) / prevVolume) * 100) : null,
    prs: week.reduce((n, s) => n + s.prs, 0),
    minutes: week.reduce((n, s) => n + s.durationMin, 0),
    sets: week.reduce((n, s) => n + s.sets, 0),
    muscles,
    balance: groups,
    balanceScore: score,
    streakWeeks: streakFrom(history, ref),
    best: week.length > 0 ? [...week].sort((a, b) => b.volume - a.volume)[0] : null,
  };
}

/** Bilan d'une semaine civile (lundi à dimanche) ; offsetWeeks = 1 pour la semaine dernière. */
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
  const last = new Date(end);
  last.setDate(last.getDate() - 1);
  return build(
    history.filter((s) => inRange(s, start, end)),
    history.filter((s) => inRange(s, prevStart, start)),
    history,
    targetSessions,
    start,
    `du ${short(start)} au ${short(last)}`,
    7,
    ref
  );
}

/** Bilan glissant : les 7 derniers jours jusqu'à maintenant, comparés aux 7 jours précédents. Disponible à tout moment. */
export function rollingReport(history: HistorySession[], targetSessions: number, now: Date = new Date(), days = 7): WeekReport {
  const end = now.getTime();
  const start = end - days * 86400000;
  const prevStart = start - days * 86400000;
  const inWindow = (s: HistorySession, a: number, b: number) => {
    const t = new Date(s.date).getTime();
    return t > a && t <= b;
  };
  const startDate = new Date(start);
  return build(
    history.filter((s) => inWindow(s, start, end)),
    history.filter((s) => inWindow(s, prevStart, start)),
    history,
    Math.round((targetSessions * days) / 7),
    startDate,
    `${days} derniers jours (du ${short(startDate)} à aujourd'hui)`,
    days,
    now
  );
}

/** Conseils d'équilibre : groupes sous-représentés ou dominants par rapport à la répartition idéale. */
export function balanceHints(groups: BalanceGroup[]): string[] {
  const total = groups.reduce((n, g) => n + g.sets, 0);
  if (total === 0) return [];
  const hints: string[] = [];
  for (const g of groups) {
    const diff = g.share - g.ideal;
    if (diff <= -12) hints.push(`${g.label} : ${g.share} % des séries pour environ ${g.ideal} % idéalement. Ajoute 1 à 2 exercices la semaine prochaine.`);
    else if (diff >= 15) hints.push(`${g.label} domine (${g.share} % des séries) : garde de la place pour les autres groupes.`);
  }
  return hints;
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

/** Analyse de secours (sans IA) : même structure que celle du coach Gemini. */
export function localAnalysis(r: WeekReport, p: Pick<UserProfile, 'goal' | 'sport'>): ReportAnalysis {
  const parts: string[] = [];
  if (r.sessions === 0) {
    parts.push(`Aucune séance enregistrée sur cette période (${r.rangeLabel}).`);
  } else {
    const rate = r.target > 0 ? r.sessions / r.target : 1;
    parts.push(
      `Tu as fait ${r.sessions} séance${r.sessions > 1 ? 's' : ''} sur ${r.target} prévue${r.target > 1 ? 's' : ''}, soit ${r.sets} séries et ${r.minutes} minutes d'entraînement.` +
        (rate >= 1 ? ' Objectif atteint.' : rate >= 0.6 ? ' Tu es proche de ton objectif de régularité.' : ' La fréquence est en dessous de ton objectif : mieux vaut des séances courtes mais régulières.')
    );
    if (r.volumeDelta !== null) {
      parts.push(
        r.volumeDelta > 5
          ? `Le volume total a augmenté de ${r.volumeDelta} % par rapport à la période précédente : la surcharge progressive fonctionne, surveille ta récupération.`
          : r.volumeDelta < -5
          ? `Le volume a baissé de ${-r.volumeDelta} % : normal après une semaine chargée ou en cas de fatigue, mais garde une tendance globale à la hausse.`
          : 'Le volume est stable par rapport à la période précédente.'
      );
    }
    if (r.balanceScore > 0) parts.push(`Équilibre musculaire : ${r.balanceScore}/100.`);
  }
  const highlights: string[] = [];
  if (r.prs > 0) highlights.push(`${r.prs} record${r.prs > 1 ? 's' : ''} battu${r.prs > 1 ? 's' : ''}`);
  if (r.streakWeeks > 1) highlights.push(`${r.streakWeeks} semaines d'affilée`);
  if (r.best) highlights.push(`Plus grosse séance : ${r.best.name} (${r.best.volume.toLocaleString('fr-FR')} kg)`);
  if (r.muscles[0]) highlights.push(`Muscle le plus travaillé : ${MUSCLE_LABEL[r.muscles[0].muscle].toLowerCase()}`);
  const advice = balanceHints(r.balance).slice(0, 3);
  if (advice.length === 0 && r.sessions > 0) advice.push('Garde cette répartition et vise +1 répétition ou +2,5 kg sur tes exercices principaux.');
  if (r.sessions === 0) advice.push('Planifie une séance courte (Séance Express) pour relancer la dynamique.');
  return { analysis: parts.join(' '), highlights: highlights.slice(0, 3), advice };
}
