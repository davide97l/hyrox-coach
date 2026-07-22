export type WeeklyAvailability = 3 | 4 | 5 | 6 | 7;
export type Gender = 'male' | 'female';
export type HyroxCategory = 'open' | 'pro';
export type HyroxEquipment = 'med-ball' | 'kettlebell' | 'ski-erg' | 'rowing-machine' | 'sled' | 'sandbag';

export const ALL_HYROX_EQUIPMENT: HyroxEquipment[] = ['med-ball', 'kettlebell', 'ski-erg', 'rowing-machine', 'sled', 'sandbag'];

export interface RunningPBs {
  oneKm?: number; // in seconds
  fiveKm?: number; // in seconds
  tenKm?: number; // in seconds
}

export interface HyroxStationTimes {
  skiErg?: number; // in seconds
  sledPush?: number;
  sledPull?: number;
  burpeeBroadJump?: number;
  rowing?: number;
  farmersCarry?: number;
  lunges?: number;
  wallBalls?: number;
}

export interface HyresultPersonalBest {
  division: string;
  gender: string;
  timeSeconds: number;
  formattedTime: string;
  location: string;
  year?: number;
  rank?: number | null;
  ageGroup?: string | null;
  resultUrl: string;
}

export interface HyresultSplitStat {
  key: string;
  label: string;
  kind: 'run' | 'station';
  fastest?: number;
  average?: number;
  slowest?: number;
}

export interface HyresultRaceResult {
  idp: string;
  athlete_name: string;
  name: string;
  division: string;
  gender: string;
  championship?: string | null;
  location: string;
  agegroup?: string | null;
  season?: number | null;
  date_start?: string | null;
  date_end?: string | null;
  t_total?: number | null;
  rank?: number | null;
  rank_ag?: number | null;
  t_r1?: number | null;
  t_r2?: number | null;
  t_r3?: number | null;
  t_r4?: number | null;
  t_r5?: number | null;
  t_r6?: number | null;
  t_r7?: number | null;
  t_r8?: number | null;
  t_w1?: number | null;
  t_w2?: number | null;
  t_w3?: number | null;
  t_w4?: number | null;
  t_w5?: number | null;
  t_w6?: number | null;
  t_w7?: number | null;
  t_w8?: number | null;
  t_ra?: number | null;
  t_wa?: number | null;
  t_rx?: number | null;
}

export interface HyresultAthleteCandidate {
  name: string;
  slug: string;
  url: string;
  sourceUrls?: string[];
  nationality?: string;
  summary?: string;
  races: number;
  divisions: number;
  seasons: number;
  partners: number;
}

export interface HyresultAthleteProfile extends HyresultAthleteCandidate {
  personalBests: HyresultPersonalBest[];
  splitStats: HyresultSplitStat[];
  recentRaces: HyresultRaceResult[];
  knownPartners?: string[];
  averageSoloStationSplits?: Record<string, number>;
  bestOpenPbSeconds?: number;
  bestProPbSeconds?: number;
}

export type HyresultRankingGender = 'men' | 'women' | 'mixed';

export interface HyresultRankingDivisionOption {
  slug: string;
  division: string;
  gender: HyresultRankingGender;
  label: string;
  url: string;
}

export interface HyresultRankingEntry {
  rank: number;
  athleteName: string;
  athleteUrl: string;
  eventName?: string;
  eventUrl?: string;
  resultUrl?: string;
  countryCode?: string;
  countryName?: string;
  formattedTime?: string;
  timeSeconds?: number;
}

export interface HyresultRankingTable {
  slug: string;
  division: string;
  gender: HyresultRankingGender;
  label: string;
  url: string;
  entries: HyresultRankingEntry[];
  updatedAt: string;
}

export type HyresultRaceTableKind = 'starters' | 'results';
export type HyresultRaceSortMode = 'actual' | 'pb';

export interface HyresultEventSummary {
  slug: string;
  name: string;
  url: string;
  dateLabel: string;
  country?: string;
  region?: string;
  location?: string;
  imageUrl?: string;
  flagCode?: string;
  status?: string;
  isLive?: boolean;
}

export interface HyresultEventDivision {
  key: string;
  label: string;
  starterUrl?: string;
  rankingUrl?: string;
  starterCount?: number;
  resultCount?: number;
}

export interface HyresultEventDetail extends HyresultEventSummary {
  address?: string;
  registerUrl?: string;
  startWavesUrl?: string;
  directionsUrl?: string;
  divisions: HyresultEventDivision[];
  message?: string;
}

export interface HyresultRaceTableEntry {
  rank?: number;
  rankAgeGroup?: number;
  athleteName: string;
  athleteUrl: string;
  athletes?: Array<{
    name: string;
    url: string;
    formattedPb?: string;
    pbSeconds?: number;
  }>;
  countryCode?: string;
  countryName?: string;
  division?: string;
  ageGroup?: string;
  wave?: string;
  formattedTime?: string;
  timeSeconds?: number;
  formattedPb?: string;
  pbSeconds?: number;
  resultUrl?: string;
}

export interface HyresultRaceTable {
  kind: HyresultRaceTableKind;
  url: string;
  label?: string;
  entries: HyresultRaceTableEntry[];
  updatedAt: string;
  sortMode: HyresultRaceSortMode;
  page?: number;
  hasMore?: boolean;
  nextPage?: number;
  sourceHasPb?: boolean;
}

// User profile data (collected during onboarding)
export interface UserProfile {
  name?: string;
  gender: Gender;
  height?: number; // in cm
  weight?: number; // in kg
  birthDate?: Date;
  hyroxOpenPB?: number; // in seconds (total race time for Open)
  hyroxProPB?: number; // in seconds (total race time for Pro)
  runningPBs?: RunningPBs;
  stationTimes?: HyroxStationTimes;
  availableEquipment?: HyroxEquipment[]; // If undefined, all equipment is assumed available
  hyresultProfile?: HyresultAthleteProfile;
  contactEmail?: string;
  contactWechat?: string;
  contactXiaohongshu?: string;
  contactDouyin?: string;
}

// Training plan configuration (collected when creating a plan)
export interface TrainingPlanConfig {
  category: HyroxCategory;
  weeklyAvailability: WeeklyAvailability;
  enableDoubleDays?: boolean;
  weeksUntilRace?: number;
  raceDate?: Date;
  raceLocation?: string; // Optional city/location name
}

export interface WorkoutStep {
  name: string;
  duration?: string;
  sets?: number;
  reps?: string;
  distance?: string;
  pace?: string;
  intensity?: 'recovery' | 'easy' | 'moderate' | 'hard' | 'max';
  notes?: string;
  rest?: string;
  weight?: string;
  description?: string; // Short explanation of how to perform the exercise
  circuitSteps?: WorkoutStep[]; // For AMRAP/circuit - exercises to repeat
  amrapStations?: { name: string; detail?: string }[]; // Flattened stations for AMRAP display
}

export interface WorkoutBlock {
  name: string; // e.g., "Warm-up", "Main Set", "Cool-down"
  steps: WorkoutStep[];
}

export interface Workout {
  id: string;
  day: string;
  date?: Date; // Actual date of the workout
  type: 'run' | 'strength' | 'hyrox-specific' | 'recovery' | 'rest';
  title: string;
  duration: number;
  description: string;
  isOptional?: boolean;
  exercises?: Exercise[]; // Legacy - keep for backward compat
  blocks?: WorkoutBlock[]; // New detailed structure
  intensity: 'low' | 'moderate' | 'high' | 'max';
  paceGuidance?: string; // For runs: either pace or intensity label
}

export interface Exercise {
  name: string;
  sets?: number;
  reps?: string;
  duration?: string;
  notes?: string;
}

export interface TrainingPlan {
  id: string;
  weekNumber: number;
  focus: string;
  workouts: Workout[];
  totalVolume: number;
  notes: string;
  startDate?: Date; // Start date of this week
}

// Saved training plan with metadata
export interface SavedTrainingPlan {
  id: string;
  name: string;
  createdAt: Date;
  config: TrainingPlanConfig;
  weeks: TrainingPlan[];
  startDate: Date;
  raceDate: Date;
}

export type GeneratedWorkoutType = 
  | 'easy-run' 
  | 'aerobic-run'
  | 'long-run' 
  | 'tempo'
  | 'fartlek'
  | 'intervals' 
  | 'hyrox-functional'
  | 'hyrox-stations'
  | 'hyrox-endurance' 
  | 'hyrox-circuit' 
  | 'upper-strength' 
  | 'lower-strength'
  | 'full-body-strength'
  | 'power-strength';

// Custom workout intensity levels (distinct from Workout.intensity which uses 'low')
export type WorkoutIntensity = 'easy' | 'moderate' | 'high' | 'max';

export interface GeneratedWorkoutParams {
  type: GeneratedWorkoutType;
  intensity: WorkoutIntensity;
}

export interface GeneratedWorkout extends Workout {
  isGenerated: true;
  planId: string; // The plan ID this workout belongs to
  generatedAt: Date;
}

export interface StoredGeneratedWorkouts {
  [planId: string]: GeneratedWorkout[];
}

// Partner search for Hyrox races
export interface PartnerSearchPost {
  id: string;
  eventSlug: string;
  eventName: string;
  eventDateLabel: string;
  eventLocation: string;
  eventRegion?: string;
  eventCountry?: string;
  eventFlagCode?: string;
  divisionKey: string; // e.g. "doubles-men-open"
  divisionLabel: string; // e.g. "DOUBLES MEN OPEN"
  ownerName?: string;
  contactEmail?: string;
  contactWechat?: string;
  contactXiaohongshu?: string;
  contactDouyin?: string;
  ownerPbOpenSeconds?: number;
  ownerPbOpenFormatted?: string;
  ownerPbProSeconds?: number;
  ownerPbProFormatted?: string;
  showPb?: boolean;
  isCompleted?: boolean;
  createdAt: string; // ISO datetime
  userId?: string;
}
