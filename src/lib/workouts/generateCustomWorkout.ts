/**
 * Custom Workout Generator
 * 
 * Entry point for generating on-demand custom workouts.
 * This file is intentionally short and simple - it acts as a "menu"
 * that routes to specialized generators.
 * 
 * Each workout type is handled by its own generator in:
 *   - generators/run/      (easy, long, tempo, intervals)
 *   - generators/hyrox/    (functional, circuit)
 *   - generators/strength/ (upper, lower)
 */

import { UserProfile, Workout, WorkoutBlock, HyroxCategory, GeneratedWorkoutType, WorkoutIntensity, GeneratedWorkout, GeneratedWorkoutParams, HyroxEquipment } from '@/types';
import { calculateErgPaces, calculateTrainingPaces, getRunningFitnessMultiplier, TrainingPaces } from './workoutCommon';
import { getFitnessLevel, getHyroxPB } from '@/lib/plans/config/fitnessLevels';

// Import all generators
import { generateEasyRun } from './generators/run/easyRun';
import { generateAerobicRun } from './generators/run/aerobicRun';
import { generateLongRun } from './generators/run/longRun';
import { generateTempoRun } from './generators/run/tempoRun';
import { generateFartlek } from './generators/run/fartlek';
import { generateIntervals } from './generators/run/intervals';
import { generateHyroxFunctional } from './generators/hyrox/functional';
import { generateHyroxStations } from './generators/hyrox/stations';
import { generateHyroxEnduranceMix } from './generators/hyrox/enduranceMix';
import { generateHyroxCircuit } from './generators/hyrox/circuit';
import { generateUpperStrength } from './generators/strength/upper';
import { generateLowerStrength } from './generators/strength/lower';
import { generateFullBodyStrength } from './generators/strength/fullBody';
import { generatePowerStrength } from './generators/strength/power';

// Import duration calculator
import { estimateWorkoutDuration } from './utils/durationCalculator';

/**
 * Map custom workout intensity to the Workout type intensity
 * WorkoutIntensity uses 'easy' but Workout.intensity uses 'low'
 */
function mapIntensity(intensity: WorkoutIntensity): Workout['intensity'] {
  return intensity === 'easy' ? 'low' : intensity;
}

/**
 * Workout generator result shape
 */
interface GeneratorResult {
  blocks: WorkoutBlock[];
  description: string;
  paceGuidance?: string;
}

/**
 * Generator function type
 */
type WorkoutGenerator = (context: GeneratorContext) => GeneratorResult;

/**
 * Context passed to generators
 */
interface GeneratorContext {
  intensity: WorkoutIntensity;
  paces: TrainingPaces | null;
  ergPaces: ReturnType<typeof calculateErgPaces>;
  gender: 'male' | 'female';
  category: HyroxCategory;
  fitnessLevel: string;
  runDurationMultiplier: number;
  height?: number;
  weight?: number;
  availableEquipment?: HyroxEquipment[];
}

/**
 * Workout configuration with metadata
 */
interface WorkoutConfig {
  title: string;
  workoutType: Workout['type'];
  generator: WorkoutGenerator;
}

/**
 * Workout generators mapped by type
 * This "menu" makes it easy to see all available workout types
 */
const WORKOUT_GENERATORS: Record<GeneratedWorkoutType, WorkoutConfig> = {
  'easy-run': {
    title: 'Easy Recovery Run',
    workoutType: 'run',
    generator: (ctx) => generateEasyRun(ctx.intensity, ctx.paces, { durationMultiplier: ctx.runDurationMultiplier }),
  },
  'aerobic-run': {
    title: 'Aerobic Base Run',
    workoutType: 'run',
    generator: (ctx) => generateAerobicRun(ctx.intensity, ctx.paces, { durationMultiplier: ctx.runDurationMultiplier }),
  },
  'long-run': {
    title: 'Long Run',
    workoutType: 'run',
    generator: (ctx) => generateLongRun(ctx.intensity, ctx.paces, { durationMultiplier: ctx.runDurationMultiplier }),
  },
  'tempo': {
    title: 'Tempo Run',
    workoutType: 'run',
    generator: (ctx) => generateTempoRun(ctx.intensity, ctx.paces, { durationMultiplier: ctx.runDurationMultiplier }),
  },
  'fartlek': {
    title: 'Fartlek (Speed Play)',
    workoutType: 'run',
    generator: (ctx) => generateFartlek(ctx.intensity, ctx.paces, { durationMultiplier: ctx.runDurationMultiplier }),
  },
  'intervals': {
    title: 'Track Intervals',
    workoutType: 'run',
    generator: (ctx) => generateIntervals(ctx.intensity, ctx.paces, { fitnessLevel: ctx.fitnessLevel }),
  },
  'hyrox-functional': {
    title: 'Hyrox Functional Strength',
    workoutType: 'hyrox-specific',
    generator: (ctx) => generateHyroxFunctional(ctx.intensity, ctx.gender, ctx.category, ctx.availableEquipment),
  },
  'hyrox-stations': {
    title: 'Station Technique & Pacing',
    workoutType: 'hyrox-specific',
    generator: (ctx) => generateHyroxStations(ctx.intensity, ctx.gender, ctx.category, ctx.ergPaces, ctx.availableEquipment),
  },
  'hyrox-endurance': {
    title: 'Hyrox Endurance Mix',
    workoutType: 'hyrox-specific',
    generator: (ctx) => generateHyroxEnduranceMix(ctx.intensity, ctx.gender, ctx.category, ctx.paces, ctx.ergPaces, ctx.availableEquipment),
  },
  'hyrox-circuit': {
    title: 'Hyrox Circuit Training',
    workoutType: 'hyrox-specific',
    generator: (ctx) => generateHyroxCircuit(ctx.intensity, ctx.gender, ctx.category, ctx.ergPaces, ctx.availableEquipment),
  },
  'upper-strength': {
    title: 'Upper Body Strength',
    workoutType: 'strength',
    generator: (ctx) => generateUpperStrength(ctx.intensity, ctx.gender, ctx.fitnessLevel, {
      height: ctx.height,
      weight: ctx.weight,
    }),
  },
  'lower-strength': {
    title: 'Lower Body Power',
    workoutType: 'strength',
    generator: (ctx) => generateLowerStrength(ctx.intensity, ctx.gender, ctx.fitnessLevel, ctx.category, {
      height: ctx.height,
      weight: ctx.weight,
    }),
  },
  'full-body-strength': {
    title: 'Full Body Strength',
    workoutType: 'strength',
    generator: (ctx) => generateFullBodyStrength(ctx.intensity, ctx.gender, ctx.fitnessLevel, {
      height: ctx.height,
      weight: ctx.weight,
    }),
  },
  'power-strength': {
    title: 'Explosive Power',
    workoutType: 'strength',
    generator: (ctx) => generatePowerStrength(ctx.intensity, ctx.gender, ctx.fitnessLevel, {
      height: ctx.height,
      weight: ctx.weight,
    }),
  },
};

/**
 * Generate unique workout ID
 */
function generateWorkoutId(): string {
  return `gen-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Main entry point - generates a custom workout based on params
 */
export function generateCustomWorkout(
  params: GeneratedWorkoutParams,
  profile: UserProfile,
  category: HyroxCategory,
  planId: string
): GeneratedWorkout {
  const { type, intensity } = params;
  
  // Build context for generators
  const ergPaces = profile.stationTimes ? calculateErgPaces(profile.stationTimes) : null;
  const hyroxPB = getHyroxPB(category, profile.hyroxOpenPB, profile.hyroxProPB);
  const context: GeneratorContext = {
    intensity,
    paces: profile.runningPBs ? calculateTrainingPaces(profile.runningPBs) : null,
    ergPaces,
    gender: profile.gender,
    category,
    fitnessLevel: getFitnessLevel(hyroxPB),
    runDurationMultiplier: getRunningFitnessMultiplier(profile.runningPBs),
    height: profile.height,
    weight: profile.weight,
    availableEquipment: profile.availableEquipment,
  };
  
  // Get workout config
  const config = WORKOUT_GENERATORS[type];
  
  // Handle unknown type gracefully
  if (!config) {
    return createFallbackWorkout(params, planId);
  }
  
  // Generate the workout
  const result = config.generator(context);
  
  // Calculate duration from workout composition
  const duration = estimateWorkoutDuration(result.blocks);
  
  const now = new Date();
  
  return {
    id: generateWorkoutId(),
    day: now.toLocaleDateString('en-US', { weekday: 'long' }),
    date: now,
    type: config.workoutType,
    title: config.title,
    duration,
    description: result.description,
    blocks: result.blocks,
    intensity: mapIntensity(intensity),
    paceGuidance: result.paceGuidance,
    isGenerated: true,
    planId,
    generatedAt: now,
  };
}

/**
 * Fallback for unknown workout types
 */
function createFallbackWorkout(
  params: GeneratedWorkoutParams,
  planId: string
): GeneratedWorkout {
  const now = new Date();
  
  return {
    id: generateWorkoutId(),
    day: now.toLocaleDateString('en-US', { weekday: 'long' }),
    date: now,
    type: 'strength',
    title: 'Custom Workout',
    duration: 30,
    description: 'Custom workout',
    blocks: [],
    intensity: mapIntensity(params.intensity),
    isGenerated: true,
    planId,
    generatedAt: now,
  };
}
