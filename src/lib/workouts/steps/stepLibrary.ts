/**
 * Step Library - Single Source of Truth for All Workout Steps
 * 
 * This file defines ALL workout steps used throughout the app.
 * Each step has a unique ID and default properties.
 * 
 * ORGANIZATION:
 * - RUNNING_STEPS: Running fundamentals (warmups, paces, intervals)
 * - WARMUP_COOLDOWN_STEPS: Reusable warmup/cooldown utilities
 * - HYROX_STEPS: Hyrox station work and circuits
 * - STRENGTH_STEPS: Gym exercises
 * 
 * TO ADD A NEW STEP:
 * 1. Add it to the appropriate category below
 * 2. Use it via buildStep('step-id', { ...params })
 * 
 * TO MODIFY A STEP:
 * - Change it here and it updates everywhere automatically
 */

import { WorkoutStep } from '@/types';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface StepParams {
  name?: string;
  durationMinutes?: number;
  durationSeconds?: number;
  durationLabel?: string;
  distanceMeters?: number;
  distanceLabel?: string;
  reps?: number | string;
  sets?: number;
  pace?: string;
  restSeconds?: number;
  restLabel?: string;
  weight?: string;
  intensity?: WorkoutStep['intensity'];
  description?: string;
  notes?: string;
  circuitSteps?: WorkoutStep[];
}

export interface StepTemplate {
  name: string;
  defaultIntensity?: WorkoutStep['intensity'];
  defaultDescription?: string;
  nameFormatter?: (params: StepParams, template: StepTemplate) => string;
}

// ============================================================================
// RUNNING STEPS
// ============================================================================

const RUNNING_STEPS = {
  // Basic running movements
  'easy-jog': {
    name: 'Easy jog',
    defaultIntensity: 'recovery',
    defaultDescription: 'Light jog to warm up muscles and raise heart rate.',
  },
  'easy-running': {
    name: 'Easy running',
    defaultIntensity: 'easy',
    defaultDescription: 'Easy warmup jog to settle into the run.',
  },
  'steady-easy-run': {
    name: 'Steady easy run',
    defaultIntensity: 'easy',
    defaultDescription: 'Keep heart rate in Zone 2. Conversational pace.',
  },
  'aerobic-pace-run': {
    name: 'Aerobic pace run',
    defaultIntensity: 'moderate',
    defaultDescription: 'Controlled breathing. Slightly faster than easy.',
  },

  // Long run progression
  'easy-start': {
    name: 'Easy start',
    defaultIntensity: 'easy',
    defaultDescription: 'Start conservatively. Save energy for later.',
  },
  'aerobic-cruise': {
    name: 'Aerobic cruise',
    defaultIntensity: 'moderate',
    defaultDescription: 'Settle into steady aerobic pace.',
  },
  'progressive-finish': {
    name: 'Progressive finish',
    defaultIntensity: 'hard',
    defaultDescription: 'Optional: pick up pace to finish strong.',
  },

  // Tempo running
  'build-to-tempo': {
    name: 'Build to tempo',
    defaultIntensity: 'moderate',
    defaultDescription: 'Gradually increase pace to tempo effort.',
  },
  'tempo-effort': {
    name: 'Tempo effort',
    defaultIntensity: 'hard',
    defaultDescription: 'Comfortably hard. Sustainable but challenging.',
  },
  'easy-finish': {
    name: 'Easy finish',
    defaultIntensity: 'easy',
    defaultDescription: 'Slow down and recover while moving.',
  },

  // Fartlek / speed play
  'hard-surge': {
    name: 'Hard surge',
    defaultIntensity: 'hard',
    defaultDescription: 'Push hard for the surge interval.',
  },
  'recovery': {
    name: 'Recovery',
    defaultIntensity: 'recovery',
    defaultDescription: 'Easy movement to recover before next effort.',
  },
  'sprint': {
    name: 'Sprint',
    defaultIntensity: 'max',
    defaultDescription: 'All-out sprint effort.',
  },

  // Intervals
  'interval-rep': {
    name: 'Interval',
    defaultIntensity: 'max',
    defaultDescription: 'Fast but controlled. Focus on form.',
    nameFormatter: (params: StepParams, template: StepTemplate) => params.name || template.name,
  },
  'strides': {
    name: 'Strides',
    defaultIntensity: 'moderate',
    defaultDescription: 'Gradual accelerations to prepare for speed work.',
  },

  // Generic run segment
  'run-segment': {
    name: 'Run',
    defaultIntensity: 'moderate',
    defaultDescription: 'Aerobic pace, controlled effort',
    nameFormatter: (params: StepParams, template: StepTemplate) => params.name || template.name,
  },
} as const satisfies Record<string, StepTemplate>;

// ============================================================================
// WARMUP & COOLDOWN STEPS
// ============================================================================

const WARMUP_COOLDOWN_STEPS = {
  // Dynamic movements
  'dynamic-stretches': {
    name: 'Dynamic stretches',
    defaultIntensity: 'recovery',
    defaultDescription: 'Leg swings, high knees, butt kicks - Dynamic movements to prepare legs.',
  },
  'dynamic-stretching': {
    name: 'Dynamic stretching',
    defaultIntensity: 'recovery',
    defaultDescription: 'Target muscles for session.',
  },
  'dynamic-mobility': {
    name: 'Dynamic mobility',
    defaultIntensity: 'recovery',
    defaultDescription: 'Hip circles, arm circles, leg swings.',
  },
  'dynamic-movement-prep': {
    name: 'Movement prep',
    defaultIntensity: 'easy',
    defaultDescription: '10 air squats, 10 lunges, 10 push-ups.',
  },

  // Cardio warmup
  'cardio': {
    name: 'Cardio',
    defaultIntensity: 'recovery',
    defaultDescription: 'Row, bike, or jump rope.',
  },
  'easy-jog-bike': {
    name: 'Easy jog / bike',
    defaultIntensity: 'recovery',
    defaultDescription: 'Light activity to raise heart rate.',
  },
  'activation': {
    name: 'Activation',
    defaultIntensity: 'easy',
    defaultDescription: 'Light sets of main movements.',
  },

  // Cooldown
  'light-cardio': {
    name: 'Light cardio',
    defaultIntensity: 'recovery',
    defaultDescription: 'Gradually lower heart rate.',
  },
  'easy-walk': {
    name: 'Easy walk',
    defaultIntensity: 'recovery',
    defaultDescription: 'Gradually lower heart rate.',
  },
  'easy-walk-jog': {
    name: 'Easy walk/jog',
    defaultIntensity: 'recovery',
    defaultDescription: 'Gradually lower heart rate with easy movement.',
  },
  'foam-rolling': {
    name: 'Foam rolling',
    defaultIntensity: 'recovery',
    defaultDescription: 'Quads, hamstrings, calves, back.',
  },
  'static-stretching': {
    name: 'Static stretching',
    defaultIntensity: 'recovery',
    defaultDescription: 'Hold each stretch 30s. Relax into it, no bouncing.',
  },
} as const satisfies Record<string, StepTemplate>;

// ============================================================================
// HYROX STATION STEPS
// ============================================================================

const HYROX_STEPS = {
  // Cardio stations
  'ski-erg': {
    name: 'Ski Erg',
    defaultIntensity: 'hard',
    defaultDescription: 'Consistent pace and smooth pulls.',
  },
  'rowing': {
    name: 'Rowing',
    defaultIntensity: 'hard',
    defaultDescription: 'Drive with legs first, then pull with arms.',
  },
  'row': {
    name: 'Row',
    defaultIntensity: 'hard',
    defaultDescription: 'Drive with legs first, then pull with arms.',
  },

  // Sled work
  'sled-push': {
    name: 'Sled Push',
    defaultIntensity: 'hard',
    defaultDescription: 'Drive through legs, keep arms straight. Stay low.',
  },
  'sled-pull': {
    name: 'Sled Pull',
    defaultIntensity: 'hard',
    defaultDescription: 'Hand over hand, pull rope toward you.',
  },

  // Carries and lunges
  'farmers-carry': {
    name: 'Farmers Carry',
    defaultIntensity: 'hard',
    defaultDescription: 'Grip heavy weights at sides. Walk tall, shoulders back.',
  },
  'lunges': {
    name: 'Lunges',
    defaultIntensity: 'hard',
    defaultDescription: 'Step and drop back knee. Maintain posture.',
  },
  'weighted-lunges': {
    name: 'Weighted Lunges',
    defaultIntensity: 'hard',
    defaultDescription: 'Hold weight, step and drop knee. Alternate legs.',
  },

  // Other stations
  'burpee-broad-jumps': {
    name: 'Burpee Broad Jumps',
    defaultIntensity: 'hard',
    defaultDescription: 'Drop to floor, chest down. Jump up and forward.',
  },
  'wall-balls': {
    name: 'Wall Balls',
    defaultIntensity: 'hard',
    defaultDescription: 'Squat deep, throw ball to target. Catch and repeat.',
  },

  // Recovery and rest
  'active-recovery': {
    name: 'Active Recovery',
    defaultIntensity: 'recovery',
    defaultDescription: 'Light movement, hydrate, prepare for next station.',
  },
  'hyrox-rest': {
    name: 'Rest',
    defaultIntensity: 'recovery',
    defaultDescription: 'Catch breath, stay focused for next effort.',
  },

  // Circuit
  'amrap': {
    name: 'AMRAP',
    defaultIntensity: 'hard',
    defaultDescription: 'Complete as many rounds as possible.',
    nameFormatter: (params: StepParams, template: StepTemplate) => {
      if (params.durationMinutes) return `AMRAP ${params.durationMinutes} min`;
      if (params.durationLabel) return `AMRAP ${params.durationLabel}`;
      return params.name || template.name;
    },
  },
} as const satisfies Record<string, StepTemplate>;

// ============================================================================
// STRENGTH EXERCISE STEPS
// ============================================================================

const STRENGTH_STEPS = {
  // Upper body - Primary
  'pull-ups': {
    name: 'Pull-ups',
    defaultIntensity: 'hard',
    defaultDescription: 'Full range of motion - Hang from bar, pull chest to bar.',
  },
  'dumbbell-bench-press': {
    name: 'Dumbbell Bench Press',
    defaultIntensity: 'hard',
    defaultDescription: 'Lie flat, press weights up.',
  },
  'bench-press': {
    name: 'Bench Press',
    defaultIntensity: 'hard',
    defaultDescription: 'Press bar from chest to lockout.',
  },

  // Upper body - Secondary
  'bent-over-rows': {
    name: 'Bent Over Rows',
    defaultIntensity: 'hard',
    defaultDescription: 'Hinge at hips, pull weight to hip.',
  },
  'dumbbell-rows': {
    name: 'Dumbbell Rows',
    defaultIntensity: 'hard',
    defaultDescription: 'Hinge at hips, pull weight to hip.',
  },
  'overhead-press': {
    name: 'Overhead Press',
    defaultIntensity: 'hard',
    defaultDescription: 'Press weight overhead. Lock arms at top.',
  },

  // Upper body - Accessory
  'face-pulls': {
    name: 'Face Pulls',
    defaultIntensity: 'moderate',
    defaultDescription: 'Shoulder health - Pull rope to face, elbows high.',
  },
  'tricep-dips': {
    name: 'Tricep Dips',
    defaultIntensity: 'moderate',
    defaultDescription: 'Lower body by bending elbows. Push back up.',
  },

  // Lower body - Primary
  'back-squats': {
    name: 'Back Squats',
    defaultIntensity: 'hard',
    defaultDescription: 'Bar on upper back. Sit back and down.',
  },
  'deadlifts': {
    name: 'Deadlifts',
    defaultIntensity: 'hard',
    defaultDescription: 'Strong pull from floor with flat back.',
  },
  'romanian-deadlifts': {
    name: 'Romanian Deadlifts',
    defaultIntensity: 'hard',
    defaultDescription: 'Hinge at hips, lower bar along legs.',
  },

  // Lower body - Secondary
  'walking-lunges': {
    name: 'Walking Lunges',
    defaultIntensity: 'hard',
    defaultDescription: 'Step forward, drop back knee.',
  },
  'box-jumps': {
    name: 'Box Jumps',
    defaultIntensity: 'hard',
    defaultDescription: 'Step down, explode up - Jump onto box with both feet.',
  },

  // Lower body - Accessory
  'calf-raises': {
    name: 'Calf Raises',
    defaultIntensity: 'moderate',
    defaultDescription: 'Rise onto toes, pause at top.',
  },
  'core-plank': {
    name: 'Core - Plank',
    defaultIntensity: 'moderate',
    defaultDescription: 'Hold straight line from head to heels.',
  },

  // Power exercises
  'power-cleans': {
    name: 'Power Cleans',
    defaultIntensity: 'max',
    defaultDescription: 'Explosive pull and catch with fast elbows.',
  },
  'kettlebell-swings': {
    name: 'Kettlebell Swings',
    defaultIntensity: 'max',
    defaultDescription: 'Hinge and snap hips to swing bell to shoulder height.',
  },
  'medicine-ball-slams': {
    name: 'Medicine Ball Slams',
    defaultIntensity: 'max',
    defaultDescription: 'Lift ball overhead, slam powerfully.',
  },
  'broad-jumps': {
    name: 'Broad Jumps',
    defaultIntensity: 'max',
    defaultDescription: 'Explosive forward jumps with soft landing.',
  },
  'push-press': {
    name: 'Push Press',
    defaultIntensity: 'max',
    defaultDescription: 'Dip and drive to press overhead.',
  },
  'squat-jumps': {
    name: 'Squat Jumps',
    defaultIntensity: 'max',
    defaultDescription: 'Explosive jump from squat position.',
  },

  // Rest between exercises
  'rest-between-exercises': {
    name: 'Rest',
    defaultIntensity: 'recovery',
    defaultDescription: 'Recover, prepare for next exercise.',
    nameFormatter: (params: StepParams, template: StepTemplate) => params.name || template.name,
  },
} as const satisfies Record<string, StepTemplate>;

// ============================================================================
// COMBINED STEP CATALOG
// ============================================================================

export const STEP_TEMPLATES = {
  ...RUNNING_STEPS,
  ...WARMUP_COOLDOWN_STEPS,
  ...HYROX_STEPS,
  ...STRENGTH_STEPS,
} as const;

export type StepId = keyof typeof STEP_TEMPLATES;
