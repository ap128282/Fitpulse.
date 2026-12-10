import type { Capability, EquipmentId, UserProfile } from './types';

export type EquipCategory =
  | 'libres' | 'bancs' | 'racks' | 'poulies' | 'machines-haut' | 'machines-bas'
  | 'cardio' | 'fonctionnel' | 'equilibre' | 'accessoires' | 'performance';

export type IconKey =
  | 'dumbbell' | 'weight' | 'bench' | 'pullup' | 'link' | 'cog' | 'grip' | 'rect'
  | 'bike' | 'footprints' | 'activity' | 'circle' | 'square' | 'triangle'
  | 'timer' | 'mountain' | 'zap' | 'waves' | 'shield' | 'layers';

export type WeightKind = 'dumbbell' | 'kettlebell' | 'plate' | 'bar' | 'ball';

export interface EquipItem {
  id: EquipmentId;
  label: string;
  category: EquipCategory;
  /** « both » = proposé à la maison et en salle ; « salle » = uniquement en salle. */
  scope: 'both' | 'salle';
  /** Capacités que ce matériel apporte aux exercices. */
  provides: Capability[];
  weightKind?: WeightKind;
  icon: IconKey;
}

export const CATEGORY_LABEL: Record<EquipCategory, string> = {
  libres: 'Poids libres',
  bancs: 'Bancs',
  racks: 'Racks et cages',
  poulies: 'Poulies',
  'machines-haut': 'Machines haut du corps',
  'machines-bas': 'Machines bas du corps',
  cardio: 'Cardio',
  fonctionnel: 'Poids du corps et fonctionnel',
  equilibre: 'Équilibre et proprioception',
  accessoires: 'Accessoires',
  performance: 'Performance et force athlétique',
};

export const CATEGORY_ORDER: EquipCategory[] = [
  'libres', 'bancs', 'racks', 'poulies', 'machines-haut', 'machines-bas',
  'cardio', 'fonctionnel', 'equilibre', 'accessoires', 'performance',
];

export const CATEGORY_ICON: Record<EquipCategory, IconKey> = {
  libres: 'dumbbell',
  bancs: 'bench',
  racks: 'shield',
  poulies: 'link',
  'machines-haut': 'cog',
  'machines-bas': 'cog',
  cardio: 'bike',
  fonctionnel: 'pullup',
  equilibre: 'circle',
  accessoires: 'grip',
  performance: 'mountain',
};

const it = (
  id: string,
  label: string,
  category: EquipCategory,
  scope: 'both' | 'salle',
  provides: Capability[] = [],
  weightKind?: WeightKind,
  icon?: IconKey
): EquipItem => ({ id, label, category, scope, provides, weightKind, icon: icon ?? CATEGORY_ICON[category] });

export const EQUIPMENT_CATALOG: EquipItem[] = [
  // ------------------------------ Poids libres ------------------------------
  it('halteres-fixes', 'Haltères fixes (hexagonaux)', 'libres', 'both', ['halteres'], 'dumbbell', 'dumbbell'),
  it('halteres-reglables', 'Haltères réglables à disques', 'libres', 'both', ['halteres'], 'dumbbell', 'dumbbell'),
  it('halteres-selecteur', 'Haltères à sélecteur (type PowerBlock)', 'libres', 'both', ['halteres'], 'dumbbell', 'dumbbell'),
  it('halteres-neoprene', 'Haltères néoprène légers', 'libres', 'both', ['halteres'], 'dumbbell', 'dumbbell'),
  it('halteres-rubber', 'Haltères caoutchoutés (rangée salle)', 'libres', 'salle', ['halteres'], 'dumbbell', 'dumbbell'),
  it('kettlebell-fonte', 'Kettlebells en fonte', 'libres', 'both', ['kettlebells'], 'kettlebell', 'weight'),
  it('kettlebell-vinyle', 'Kettlebells vinyle', 'libres', 'both', ['kettlebells'], 'kettlebell', 'weight'),
  it('kettlebell-reglable', 'Kettlebell réglable', 'libres', 'both', ['kettlebells'], 'kettlebell', 'weight'),
  it('kettlebell-competition', 'Kettlebells de compétition', 'libres', 'salle', ['kettlebells'], 'kettlebell', 'weight'),
  it('barre-olympique', 'Barre olympique 20 kg', 'libres', 'both', ['barre'], 'bar', 'grip'),
  it('barre-olympique-15', 'Barre olympique 15 kg', 'libres', 'both', ['barre'], 'bar', 'grip'),
  it('barre-courte', 'Barre courte (120 à 150 cm)', 'libres', 'both', ['barre'], 'bar', 'grip'),
  it('barre-ez', 'Barre EZ (curl)', 'libres', 'both', ['barre'], 'bar', 'grip'),
  it('barre-prechargee', 'Barre pré-chargée fixe', 'libres', 'both', ['barre-disques'], 'bar', 'grip'),
  it('trap-bar', 'Trap bar (barre hexagonale)', 'libres', 'both', ['trap-bar'], 'bar', 'grip'),
  it('barre-multiprise', 'Barre multiprises (swiss bar)', 'libres', 'salle', ['barre'], 'bar', 'grip'),
  it('disques-olympiques', 'Disques olympiques (50 mm)', 'libres', 'both', ['disques'], 'plate', 'circle'),
  it('disques-standard', 'Disques standard (30 mm)', 'libres', 'both', ['disques'], 'plate', 'circle'),
  it('disques-bumper', 'Disques bumper (caoutchouc)', 'libres', 'both', ['disques'], 'plate', 'circle'),
  it('disques-fractionnes', 'Disques fractionnés (0,5 à 1,25 kg)', 'libres', 'both', ['disques'], 'plate', 'circle'),
  it('medecine-ball', 'Médecine ball', 'libres', 'both', ['ballon-lourd'], 'ball', 'circle'),
  it('slam-ball', 'Slam ball', 'libres', 'both', ['ballon-lourd'], 'ball', 'circle'),
  it('gilet-leste', 'Gilet lesté', 'libres', 'both', [], 'plate', 'shield'),
  it('sac-sable', 'Sac de sable (sandbag)', 'libres', 'both', ['sac-lourd'], 'plate', 'weight'),

  // ---------------------------------- Bancs ---------------------------------
  it('banc-plat', 'Banc plat', 'bancs', 'both', ['banc-droit']),
  it('banc-reglable', 'Banc réglable (incliné / décliné)', 'bancs', 'both', ['banc-droit', 'banc-reglable']),
  it('banc-incline-fixe', 'Banc incliné fixe', 'bancs', 'salle', ['banc-reglable']),
  it('banc-decline', 'Banc décliné', 'bancs', 'salle', ['banc-decline']),
  it('banc-compact', 'Banc compact pliable (maison)', 'bancs', 'both', ['banc-droit']),
  it('banc-scott', 'Pupitre à biceps (Larry Scott)', 'bancs', 'both', ['pupitre']),
  it('banc-abdos', 'Banc à abdos', 'bancs', 'both', ['banc-abdos']),
  it('banc-lombaires', 'Banc à lombaires 45°', 'bancs', 'salle', ['banc-lombaires']),
  it('chaise-romaine', 'Chaise romaine', 'bancs', 'salle', ['banc-lombaires']),
  it('banc-militaire', 'Banc de développé militaire (dossier droit)', 'bancs', 'salle', ['banc-reglable']),

  // ----------------------------- Racks et cages -----------------------------
  it('rack-squat', 'Rack à squat', 'racks', 'both', ['rack']),
  it('cage-squat', 'Cage de squat / power rack (avec barre de traction)', 'racks', 'both', ['rack', 'barre-traction']),
  it('rack-mural', 'Rack mural pliable', 'racks', 'both', ['rack']),
  it('supports-developpe', 'Supports de développé couché', 'racks', 'both', ['rack']),
  it('smith', 'Smith machine (barre guidée)', 'racks', 'salle', ['smith']),
  it('landmine', 'Landmine (ancrage de barre)', 'racks', 'both', ['landmine']),
  it('plateforme-souleve', 'Plateforme de soulevé de terre', 'racks', 'salle'),
  it('stand-barre-curl', 'Stand à barre de curl', 'racks', 'salle'),

  // ---------------------------------- Poulies -------------------------------
  it('poulie-haute', 'Poulie haute', 'poulies', 'salle', ['poulie-haute']),
  it('poulie-basse', 'Poulie basse', 'poulies', 'salle', ['poulie-basse']),
  it('poulie-reglable', 'Poulie réglable double', 'poulies', 'salle', ['poulies']),
  it('crossover', 'Station de câbles (crossover)', 'poulies', 'salle', ['poulies']),
  it('station-tirage', 'Station tirage vertical', 'poulies', 'salle', ['poulie-haute']),
  it('rowing-poulie', 'Rowing poulie assis', 'poulies', 'salle', ['poulie-basse']),
  it('poulie-murale', 'Poulie murale (maison)', 'poulies', 'both', ['poulies']),
  it('station-multifonction', 'Station multifonction (home gym)', 'poulies', 'both', ['poulies']),
  it('corde-triceps', 'Corde triceps', 'poulies', 'both'),
  it('barre-v-poulie', 'Barre en V et poignée de rowing', 'poulies', 'both'),
  it('barre-droite-poulie', 'Barre droite de tirage', 'poulies', 'both'),
  it('sangle-cheville', 'Sangle de cheville pour poulie', 'poulies', 'both'),

  // ------------------------- Machines haut du corps -------------------------
  it('pec-deck', 'Pec deck / butterfly', 'machines-haut', 'salle', ['m-pec-deck']),
  it('developpe-convergent', 'Développé machine convergent', 'machines-haut', 'salle', ['m-chest-press']),
  it('developpe-incline-machine', 'Développé incliné machine', 'machines-haut', 'salle', ['m-incline-press']),
  it('developpe-decline-machine', 'Développé décliné machine', 'machines-haut', 'salle', ['m-decline-press']),
  it('developpe-epaules-machine', 'Développé épaules machine', 'machines-haut', 'salle', ['m-shoulder-press']),
  it('elevations-laterales-machine', 'Élévations latérales machine', 'machines-haut', 'salle', ['m-lateral-raise']),
  it('oiseau-machine', 'Oiseau inversé machine', 'machines-haut', 'salle', ['m-rear-delt']),
  it('rowing-machine', 'Rowing machine assis (poitrine appuyée)', 'machines-haut', 'salle', ['m-row']),
  it('t-bar-row', 'T-bar row (rowing en T)', 'machines-haut', 'salle', ['m-t-bar']),
  it('tirage-horizontal', 'Tirage horizontal machine', 'machines-haut', 'salle', ['m-low-row']),
  it('tirage-vertical-machine', 'Tirage vertical machine', 'machines-haut', 'salle', ['m-lat-pulldown']),
  it('pullover-machine', 'Pull-over machine', 'machines-haut', 'salle', ['m-pullover']),
  it('curl-machine', 'Curl biceps machine', 'machines-haut', 'salle', ['m-curl']),
  it('triceps-machine', 'Extension triceps machine', 'machines-haut', 'salle', ['m-triceps']),
  it('dips-machine', 'Dips guidés / assistés', 'machines-haut', 'salle', ['m-dips']),
  it('traction-assistee', 'Machine à tractions assistées', 'machines-haut', 'salle', ['m-assisted-pullup', 'barre-traction']),
  it('shrug-machine', 'Machine à shrugs (trapèzes)', 'machines-haut', 'salle', ['m-shrug']),
  it('abdos-machine', 'Crunch machine (abdos)', 'machines-haut', 'salle', ['m-ab-crunch']),
  it('rotary-torso', 'Rotation du buste (rotary torso)', 'machines-haut', 'salle', ['m-rotary']),
  it('lombaires-machine', 'Extension lombaires machine', 'machines-haut', 'salle', ['m-back-ext']),

  // -------------------------- Machines bas du corps -------------------------
  it('presse-45', 'Presse à cuisses 45°', 'machines-bas', 'salle', ['m-leg-press']),
  it('presse-horizontale', 'Presse à cuisses horizontale', 'machines-bas', 'salle', ['m-leg-press']),
  it('hack-squat', 'Hack squat', 'machines-bas', 'salle', ['m-hack-squat']),
  it('pendulum-squat', 'Pendulum squat', 'machines-bas', 'salle', ['m-pendulum']),
  it('belt-squat', 'Belt squat', 'machines-bas', 'salle', ['m-belt-squat']),
  it('leg-extension', 'Leg extension', 'machines-bas', 'salle', ['m-leg-extension']),
  it('leg-curl-allonge', 'Leg curl allongé', 'machines-bas', 'salle', ['m-leg-curl-lying']),
  it('leg-curl-assis', 'Leg curl assis', 'machines-bas', 'salle', ['m-leg-curl-seated']),
  it('adducteurs', 'Machine adducteurs', 'machines-bas', 'salle', ['m-adductor']),
  it('abducteurs', 'Machine abducteurs', 'machines-bas', 'salle', ['m-abductor']),
  it('mollets-debout', 'Mollets debout machine', 'machines-bas', 'salle', ['m-calf-standing']),
  it('mollets-assis', 'Mollets assis machine', 'machines-bas', 'salle', ['m-calf-seated']),
  it('hip-thrust-machine', 'Hip thrust machine', 'machines-bas', 'salle', ['m-hip-thrust']),
  it('glute-kickback', 'Glute kickback machine', 'machines-bas', 'salle', ['m-glute-kickback']),
  it('multi-hip', 'Multi-hip machine', 'machines-bas', 'salle', ['m-multi-hip']),
  it('ghd', 'Banc GHD (glute-ham developer)', 'machines-bas', 'salle', ['ghd', 'banc-lombaires']),
  it('reverse-hyper', 'Reverse hyper', 'machines-bas', 'salle', ['m-reverse-hyper']),

  // ---------------------------------- Cardio --------------------------------
  it('tapis-course', 'Tapis de course', 'cardio', 'both', [], undefined, 'footprints'),
  it('velo-appartement', "Vélo d'appartement", 'cardio', 'both', [], undefined, 'bike'),
  it('velo-spinning', 'Vélo de spinning', 'cardio', 'both', [], undefined, 'bike'),
  it('velo-semi-allonge', 'Vélo semi-allongé', 'cardio', 'salle', [], undefined, 'bike'),
  it('rameur', 'Rameur', 'cardio', 'both', [], undefined, 'waves'),
  it('elliptique', 'Vélo elliptique', 'cardio', 'both', [], undefined, 'activity'),
  it('stepper', 'Escalier / Stairmaster', 'cardio', 'salle', [], undefined, 'mountain'),
  it('air-bike', 'Air bike', 'cardio', 'both', [], undefined, 'zap'),
  it('ski-erg', 'Ski erg', 'cardio', 'salle', [], undefined, 'waves'),
  it('corde-sauter', 'Corde à sauter', 'cardio', 'both', ['corde-sauter'], undefined, 'timer'),
  it('tapis-incline', 'Tapis incliné / trail', 'cardio', 'salle', [], undefined, 'mountain'),

  // ------------------------ Poids du corps et fonctionnel -------------------
  it('barre-traction', 'Barre de traction (porte ou mur)', 'fonctionnel', 'both', ['barre-traction'], undefined, 'pullup'),
  it('anneaux', 'Anneaux de gymnastique', 'fonctionnel', 'both', ['barre-traction', 'suspension', 'dips-bar'], undefined, 'pullup'),
  it('suspension', 'Sangles de suspension (type TRX)', 'fonctionnel', 'both', ['suspension'], undefined, 'pullup'),
  it('espalier', 'Espalier', 'fonctionnel', 'both', ['barre-traction'], undefined, 'pullup'),
  it('barres-dips', 'Barres à dips', 'fonctionnel', 'both', ['dips-bar'], undefined, 'pullup'),
  it('parallettes', 'Parallettes', 'fonctionnel', 'both', ['dips-bar'], undefined, 'pullup'),
  it('corde-grimper', 'Corde à grimper', 'fonctionnel', 'salle', ['corde-grimper'], undefined, 'pullup'),
  it('box-pliometrique', 'Box pliométrique', 'fonctionnel', 'both', ['box'], undefined, 'square'),
  it('step-aerobic', 'Step / marche réglable', 'fonctionnel', 'both', ['box'], undefined, 'square'),
  it('tapis-sol', 'Tapis de sol', 'fonctionnel', 'both', [], undefined, 'rect'),
  it('roue-abdos', 'Roue abdominale', 'fonctionnel', 'both', ['roue-abdos'], undefined, 'circle'),
  it('elastiques', 'Bandes élastiques de résistance', 'fonctionnel', 'both', ['elastiques'], undefined, 'link'),
  it('mini-bands', 'Mini-bands (fessiers, hanches)', 'fonctionnel', 'both', ['elastiques'], undefined, 'link'),
  it('tubes-resistance', 'Tubes de résistance avec poignées', 'fonctionnel', 'both', ['elastiques'], undefined, 'link'),
  it('swiss-ball', 'Ballon de gym (swiss ball)', 'fonctionnel', 'both', ['swiss-ball'], undefined, 'circle'),
  it('battle-rope', 'Corde ondulatoire (battle rope)', 'fonctionnel', 'both', ['battle-rope'], undefined, 'waves'),
  it('foam-roller', 'Rouleau de massage', 'fonctionnel', 'both', [], undefined, 'rect'),
  it('balle-massage', 'Balle de massage', 'fonctionnel', 'both', [], undefined, 'circle'),

  // ------------------------ Équilibre et proprioception ---------------------
  it('bosu', 'BOSU', 'equilibre', 'both', ['equilibre'], undefined, 'triangle'),
  it('plateau-freeman', 'Plateau de Freeman (wobble board)', 'equilibre', 'both', ['equilibre'], undefined, 'circle'),
  it('balance-board', 'Balance board', 'equilibre', 'both', ['equilibre'], undefined, 'rect'),
  it('coussin-equilibre', "Coussin d'équilibre gonflable", 'equilibre', 'both', ['equilibre'], undefined, 'circle'),
  it('demi-sphere', "Demi-sphère d'équilibre", 'equilibre', 'both', ['equilibre'], undefined, 'triangle'),
  it('tapis-mousse', 'Tapis mousse épais (airex)', 'equilibre', 'both', ['equilibre'], undefined, 'rect'),
  it('slackline', 'Slackline', 'equilibre', 'both', [], undefined, 'activity'),

  // ------------------------------- Accessoires ------------------------------
  it('colliers', 'Colliers de serrage', 'accessoires', 'both', [], undefined, 'grip'),
  it('sangles-poignets', 'Sangles de tirage (straps)', 'accessoires', 'both', [], undefined, 'grip'),
  it('ceinture-lombaire', 'Ceinture de force', 'accessoires', 'both', [], undefined, 'shield'),
  it('ceinture-dips', 'Ceinture à lester (dips / tractions)', 'accessoires', 'both', [], 'plate', 'shield'),
  it('genouilleres', 'Genouillères de maintien', 'accessoires', 'both', [], undefined, 'shield'),
  it('gants', 'Gants / crochets de tirage', 'accessoires', 'both', [], undefined, 'grip'),
  it('magnesie', 'Magnésie', 'accessoires', 'both', [], undefined, 'grip'),

  // ----------------------- Performance et force athlétique ------------------
  it('traineau', 'Traîneau (sled)', 'performance', 'both', ['traineau'], undefined, 'mountain'),
  it('pneu', 'Pneu de tracteur', 'performance', 'both', ['pneu'], undefined, 'circle'),
  it('sac-bulgare', 'Sac bulgare', 'performance', 'both', ['sac-lourd'], undefined, 'weight'),
  it('poignees-farmer', 'Poignées de farmer walk', 'performance', 'salle', ['farmer'], 'plate', 'weight'),
  it('massue', 'Massue / macebell', 'performance', 'both', [], undefined, 'grip'),
  it('enclume', 'Pierres d\'Atlas', 'performance', 'salle', [], undefined, 'circle'),
  // --------------------- Ajouts : salles commerciales, prépa physique, home gym ---------------------
  it('leg-curl-debout', 'Leg curl debout (unilatéral)', 'machines-bas', 'salle', ['m-leg-curl-standing']),
  it('power-tower', 'Station dips / tractions / relevés de jambes (power tower)', 'fonctionnel', 'both', ['barre-traction', 'dips-bar'], undefined, 'pullup'),
  it('barre-fixe-exterieure', 'Barre fixe extérieure (street workout)', 'fonctionnel', 'both', ['barre-traction'], undefined, 'pullup'),
  it('prowler', 'Prowler (traîneau à pousser)', 'performance', 'both', ['traineau'], undefined, 'mountain'),
  it('rack-demi', 'Demi-rack à squat', 'racks', 'both', ['rack']),
  it('safety-squat-bar', 'Barre de squat « safety »', 'libres', 'both', ['barre'], 'bar', 'grip'),
  it('smith-maison', 'Smith machine / multipower (maison)', 'racks', 'both', ['smith']),
  it('leg-press-maison', 'Presse à cuisses (maison, à disques)', 'machines-bas', 'both', ['m-leg-press']),
  it('hack-squat-maison', 'Hack squat (maison, à disques)', 'machines-bas', 'both', ['m-hack-squat']),
  it('leg-curl-extension-maison', 'Machine leg curl + leg extension (maison)', 'machines-bas', 'both', ['m-leg-extension', 'm-leg-curl-lying']),
  it('banc-hyperextension-maison', 'Banc à lombaires (maison)', 'bancs', 'both', ['banc-lombaires']),
  it('echelle-agilite', "Échelle d'agilité", 'performance', 'both', [], undefined, 'footprints'),
  it('haies-pliometriques', 'Haies pliométriques', 'performance', 'both', [], undefined, 'footprints'),
  it('cones-plots', 'Plots et cônes', 'performance', 'both', [], undefined, 'footprints'),
  it('poids-cheville', 'Poids de cheville / de poignet', 'accessoires', 'both', [], undefined, 'weight'),
];

export const EQUIPMENT_BY_ID: Record<string, EquipItem> = Object.fromEntries(EQUIPMENT_CATALOG.map((e) => [e.id, e]));

export const WEIGHT_CHOICES: Record<WeightKind, number[]> = {
  dumbbell: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40, 45, 50, 55, 60],
  kettlebell: [4, 6, 8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 48],
  plate: [0.5, 1.25, 2.5, 5, 10, 15, 20, 25],
  bar: [7, 10, 15, 20],
  ball: [1, 2, 3, 4, 5, 6, 8, 10, 12, 14, 16, 20],
};

export const WEIGHT_TITLE: Record<WeightKind, string> = {
  dumbbell: 'Poids disponibles (kg, par haltère)',
  kettlebell: 'Poids disponibles (kg)',
  plate: 'Disques / charges disponibles (kg)',
  bar: 'Poids de la barre (kg)',
  ball: 'Poids disponibles (kg)',
};

/** Matériel proposé selon le lieu. */
export function itemsForPlace(place: 'maison' | 'salle'): EquipItem[] {
  return EQUIPMENT_CATALOG.filter((e) => place === 'salle' || e.scope === 'both');
}

/** Capacités déduites du matériel coché, avec leurs implications (une poulie réglable fait aussi poulie haute et basse...). */
export function capabilitiesFor(ids: EquipmentId[]): Capability[] {
  const caps = new Set<Capability>();
  for (const id of ids) EQUIPMENT_BY_ID[id]?.provides.forEach((c) => caps.add(c));
  if (caps.has('barre') && caps.has('disques')) caps.add('barre-disques');
  if (caps.has('poulies')) {
    caps.add('poulie-haute');
    caps.add('poulie-basse');
  }
  if (caps.has('banc-reglable')) caps.add('banc-droit');
  return Array.from(caps);
}

export function ownedIds(profile: Pick<UserProfile, 'place' | 'equipment'>): EquipmentId[] {
  return profile.place === 'maison' ? profile.equipment.home : profile.equipment.gym;
}

/** Poids réellement possédés pour un type de charge, d'après les équipements cochés. */
export function weightsFor(profile: Pick<UserProfile, 'place' | 'equipment'>, kind: WeightKind): number[] {
  const set = new Set<number>();
  for (const id of ownedIds(profile)) {
    if (EQUIPMENT_BY_ID[id]?.weightKind !== kind) continue;
    (profile.equipment.weights[id] ?? []).forEach((w) => set.add(w));
  }
  return Array.from(set).sort((a, b) => a - b);
}

// ---------------------------------------------------------------------------
// Préréglages et migration de l'ancienne liste de matériel (8 éléments)
// ---------------------------------------------------------------------------

export interface EquipmentPreset {
  id: string;
  label: string;
  desc: string;
  place: 'maison' | 'salle';
  ids: EquipmentId[];
}

export const PRESETS: EquipmentPreset[] = [
  {
    id: 'grande-salle',
    label: 'Grande salle commerciale',
    desc: "Machines guidées et convergentes, presses, poulies vis-à-vis, Smith, racks, haltères, cardio.",
    place: 'salle',
    ids: [
      'halteres-rubber', 'kettlebell-vinyle', 'barre-olympique', 'barre-ez', 'disques-olympiques', 'medecine-ball',
      'banc-plat', 'banc-reglable', 'banc-incline-fixe', 'banc-decline', 'banc-scott', 'banc-abdos', 'banc-lombaires', 'chaise-romaine', 'banc-militaire',
      'rack-squat', 'cage-squat', 'supports-developpe', 'smith', 'stand-barre-curl',
      'poulie-haute', 'poulie-basse', 'poulie-reglable', 'crossover', 'station-tirage', 'rowing-poulie', 'corde-triceps', 'barre-v-poulie', 'barre-droite-poulie', 'sangle-cheville',
      'pec-deck', 'developpe-convergent', 'developpe-incline-machine', 'developpe-decline-machine', 'developpe-epaules-machine', 'elevations-laterales-machine', 'oiseau-machine',
      'rowing-machine', 't-bar-row', 'tirage-horizontal', 'tirage-vertical-machine', 'pullover-machine', 'curl-machine', 'triceps-machine', 'dips-machine', 'traction-assistee',
      'shrug-machine', 'abdos-machine', 'rotary-torso', 'lombaires-machine',
      'presse-45', 'presse-horizontale', 'hack-squat', 'leg-extension', 'leg-curl-allonge', 'leg-curl-assis', 'adducteurs', 'abducteurs', 'mollets-debout', 'mollets-assis',
      'hip-thrust-machine', 'glute-kickback', 'multi-hip',
      'tapis-course', 'velo-appartement', 'rameur', 'elliptique', 'stepper', 'air-bike',
      'barre-traction', 'barres-dips', 'tapis-sol', 'swiss-ball', 'foam-roller', 'elastiques', 'box-pliometrique', 'step-aerobic', 'suspension',
    ],
  },
  {
    id: 'salle-prepa',
    label: 'Salle indépendante / Prépa physique',
    desc: 'Poids libres, trap bar, kettlebells, traîneau, pneu, box, sangles, anneaux, proprioception, quelques machines clés.',
    place: 'salle',
    ids: [
      'halteres-fixes', 'kettlebell-fonte', 'kettlebell-competition', 'barre-olympique', 'barre-multiprise', 'trap-bar', 'safety-squat-bar',
      'disques-olympiques', 'disques-bumper', 'disques-fractionnes', 'medecine-ball', 'slam-ball', 'gilet-leste', 'sac-sable',
      'banc-plat', 'banc-reglable', 'rack-squat', 'cage-squat', 'plateforme-souleve', 'landmine', 'supports-developpe', 'poulie-reglable', 'crossover',
      'anneaux', 'suspension', 'barres-dips', 'parallettes', 'barre-traction', 'espalier', 'corde-grimper', 'box-pliometrique', 'step-aerobic',
      'traineau', 'prowler', 'pneu', 'sac-bulgare', 'poignees-farmer', 'massue', 'battle-rope',
      'bosu', 'plateau-freeman', 'balance-board', 'coussin-equilibre', 'elastiques', 'mini-bands', 'swiss-ball', 'ghd', 'banc-lombaires', 'reverse-hyper',
      'presse-45', 'hack-squat', 'leg-curl-allonge', 'leg-extension',
      'tapis-course', 'rameur', 'air-bike', 'ski-erg', 'corde-sauter', 'tapis-incline',
      'foam-roller', 'tapis-sol', 'sangles-poignets', 'ceinture-lombaire', 'echelle-agilite', 'haies-pliometriques', 'cones-plots',
    ],
  },
  {
    id: 'home-gym',
    label: 'Home gym',
    desc: 'Haltères réglables, barre et disques, banc réglable, demi-rack, barre de traction, élastiques, box.',
    place: 'maison',
    ids: [
      'halteres-reglables', 'kettlebell-fonte', 'barre-olympique', 'barre-ez', 'disques-olympiques', 'colliers', 'banc-reglable', 'rack-demi', 'power-tower',
      'elastiques', 'mini-bands', 'tapis-sol', 'box-pliometrique', 'poulie-murale', 'corde-sauter', 'foam-roller', 'swiss-ball', 'suspension', 'roue-abdos',
    ],
  },
  {
    id: 'minimaliste',
    label: 'Poids du corps / Minimaliste',
    desc: 'Un tapis et des élastiques : séances au poids du corps, partout.',
    place: 'maison',
    ids: ['tapis-sol', 'elastiques'],
  },
];

export const LEGACY_EQUIPMENT: Record<string, EquipmentId[]> = {
  halteres: ['halteres-fixes'],
  kettlebells: ['kettlebell-fonte'],
  'banc-droit': ['banc-plat'],
  'banc-reglable': ['banc-reglable'],
  'barre-traction': ['barre-traction'],
  'barre-disques': ['barre-olympique', 'disques-olympiques'],
  poulies: ['poulie-reglable'],
  machines: ['pec-deck', 'presse-45', 'leg-extension', 'leg-curl-allonge', 'tirage-vertical-machine'],
};

export function defaultWeightsFor(ids: EquipmentId[]): Record<string, number[]> {
  const out: Record<string, number[]> = {};
  for (const id of ids) {
    const kind = EQUIPMENT_BY_ID[id]?.weightKind;
    if (!kind) continue;
    out[id] =
      kind === 'dumbbell'
        ? [4, 6, 8, 10, 12, 14, 16, 20]
        : kind === 'kettlebell'
        ? [8, 12, 16, 20]
        : kind === 'plate'
        ? [1.25, 2.5, 5, 10, 20]
        : kind === 'bar'
        ? [20]
        : [4, 6, 8];
  }
  return out;
}
