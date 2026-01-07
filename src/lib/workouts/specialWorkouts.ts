/**
 * Special Workouts
 * 
 * Creates special workouts that are unique to training plans:
 * - Recovery workouts
 * - Race day workout  
 * - Taper workouts
 * - Rest day blocks
 * 
 * These don't use shared generators because they have unique structures.
 */

import { WorkoutBlock } from '@/types';
import { ErgPaces, TrainingPaces, getHyroxWeights } from './workoutCommon';
import { HyroxCategory } from '@/types';

interface SpecialWorkoutResult {
  blocks: WorkoutBlock[];
  title: string;
  description: string;
}

/**
 * Build recovery workout
 */
export function buildRecoveryWorkout(): SpecialWorkoutResult {
  return {
    title: 'Active Recovery',
    description: 'Restore and regenerate',
    blocks: [
      {
        name: 'Movement',
        steps: [
          { name: 'Easy walk or bike', duration: '20 min', intensity: 'recovery', description: 'Keep heart rate very low - Very light activity. Focus on relaxed breathing.' },
        ],
      },
      {
        name: 'Mobility',
        steps: [
          { name: 'Hip openers', duration: '5 min', intensity: 'recovery', description: '90/90 stretch, pigeon pose - Hold stretches gently. Breathe into tight spots.' },
          { name: 'Thoracic spine mobility', duration: '5 min', intensity: 'recovery', description: 'Cat-cow, thread the needle - Move slowly through each position. Feel spine release.' },
          { name: 'Shoulder mobility', duration: '5 min', intensity: 'recovery', description: 'Wall slides, band pull-aparts - Gentle movements, focus on range of motion.' },
        ],
      },
      {
        name: 'Recovery',
        steps: [
          { name: 'Foam rolling', duration: '10 min', intensity: 'recovery', description: 'Target tight areas: quads, IT band, back - Roll slowly over muscles. Pause on tender spots.' },
          { name: 'Static stretching', duration: '10 min', intensity: 'recovery', description: 'Hold each stretch 60s, breathe deeply - Hold each stretch. Relax into it, no bouncing.' },
        ],
      },
    ],
  };
}

/**
 * Build race day workout
 */
export function buildRaceDayWorkout(
  gender: 'male' | 'female',
  category: HyroxCategory,
  trainingPaces: TrainingPaces | null,
  ergPaces: ErgPaces | null
): SpecialWorkoutResult {
  const weights = getHyroxWeights(gender, category);
  
  const getRunPace = (zone: 'easy' | 'tempo'): string => {
    if (!trainingPaces) return zone === 'easy' ? 'Easy jog' : 'Race pace effort';
    return zone === 'easy' ? trainingPaces.easy : trainingPaces.tempo;
  };

  const getSkiPace = (): string => {
    if (!ergPaces) return 'Race pace';
    return ergPaces.skiErgMax;
  };

  const getRowPace = (): string => {
    if (!ergPaces) return 'Race pace';
    return ergPaces.rowMax;
  };

  return {
    title: 'Race Day',
    description: 'Give it your all - this is what you trained for!',
    blocks: [
      {
        name: 'Pre-Race Warm-up',
        steps: [
          { name: 'Light jog', duration: '10 min', pace: getRunPace('easy'), intensity: 'recovery', description: 'Get blood flowing, stay relaxed.' },
          { name: 'Dynamic stretching', duration: '5 min', intensity: 'recovery', description: 'Leg swings, arm circles, hip rotations.' },
          { name: 'Movement activation', duration: '5 min', intensity: 'easy', description: '10 air squats, 5 lunges each leg, 5 push-ups.' },
          { name: 'Short accelerations', duration: '3 min', intensity: 'moderate', description: '3x20m build-ups to race pace, full recovery between.' },
          { name: 'Mental focus', duration: '2 min', intensity: 'recovery', description: 'Deep breathing, visualize your race plan and pacing.' },
        ],
      },
      {
        name: 'Race',
        steps: [
          { name: 'Run 1', distance: '1km', pace: getRunPace('tempo'), intensity: 'hard', description: 'Start controlled, find your rhythm.' },
          { name: 'Ski Erg', distance: '1000m', pace: getSkiPace(), intensity: 'hard', description: 'Consistent pulls, drive with hips.' },
          { name: 'Run 2', distance: '1km', pace: getRunPace('tempo'), intensity: 'hard', description: 'Settle into race rhythm.' },
          { name: 'Sled Push', distance: '50m', intensity: 'max', description: `${weights.sledPush} - Stay low, drive with legs.` },
          { name: 'Run 3', distance: '1km', pace: getRunPace('tempo'), intensity: 'hard', description: 'Recover on the run, find your pace.' },
          { name: 'Sled Pull', distance: '50m', intensity: 'max', description: `${weights.sledPull} - Hand over hand, use your legs.` },
          { name: 'Run 4', distance: '1km', pace: getRunPace('tempo'), intensity: 'hard', description: 'Halfway there, stay focused.' },
          { name: 'Burpee Broad Jumps', reps: '80m', intensity: 'hard', description: 'Steady rhythm, control your breathing.' },
          { name: 'Run 5', distance: '1km', pace: getRunPace('tempo'), intensity: 'hard', description: 'Keep moving, stay strong.' },
          { name: 'Rowing', distance: '1000m', pace: getRowPace(), intensity: 'hard', description: 'Power through the legs, stay efficient.' },
          { name: 'Run 6', distance: '1km', pace: getRunPace('tempo'), intensity: 'hard', description: 'Two stations left, dig deep.' },
          { name: 'Farmers Carry', distance: '200m', intensity: 'hard', description: `${weights.farmersCarry} - Grip tight, walk tall.` },
          { name: 'Run 7', distance: '1km', pace: getRunPace('tempo'), intensity: 'hard', description: 'Last station ahead, push through.' },
          { name: 'Sandbag Lunges', distance: '100m', intensity: 'hard', description: `${weights.lunges} - Control each step.` },
          { name: 'Run 8 - Final Push', distance: '1km', pace: getRunPace('tempo'), intensity: 'max', description: 'Leave it all on the course!' },
          { name: 'Wall Balls', reps: '100', intensity: 'max', description: `${weights.wallBall} - Finish strong!` },
        ],
      },
      {
        name: 'Post-Race Cool-down',
        steps: [
          { name: 'Walk', duration: '10 min', intensity: 'recovery', description: 'Keep moving, let heart rate settle.' },
          { name: 'Hydrate & refuel', intensity: 'recovery', description: 'Drink water/electrolytes, eat carbs + protein within 30 min.' },
          { name: 'Light stretching', duration: '10 min', intensity: 'recovery', description: 'Gentle stretches for legs, back, shoulders.' },
        ],
      },
    ],
  };
}

/**
 * Build taper workout
 */
export function buildTaperWorkout(
  type: 'easy-taper' | 'rest-before-race',
  trainingPaces: TrainingPaces | null
): SpecialWorkoutResult {
  const getRunPace = (): string => {
    if (!trainingPaces) return 'Very easy pace';
    return trainingPaces.easy;
  };

  if (type === 'rest-before-race') {
    return {
      title: 'Pre-Race Rest',
      description: 'Complete rest - save energy for race day',
      blocks: [
        {
          name: 'Rest Day',
          steps: [
            { name: 'Complete rest', intensity: 'recovery', description: 'No training today. Focus on mental preparation.' },
            { name: 'Light walking only', duration: '20 min', intensity: 'recovery', description: 'If you feel restless, a gentle walk is fine.' },
            { name: 'Race prep', intensity: 'recovery', description: 'Prepare race gear, review race plan, visualize success.' },
            { name: 'Early sleep', intensity: 'recovery', description: 'Get to bed early, aim for 8+ hours of sleep.' },
          ],
        },
      ],
    };
  }

  return {
    title: 'Easy Taper Run',
    description: 'Light movement to stay fresh for race day',
    blocks: [
      {
        name: 'Easy Session',
        steps: [
          { name: 'Very easy jog', duration: '22 min', pace: getRunPace(), intensity: 'recovery', description: 'Keep effort very light.' },
          { name: 'Dynamic stretches', duration: '5 min', intensity: 'recovery', description: 'Light leg swings, easy mobility.' },
          { name: 'Strides', sets: 3, distance: '80m', rest: 'Full recovery walk back', intensity: 'moderate', description: 'Relaxed accelerations at 80% effort.' },
          { name: 'Cool-down walk', duration: '5 min', intensity: 'recovery' },
        ],
      },
    ],
  };
}

/**
 * Create rest day blocks
 */
export function buildRestDayBlocks(): WorkoutBlock[] {
  return [
    {
      name: 'Rest & Recovery',
      steps: [
        { name: 'Complete rest', description: 'No structured training. Focus on sleep, nutrition, and hydration.' },
        { name: 'Optional light walking', duration: '25 min', description: 'Only if you feel restless' },
      ],
    },
  ];
}

/**
 * Create post-race rest blocks
 */
export function buildPostRaceRestBlocks(): WorkoutBlock[] {
  return [
    {
      name: 'Rest & Recovery',
      steps: [
        { name: 'Complete rest', description: 'No structured training. Focus on sleep, nutrition, and hydration.' },
        { name: 'Optional light walking', duration: '25 min', description: 'Only if you feel restless' },
      ],
    },
  ];
}

/**
 * Create simple rest block
 */
export function buildSimpleRestBlock(): WorkoutBlock[] {
  return [
    { 
      name: 'Rest', 
      steps: [{ name: 'Complete rest', description: 'No training today.' }] 
    }
  ];
}
