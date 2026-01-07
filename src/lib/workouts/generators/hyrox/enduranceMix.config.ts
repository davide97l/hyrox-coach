/**
 * Hyrox Endurance Mix Configuration
 * 
 * Mixed aerobic work combining running with Hyrox stations.
 * Builds race-specific endurance.
 */

import { WorkoutIntensity } from '@/types';

export const HYROX_ENDURANCE_CONFIG = {
  description: 'Mixed aerobic endurance combining running with Hyrox station work',
  
  // Number of rounds by intensity
  roundsByIntensity: {
    easy: 3,
    moderate: 4,
    high: 5,
    max: 6,
  } as Record<WorkoutIntensity, number>,
  
  // Running distance per round (meters)
  runDistanceByIntensity: {
    easy: 800,
    moderate: 1000,
    high: 1000,
    max: 1200,
  } as Record<WorkoutIntensity, number>,
  
  // Rest between rounds (seconds)
  restByIntensity: {
    easy: 90,
    moderate: 60,
    high: 45,
    max: 30,
  } as Record<WorkoutIntensity, number>,
};

/**
 * Station exercises to rotate through
 */
export interface EnduranceStation {
  name: string;
  reps?: string;
  distance?: string;
  description: string;
}

export const ENDURANCE_STATIONS: EnduranceStation[] = [
  {
    name: 'Ski Erg',
    distance: '250m',
    description: 'Steady pace, controlled breathing',
  },
  {
    name: 'Wall Balls',
    reps: '20',
    description: '{wallBall} - Unbroken if possible',
  },
  {
    name: 'Rowing',
    distance: '250m',
    description: 'Maintain consistent split',
  },
  {
    name: 'Farmers Carry',
    distance: '100m',
    description: '{farmersCarry} - Strong posture',
  },
  {
    name: 'Lunges',
    distance: '50m',
    description: '{lunges} - Controlled tempo',
  },
  {
    name: 'Burpee Broad Jumps',
    reps: '15',
    description: 'Explosive jumps, quick burpees',
  },
];
