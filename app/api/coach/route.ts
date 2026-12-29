import { NextResponse } from 'next/server';
import { askCoach, askLoads, askReport, askSwap, isGeminiConfigured } from '@/lib/gemini';
import { alternativesFor } from '@/lib/ai-engine';
import { EXERCISE_BY_SLUG } from '@/lib/exercises';
import { sanitizeProfile } from '@/lib/profile';
import type { ChatTurn, CoachResponse, SwapResponse } from '@/lib/types';

export const runtime = 'nodejs';
export const maxDuration = 30;

// Limite simple par adresse IP (best effort sur serverless) pour protéger le quota gratuit Gemini.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 30;
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > MAX_REQUESTS;
}

function cleanHistory(raw: unknown): ChatTurn[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(-8)
    .filter((t): t is { role: string; text: string } => typeof t?.text === 'string' && (t.role === 'user' || t.role === 'coach'))
    .map((t) => ({ role: t.role as ChatTurn['role'], text: t.text.slice(0, 800) }));
}

const strings = (raw: unknown, max: number): string[] =>
  Array.isArray(raw) ? raw.filter((s): s is string => typeof s === 'string').slice(0, max) : [];

export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  if (rateLimited(ip)) {
    return NextResponse.json({ error: 'Trop de demandes, réessaie dans quelques minutes.' }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 });
  }

  const profile = sanitizeProfile(body.profile);

  // --- Alternatives d'exercice en un clic -------------------------------------------------------
  if (body.mode === 'swap') {
    const current = typeof body.exerciseSlug === 'string' ? EXERCISE_BY_SLUG[body.exerciseSlug] : undefined;
    if (!current) return NextResponse.json({ error: 'Exercice inconnu.' }, { status: 400 });
    const reason = typeof body.reason === 'string' ? body.reason.slice(0, 200) : 'ne convient pas';

    if (!isGeminiConfigured()) {
      const res: SwapResponse = { suggestions: [], source: 'local' };
      return NextResponse.json(res);
    }
    const candidates = alternativesFor(current, strings(body.inWorkout, 20), profile, 8, Date.now());
    try {
      const suggestions = await askSwap({ profile, current, candidates, reason });
      const res: SwapResponse = { suggestions, source: 'gemini' };
      return NextResponse.json(res);
    } catch (err) {
      console.error('Gemini (alternatives) :', err instanceof Error ? err.message : err);
      const res: SwapResponse = { suggestions: [], source: 'local' };
      return NextResponse.json(res);
    }
  }

  // --- Mes séances : suggestion de charges ---------------------------------------------------------
  if (body.mode === 'loads') {
    if (!isGeminiConfigured()) return NextResponse.json({ suggestions: [], source: 'local' });
    const num = (v: unknown, min: number, max: number, fb: number) => {
      const x = typeof v === 'number' ? v : parseFloat(String(v));
      return Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : fb;
    };
    const items = (Array.isArray(body.items) ? body.items : []).slice(0, 25).flatMap((raw) => {
      const o = (raw ?? {}) as Record<string, unknown>;
      if (typeof o.slug !== 'string' || !EXERCISE_BY_SLUG[o.slug]) return [];
      const last = (o.last ?? null) as { date?: unknown; sets?: unknown } | null;
      const sets = Array.isArray(last?.sets)
        ? (last!.sets as unknown[]).slice(0, 8).map((x) => {
            const q = (x ?? {}) as Record<string, unknown>;
            return { weight: num(q.weight, 0, 600, 0), reps: num(q.reps, 0, 300, 0), rir: num(q.rir, 0, 5, 2) };
          })
        : [];
      return [
        {
          slug: o.slug,
          sets: Math.round(num(o.sets, 1, 10, 3)),
          reps: Math.round(num(o.reps, 1, 300, 8)),
          bestWeight: num(o.bestWeight, 0, 600, 0),
          last: last && sets.length > 0 ? { date: String(last.date ?? '').slice(0, 10), sets } : null,
        },
      ];
    });
    if (items.length === 0) return NextResponse.json({ suggestions: [], source: 'local' });
    try {
      const suggestions = await askLoads({ profile, items });
      return NextResponse.json({ suggestions, source: 'gemini' });
    } catch (err) {
      console.error('Gemini (charges) :', err instanceof Error ? err.message : err);
      return NextResponse.json({ suggestions: [], source: 'local' });
    }
  }

  // --- Bilan : analyse approfondie ---------------------------------------------------------------
  if (body.mode === 'report') {
    if (!isGeminiConfigured()) return NextResponse.json({ analysis: null, source: 'local' });
    const r = (typeof body.report === 'object' && body.report !== null ? body.report : {}) as Record<string, unknown>;
    const n = (v: unknown, max = 1_000_000) => {
      const x = typeof v === 'number' ? v : parseFloat(String(v));
      return Number.isFinite(x) ? Math.min(max, Math.max(0, Math.round(x))) : 0;
    };
    const muscles = Array.isArray(r.muscles)
      ? r.muscles.slice(0, 10).map((m) => {
          const o = (m ?? {}) as Record<string, unknown>;
          return { muscle: String(o.muscle ?? '').slice(0, 20), sets: n(o.sets, 500) };
        })
      : [];
    const balance = Array.isArray(r.balance)
      ? r.balance.slice(0, 4).map((b) => {
          const o = (b ?? {}) as Record<string, unknown>;
          return { label: String(o.label ?? '').slice(0, 60), share: n(o.share, 100), ideal: n(o.ideal, 100) };
        })
      : [];
    try {
      const analysis = await askReport({
        profile,
        rangeLabel: String(r.rangeLabel ?? '').slice(0, 80),
        days: n(r.days, 31),
        sessions: n(r.sessions, 100),
        target: n(r.target, 100),
        volume: n(r.volume),
        prevVolume: n(r.prevVolume),
        prs: n(r.prs, 500),
        minutes: n(r.minutes, 20000),
        sets: n(r.sets, 5000),
        streakWeeks: n(r.streakWeeks, 520),
        muscles,
        balance,
        balanceScore: n(r.balanceScore, 100),
        fatigue: strings(body.fatigue, 10).map((f) => f.slice(0, 30)),
      });
      return NextResponse.json({ analysis, source: 'gemini' });
    } catch (err) {
      console.error('Gemini (bilan) :', err instanceof Error ? err.message : err);
      return NextResponse.json({ analysis: null, source: 'local' });
    }
  }

  // --- Chat libre et génération de séance -------------------------------------------------------
  const message = typeof body.message === 'string' ? body.message.trim().slice(0, 600) : '';
  if (!message) return NextResponse.json({ error: 'Message vide.' }, { status: 400 });

  if (!isGeminiConfigured()) {
    const res: CoachResponse = { reply: null, plan: null, source: 'local', reason: 'no_key' };
    return NextResponse.json(res);
  }

  try {
    const result = await askCoach({
      message,
      history: cleanHistory(body.history),
      profile,
      recentSlugs: strings(body.recentSlugs, 30),
    });
    const res: CoachResponse = { reply: result.reply, plan: result.plan, source: 'gemini' };
    return NextResponse.json(res);
  } catch (err) {
    console.error('Gemini :', err instanceof Error ? err.message : err);
    const res: CoachResponse = { reply: null, plan: null, source: 'local', reason: 'failed' };
    return NextResponse.json(res);
  }
}
