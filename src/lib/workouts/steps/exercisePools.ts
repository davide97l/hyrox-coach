/**
 * Exercise Pools - Reusable Exercise Definitions
 * 
 * This file defines exercise pools for workout generators.
 * Each pool references StepIds from stepLibrary.ts.
 * 
 * STRUCTURE:
 * - Each exercise references a StepId (the actual step definition)
 * - Additional metadata: reps, sets, tier, weight placeholders
 * 
 * TO MODIFY AN EXERCISE'S NAME OR DEFAULT DESCRIPTION:
 * - Change it in stepLibrary.ts (STEP_TEMPLATES)
 * 
 * TO MODIFY REPS, TIERS, OR WEIGHT LOGIC:
 * - Change it here in the exercise pool
 */

import { StepId } from './stepLibrary';
import { generationParams } from '../generationParams';

const getStrengthReps = (id: StepId, suffix = ''): string => {
  const base = generationParams.strengthBaseRepsByStepId[id];
  return `${base}${suffix}`;
};

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export type StrengthTier = 'primary' | 'secondary' | 'accessory';

export interface StrengthExerciseDefinition {
  id: StepId;
  reps?: string;
  duration?: string;
  tier: StrengthTier;
  descriptionTemplate: string;
  weightKey?: string;
  useHyroxWeight?: boolean;
}

export interface HyroxExerciseDefinition {
  id: StepId;
  reps?: string;
  distance?: string;
  descriptionTemplate: string;
}

export interface FullBodyExerciseDefinition {
  id: StepId;
  reps: string;
  type: 'compound' | 'accessory';
  descriptionTemplate: string;
}

export interface PowerExerciseDefinition {
  id: StepId;
  reps: string;
  descriptionTemplate: string;
}

// ============================================================================
// UPPER BODY STRENGTH EXERCISES
// ============================================================================

export const UPPER_STRENGTH_EXERCISES: StrengthExerciseDefinition[] = [
  {
    id: 'pull-ups',
    reps: getStrengthReps('pull-ups'),
    tier: 'primary',
    descriptionTemplate: 'Full range of motion - Hang from bar, pull chest to bar.',
  },
  {
    id: 'dumbbell-bench-press',
    reps: getStrengthReps('dumbbell-bench-press'),
    tier: 'primary',
    weightKey: 'benchPress',
    descriptionTemplate: '{weight} - Lie flat, press weights up.',
  },
  {
    id: 'bent-over-rows',
    reps: getStrengthReps('bent-over-rows', ' each arm'),
    tier: 'secondary',
    weightKey: 'bentOverRow',
    descriptionTemplate: '{weight} - Hinge at hips, pull weight to hip.',
  },
  {
    id: 'overhead-press',
    reps: getStrengthReps('overhead-press'),
    tier: 'secondary',
    weightKey: 'overheadPress',
    descriptionTemplate: '{weight} - Press weight overhead. Lock arms at top.',
  },
  {
    id: 'face-pulls',
    reps: getStrengthReps('face-pulls'),
    tier: 'accessory',
    descriptionTemplate: 'Shoulder health - Pull rope to face, elbows high.',
  },
  {
    id: 'tricep-dips',
    reps: getStrengthReps('tricep-dips'),
    tier: 'accessory',
    descriptionTemplate: 'Lower body by bending elbows. Push back up.',
  },
];

// ============================================================================
// LOWER BODY STRENGTH EXERCISES
// ============================================================================

export const LOWER_STRENGTH_EXERCISES: StrengthExerciseDefinition[] = [
  {
    id: 'back-squats',
    reps: getStrengthReps('back-squats'),
    tier: 'primary',
    weightKey: 'squat',
    descriptionTemplate: '{gym} - Bar on upper back. Sit back and down.',
  },
  {
    id: 'romanian-deadlifts',
    reps: getStrengthReps('romanian-deadlifts'),
    tier: 'primary',
    weightKey: 'romanianDeadlift',
    descriptionTemplate: '{gym} - Hinge at hips, lower bar along legs.',
  },
  {
    id: 'walking-lunges',
    reps: getStrengthReps('walking-lunges', ' each leg'),
    tier: 'secondary',
    useHyroxWeight: true,
    descriptionTemplate: '{lunges} - Step forward, drop back knee.',
  },
  {
    id: 'box-jumps',
    reps: getStrengthReps('box-jumps'),
    tier: 'secondary',
    descriptionTemplate: 'Step down, explode up - Jump onto box with both feet.',
  },
  {
    id: 'calf-raises',
    reps: getStrengthReps('calf-raises', ' each leg'),
    tier: 'accessory',
    descriptionTemplate: 'Rise onto toes, pause at top.',
  },
  {
    id: 'core-plank',
    duration: '60s',
    tier: 'accessory',
    descriptionTemplate: 'Hold straight line from head to heels.',
  },
];

// ============================================================================
// FULL BODY STRENGTH EXERCISES
// ============================================================================

export const FULL_BODY_STRENGTH_EXERCISES: FullBodyExerciseDefinition[] = [
  // Compound - Lower
  {
    id: 'back-squats',
    reps: getStrengthReps('back-squats'),
    type: 'compound',
    descriptionTemplate: '{squatWeight} - Full depth, controlled tempo',
  },
  {
    id: 'deadlifts',
    reps: getStrengthReps('deadlifts'),
    type: 'compound',
    descriptionTemplate: '{deadliftWeight} - Neutral spine, explosive pull',
  },
  // Compound - Upper
  {
    id: 'bench-press',
    reps: getStrengthReps('bench-press'),
    type: 'compound',
    descriptionTemplate: '{benchWeight} - Full range, controlled descent',
  },
  {
    id: 'pull-ups',
    reps: getStrengthReps('pull-ups'),
    type: 'compound',
    descriptionTemplate: 'Full range of motion, controlled tempo',
  },
  // Accessory
  {
    id: 'dumbbell-rows',
    reps: getStrengthReps('dumbbell-rows', ' each arm'),
    type: 'accessory',
    descriptionTemplate: '{rowWeight} - Pull to hip, control the eccentric',
  },
  {
    id: 'overhead-press',
    reps: getStrengthReps('overhead-press'),
    type: 'accessory',
    descriptionTemplate: '{pressWeight} - Strict press, full lockout',
  },
  {
    id: 'walking-lunges',
    reps: getStrengthReps('walking-lunges', ' each leg'),
    type: 'accessory',
    descriptionTemplate: '{lungeWeight} - Full depth, maintain posture',
  },
  {
    id: 'face-pulls',
    reps: getStrengthReps('face-pulls'),
    type: 'accessory',
    descriptionTemplate: 'Pull to face level, squeeze shoulder blades',
  },
];

// ============================================================================
// POWER STRENGTH EXERCISES
// ============================================================================

export const POWER_STRENGTH_EXERCISES: PowerExerciseDefinition[] = [
  {
    id: 'power-cleans',
    reps: getStrengthReps('power-cleans'),
    descriptionTemplate: '{cleanWeight} - Explosive triple extension, catch in quarter squat',
  },
  {
    id: 'box-jumps',
    reps: getStrengthReps('box-jumps'),
    descriptionTemplate: '24-30" box - Explosive jump, soft landing, step down',
  },
  {
    id: 'medicine-ball-slams',
    reps: getStrengthReps('medicine-ball-slams'),
    descriptionTemplate: '15-20kg ball - Explosive throw, full body engagement',
  },
  {
    id: 'broad-jumps',
    reps: getStrengthReps('broad-jumps'),
    descriptionTemplate: 'Maximum distance, explosive takeoff, soft landing',
  },
  {
    id: 'kettlebell-swings',
    reps: getStrengthReps('kettlebell-swings'),
    descriptionTemplate: '{swingWeight} - Hip hinge power, explosive extension',
  },
  {
    id: 'push-press',
    reps: getStrengthReps('push-press'),
    descriptionTemplate: '{pressWeight} - Dip and drive, explosive lockout',
  },
  {
    id: 'squat-jumps',
    reps: getStrengthReps('squat-jumps'),
    descriptionTemplate: 'Bodyweight - Full squat depth, maximum height',
  },
];

// ============================================================================
// HYROX FUNCTIONAL EXERCISES
// ============================================================================

export const HYROX_FUNCTIONAL_EXERCISES: HyroxExerciseDefinition[] = [
  {
    id: 'farmers-carry',
    distance: '150m',
    descriptionTemplate: '{farmersCarry} - Grip heavy weights at sides. Walk tall, shoulders back.',
  },
  {
    id: 'wall-balls',
    reps: '30',
    descriptionTemplate: '{wallBall} - Squat deep, throw ball to target. Catch and repeat fluidly.',
  },
  {
    id: 'weighted-lunges',
    distance: '50m',
    descriptionTemplate: '{lunges} - Hold weight, step and drop knee. Alternate legs forward.',
  },
  {
    id: 'sled-push',
    distance: '40m',
    descriptionTemplate: '{sledPush} - Drive through legs, keep arms straight. Stay low, push hard.',
  },
  {
    id: 'burpee-broad-jumps',
    reps: '20',
    descriptionTemplate: 'Maintain rhythm - Drop to floor, chest down. Jump up and forward, repeat.',
  },
];

// ============================================================================
// HYROX CIRCUIT EXERCISES
// ============================================================================

export const HYROX_CIRCUIT_EXERCISES: HyroxExerciseDefinition[] = [
  {
    id: 'ski-erg',
    distance: '250m',
    descriptionTemplate: 'Pull handles down with straight arms.',
  },
  {
    id: 'wall-balls',
    reps: '30',
    descriptionTemplate: '{wallBall} - Squat deep, throw ball to target.',
  },
  {
    id: 'row',
    distance: '250m',
    descriptionTemplate: 'Drive with legs first, then pull with arms.',
  },
  {
    id: 'burpee-broad-jumps',
    reps: '15',
    descriptionTemplate: 'Drop to floor, chest down. Jump up and forward.',
  },
  {
    id: 'farmers-carry',
    distance: '100m',
    descriptionTemplate: '{farmersCarry} - Grip heavy weights at sides.',
  },
  {
    id: 'lunges',
    reps: '30',
    descriptionTemplate: '{lunges} - Hold weight, step and drop knee.',
  },
  {
    id: 'sled-push',
    distance: '50m',
    descriptionTemplate: '{sledPush} - Drive through legs, keep arms straight.',
  },
  {
    id: 'sled-pull',
    distance: '50m',
    descriptionTemplate: '{sledPull} - Hand over hand, pull rope toward you.',
  },
];
