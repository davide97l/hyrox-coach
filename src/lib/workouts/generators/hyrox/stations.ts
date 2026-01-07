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
import { 
  HYROX_STATIONS_CONFIG, 
  HYROX_STATIONS 
} from './stations.config';

export interface HyroxStationsResult {
  blocks: WorkoutBlock[];
  description: string;
}

/**
 * Format rest seconds into readable string
 */
function formatRest(seconds: number): string {
  return `${seconds}s`;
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
    stationSteps.push({
      name: station.name,
      sets,
      reps: station.reps,
      distance: station.distance,
      intensity: 'hard' as const,
      rest,
      description: applyWeights(station.description, weights),
    });
    
    // Add rest between stations (except after last)
    if (index < HYROX_STATIONS.length - 1) {
      stationSteps.push({
        name: 'Active Recovery',
        duration: stationRest,
        intensity: 'recovery' as const,
        description: 'Light movement, hydrate, prepare for next station',
      });
    }
  });
  
  return {
    description: config.description,
    blocks: [
      hyroxWarmup(),
      { name: 'Station Work', steps: stationSteps },
      hyroxCooldown(),
    ],
  };
}
