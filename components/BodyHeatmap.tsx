'use client';

import type { ReactNode } from 'react';
import { LEVEL_META, MuscleFatigue } from '@/lib/fatigue';
import { MUSCLE_LABEL } from '@/lib/profile';
import type { Muscle } from '@/lib/types';

interface Props {
  fatigue: Record<Muscle, MuscleFatigue>;
  selected: Muscle | null;
  onSelect: (m: Muscle) => void;
}

function Zone({ muscle, fatigue, selected, onSelect, children }: Props & { muscle: Muscle; children: ReactNode }) {
  const f = fatigue[muscle];
  const meta = LEVEL_META[f.level];
  const isSel = selected === muscle;
  return (
    <g
      className="heat-zone"
      role="button"
      tabIndex={0}
      aria-label={`${MUSCLE_LABEL[muscle]} : ${meta.label}`}
      aria-pressed={isSel}
      onClick={() => onSelect(muscle)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(muscle);
        }
      }}
      fill={meta.color}
      fillOpacity={0.9}
      stroke={isSel ? '#FFFFFF' : 'rgba(11,12,16,0.6)'}
      strokeWidth={isSel ? 2.5 : 1.2}
      style={{ cursor: 'pointer', outline: 'none' }}
    >
      {children}
    </g>
  );
}

/** Contenu dessiné pour le côté gauche puis répété en miroir pour le côté droit. */
function Pair({ children }: { children: ReactNode }) {
  return (
    <>
      <g>{children}</g>
      <g transform="translate(200,0) scale(-1,1)">{children}</g>
    </>
  );
}

function Silhouette() {
  const arm = 'M 56 70 Q 38 78 36 104 L 32 152 Q 30 176 38 192 L 49 190 Q 53 160 55 130 L 61 90 Z';
  const leg = 'M 70 214 L 99 214 L 97 300 Q 97 332 93 368 L 91 412 L 72 412 L 72 368 Q 68 332 68 300 Z';
  return (
    <g fill="#1F2833" stroke="#2E3A47" strokeWidth="1.5" aria-hidden="true">
      <circle cx="100" cy="30" r="19" />
      <rect x="92" y="46" width="16" height="14" rx="4" />
      <path d="M 62 66 Q 100 56 138 66 L 144 96 Q 146 140 136 176 L 130 214 Q 100 224 70 214 L 64 176 Q 54 140 56 96 Z" />
      <Pair>
        <path d={arm} />
        <path d={leg} />
      </Pair>
    </g>
  );
}

function Front(props: Props) {
  return (
    <svg viewBox="0 0 200 430" className="h-auto w-full" role="group" aria-label="Silhouette de face">
      <Silhouette />
      <Zone muscle="epaules" {...props}>
        <Pair>
          <ellipse cx="54" cy="78" rx="15" ry="14" />
        </Pair>
      </Zone>
      <Zone muscle="pectoraux" {...props}>
        <Pair>
          <path d="M 98 72 Q 80 66 68 76 Q 62 92 70 108 Q 86 116 98 108 Z" />
        </Pair>
      </Zone>
      <Zone muscle="biceps" {...props}>
        <Pair>
          <ellipse cx="44" cy="122" rx="9" ry="24" transform="rotate(-6 44 122)" />
        </Pair>
      </Zone>
      <Zone muscle="abdos" {...props}>
        <path d="M 84 118 Q 100 112 116 118 L 114 176 Q 100 184 86 176 Z" />
        <path d="M 86 136 H 114 M 86 154 H 114" stroke="rgba(11,12,16,0.5)" strokeWidth="1.2" fill="none" />
      </Zone>
      <Zone muscle="quadriceps" {...props}>
        <Pair>
          <ellipse cx="84" cy="268" rx="16" ry="50" />
        </Pair>
      </Zone>
      <Zone muscle="mollets" {...props}>
        <Pair>
          <ellipse cx="82" cy="364" rx="10" ry="34" />
        </Pair>
      </Zone>
    </svg>
  );
}

function Back(props: Props) {
  return (
    <svg viewBox="0 0 200 430" className="h-auto w-full" role="group" aria-label="Silhouette de dos">
      <Silhouette />
      <Zone muscle="dos" {...props}>
        <path d="M 76 64 Q 100 58 124 64 Q 138 96 128 146 Q 116 176 100 182 Q 84 176 72 146 Q 62 96 76 64 Z" />
        <path d="M 100 64 V 182" stroke="rgba(11,12,16,0.45)" strokeWidth="1.2" fill="none" />
      </Zone>
      <Zone muscle="epaules" {...props}>
        <Pair>
          <ellipse cx="54" cy="78" rx="15" ry="14" />
        </Pair>
      </Zone>
      <Zone muscle="triceps" {...props}>
        <Pair>
          <ellipse cx="44" cy="122" rx="9" ry="24" transform="rotate(-6 44 122)" />
        </Pair>
      </Zone>
      <Zone muscle="fessiers" {...props}>
        <Pair>
          <ellipse cx="86" cy="206" rx="16" ry="16" />
        </Pair>
      </Zone>
      <Zone muscle="ischios" {...props}>
        <Pair>
          <ellipse cx="84" cy="268" rx="15" ry="48" />
        </Pair>
      </Zone>
      <Zone muscle="mollets" {...props}>
        <Pair>
          <ellipse cx="82" cy="364" rx="11" ry="36" />
        </Pair>
      </Zone>
    </svg>
  );
}

/** Silhouette face / dos colorée selon la fatigue des muscles (vert, jaune, orange, rouge). */
export default function BodyHeatmap(props: Props) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <figure>
        <Front {...props} />
        <figcaption className="mt-1 text-center text-xs font-semibold uppercase tracking-widest text-muted">Face</figcaption>
      </figure>
      <figure>
        <Back {...props} />
        <figcaption className="mt-1 text-center text-xs font-semibold uppercase tracking-widest text-muted">Dos</figcaption>
      </figure>
    </div>
  );
}
