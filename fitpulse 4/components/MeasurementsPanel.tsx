'use client';

import { useMemo, useState } from 'react';
import { Bell, Check } from 'lucide-react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { dayKey, useHydrated, useStore } from '@/lib/store';
import { daysSince } from '@/lib/report';
import type { MeasurementEntry } from '@/lib/types';

type MetricKey = Exclude<keyof MeasurementEntry, 'date'>;

const METRICS: { key: MetricKey; label: string; unit: string; color: string; min: number; max: number }[] = [
  { key: 'weightKg', label: 'Poids', unit: 'kg', color: '#1A56DB', min: 30, max: 300 },
  { key: 'waistCm', label: 'Tour de taille', unit: 'cm', color: '#E11D48', min: 40, max: 250 },
  { key: 'armCm', label: 'Bras', unit: 'cm', color: '#FFFFFF', min: 15, max: 80 },
  { key: 'thighCm', label: 'Cuisse', unit: 'cm', color: '#6C97F5', min: 25, max: 120 },
  { key: 'chestCm', label: 'Poitrine', unit: 'cm', color: '#FB7185', min: 40, max: 250 },
  { key: 'hipsCm', label: 'Hanches', unit: 'cm', color: '#CBD5E1', min: 40, max: 250 },
];

const shortDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
};

/** Mensurations mensuelles : rappel, saisie et courbes d'évolution aux couleurs tricolores. */
export default function MeasurementsPanel() {
  const hydrated = useHydrated();
  const log = useStore((s) => s.measurementLog);
  const profile = useStore((s) => s.profile);
  const addMeasurement = useStore((s) => s.addMeasurement);
  const addBodyWeight = useStore((s) => s.addBodyWeight);
  const [values, setValues] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const last = log[log.length - 1];
  const days = daysSince(last?.date);
  const due = days === null || days >= 30;

  const series = useMemo(
    () =>
      METRICS.map((m) => ({
        ...m,
        data: log.filter((e) => typeof e[m.key] === 'number').map((e) => ({ date: shortDate(e.date), value: e[m.key] as number })),
      })),
    [log]
  );

  if (!hydrated) return <div className="panel h-40 animate-pulse" aria-busy="true" />;

  const reference = (key: MetricKey): number | undefined => {
    if (last && typeof last[key] === 'number') return last[key] as number;
    if (key === 'weightKg') return profile.weightKg;
    const map: Partial<Record<MetricKey, number | undefined>> = {
      chestCm: profile.measurements.chestCm,
      waistCm: profile.measurements.waistCm,
      hipsCm: profile.measurements.hipsCm,
      armCm: profile.measurements.armCm,
      thighCm: profile.measurements.thighCm,
    };
    return map[key];
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const entry: MeasurementEntry = { date: dayKey(new Date()) };
    let any = false;
    for (const m of METRICS) {
      const raw = (values[m.key] ?? '').replace(',', '.').trim();
      if (!raw) continue;
      const n = parseFloat(raw);
      if (!Number.isFinite(n) || n < m.min || n > m.max) {
        setError(`${m.label} : entre ${m.min} et ${m.max} ${m.unit}.`);
        return;
      }
      (entry[m.key] as number | undefined) = Math.round(n * 10) / 10;
      any = true;
    }
    if (!any) {
      setError('Renseigne au moins une mesure.');
      return;
    }
    setError('');
    // Une mesure du jour déjà enregistrée est complétée plutôt qu'écrasée.
    const today = log.find((x) => x.date === entry.date);
    addMeasurement({ ...today, ...entry });
    if (entry.weightKg) addBodyWeight(entry.weightKg);
    setValues({});
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <section className="space-y-4" aria-label="Mensurations">
      <h2 className="font-display text-3xl font-bold uppercase leading-none">Mensurations</h2>

      {due && (
        <p role="status" className="flex items-start gap-2 rounded-2xl border border-royal bg-panel p-3 text-sm">
          <Bell size={16} className="mt-0.5 shrink-0 text-royal-light" />
          <span>
            <span className="font-bold">Rappel mensuel : </span>
            {days === null ? 'prends tes premières mesures pour suivre ta progression.' : `ta dernière mesure date de ${days} jours.`} Fais-le le matin, à jeun, dans les mêmes conditions.
          </span>
        </p>
      )}

      <form onSubmit={save} className="panel space-y-3 p-4">
        <div className="grid grid-cols-2 gap-3">
          {METRICS.map((m) => (
            <label key={m.key} className="block">
              <span className="mb-1 block text-xs font-semibold text-muted">
                {m.label} ({m.unit})
              </span>
              <input
                inputMode="decimal"
                value={values[m.key] ?? ''}
                onChange={(e) => setValues({ ...values, [m.key]: e.target.value })}
                placeholder={reference(m.key) !== undefined ? String(reference(m.key)) : '—'}
                className="field tabular-nums"
              />
            </label>
          ))}
        </div>
        {error && (
          <p role="alert" className="text-sm font-semibold text-ember">
            {error}
          </p>
        )}
        <button type="submit" className="btn-royal w-full">
          {saved ? <Check size={16} /> : null}
          {saved ? 'Enregistré' : "Enregistrer les mesures d'aujourd'hui"}
        </button>
        <p className="text-xs text-muted">Rappel dans l&apos;application tous les 30 jours. Les notifications push, application fermée, ne sont pas disponibles sans serveur dédié.</p>
      </form>

      <div className="grid grid-cols-1 gap-3">
        {series
          .filter((s) => s.data.length > 0)
          .map((s) => {
            const first = s.data[0].value;
            const latest = s.data[s.data.length - 1].value;
            const delta = Math.round((latest - first) * 10) / 10;
            return (
              <div key={s.key} className="panel p-4">
                <div className="flex items-baseline justify-between">
                  <p className="flex items-center gap-2 text-sm font-semibold">
                    <span className="h-3 w-3 rounded-full ring-1 ring-line" style={{ background: s.color }} aria-hidden="true" />
                    {s.label}
                  </p>
                  <p className="font-display text-3xl font-bold tabular-nums">
                    {latest} <span className="text-sm font-semibold text-muted">{s.unit}</span>
                  </p>
                </div>
                {s.data.length > 1 ? (
                  <>
                    <p className="text-xs text-muted">
                      {delta >= 0 ? '+' : ''}
                      {delta} {s.unit} depuis le {log.find((e) => typeof e[s.key] === 'number')?.date.split('-').reverse().join('/')}
                    </p>
                    <div className="mt-2 h-28">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={s.data} margin={{ top: 6, right: 6, left: -22, bottom: 0 }}>
                          <CartesianGrid stroke="#2E3A47" strokeDasharray="3 3" vertical={false} />
                          <XAxis dataKey="date" stroke="#9AA6B5" fontSize={10} tickLine={false} />
                          <YAxis stroke="#9AA6B5" fontSize={10} tickLine={false} axisLine={false} domain={['dataMin - 1', 'dataMax + 1']} />
                          <Tooltip
                            contentStyle={{ background: '#0B0C10', border: '1px solid #2E3A47', borderRadius: 12, color: '#FFFFFF', fontSize: 12 }}
                            labelStyle={{ color: '#9AA6B5' }}
                            formatter={(v: number) => [`${v} ${s.unit}`, s.label]}
                          />
                          <Line type="monotone" dataKey="value" stroke={s.color} strokeWidth={3} dot={{ r: 3, fill: s.color }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </>
                ) : (
                  <p className="mt-1 text-xs text-muted">Ajoute une deuxième mesure le mois prochain pour voir la courbe.</p>
                )}
              </div>
            );
          })}
      </div>
    </section>
  );
}
