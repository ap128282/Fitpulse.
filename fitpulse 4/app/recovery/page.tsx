'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Info } from 'lucide-react';
import BodyHeatmap from '@/components/BodyHeatmap';
import { useHydrated, useStore } from '@/lib/store';
import { computeFatigue, FatigueLevel, hoursLabel, LEVEL_META } from '@/lib/fatigue';
import { MUSCLE_LABEL } from '@/lib/profile';
import type { Muscle } from '@/lib/types';

const LEVELS: FatigueLevel[] = ['frais', 'leger', 'modere', 'eleve'];

export default function RecoveryPage() {
  const hydrated = useHydrated();
  const history = useStore((s) => s.history);
  const profile = useStore((s) => s.profile);
  const [selected, setSelected] = useState<Muscle | null>(null);

  const fatigue = useMemo(() => computeFatigue(history), [history]);
  const list = useMemo(() => Object.values(fatigue).sort((a, b) => b.score - a.score), [fatigue]);

  if (!hydrated) return <div className="panel h-40 animate-pulse" aria-busy="true" />;

  const tired = list.filter((f) => f.level === 'modere' || f.level === 'eleve');
  const sel = selected ? fatigue[selected] : null;
  const prompt = tired.length
    ? `Je suis encore fatigué aux ${tired.map((f) => MUSCLE_LABEL[f.muscle].toLowerCase()).join(', ')}. Propose-moi une séance de ${profile.duration} min adaptée.`
    : `Mes muscles sont récupérés. Propose-moi la meilleure séance de ${profile.duration} min pour aujourd'hui.`;

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-5xl font-extrabold uppercase leading-none">Récupération</h1>
        <p className="mt-1 text-sm text-muted">Fatigue estimée de tes muscles sur les 72 dernières heures</p>
      </header>

      <section className="panel p-4" aria-label="Carte thermique des muscles">
        <BodyHeatmap fatigue={fatigue} selected={selected} onSelect={(m) => setSelected(selected === m ? null : m)} />

        <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5" aria-label="Légende">
          {LEVELS.map((l) => (
            <li key={l} className="flex items-center gap-2 text-xs">
              <span className="h-3 w-3 rounded-full" style={{ background: LEVEL_META[l].color }} aria-hidden="true" />
              {LEVEL_META[l].label}
            </li>
          ))}
        </ul>
      </section>

      {sel ? (
        <section className="card-cream p-4" aria-live="polite">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest" style={{ color: sel.level === 'frais' ? '#15803D' : sel.level === 'leger' ? '#A16207' : sel.level === 'modere' ? '#C2410C' : '#BE123C' }}>
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: LEVEL_META[sel.level].color }} aria-hidden="true" />
            {LEVEL_META[sel.level].label}
          </p>
          <h2 className="font-display text-3xl font-extrabold uppercase leading-tight">{MUSCLE_LABEL[sel.muscle]}</h2>
          <p className="mt-1 text-sm">{LEVEL_META[sel.level].advice}</p>
          <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-white p-2 ring-1 ring-line-cream">
              <dt className="text-[11px] text-muted-ink">Dernier travail</dt>
              <dd className="font-display text-xl font-bold">{sel.hoursSince === null ? '—' : `il y a ${hoursLabel(sel.hoursSince)}`}</dd>
            </div>
            <div className="rounded-xl bg-white p-2 ring-1 ring-line-cream">
              <dt className="text-[11px] text-muted-ink">Séries (72 h)</dt>
              <dd className="font-display text-xl font-bold">{sel.sets72h}</dd>
            </div>
            <div className="rounded-xl bg-white p-2 ring-1 ring-line-cream">
              <dt className="text-[11px] text-muted-ink">Prêt dans</dt>
              <dd className="font-display text-xl font-bold">{hoursLabel(sel.hoursToFresh)}</dd>
            </div>
          </dl>
        </section>
      ) : (
        <p className="text-center text-sm text-muted">Touche un muscle sur la silhouette pour voir le détail.</p>
      )}

      <section className="panel p-3" aria-label="Tous les muscles">
        <ul className="divide-y divide-line">
          {list.map((f) => (
            <li key={f.muscle}>
              <button type="button" onClick={() => setSelected(f.muscle)} className="flex w-full items-center gap-3 px-1 py-2.5 text-left">
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: LEVEL_META[f.level].color }} aria-hidden="true" />
                <span className="flex-1 text-sm font-semibold">{MUSCLE_LABEL[f.muscle]}</span>
                <span className="text-xs text-muted">{f.level === 'frais' ? 'Récupéré' : `prêt dans ${hoursLabel(f.hoursToFresh)}`}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <Link href={`/coach?q=${encodeURIComponent(prompt)}`} className="btn-royal w-full">
        Demander une séance adaptée au coach
      </Link>

      <p className="flex gap-2 rounded-2xl border border-line bg-panel p-3 text-xs text-muted">
        <Info size={15} className="mt-0.5 shrink-0 text-royal-light" />
        Indicateur purement indicatif, calculé d&apos;après tes séries des 72 dernières heures (plus d&apos;effet pour les séries proches de l&apos;échec). Le coach te prévient d&apos;un risque de surcharge, mais tu restes toujours libre de t&apos;entraîner. Il ne remplace pas un avis médical.
      </p>
    </div>
  );
}
