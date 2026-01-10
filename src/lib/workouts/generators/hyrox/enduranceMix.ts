/**
 * Hyrox Endurance Mix Generator
 * 
 * Creates mixed aerobic workouts combining running with Hyrox stations.
 * Builds race-specific endurance capacity.
 */

import { WorkoutBlock, WorkoutStep, HyroxCategory } from '@/types';
import { WorkoutIntensity } from '@/types';
import { getHyroxWeights, HyroxWeights, TrainingPaces } from '../../workoutCommon';
import { hyroxWarmup } from '../../builders/warmup';
import { hyroxCooldown } from '../../builders/cooldown';
import { formatRest } from '../../rules/intensityRules';
import { 
  HYROX_ENDURANCE_CONFIG, 
  ENDURANCE_STATIONS 
} from './enduranceMix.config';
import { buildStep, StepId } from '../../steps';

export interface HyroxEnduranceMixResult {
  blocks: WorkoutBlock[];
  description: string;
}

/**
 * Replace weight placeholders in description
 */
function applyWeights(template: string, weights: HyroxWeights): string {
  return template
    .replace('{farmersCarry}', weights.farmersCarry)
    .replace('{wallBall}', weights.wallBall)
    .replace('{lunges}', weights.lunges);
}

const ENDURANCE_STEP_IDS: Record<string, StepId> = {
  'Ski Erg': 'ski-erg',
  'Wall Balls': 'wall-balls',
  Rowing: 'rowing',
  'Farmers Carry': 'farmers-carry',
  Lunges: 'lunges',
  'Burpee Broad Jumps': 'burpee-broad-jumps',
};

export function generateHyroxEnduranceMix(
  intensity: WorkoutIntensity,
  gender: 'male' | 'female',
  category: HyroxCategory,
  paces: TrainingPaces | null
): HyroxEnduranceMixResult {
  const config = HYROX_ENDURANCE_CONFIG;
  const weights = getHyroxWeights(gender, category);
  
  // Get values from config
  const rounds = config.roundsByIntensity[intensity];
  const runDistance = config.runDistanceByIntensity[intensity];
  const rest = formatRest(config.restByIntensity[intensity]);
  
  // Build rounds
  const roundSteps: WorkoutStep[] = [];
  
  for (let round = 1; round <= rounds; round++) {
    // Add run
    roundSteps.push(
      buildStep('run-segment', {
        distanceLabel: `${runDistance}m`,
        intensity: 'moderate',
        pace: paces?.aerobic,
        description: 'Aerobic pace, controlled effort',
      })
    );
    
    // Add station (rotate through stations)
    const station = ENDURANCE_STATIONS[(round - 1) % ENDURANCE_STATIONS.length];
    const stationId = ENDURANCE_STEP_IDS[station.name] || 'farmers-carry';

    roundSteps.push(
      buildStep(stationId, {
        reps: station.reps,
        distanceLabel: station.distance,
        intensity: 'hard',
        description: applyWeights(station.description, weights),
      })
    );
    
    // Add rest between rounds (except after last)
    if (round < rounds) {
      roundSteps.push(
        buildStep('hyrox-rest', {
          durationLabel: rest,
          description: 'Active recovery, prepare for next round',
        })
      );
    }
  }
  
  return {
    description: config.description,
    blocks: [
      hyroxWarmup(),
      { 
        name: 'Main Set', 
        steps: roundSteps 
      },
      hyroxCooldown(),
    ],
  };
}
