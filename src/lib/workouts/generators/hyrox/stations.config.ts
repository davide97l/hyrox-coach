/**
 * Hyrox Stations Configuration
 * 
 * Station-specific work focusing on technique and race pacing.
 * All 8 official Hyrox stations with intervals.
 */

import { WorkoutIntensity } from '@/types';

export const HYROX_STATIONS_CONFIG = {
  description: 'Station-specific technique and pacing work on all 8 Hyrox race stations',
  
  // Number of sets per station by intensity
  setsByIntensity: {
    easy: 2,
    moderate: 3,
    high: 4,
    max: 5,
  } as Record<WorkoutIntensity, number>,
  
  // Rest between sets (seconds)
  restByIntensity: {
    easy: 120,
    moderate: 90,
    high: 75,
    max: 60,
  } as Record<WorkoutIntensity, number>,
  
  // Rest between stations (seconds)
  stationRestByIntensity: {
    easy: 180,
    moderate: 150,
    high: 120,
    max: 90,
  } as Record<WorkoutIntensity, number>,
};

/**
 * All 8 Hyrox stations in order
 */
export interface HyroxStation {
  name: string;
  distance?: string;
  reps?: string;
  description: string;
}

export const HYROX_STATIONS: HyroxStation[] = [
  {
    name: 'Ski Erg',
    distance: '1000m',
    description: 'Focus on consistent pace, smooth pull technique',
  },
  {
    name: 'Sled Push',
    distance: '50m',
    description: '{sledPush} - Drive through legs, keep arms straight',
  },
  {
    name: 'Sled Pull',
    distance: '50m',
    description: '{sledPull} - Strong pulls, maintain core tension',
  },
  {
    name: 'Burpee Broad Jumps',
    reps: '80m',
    description: 'Explosive broad jumps, quick burpees',
  },
  {
    name: 'Rowing',
    distance: '1000m',
    description: 'Focus on drive efficiency, maintain split pace',
  },
  {
    name: 'Farmers Carry',
    distance: '200m',
    description: '{farmersCarry} - Tall posture, controlled breathing',
  },
  {
    name: 'Lunges',
    distance: '100m',
    description: '{lunges} - Full depth, steady rhythm',
  },
  {
    name: 'Wall Balls',
    reps: '100',
    description: '{wallBall} - Unbroken if possible, consistent depth',
  },
];
