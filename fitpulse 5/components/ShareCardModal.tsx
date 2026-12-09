'use client';

import { useEffect, useState } from 'react';
import { Download, Share2, X } from 'lucide-react';
import { renderShareCard, ShareData } from '@/lib/shareCard';

interface Props {
  data: ShareData | null;
  onClose: () => void;
}

/** Aperçu de la carte de partage (story) avec partage natif ou téléchargement. */
export default function ShareCardModal({ data, onClose }: Props) {
  const [blob, setBlob] = useState<Blob | null>(null);
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!data) return;
    let cancelled = false;
    let objectUrl = '';
    setBlob(null);
    setUrl('');
    setError('');
    renderShareCard(data)
      .then((b) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(b);
        setBlob(b);
        setUrl(objectUrl);
      })
      .catch(() => !cancelled && setError("Impossible de créer l'image sur cet appareil."));
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [data]);

  if (!data) return null;

  const fileName = `fitpulse-${data.kind === 'week' ? 'bilan' : 'seance'}.png`;

  const share = async () => {
    if (!blob) return;
    const file = new File([blob], fileName, { type: 'image/png' });
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'FitPulse', text: data.title });
        return;
      }
      setMessage("Le partage direct n'est pas disponible ici : télécharge l'image puis publie-la dans ta story.");
    } catch {
      /* partage annulé */
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/80 p-3" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Carte à partager" className="card-cream max-h-[92vh] w-full max-w-md overflow-y-auto p-4" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-display text-2xl font-bold uppercase">Carte à partager</h3>
          <button onClick={onClose} aria-label="Fermer" className="rounded-full p-1.5 text-muted-ink">
            <X size={20} />
          </button>
        </div>

        <div className="mx-auto mb-3 aspect-[9/16] max-h-[56vh] overflow-hidden rounded-2xl bg-ink ring-1 ring-line-cream">
          {url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt={`Carte FitPulse : ${data.title}`} className="h-full w-full object-contain" />
          ) : (
            <p className="flex h-full items-center justify-center px-6 text-center text-sm text-muted" role="status">
              {error || 'Création de la carte…'}
            </p>
          )}
        </div>

        {message && (
          <p role="status" className="mb-2 text-xs text-muted-ink">
            {message}
          </p>
        )}

        <div className="flex gap-2">
          <button onClick={share} disabled={!blob} className="btn-royal flex-1 disabled:opacity-40">
            <Share2 size={16} />
            Partager
          </button>
          {url && (
            <a href={url} download={fileName} className="btn-outline-cream flex-1">
              <Download size={16} />
              Télécharger
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
