'use client';

import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import ExerciseDemo from '@/components/ExerciseDemo';
import AddToWorkoutSheet from './AddToWorkoutSheet';
import { useStore } from '@/lib/store';
import { availableExercises } from '@/lib/ai-engine';
import { DIFFICULTY_LABEL, EXERCISES, GEAR_LABEL, WORKTYPE_LABEL, workTypeOf } from '@/lib/exercises';
import { ALL_MUSCLES, MUSCLE_LABEL } from '@/lib/profile';
import type { GearType, Muscle, WorkType } from '@/lib/types';

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const GEARS: GearType[] = ['barre', 'halteres', 'kettlebell', 'machine', 'poulie', 'poids-du-corps'];

/** Libellés courts des filtres « type de travail » (l'isolation correspond à l'hypertrophie ciblée). */
const WORK_FILTERS: { id: WorkType; label: string }[] = [
  { id: 'force', label: 'Force' },
  { id: 'isolation', label: 'Hypertrophie / isolation' },
  { id: 'excentrique', label: 'Excentrique' },
  { id: 'isometrique', label: 'Isométrique' },
  { id: 'proprioception', label: 'Proprio / trail' },
  { id: 'concentrique', label: 'Explosif' },
];

const PAGE = 40;

interface Props {
  /** « browse » : bouton « + Ajouter à une séance » ; « pick » : ajoute directement via onPick (éditeur de séance). */
  mode: 'browse' | 'pick';
  onPick?: (slug: string) => void;
  onOpenWorkout?: (id: string) => void;
}

export default function CatalogueView({ mode, onPick, onOpenWorkout }: Props) {
  const profile = useStore((s) => s.profile);
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  const [gear, setGear] = useState<GearType | null>(null);
  const [work, setWork] = useState<WorkType | null>(null);
  const [mineOnly, setMineOnly] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const [target, setTarget] = useState<string | null>(null);
  const [pickedFlash, setPickedFlash] = useState<string | null>(null);

  const mine = useMemo(() => new Set(availableExercises(profile).map((e) => e.slug)), [profile]);

  const filtered = useMemo(() => {
    const q = norm(query.trim());
    return EXERCISES.filter((e) => {
      if (muscle && e.muscle !== muscle) return false;
      if (gear && e.gear !== gear) return false;
      if (work && workTypeOf(e) !== work) return false;
      if (mineOnly && !mine.has(e.slug)) return false;
      if (!q) return true;
      return norm(e.name).includes(q) || norm(MUSCLE_LABEL[e.muscle]).includes(q) || e.secondary.some((m) => norm(MUSCLE_LABEL[m]).includes(q));
    });
  }, [query, muscle, gear, work, mineOnly, mine]);

  const reset = () => setLimit(PAGE);

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            reset();
          }}
          placeholder={`Rechercher parmi ${EXERCISES.length} exercices`}
          className="field !pl-9"
          aria-label="Rechercher un exercice"
        />
      </div>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Filtrer par groupe musculaire">
        <button type="button" aria-pressed={muscle === null} onClick={() => { setMuscle(null); reset(); }} className={`chip shrink-0 !py-1.5 text-xs ${muscle === null ? 'chip-on' : ''}`}>
          Tous les muscles
        </button>
        {ALL_MUSCLES.map((m) => (
          <button key={m} type="button" aria-pressed={muscle === m} onClick={() => { setMuscle(muscle === m ? null : m); reset(); }} className={`chip shrink-0 !py-1.5 text-xs ${muscle === m ? 'chip-on' : ''}`}>
            {MUSCLE_LABEL[m]}
          </button>
        ))}
      </div>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Filtrer par matériel">
        {GEARS.map((g) => (
          <button key={g} type="button" aria-pressed={gear === g} onClick={() => { setGear(gear === g ? null : g); reset(); }} className={`chip shrink-0 !py-1.5 text-xs ${gear === g ? 'chip-on' : ''}`}>
            {GEAR_LABEL[g]}
          </button>
        ))}
      </div>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Filtrer par type de travail">
        {WORK_FILTERS.map((w) => (
          <button key={w.id} type="button" aria-pressed={work === w.id} onClick={() => { setWork(work === w.id ? null : w.id); reset(); }} className={`chip shrink-0 !py-1.5 text-xs ${work === w.id ? 'chip-on' : ''}`}>
            {w.label}
          </button>
        ))}
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={mineOnly} onChange={(e) => { setMineOnly(e.target.checked); reset(); }} className="h-5 w-5 accent-[#1A56DB]" />
        <span>Seulement avec mon matériel ({mine.size} exercices)</span>
      </label>

      <p className="text-xs text-muted" aria-live="polite">
        {filtered.length} exercice{filtered.length > 1 ? 's' : ''}
      </p>

      <ul className="space-y-2">
        {filtered.slice(0, limit).map((e) => {
          const usable = mine.has(e.slug);
          return (
            <li key={e.slug} className="panel flex items-center gap-3 p-3">
              <ExerciseDemo imageId={e.imageId} name={e.name} variant="thumb" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{e.name}</p>
                <p className="truncate text-xs text-muted">
                  {MUSCLE_LABEL[e.muscle]}
                  {e.secondary.length > 0 ? ` (+${e.secondary.map((m) => MUSCLE_LABEL[m].toLowerCase()).join(', ')})` : ''}
                </p>
                <p className="truncate text-[11px] text-muted">
                  {GEAR_LABEL[e.gear]} · {WORKTYPE_LABEL[workTypeOf(e)]} · {DIFFICULTY_LABEL[e.difficulty]}
                  {!usable && <span className="ml-1 font-semibold text-ember">· matériel non coché</span>}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (mode === 'pick') {
                    onPick?.(e.slug);
                    setPickedFlash(e.slug);
                    setTimeout(() => setPickedFlash((cur) => (cur === e.slug ? null : cur)), 1200);
                  } else setTarget(e.slug);
                }}
                className="btn-royal shrink-0 !px-3 !py-2 text-xs"
                aria-label={`${mode === 'pick' ? 'Ajouter' : 'Ajouter à une séance'} : ${e.name}`}
              >
                <Plus size={14} />
                {mode === 'pick' ? (pickedFlash === e.slug ? 'Ajouté' : 'Ajouter') : 'Séance'}
              </button>
            </li>
          );
        })}
      </ul>

      {filtered.length > limit && (
        <button type="button" onClick={() => setLimit(limit + PAGE)} className="btn-outline w-full text-sm">
          Voir plus ({filtered.length - limit} restants)
        </button>
      )}
      {filtered.length === 0 && <p className="panel p-4 text-center text-sm text-muted">Aucun exercice ne correspond à ces filtres.</p>}

      {target && <AddToWorkoutSheet slug={target} onClose={() => setTarget(null)} onOpenWorkout={(id) => onOpenWorkout?.(id)} />}
    </div>
  );
}
