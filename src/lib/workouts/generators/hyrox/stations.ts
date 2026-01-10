/**
 * Hyrox Stations Generator
 * 
 * Creates station-specific interval workouts focusing on all 8 Hyrox race stations.
 * Emphasizes technique and race pacing rather than general conditioning.
 */

import { WorkoutBlock, WorkoutStep, HyroxCategory } from '@/types';
import { WorkoutIntensity } from '@/types';
import { getHyroxWeights, HyroxWeights } from '../../workoutCommon';
import { hyroxWarmup } from '../../builders/warmup';
import { hyroxCooldown } from '../../builders/cooldown';
import { formatRest } from '../../rules/intensityRules';
import { 
  HYROX_STATIONS_CONFIG, 
  HYROX_STATIONS 
} from './stations.config';
import { buildStep } from '../../steps';
import { StepId } from '../../steps';

export interface HyroxStationsResult {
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
    .replace('{lunges}', weights.lunges)
    .replace('{sledPush}', weights.sledPush)
    .replace('{sledPull}', weights.sledPull);
}

const STATION_STEP_IDS: Record<string, StepId> = {
  'Ski Erg': 'ski-erg',
  'Sled Push': 'sled-push',
  'Sled Pull': 'sled-pull',
  'Burpee Broad Jumps': 'burpee-broad-jumps',
  Rowing: 'rowing',
  Row: 'row',
  'Farmers Carry': 'farmers-carry',
  Lunges: 'lunges',
  'Wall Balls': 'wall-balls',
};

export function generateHyroxStations(
  intensity: WorkoutIntensity,
  gender: 'male' | 'female',
  category: HyroxCategory
): HyroxStationsResult {
  const config = HYROX_STATIONS_CONFIG;
  const weights = getHyroxWeights(gender, category);
  
  // Get values from config
  const sets = config.setsByIntensity[intensity];
  const rest = formatRest(config.restByIntensity[intensity]);
  const stationRest = formatRest(config.stationRestByIntensity[intensity]);
  
  // Build station steps with rest between them
  const stationSteps: WorkoutStep[] = [];
  
  HYROX_STATIONS.forEach((station, index) => {
    // Add station work
    const stepId = STATION_STEP_IDS[station.name] || 'farmers-carry';

    stationSteps.push(
      buildStep(stepId, {
        sets,
        reps: station.reps,
        distanceLabel: station.distance,
        intensity: 'hard',
        restLabel: rest,
        description: applyWeights(station.description, weights),
      })
    );
    
    // Add rest between stations (except after last)
    if (index < HYROX_STATIONS.length - 1) {
      stationSteps.push(
        buildStep('active-recovery', {
          durationLabel: stationRest,
          description: 'Light movement, hydrate, prepare for next station',
        })
      );
    }
  });
  
  return {
    description: config.description,
    blocks: [
      hyroxWarmup(),
      { name: 'Main Set', steps: stationSteps },
      hyroxCooldown(),
    ],
  };
}
