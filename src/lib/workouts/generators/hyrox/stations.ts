/**
 * Hyrox Stations Generator
 * 
 * Creates station-specific interval workouts focusing on all 8 Hyrox race stations.
 * Emphasizes technique and race pacing rather than general conditioning.
 */

import { WorkoutBlock, WorkoutStep, HyroxCategory, HyroxEquipment } from '@/types';
import { WorkoutIntensity } from '@/types';
import { applyHyroxWeights, getErgPaceForStep, getHyroxStationWeight, getHyroxWeights, ErgPaces } from '../../workoutCommon';
import { hyroxWarmup } from '../../builders/warmup';
import { hyroxCooldown } from '../../builders/cooldown';
import { formatTime } from '../../../formatters';
import { 
  HYROX_STATIONS_CONFIG, 
  HYROX_STATIONS 
} from './stations.config';
import { buildStep } from '../../steps';
import { StepId } from '../../steps';
import { filterStationsByEquipment, getEquipmentSubstitution } from '../../utils/equipmentFilter';

export interface HyroxStationsResult {
  blocks: WorkoutBlock[];
  description: string;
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
  category: HyroxCategory,
  ergPaces?: ErgPaces | null,
  availableEquipment?: HyroxEquipment[]
): HyroxStationsResult {
  const config = HYROX_STATIONS_CONFIG;
  const weights = getHyroxWeights(gender, category);
  
  // Get values from config
  const sets = config.setsByIntensity[intensity];
  const rest = formatTime(config.restByIntensity[intensity]);
  const stationRest = formatTime(config.stationRestByIntensity[intensity]);
  
  // Filter stations by available equipment
  const allowedStations = filterStationsByEquipment(HYROX_STATIONS, STATION_STEP_IDS, availableEquipment);

  // Build station steps with rest between them
  const stationSteps: WorkoutStep[] = [];

  allowedStations.forEach((station, index) => {
    // Add station work
    const stepId = STATION_STEP_IDS[station.name] || 'farmers-carry';
    const sub = getEquipmentSubstitution(stepId, availableEquipment);

    stationSteps.push(
      buildStep(stepId, {
        sets,
        reps: station.reps,
        distanceLabel: station.distance,
        intensity: 'hard',
        restLabel: rest,
        pace: getErgPaceForStep(stepId, ergPaces ?? null, intensity),
        name: sub?.name,
        description: sub?.description ?? applyHyroxWeights(station.description, weights),
        weight: sub ? undefined : getHyroxStationWeight(stepId, weights),
      })
    );
    
    // Add rest between stations (except after last)
    if (index < allowedStations.length - 1) {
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
