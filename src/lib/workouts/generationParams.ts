/**
 * generationParams
 * Centralized tuning surface for workout & plan generation.
 * - Keep values here when you want the app to behave differently
 *   across plans and custom workouts. This file contains:
 *   - running pace/fitness tuning
 *   - erg/strength multipliers and fallbacks
 *   - plan base durations and multipliers
 *   - gym weight tables and fallback loads
 *   - base reps and rep-scaling by fitness
 */
export type RunningFitnessBand = {
  /** upper bound (inclusive) of base pace in seconds per km */
  maxBaseSecondsPerKm: number;
  /** duration multiplier applied to run main-sets */
  multiplier: number;
};

export type HyroxFitnessThresholds = {
  eliteMinutes: number; // PB < eliteMinutes => elite
  advancedMinutes: number; // PB < advancedMinutes => advanced
  beginnerMinutes: number; // PB > beginnerMinutes => beginner
};

export type RunningPaceFloors = {
  recovery: number; // slowest allowed recovery pace (s/km)
  easy: number; // slowest allowed easy pace (s/km)
  aerobic: number; // slowest allowed aerobic pace (s/km)
};

export type RunningPaceMultipliers = {
  recovery: number;
  easy: number;
  aerobic: number;
  tempo: number;
  threshold: number;
  anaerobic: number;
};

export type ErgPaceMultipliers = {
  easy: number;
  hard: number;
  max: number;
};

export type StrengthLevelMultipliers = {
  beginner: number;
  intermediate: number;
  advanced: number;
  elite: number;
};

export type StrengthRepMultipliers = {
  beginner: number;
  intermediate: number;
  advanced: number;
  elite: number;
};

export type BmiMultipliers = {
  lowBmi: number;
  highBmi: number;
  lowMultiplier: number;
  highMultiplier: number;
  neutralMultiplier: number;
};

export type PlanDurationMultipliers = {
  recoveryWeek: number;
  taperWeek: number;
  weeklyProgression: number; // fractional (e.g. 0.02)
  proCategoryBonus: number;
};

export type RunTypeMultipliers = {
  easy: number;
  aerobic: number;
  tempo: number;
  long: number;
  fartlek: number;
  intervals: number;
};

export type PlanBaseDurations = {
  run: number;
  strength: number;
  hyrox: number;
};

export type PlanFitnessMultipliers = {
  beginner: number;
  intermediate: number;
  advanced: number;
  elite: number;
};

export type RunningBaseMultipliers = {
  fiveKmFallback: number;
  tenKmFallback: number;
  oneKmFallback: number;
};

export type GymWeightMultiplierSet = {
  deadlift: [number, number];
  squat: [number, number];
  romanianDeadlift: [number, number];
  gobletSquat: [number, number];
  kettlebellSwing: [number, number];
  benchPress: [number, number];
  overheadPress: [number, number];
  bentOverRow: [number, number];
  powerClean: [number, number];
  dumbbellRow: [number, number];
};

export type GymWeightBaseMultipliers = {
  male: GymWeightMultiplierSet;
  female: GymWeightMultiplierSet;
};

export type GymWeightFallbackLoadSet = {
  deadlift: number;
  squat: number;
  romanianDeadlift: number;
  gobletSquat: number;
  kettlebellSwing: number;
  benchPress: number;
  overheadPress: number;
  bentOverRow: number;
  powerClean: number;
  dumbbellRow: number;
};

export type GymWeightFallbackBaseLoads = {
  male: GymWeightFallbackLoadSet;
  female: GymWeightFallbackLoadSet;
};

export type GymWeightFallbackMultiplierRange = {
  low: number;
  high: number;
};

export type GymWeightFallbackFitnessMultipliers = {
  beginner: GymWeightFallbackMultiplierRange;
  intermediate: GymWeightFallbackMultiplierRange;
  advanced: GymWeightFallbackMultiplierRange;
  elite: GymWeightFallbackMultiplierRange;
};

export type StrengthBaseRepsByStepId = Record<string, number>;

export type GenerationParams = {
  hyroxFitnessThresholds: HyroxFitnessThresholds;
  runningFitnessBands: RunningFitnessBand[];
  runningPaceFloors: RunningPaceFloors;
  runningPaceMultipliers: RunningPaceMultipliers;
  runningBaseMultipliers: RunningBaseMultipliers;
  ergPaceMultipliers: ErgPaceMultipliers;
  strengthLevelMultipliers: StrengthLevelMultipliers;
  strengthRepMultipliers: StrengthRepMultipliers;
  bmiMultipliers: BmiMultipliers;
  planFitnessMultipliers: PlanFitnessMultipliers;
  planDurationMultipliers: PlanDurationMultipliers;
  runTypeMultipliers: RunTypeMultipliers;
  planBaseDurations: Record<number, PlanBaseDurations>;
  gymWeightBaseMultipliers: GymWeightBaseMultipliers;
  gymWeightFallbackBaseLoads: GymWeightFallbackBaseLoads;
  gymWeightFallbackFitnessMultipliers: GymWeightFallbackFitnessMultipliers;
  gymWeightRoundingIncrementKg: number;
  strengthBaseRepsByStepId: StrengthBaseRepsByStepId;
};

export const generationParams: GenerationParams = {
  hyroxFitnessThresholds: {
    eliteMinutes: 65,
    advancedMinutes: 75,
    beginnerMinutes: 90,
  },
  // hyroxFitnessThresholds: minute cutoffs for Hyrox PB → fitness tier.
  // Effect: shifts which athletes are labeled beginner/intermediate/advanced/elite,
  // which changes plan volume scaling and strength scaling.
  // Units: minutes.
  runningFitnessBands: [
    { maxBaseSecondsPerKm: 3 * 60 + 30, multiplier: 1.2 },
    { maxBaseSecondsPerKm: 4 * 60, multiplier: 1.15 },
    { maxBaseSecondsPerKm: 4 * 60 + 30, multiplier: 1.1 },
    { maxBaseSecondsPerKm: 5 * 60, multiplier: 1.05 },
    { maxBaseSecondsPerKm: Number.POSITIVE_INFINITY, multiplier: 1.0 },
  ],
  // runningFitnessBands: base-pace (s/km) → run-duration multiplier.
  // Effect: increases/decreases run main-set durations. Faster bands get
  // higher multipliers to lengthen runs for fitter athletes.
  runningPaceFloors: {
    recovery: 4 * 60 + 30,
    easy: 4 * 60,
    aerobic: 3 * 60 + 30,
  },
  // runningPaceFloors: slowest allowed pace targets (s/km).
  // Effect: raising a floor forces easier/slower targets for that zone.
  runningPaceMultipliers: {
    recovery: 1.4,
    easy: 1.25,
    aerobic: 1.15,
    tempo: 1.05,
    threshold: 1.0,
    anaerobic: 0.9,
  },
  // runningPaceMultipliers: base pace × multiplier = zone pace.
  // Effect: higher = easier/slower; lower = harder/faster.
  runningBaseMultipliers: {
    // runningBaseMultipliers: adjust base pace derived from PBs.
    // Effect: >1 slows the derived base (more conservative), <1 speeds it up.
    fiveKmFallback: 1.0,
    tenKmFallback: 0.95,
    oneKmFallback: 1.15,
  },
  ergPaceMultipliers: {
    easy: 1.2,
    hard: 1.05,
    max: 1.0,
  },
  // ergPaceMultipliers: 500m race pace × multiplier = erg targets.
  // Effect: higher = easier, lower = closer to race pace.
  strengthLevelMultipliers: {
    beginner: 0.9,
    intermediate: 1.0,
    advanced: 1.1,
    elite: 1.2,
  },
  // strengthLevelMultipliers: scales gym load ranges by fitness tier.
  // Effect: higher = heavier prescriptions.
  strengthRepMultipliers: {
    beginner: 0.85,
    intermediate: 1.0,
    advanced: 1.1,
    elite: 1.15,
  },
  // strengthRepMultipliers: base reps × multiplier by fitness tier.
  // Effect: higher = more reps, lower = fewer reps.
  bmiMultipliers: {
    lowBmi: 20,
    highBmi: 27,
    lowMultiplier: 0.9,
    highMultiplier: 1.05,
    neutralMultiplier: 1.0,
  },
  // bmiMultipliers: adjust load scaling by BMI.
  // Effect: low BMI reduces loads, high BMI slightly increases loads.
  planFitnessMultipliers: {
    beginner: 0.75,
    intermediate: 0.9,
    advanced: 1.0,
    elite: 1.1,
  },
  // planFitnessMultipliers: overall plan volume scaling by fitness tier.
  // Effect: higher = longer sessions across the plan.
  planDurationMultipliers: {
    recoveryWeek: 0.65,
    taperWeek: 0.7,
    weeklyProgression: 0.02,
    proCategoryBonus: 1.05,
  },
  // planDurationMultipliers: week-level volume modifiers.
  // Effect: changes weekly progression, recovery, taper, and pro bonus.
  runTypeMultipliers: {
    easy: 0.7,
    aerobic: 1.2,
    tempo: 1.0,
    long: 1.8,
    fartlek: 1.0,
    intervals: 0.9,
  },
  // runTypeMultipliers: base run minutes × type multiplier.
  // Effect: change to lengthen/shorten specific run types.
  planBaseDurations: {
    3: { run: 40, strength: 45, hyrox: 55 },
    4: { run: 45, strength: 50, hyrox: 60 },
    5: { run: 45, strength: 50, hyrox: 60 },
    6: { run: 50, strength: 50, hyrox: 60 },
    7: { run: 45, strength: 45, hyrox: 55 },
  },
  // planBaseDurations: baseline minutes per session by weekly availability.
  // Effect: increases or decreases overall session lengths in plans.
  gymWeightBaseMultipliers: {
    male: {
      deadlift: [1.0, 1.6],
      squat: [0.8, 1.3],
      romanianDeadlift: [0.8, 1.2],
      gobletSquat: [0.25, 0.45],
      kettlebellSwing: [0.3, 0.5],
      benchPress: [0.6, 1.0],
      overheadPress: [0.4, 0.7],
      bentOverRow: [0.6, 0.9],
      powerClean: [0.5, 0.8],
      dumbbellRow: [0.35, 0.55],
    },
    female: {
      deadlift: [0.8, 1.3],
      squat: [0.6, 1.0],
      romanianDeadlift: [0.6, 1.0],
      gobletSquat: [0.2, 0.35],
      kettlebellSwing: [0.25, 0.4],
      benchPress: [0.4, 0.7],
      overheadPress: [0.3, 0.5],
      bentOverRow: [0.4, 0.7],
      powerClean: [0.35, 0.6],
      dumbbellRow: [0.25, 0.4],
    },
  },
  // gymWeightBaseMultipliers: bodyweight × [low, high] for each lift.
  // Effect: changes prescription ranges when athlete weight is known.
  gymWeightFallbackBaseLoads: {
    male: {
      deadlift: 80,
      squat: 60,
      romanianDeadlift: 50,
      gobletSquat: 20,
      kettlebellSwing: 24,
      benchPress: 50,
      overheadPress: 35,
      bentOverRow: 40,
      powerClean: 50,
      dumbbellRow: 25,
    },
    female: {
      deadlift: 50,
      squat: 35,
      romanianDeadlift: 30,
      gobletSquat: 12,
      kettlebellSwing: 16,
      benchPress: 25,
      overheadPress: 20,
      bentOverRow: 25,
      powerClean: 30,
      dumbbellRow: 15,
    },
  },
  // gymWeightFallbackBaseLoads: kg defaults when bodyweight is missing.
  // Effect: shifts fallback ranges used for strength prescriptions.
  gymWeightFallbackFitnessMultipliers: {
    beginner: { low: 0.5, high: 0.8 },
    intermediate: { low: 0.7, high: 1.1 },
    advanced: { low: 0.9, high: 1.3 },
    elite: { low: 0.9, high: 1.3 },
  },
  // gymWeightFallbackFitnessMultipliers: scales fallback base loads by fitness.
  // Effect: higher values = heavier ranges when bodyweight is unknown.
  gymWeightRoundingIncrementKg: 2.5,
  // gymWeightRoundingIncrementKg: rounding step for computed loads.
  // Effect: larger value = coarser load jumps.
  strengthBaseRepsByStepId: {
    'pull-ups': 10,
    'dumbbell-bench-press': 12,
    'bent-over-rows': 10,
    'overhead-press': 10,
    'face-pulls': 15,
    'tricep-dips': 15,
    'back-squats': 8,
    'romanian-deadlifts': 10,
    'walking-lunges': 12,
    'box-jumps': 8,
    'calf-raises': 15,
    'deadlifts': 6,
    'bench-press': 8,
    'dumbbell-rows': 10,
    'power-cleans': 5,
    'medicine-ball-slams': 10,
    'broad-jumps': 6,
    'kettlebell-swings': 12,
    'push-press': 6,
    'squat-jumps': 8,
  },
  // strengthBaseRepsByStepId: base reps for each strength stepId.
  // Effect: changes rep targets before fitness multipliers are applied.
};
