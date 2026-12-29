'use client';

import { useEffect, useState } from 'react';

interface Props {
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  decimals?: boolean;
  label: string;
}

/** Champ numérique tolérant : on peut effacer et retaper (7,5 ; 12...) sans que la valeur saute. */
export default function NumInput({ value, onChange, min, max, decimals = false, label }: Props) {
  const [text, setText] = useState(String(value).replace('.', ','));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) setText(String(value).replace('.', ','));
  }, [value, focused]);

  return (
    <input
      type="text"
      inputMode={decimals ? 'decimal' : 'numeric'}
      value={text}
      aria-label={label}
      onFocus={(e) => {
        setFocused(true);
        e.currentTarget.select();
      }}
      onBlur={() => {
        setFocused(false);
        setText(String(value).replace('.', ','));
      }}
      onChange={(e) => {
        const t = e.target.value;
        setText(t);
        const n = parseFloat(t.replace(',', '.'));
        if (Number.isFinite(n) && n >= min && n <= max) onChange(decimals ? Math.round(n * 100) / 100 : Math.round(n));
      }}
      className="field-cream tabular-nums"
    />
  );
}
