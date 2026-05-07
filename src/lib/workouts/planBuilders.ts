/**
 * Plan Workout Builders
 * 
 * Thin wrappers around the shared workout generators for plan use.
 * These convert plan parameters (duration, fitness level) to generator format (intensity).
 */

import { WorkoutBlock } from '@/types';
import { WorkoutIntensity } from '@/types';
import { HyroxCategory, HyroxEquipment } from '@/types';
import { TrainingPaces, ErgPaces } from './workoutCommon';

// Import all run generators
import { 
  generateEasyRun, 
  generateLongRun, 
  generateTempoRun, 
  generateIntervals,
  generateAerobicRun,
  generateFartlek,
} from './generators/run';

// Import hyrox generators
import { 
  generateHyroxFunctional, 
  generateHyroxCircuit,
  generateHyroxStations,
  generateHyroxEnduranceMix 
} from './generators/hyrox';

// Import strength generators
import { 
  generateUpperStrength, 
  generateLowerStrength,
  generateFullBodyStrength,
  generatePowerStrength 
} from './generators/strength';

// ============================================================================
// TYPES
// ============================================================================

type RunType = 'easy' | 'aerobic' | 'tempo' | 'intervals' | 'long' | 'fartlek';
type HyroxType = 'simulation' | 'stations' | 'race-prep' | 'circuit' | 'endurance-mix';
type StrengthFocus = 'upper' | 'lower' | 'full' | 'power' | 'hyrox-functional';

interface WorkoutResult {
  blocks: WorkoutBlock[];
  title: string;
  description: string;
  paceGuidance?: string;
}

interface RunWorkoutResult extends WorkoutResult {
  intensity: 'low' | 'moderate' | 'high' | 'max';
  paceGuidance: string;
}

// ============================================================================
// INTENSITY MAPPING
// ============================================================================

/**
 * Map duration to intensity for running workouts
 */
function durationToRunIntensity(duration: number, runType: RunType): WorkoutIntensity {
  // Base durations vary by run type
  switch (runType) {
    case 'easy':
      if (duration < 30) return 'easy';
      if (duration < 50) return 'moderate';
      if (duration < 75) return 'high';
      return 'max';
      
    case 'aerobic':
      if (duration < 35) return 'easy';
      if (duration < 50) return 'moderate';
      if (duration < 65) return 'high';
      return 'max';
      
    case 'long':
      if (duration < 75) return 'easy';
      if (duration < 105) return 'moderate';
      if (duration < 135) return 'high';
      return 'max';
      
    case 'tempo':
      if (duration < 45) return 'easy';
      if (duration < 60) return 'moderate';
      if (duration < 80) return 'high';
      return 'max';
      
    case 'fartlek':
      if (duration < 35) return 'easy';
      if (duration < 50) return 'moderate';
      if (duration < 65) return 'high';
      return 'max';
      
    case 'intervals':
      // Intervals don't vary much by duration
      return 'moderate';
      
    default:
      return 'moderate';
  }
}

/**
 * Map duration to intensity for hyrox workouts
 */
function durationToHyroxIntensity(duration: number, hyroxType: HyroxType): WorkoutIntensity {
  switch (hyroxType) {
    case 'circuit':
      if (duration < 35) return 'easy';
      if (duration < 45) return 'moderate';
      if (duration < 55) return 'high';
      return 'max';
      
    case 'stations':
    case 'race-prep':
    case 'endurance-mix':
    case 'simulation':
      if (duration < 50) return 'moderate';
      if (duration < 65) return 'high';
      return 'max';
      
    default:
      return 'moderate';
  }
}

/**
 * Map duration to intensity for strength workouts
 */
function durationToStrengthIntensity(duration: number, focus: StrengthFocus): WorkoutIntensity {
  switch (focus) {
    case 'power':
      if (duration < 50) return 'high';
      return 'max';
      
    case 'upper':
    case 'lower':
    case 'full':
    case 'hyrox-functional':
      if (duration < 45) return 'easy';
      if (duration < 52) return 'moderate';
      if (duration < 58) return 'high';
      return 'max';
      
    default:
      return 'moderate';
  }
}

/**
 * Map generator intensity back to Workout.intensity
 */
function mapToWorkoutIntensity(intensity: WorkoutIntensity): 'low' | 'moderate' | 'high' | 'max' {
  return intensity === 'easy' ? 'low' : intensity;
}

// ============================================================================
// RUN WORKOUT BUILDER
// ============================================================================

const RUN_TITLES: Record<RunType, string> = {
  easy: 'Easy Recovery Run',
  aerobic: 'Aerobic Base Run',
  tempo: 'Tempo Run',
  intervals: 'Track Intervals',
  long: 'Long Run',
  fartlek: 'Fartlek Run',
};

const RUN_INTENSITIES: Record<RunType, 'low' | 'moderate' | 'high' | 'max'> = {
  easy: 'low',
  aerobic: 'moderate',
  tempo: 'high',
  intervals: 'max',
  long: 'moderate',
  fartlek: 'high',
};

/**
 * Build a running workout for training plans
 */
export function buildRunWorkout(
  type: RunType,
  duration: number,
  trainingPaces: TrainingPaces | null,
  fitnessLevel: string
): RunWorkoutResult {
  const intensity = durationToRunIntensity(duration, type);
  const durationOption = { durationOverride: duration };
  
  let result: { blocks: WorkoutBlock[]; description: string; paceGuidance: string };
  
  switch (type) {
    case 'easy':
      result = generateEasyRun(intensity, trainingPaces, durationOption);
      break;
    case 'aerobic':
      result = generateAerobicRun(intensity, trainingPaces, durationOption);
      break;
    case 'tempo':
      result = generateTempoRun(intensity, trainingPaces, durationOption);
      break;
    case 'intervals':
      result = generateIntervals(intensity, trainingPaces, { fitnessLevel });
      break;
    case 'long':
      result = generateLongRun(intensity, trainingPaces, durationOption);
      break;
    case 'fartlek':
      result = generateFartlek(intensity, trainingPaces, durationOption);
      break;
    default:
      result = generateEasyRun(intensity, trainingPaces, durationOption);
  }
  
  return {
    blocks: result.blocks,
    title: RUN_TITLES[type] || 'Run',
    description: result.description,
    intensity: RUN_INTENSITIES[type] || 'moderate',
    paceGuidance: result.paceGuidance,
  };
}

// ============================================================================
// HYROX WORKOUT BUILDER
// ============================================================================

const HYROX_TITLES: Record<HyroxType, string> = {
  simulation: 'Full Race Simulation',
  stations: 'Station Technique & Pacing',
  'race-prep': 'Race Pace Practice',
  circuit: 'Hyrox Circuit Training',
  'endurance-mix': 'Hyrox Endurance Mix',
};

/**
 * Build a hyrox workout for training plans
 */
export function buildHyroxWorkout(
  type: HyroxType,
  duration: number,
  ergPaces: ErgPaces | null,
  trainingPaces: TrainingPaces | null,
  weekPhase: 'base' | 'build' | 'peak',
  gender: 'male' | 'female',
  category: HyroxCategory,
  fitnessLevel: string,
  availableEquipment?: HyroxEquipment[]
): WorkoutResult {
  const intensity = durationToHyroxIntensity(duration, type);
  
  let result: { blocks: WorkoutBlock[]; description: string };
  
  switch (type) {
    case 'circuit':
      result = generateHyroxCircuit(intensity, gender, category, ergPaces, availableEquipment);
      break;
    case 'stations':
      result = generateHyroxStations(intensity, gender, category, ergPaces, availableEquipment);
      break;
    case 'race-prep':
      result = generateHyroxFunctional('high', gender, category, availableEquipment);
      break;
    case 'endurance-mix':
      result = generateHyroxEnduranceMix(intensity, gender, category, trainingPaces, ergPaces, availableEquipment);
      break;
    case 'simulation':
      result = generateHyroxCircuit('max', gender, category, ergPaces, availableEquipment);
      break;
    default:
      result = generateHyroxFunctional(intensity, gender, category, availableEquipment);
  }
  
  return {
    blocks: result.blocks,
    title: HYROX_TITLES[type] || 'Hyrox Training',
    description: result.description,
  };
}

// ============================================================================
// STRENGTH WORKOUT BUILDER
// ============================================================================

const STRENGTH_TITLES: Record<StrengthFocus, string> = {
  upper: 'Upper Body Strength',
  lower: 'Lower Body Power',
  full: 'Full Body Strength',
  power: 'Explosive Power',
  'hyrox-functional': 'Hyrox Functional Strength',
};

/**
 * Build a strength workout for training plans
 */
export function buildStrengthWorkout(
  focus: StrengthFocus,
  duration: number,
  fitnessLevel: string,
  gender: 'male' | 'female',
  category: HyroxCategory,
  anthropometrics?: { height?: number; weight?: number }
): WorkoutResult {
  const intensity = durationToStrengthIntensity(duration, focus);
  
  let result: { blocks: WorkoutBlock[]; description: string };
  
  switch (focus) {
    case 'upper':
      result = generateUpperStrength(intensity, gender, fitnessLevel, anthropometrics);
      break;
    case 'lower':
      result = generateLowerStrength(intensity, gender, fitnessLevel, category, anthropometrics);
      break;
    case 'full':
      result = generateFullBodyStrength(intensity, gender, fitnessLevel, anthropometrics);
      break;
    case 'power':
      result = generatePowerStrength(intensity, gender, fitnessLevel, anthropometrics);
      break;
    case 'hyrox-functional':
      // Hyrox functional: use lower (carries, lunges focus)
      result = generateLowerStrength(intensity, gender, fitnessLevel, category, anthropometrics);
      break;
    default:
      result = generateUpperStrength(intensity, gender, fitnessLevel, anthropometrics);
  }
  
  return {
    blocks: result.blocks,
    title: STRENGTH_TITLES[focus] || 'Strength Training',
    description: result.description,
  };
}
