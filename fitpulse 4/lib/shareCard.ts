// Génération de la carte de partage (format story 1080 x 1920) dessinée sur un canvas : aucun serveur, aucune image externe.

export interface ShareStat {
  label: string;
  value: string;
}

export interface ShareData {
  kind: 'session' | 'week';
  title: string;
  subtitle: string;
  /** Chiffre principal affiché en grand. */
  hero: ShareStat;
  stats: ShareStat[];
  badges?: string[];
  footer?: string;
}

const W = 1080;
const H = 1920;
const INK = '#0B0C10';
const PANEL = '#1F2833';
const CREAM = '#F8F9FA';
const BLUE = '#1A56DB';
const RED = '#E11D48';

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function fitText(c: CanvasRenderingContext2D, text: string, maxWidth: number, startSize: number, family: string, weight = '800'): number {
  let size = startSize;
  while (size > 24) {
    c.font = `${weight} ${size}px ${family}`;
    if (c.measureText(text).width <= maxWidth) break;
    size -= 4;
  }
  return size;
}

function tricolor(c: CanvasRenderingContext2D, y: number, h: number) {
  c.fillStyle = BLUE;
  c.fillRect(0, y, W / 3, h);
  c.fillStyle = '#FFFFFF';
  c.fillRect(W / 3, y, W / 3, h);
  c.fillStyle = RED;
  c.fillRect((W / 3) * 2, y, W / 3 + 1, h);
}

export async function renderShareCard(data: ShareData): Promise<Blob> {
  if (document.fonts?.ready) await document.fonts.ready;
  const display = getComputedStyle(document.body).getPropertyValue('--font-display').trim() || "'Arial Narrow', Arial";
  const body = getComputedStyle(document.body).getPropertyValue('--font-body').trim() || 'Arial';

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('Canvas indisponible');

  // Fond
  c.fillStyle = INK;
  c.fillRect(0, 0, W, H);
  const glow = c.createRadialGradient(W * 0.85, 280, 40, W * 0.85, 280, 700);
  glow.addColorStop(0, 'rgba(26,86,219,0.38)');
  glow.addColorStop(1, 'rgba(26,86,219,0)');
  c.fillStyle = glow;
  c.fillRect(0, 0, W, H);

  tricolor(c, 0, 18);

  // Marque
  c.fillStyle = '#FFFFFF';
  c.font = `800 64px ${display}`;
  c.textBaseline = 'alphabetic';
  c.fillText('FITPULSE', 80, 150);
  c.fillStyle = '#9AA6B5';
  c.font = `500 34px ${body}`;
  c.textAlign = 'right';
  c.fillText(data.kind === 'week' ? 'BILAN HEBDO' : 'SÉANCE TERMINÉE', W - 80, 148);
  c.textAlign = 'left';

  // Titre
  c.fillStyle = '#FFFFFF';
  const title = data.title.toUpperCase();
  const size = fitText(c, title, W - 160, 150, display);
  c.font = `800 ${size}px ${display}`;
  c.fillText(title, 80, 420);
  c.fillStyle = '#9AA6B5';
  c.font = `500 40px ${body}`;
  c.fillText(data.subtitle, 80, 490);

  // Carte principale crème
  roundRect(c, 80, 600, W - 160, 560, 48);
  c.fillStyle = CREAM;
  c.fill();
  c.fillStyle = BLUE;
  c.fillRect(80 + 48, 600 + 56, 120, 10);
  c.fillStyle = '#586272';
  c.font = `600 38px ${body}`;
  c.fillText(data.hero.label.toUpperCase(), 128, 720);
  c.fillStyle = INK;
  const heroSize = fitText(c, data.hero.value, W - 256, 300, display);
  c.font = `800 ${heroSize}px ${display}`;
  c.fillText(data.hero.value, 124, 720 + heroSize * 0.95 + 20);

  // Statistiques en trois blocs bleu / blanc / rouge
  const stats = data.stats.slice(0, 3);
  const boxW = (W - 160 - 40) / 3;
  const fills = [BLUE, '#FFFFFF', RED];
  const inks = ['#FFFFFF', INK, '#FFFFFF'];
  stats.forEach((st, i) => {
    const x = 80 + i * (boxW + 20);
    roundRect(c, x, 1220, boxW, 300, 36);
    c.fillStyle = fills[i];
    c.fill();
    c.fillStyle = inks[i];
    const vs = fitText(c, st.value, boxW - 40, 120, display);
    c.font = `800 ${vs}px ${display}`;
    c.fillText(st.value, x + 28, 1220 + 150);
    c.font = `600 30px ${body}`;
    c.globalAlpha = 0.85;
    c.fillText(st.label, x + 28, 1220 + 230);
    c.globalAlpha = 1;
  });

  // Badges (records...)
  let by = 1590;
  c.font = `700 36px ${body}`;
  for (const b of (data.badges ?? []).slice(0, 3)) {
    const text = `★ ${b}`;
    const tw = Math.min(c.measureText(text).width + 60, W - 160);
    roundRect(c, 80, by, tw, 70, 35);
    c.fillStyle = PANEL;
    c.fill();
    c.fillStyle = '#FFFFFF';
    c.fillText(text.length > 40 ? `${text.slice(0, 38)}…` : text, 110, by + 48);
    by += 90;
  }

  // Pied
  c.fillStyle = '#9AA6B5';
  c.font = `500 32px ${body}`;
  c.fillText(data.footer ?? new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }), 80, H - 80);
  tricolor(c, H - 18, 18);

  return new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Export impossible'))), 'image/png'));
}
