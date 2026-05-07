/**
 * Hyrox Endurance Mix Generator
 * 
 * Creates mixed aerobic workouts combining running with Hyrox stations.
 * Builds race-specific endurance capacity.
 */

import { WorkoutBlock, WorkoutStep, HyroxCategory, HyroxEquipment } from '@/types';
import { WorkoutIntensity } from '@/types';
import { applyHyroxWeights, getErgPaceForStep, getHyroxStationWeight, getHyroxWeights, TrainingPaces, ErgPaces } from '../../workoutCommon';
import { hyroxWarmup } from '../../builders/warmup';
import { hyroxCooldown } from '../../builders/cooldown';
import { formatTime } from '../../../formatters';
import { 
  HYROX_ENDURANCE_CONFIG, 
  ENDURANCE_STATIONS 
} from './enduranceMix.config';
import { buildStep, StepId } from '../../steps';
import { filterStationsByEquipment, getEquipmentSubstitution } from '../../utils/equipmentFilter';

export interface HyroxEnduranceMixResult {
  blocks: WorkoutBlock[];
  description: string;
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
  paces: TrainingPaces | null,
  ergPaces?: ErgPaces | null,
  availableEquipment?: HyroxEquipment[]
): HyroxEnduranceMixResult {
  const config = HYROX_ENDURANCE_CONFIG;
  const weights = getHyroxWeights(gender, category);
  
  // Get values from config
  const rounds = config.roundsByIntensity[intensity];
  const runDistance = config.runDistanceByIntensity[intensity];
  const rest = formatTime(config.restByIntensity[intensity]);
  
  // Filter stations by available equipment
  const allowedStations = filterStationsByEquipment(ENDURANCE_STATIONS, ENDURANCE_STEP_IDS, availableEquipment);
  const stationCount = Math.max(1, allowedStations.length);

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
    
    // Add station (rotate through allowed stations)
    const station = allowedStations[(round - 1) % stationCount];
    const stationId = ENDURANCE_STEP_IDS[station.name] || 'farmers-carry';
    const sub = getEquipmentSubstitution(stationId, availableEquipment);

    roundSteps.push(
      buildStep(stationId, {
        reps: sub?.reps ?? station.reps,
        distanceLabel: station.distance,
        intensity: 'hard',
        pace: getErgPaceForStep(stationId, ergPaces ?? null, intensity),
        name: sub?.name,
        description: sub?.description ?? applyHyroxWeights(station.description, weights),
        weight: sub ? undefined : getHyroxStationWeight(stationId, weights),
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
