'use client';

import { useMemo, useState } from 'react';
import { Check, Minus, Plus, Scale, X } from 'lucide-react';
import { useStore } from '@/lib/store';
import { BAR_PLATES, DUMBBELL_PLATES, GearType, plateBreakdown } from '@/lib/ai-engine';
import { weightsFor } from '@/lib/equipment';

const PLATE_COLOR: Record<number, string> = {
  25: '#E11D48',
  20: '#1A56DB',
  15: '#F59E0B',
  10: '#16A34A',
  5: '#FFFFFF',
  2.5: '#6B7280',
  1.25: '#B6BFCB',
  0.5: '#6C97F5',
};

const fmt = (n: number) => String(Number(n.toFixed(2))).replace('.', ',');

function PlateVisual({ plates }: { plates: number[] }) {
  return (
    <>
      {plates.map((p, i) => (
        <div
          key={`${p}-${i}`}
          title={`${fmt(p)} kg`}
          className="rounded-[3px] border border-black/20"
          style={{ height: 36 + p * 3.2, width: p >= 10 ? 14 : p >= 2.5 ? 10 : 7, background: PLATE_COLOR[p] ?? '#6B7280' }}
        />
      ))}
    </>
  );
}

interface Props {
  /** Charges prescrites pour les séries de l'exercice (kg). */
  weights: number[];
  gear: GearType;
  onClose: () => void;
}

/**
 * Calculateur de disques : poids exact de TA barre, disques réellement disponibles,
 * et liste des disques à charger de chaque côté pour atteindre la charge prescrite.
 */
export default function PlateCalculator({ weights, gear, onClose }: Props) {
  const profile = useStore((s) => s.profile);
  const setProfile = useStore((s) => s.setProfile);
  const isDumbbell = gear === 'halteres';

  const prescribed = useMemo(() => Array.from(new Set(weights.filter((w) => w > 0))).sort((a, b) => a - b), [weights]);
  const [total, setTotal] = useState(prescribed[0] ?? 20);
  const [bar, setBar] = useState(isDumbbell ? 2.5 : profile.barKg);
  const [barText, setBarText] = useState(String(isDumbbell ? 2.5 : profile.barKg));
  const [disabled, setDisabled] = useState<number[]>([]);
  const [saved, setSaved] = useState(false);

  const catalog = isDumbbell ? DUMBBELL_PLATES : BAR_PLATES;
  const owned = weightsFor(profile, 'plate');
  const available = useMemo(() => {
    const base = profile.place === 'maison' && owned.length > 0 ? owned : catalog;
    return base.filter((p) => !disabled.includes(p));
  }, [profile.place, owned, catalog, disabled]);

  const barPresets = isDumbbell
    ? [
        { v: 2.5, l: 'Poignée 2,5 kg' },
        { v: 3.5, l: 'Poignée 3,5 kg' },
        { v: 5, l: 'Poignée 5 kg' },
      ]
    : [
        { v: 20, l: '20 kg' },
        { v: 15, l: '15 kg' },
        { v: 10, l: '10 kg' },
      ];

  const res = plateBreakdown(total, bar, available);
  const smallest = available.length > 0 ? Math.min(...available) : 1.25;
  const step = smallest * 2;
  const lower = res.valid && res.remainder > 0 ? Number((total - res.remainder).toFixed(2)) : null;
  const upper = lower !== null ? Number((lower + step).toFixed(2)) : null;

  const commitBar = (v: number) => {
    const clamped = Math.min(60, Math.max(0, Math.round(v * 100) / 100));
    setBar(clamped);
    setBarText(String(clamped).replace('.', ','));
    setSaved(false);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 p-3" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Calculateur de disques"
        className="card-cream max-h-[90vh] w-full max-w-md overflow-y-auto p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-display text-2xl font-bold uppercase">
            <Scale size={20} className="text-royal" />
            Calculateur de disques
          </h3>
          <button onClick={onClose} aria-label="Fermer" className="rounded-full p-1.5 text-muted-ink">
            <X size={20} />
          </button>
        </div>

        {prescribed.length > 0 && (
          <div className="mb-3">
            <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-muted-ink">Charge prescrite</p>
            <div className="flex flex-wrap gap-2">
              {prescribed.map((w) => (
                <button
                  key={w}
                  type="button"
                  aria-pressed={total === w}
                  onClick={() => setTotal(w)}
                  className={`rounded-full border px-3 py-1.5 text-sm font-bold tabular-nums ${total === w ? 'border-royal bg-royal text-white' : 'border-line-cream bg-white text-ink'}`}
                >
                  {fmt(w)} kg
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mb-3 flex items-center gap-2">
          <button className="btn-outline-cream !px-3" onClick={() => setTotal((t) => Math.max(0, Number((t - 2.5).toFixed(2))))} aria-label="Moins 2,5 kg">
            <Minus size={16} />
          </button>
          <div className="relative flex-1">
            <input
              type="number"
              inputMode="decimal"
              step="0.5"
              value={total}
              onChange={(e) => setTotal(Math.max(0, Number(e.target.value) || 0))}
              className="w-full rounded-xl border border-line-cream bg-white px-3 py-3 text-center text-2xl font-extrabold tabular-nums text-ink focus:border-royal focus:outline-none focus:ring-2 focus:ring-royal/30"
              aria-label="Charge totale en kilos"
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-ink">kg</span>
          </div>
          <button className="btn-outline-cream !px-3" onClick={() => setTotal((t) => Number((t + 2.5).toFixed(2)))} aria-label="Plus 2,5 kg">
            <Plus size={16} />
          </button>
        </div>

        <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-muted-ink">{isDumbbell ? "Poignée de l'haltère" : 'Poids de ma barre'}</p>
        <div className="mb-2 flex flex-wrap gap-2" role="group" aria-label="Poids de barre rapides">
          {barPresets.map((b) => (
            <button
              key={b.v}
              type="button"
              onClick={() => commitBar(b.v)}
              aria-pressed={bar === b.v}
              className={`rounded-full border px-3.5 py-1.5 text-sm font-bold tabular-nums ${bar === b.v ? 'border-royal bg-royal text-white' : 'border-line-cream bg-white text-ink'}`}
            >
              {b.l}
            </button>
          ))}
        </div>
        <div className="mb-3 rounded-xl bg-white p-3 ring-1 ring-line-cream">
          <label className="flex items-center gap-2 text-sm">
            <span className="flex-1 font-semibold">Poids libre</span>
            <input
              type="text"
              inputMode="decimal"
              value={barText}
              onChange={(e) => {
                const t = e.target.value.replace(',', '.');
                setBarText(e.target.value);
                const n = parseFloat(t);
                if (Number.isFinite(n) && n >= 0 && n <= 60) {
                  setBar(Math.round(n * 100) / 100);
                  setSaved(false);
                }
              }}
              placeholder="ex : 7,5"
              className="field-cream !w-24"
              aria-label="Poids de barre libre en kilos (par exemple 7,5 ou 12)"
            />
            <span className="text-muted-ink">kg</span>
          </label>
          <p className="mt-1.5 text-xs text-muted-ink">Tape n&apos;importe quel poids (7,5 · 12 · 18…) : les disques sont recalculés tout de suite.</p>
          {!isDumbbell && (
            <button
              type="button"
              onClick={() => {
                setProfile({ barKg: bar });
                setSaved(true);
              }}
              className="btn-outline-cream mt-2 w-full !py-2 text-xs"
            >
              {saved ? <Check size={14} /> : null}
              {saved ? 'Enregistrée comme ma barre' : 'Garder comme ma barre'}
            </button>
          )}
        </div>

        <div className="mb-3 flex h-36 items-center justify-center gap-0.5 overflow-hidden rounded-xl bg-ink px-2">
          {res.valid ? (
            <>
              <PlateVisual plates={[...res.plates].reverse()} />
              <div className="h-3 w-16 rounded bg-muted" />
              <PlateVisual plates={res.plates} />
            </>
          ) : (
            <p className="px-4 text-center text-sm text-muted">La charge est inférieure au poids de la barre ({fmt(bar)} kg).</p>
          )}
        </div>

        {res.valid && (
          <div className="mb-3 rounded-xl bg-white p-3 ring-1 ring-line-cream" aria-live="polite">
            <p className="text-xs font-bold uppercase tracking-wide text-muted-ink">À installer de chaque côté</p>
            {res.plates.length > 0 ? (
              <ul className="mt-2 flex flex-wrap items-center gap-1.5">
                {res.plates.map((p, i) => (
                  <li key={`${p}-${i}`} className="flex items-center gap-1.5">
                    {i > 0 && <span className="text-muted-ink">+</span>}
                    <span className="flex items-center gap-1.5 rounded-lg border border-line-cream px-2 py-1 text-sm font-extrabold tabular-nums">
                      <span className="h-3 w-3 rounded-sm border border-black/20" style={{ background: PLATE_COLOR[p] ?? '#6B7280' }} aria-hidden="true" />
                      {fmt(p)} kg
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-sm font-semibold">Aucun disque : la barre seule.</p>
            )}
            <p className="mt-2 text-xs text-muted-ink tabular-nums">
              {fmt(bar)} kg (barre) + 2 × {fmt(res.plates.reduce((a, b) => a + b, 0))} kg = {fmt(bar + 2 * res.plates.reduce((a, b) => a + b, 0))} kg
            </p>
            {lower !== null && upper !== null && (
              <p className="mt-2 text-sm font-semibold text-ember">
                Charge exacte impossible avec ces disques. Le plus proche : {fmt(lower)} kg ou {fmt(upper)} kg.
              </p>
            )}
          </div>
        )}

        <details className="mb-3 text-sm">
          <summary className="cursor-pointer font-semibold text-royal">Disques que je possède</summary>
          <div className="mt-2 flex flex-wrap gap-2">
            {catalog.map((p) => {
              const off = disabled.includes(p);
              return (
                <button
                  key={p}
                  type="button"
                  aria-pressed={!off}
                  onClick={() => setDisabled(off ? disabled.filter((x) => x !== p) : [...disabled, p])}
                  className={`rounded-lg border px-2.5 py-1 text-sm font-bold tabular-nums ${off ? 'border-line-cream bg-white text-muted-ink line-through' : 'border-royal bg-royal text-white'}`}
                >
                  {fmt(p)}
                </button>
              );
            })}
          </div>
          <p className="mt-1 text-xs text-muted-ink">Décoche les disques que tu n&apos;as pas : le calcul s&apos;adapte.</p>
        </details>

        <button onClick={onClose} className="btn-royal w-full">
          Fermer
        </button>
      </div>
    </div>
  );
}
