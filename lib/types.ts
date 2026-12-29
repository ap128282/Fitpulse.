// FitPulse : types partagés (client + serveur). Aucun import ici pour rester utilisable partout.

// ---------------------------------------------------------------------------
// Profil sportif
// ---------------------------------------------------------------------------

export type Level = 'debutant' | 'intermediaire' | 'avance';

/**
 * masse = développement musculaire, performance = force utile à un sport (ex : trail),
 * pompiers = préparation Sapeurs-Pompiers (endurance musculaire).
 */
export type Goal = 'masse' | 'affinement' | 'tonification' | 'performance' | 'pompiers';

export type CoachingStyle = 'bienveillant' | 'motivant' | 'direct';

export type Place = 'maison' | 'salle';

export type Focus = 'push' | 'pull' | 'legs' | 'upper' | 'lower' | 'full';

export type Muscle =
  | 'pectoraux' | 'dos' | 'epaules' | 'biceps' | 'triceps'
  | 'quadriceps' | 'ischios' | 'fessiers' | 'mollets' | 'abdos';

export type Sport =
  | 'aucun' | 'trail' | 'running' | 'cyclisme' | 'football' | 'rugby'
  | 'combat' | 'natation' | 'escalade' | 'pompiers' | 'autre';

export type Sex = 'homme' | 'femme';

export type Diet = 'omnivore' | 'vegetarien' | 'pescetarien' | 'vegan';

export type Allergy = 'gluten' | 'lactose' | 'oeufs' | 'fruits-a-coque' | 'poisson' | 'soja' | 'sesame';

export type SensitiveArea = 'genoux' | 'dos' | 'epaules' | 'poignets' | 'chevilles' | 'hanches' | 'coudes';

// ---------------------------------------------------------------------------
// Matériel
// ---------------------------------------------------------------------------

/** Identifiant d'un équipement du catalogue (voir lib/equipment.ts). */
export type EquipmentId = string;

/** Alias demandé dans le cahier des charges. */
export type Equipment = EquipmentId;

/**
 * Capacité déduite du matériel coché. Les exercices demandent des capacités :
 * par exemple « halteres » est fournie par n'importe quel type d'haltères.
 */
export type Capability =
  // Bancs et supports
  | 'halteres' | 'kettlebells' | 'banc-droit' | 'banc-reglable' | 'banc-decline' | 'banc-abdos' | 'banc-lombaires' | 'pupitre'
  // Barres, racks, Smith, landmine
  | 'barre-traction' | 'barre' | 'disques' | 'barre-disques' | 'trap-bar' | 'rack' | 'smith' | 'landmine'
  // Poulies (« poulies » = poulie réglable : haute et basse)
  | 'poulies' | 'poulie-haute' | 'poulie-basse'
  // Préparation physique, poids du corps, proprioception
  | 'box' | 'elastiques' | 'equilibre' | 'swiss-ball' | 'traineau' | 'suspension' | 'dips-bar' | 'ghd'
  | 'battle-rope' | 'ballon-lourd' | 'sac-lourd' | 'pneu' | 'farmer' | 'corde-sauter' | 'corde-grimper' | 'roue-abdos'
  // Machines guidées : une capacité par machine, pour que seules les machines cochées soient utilisées
  | 'm-chest-press' | 'm-incline-press' | 'm-decline-press' | 'm-pec-deck' | 'm-shoulder-press' | 'm-lateral-raise' | 'm-rear-delt'
  | 'm-row' | 'm-low-row' | 'm-t-bar' | 'm-lat-pulldown' | 'm-pullover' | 'm-curl' | 'm-triceps' | 'm-dips' | 'm-assisted-pullup'
  | 'm-shrug' | 'm-ab-crunch' | 'm-rotary' | 'm-back-ext' | 'm-reverse-hyper'
  | 'm-leg-press' | 'm-hack-squat' | 'm-pendulum' | 'm-belt-squat' | 'm-leg-extension' | 'm-leg-curl-lying' | 'm-leg-curl-seated'
  | 'm-leg-curl-standing' | 'm-adductor' | 'm-abductor' | 'm-calf-standing' | 'm-calf-seated' | 'm-hip-thrust' | 'm-glute-kickback' | 'm-multi-hip';

export interface EquipmentSetup {
  home: EquipmentId[];
  gym: EquipmentId[];
  /** Poids choisis par équipement (kg), par exemple { "halteres-fixes": [8, 10, 12] }. */
  weights: Record<string, number[]>;
}

export interface Measurements {
  chestCm?: number;
  waistCm?: number;
  hipsCm?: number;
  armCm?: number;
  thighCm?: number;
}

export interface UserProfile {
  name: string;
  onboarded: boolean;
  level: Level;
  experienceYears: number;
  goal: Goal;
  sport: Sport;
  /** Objectif sportif précis, texte libre (ex : « UTMB 50 km en juin »). */
  sportGoal: string;
  sex: Sex;
  age: number;
  sessionsPerWeek: number;
  /** Jours disponibles : 0 = lundi ... 6 = dimanche. */
  availableDays: number[];
  /** Durée exacte d'une séance, en minutes (libre, 15 à 150). */
  duration: number;
  priorityMuscles: Muscle[];
  sensitiveAreas: SensitiveArea[];
  coachingStyle: CoachingStyle;
  place: Place;
  equipment: EquipmentSetup;
  weightKg: number;
  heightCm: number;
  measurements: Measurements;
  diet: Diet;
  allergies: Allergy[];
  /** Objectif calorique choisi manuellement (sinon calculé). */
  calorieTarget?: number;
  /** Poids de ta barre (kg) pour le calculateur de disques : 20, 15, barre EZ... */
  barKg: number;
}

/** Orthographe française demandée dans le cahier des charges. */
export type UserProfil = UserProfile;

// ---------------------------------------------------------------------------
// Exercices
// ---------------------------------------------------------------------------

export type Mechanic = 'polyarticulaire' | 'isolation';

/** Type de charge utilisée par l'exercice. */
export type GearType = 'barre' | 'halteres' | 'kettlebell' | 'machine' | 'poulie' | 'poids-du-corps';

/** Type de travail : force / polyarticulaire, isolation, ou une technique particulière. */
export type WorkType = 'force' | 'isolation' | 'excentrique' | 'concentrique' | 'isometrique' | 'proprioception';

/** Technique de travail particulière. */
export type Technique = 'excentrique' | 'concentrique' | 'isometrique' | 'proprioception';

export interface Exercise {
  slug: string;
  name: string;
  /** Groupe musculaire principal. */
  muscle: Muscle;
  /** Muscles secondaires (travaillés en renfort). */
  secondary: Muscle[];
  /** Difficulté : débutant, intermédiaire ou avancé. */
  difficulty: Level;
  gear: GearType;
  mechanic: Mechanic;
  /** Charge de départ de référence (kg) pour un pratiquant de 75 kg. 0 = poids du corps. */
  startKg: number;
  /** Plus petit incrément de charge (kg). */
  step: number;
  /** Capacités de matériel nécessaires (toutes). Vide = aucun matériel. */
  needs: Capability[];
  /** Dossier de l'image dans free-exercise-db (domaine public). */
  imageId?: string;
  /** Conseil d'exécution court. */
  cue: string;
  /** Exercice d'endurance / conditionnement (favorisé pour la prépa pompiers). */
  conditioning?: boolean;
  /** « sec » = la valeur de la colonne « reps » est une durée de maintien en secondes. */
  unit?: 'sec';
  technique?: Technique;
  /** Tempo « descente-pause-montée » en secondes, par exemple 4-1-1. */
  tempo?: string;
  /** Sports pour lesquels l'exercice est particulièrement utile. */
  sports?: Sport[];
}

// ---------------------------------------------------------------------------
// Séances
// ---------------------------------------------------------------------------

export interface PlannedSet {
  weight: number;
  reps: number;
}

export interface PlannedExercise {
  slug: string;
  name: string;
  muscle: Muscle;
  gear: GearType;
  mechanic: Mechanic;
  step: number;
  repRange: [number, number];
  /** Séries d'échauffement spécifiques à l'exercice (non comptées dans le volume). */
  warmups: PlannedSet[];
  sets: PlannedSet[];
  reason: string;
  restSeconds: number;
  imageId?: string;
  cue: string;
  unit?: 'sec';
  technique?: Technique;
  tempo?: string;
  /** Remarque du coach IA pour cet exercice. */
  note?: string;
  /** Pourquoi cet exercice : justification physiologique (sport, fatigue, objectif). */
  why?: string;
}

export interface PlannedWorkout {
  name: string;
  focus: Focus;
  goal: Goal;
  duration: number;
  estimatedMin: number;
  exercises: PlannedExercise[];
  /** Détail du temps : échauffement + séries + repos + transitions = durée choisie. */
  budget?: TimeBudget;
  /** Explication globale des choix de la séance. */
  rationale?: string;
  /** Identifiant de la séance personnalisée d'origine (« Mes séances »), le cas échéant. */
  customId?: string;
}

export interface TimeBudget {
  warmupSec: number;
  workSec: number;
  restSec: number;
  transitionSec: number;
  totalSec: number;
  targetSec: number;
  /** Ce que l'IA a ajusté pour tenir dans le temps (repos raccourcis, séries retirées...). */
  notes: string[];
}

export interface MeasurementEntry {
  /** YYYY-MM-DD */
  date: string;
  weightKg?: number;
  chestCm?: number;
  waistCm?: number;
  hipsCm?: number;
  armCm?: number;
  thighCm?: number;
}

export interface WeekSession {
  /** 0 = lundi ... 6 = dimanche */
  day: number;
  focus: Focus;
  /** Muscles qui reçoivent environ 65 % du volume de cette séance (priorités + besoins du sport). */
  emphasis: Muscle[];
  title: string;
  why: string;
  workout: PlannedWorkout;
}

export interface WeekPlan {
  createdAt: string;
  /** YYYY-MM-DD du lundi de la semaine */
  weekStart: string;
  sessions: WeekSession[];
  /** Part du volume (séries) sur les muscles mis en avant, le reste assure l'équilibre. */
  split: { emphasis: number; balance: number };
}

export interface LoggedSet {
  weight: number;
  reps: number;
  rir: number;
}

export type SetLog = LoggedSet;

export interface HistorySession {
  id: string;
  name: string;
  date: string; // ISO
  durationMin: number;
  volume: number;
  sets: number;
  prs: number;
  focus: Focus;
  goal: Goal;
  exercises: { slug: string; name: string; muscle: Muscle; sets: LoggedSet[] }[];
  /** Séance personnalisée d'origine (« Mes séances »), le cas échéant. */
  customId?: string;
}

export type Workout = HistorySession;

// ---------------------------------------------------------------------------
// Coach IA (Gemini)
// ---------------------------------------------------------------------------

export interface AIPlanExercise {
  slug: string;
  sets: number;
  repMin: number;
  repMax: number;
  restSeconds?: number;
  tempo?: string;
  note?: string;
  why?: string;
}

export interface AIPlan {
  name: string;
  focus: Focus;
  /** Explication globale : pourquoi ces exercices, dans cet ordre, pour ce profil. */
  rationale?: string;
  exercises: AIPlanExercise[];
}

export interface ChatTurn {
  role: 'user' | 'coach';
  text: string;
}

export type CoachMode = 'chat' | 'swap' | 'report' | 'loads';

export interface ReportAnalysis {
  analysis: string;
  highlights: string[];
  advice: string[];
}

export interface CoachRequestBody {
  mode?: CoachMode;
  message: string;
  history: ChatTurn[];
  profile: UserProfile;
  /** Slugs des exercices faits lors des dernières séances (pour varier). */
  recentSlugs: string[];
}

export interface CoachResponse {
  reply: string | null;
  plan: AIPlan | null;
  source: 'gemini' | 'local';
  /** Présent quand le coach local a pris le relais. */
  reason?: 'no_key' | 'failed';
}

export interface SwapSuggestion {
  slug: string;
  why: string;
}

export interface SwapResponse {
  suggestions: SwapSuggestion[];
  source: 'gemini' | 'local';
}

// ---------------------------------------------------------------------------
// Nutrition
// ---------------------------------------------------------------------------

export type MealType = 'petit-dejeuner' | 'dejeuner' | 'diner' | 'collation';

export type MealSource = 'recette' | 'recherche' | 'scanner' | 'photo' | 'vocal' | 'manuel';

export interface MealEntry {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  meal: MealType;
  name: string;
  grams?: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  source: MealSource;
}

export interface PlanMeal {
  meal: MealType;
  recipeId: string;
  /** Multiplicateur de portion. */
  portion: number;
}

export interface MealPlan {
  id: string;
  createdAt: string;
  kcalTarget: number;
  diet: Diet;
  days: PlanMeal[][];
}

export interface FoodItemEstimate {
  name: string;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

// ---------------------------------------------------------------------------
// Mes séances : séances créées par l'utilisateur et programme de la semaine
// ---------------------------------------------------------------------------

/** « manuel » : charge saisie par l'utilisateur ; « ia » : charge suggérée par le coach (Gemini ou, à défaut, le moteur local). */
export type LoadMode = 'manuel' | 'ia';

export interface CustomExercise {
  id: string;
  slug: string;
  sets: number;
  /** Répétitions par série, ou durée en secondes pour les maintiens. */
  reps: number;
  restSeconds: number;
  /** Charge en kg (0 = poids du corps). */
  weight: number;
  mode: LoadMode;
  note: string;
  /** Justification de la suggestion de charge. */
  aiReason?: string;
}

export interface CustomWorkout {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  exercises: CustomExercise[];
}

/** Programme de la semaine : « 0 » (lundi) à « 6 » (dimanche) -> identifiants de séances, dans l'ordre. */
export type WeekSchedule = Record<string, string[]>;

export interface LoadSuggestion {
  slug: string;
  weight: number;
  sets?: number;
  reps?: number;
  restSeconds?: number;
  why: string;
}
