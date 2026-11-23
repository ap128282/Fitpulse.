'use client';

import { useEffect, useRef, useState } from 'react';

interface WakeLockLike {
  release: () => Promise<void>;
  addEventListener: (type: 'release', cb: () => void) => void;
}

export type WakeLockStatus = 'inactif' | 'actif' | 'indisponible';

/** Empêche l'écran de s'éteindre tant que `enabled` est vrai (réactivé au retour sur l'application). */
export function useWakeLock(enabled: boolean): WakeLockStatus {
  const [status, setStatus] = useState<WakeLockStatus>('inactif');
  const lockRef = useRef<WakeLockLike | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const api = (navigator as unknown as { wakeLock?: { request: (type: 'screen') => Promise<WakeLockLike> } }).wakeLock;
    if (!api) {
      setStatus('indisponible');
      return;
    }
    let cancelled = false;

    const acquire = async () => {
      try {
        const lock = await api.request('screen');
        if (cancelled) {
          void lock.release();
          return;
        }
        lockRef.current = lock;
        setStatus('actif');
        lock.addEventListener('release', () => {
          if (lockRef.current === lock) {
            lockRef.current = null;
            setStatus('inactif');
          }
        });
      } catch {
        setStatus('indisponible');
      }
    };

    void acquire();
    const onVisible = () => {
      if (document.visibilityState === 'visible' && !lockRef.current) void acquire();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
      void lockRef.current?.release();
      lockRef.current = null;
      setStatus('inactif');
    };
  }, [enabled]);

  return status;
}
