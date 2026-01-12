import { HyroxCategory, HyroxStationTimes, RunningPBs } from '@/types';

export interface TrainingPaces {
  recovery: string;
  easy: string;
  aerobic: string;
  tempo: string;
  threshold: string;
  anaerobic: string;
}

export interface ErgPaces {
  skiErgEasy: string;
  skiErgHard: string;
  skiErgMax: string;
  rowEasy: string;
  rowHard: string;
  rowMax: string;
}

export interface HyroxWeights {
  sledPush: string;
  sledPull: string;
  wallBall: string;
  farmersCarry: string;
  lunges: string;
}

export interface GymWeights {
  deadlift: string;
  squat: string;
  romanianDeadlift: string;
  gobletSquat: string;
  kettlebellSwing: string;
  benchPress: string;
  overheadPress: string;
  bentOverRow: string;
  powerClean: string;
  dumbbellRow?: string;
}

export const runIntensityLabels: Record<string, string> = {
  recovery: 'Recovery (very slow)',
  easy: 'Easy (conversational)',
  aerobic: 'Aerobic (slightly breathless)',
  tempo: 'Tempo (comfortably hard)',
  threshold: 'Threshold (race effort)',
  anaerobic: 'Anaerobic (max effort)',
};

export function formatPace(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function calculateTrainingPaces(pbs: RunningPBs): TrainingPaces | null {
  let baseSeconds: number | undefined;

  if (pbs.fiveKm) {
    baseSeconds = pbs.fiveKm / 5;
  } else if (pbs.tenKm) {
    baseSeconds = pbs.tenKm / 10;
  } else if (pbs.oneKm) {
    baseSeconds = pbs.oneKm * 1.15;
  }

  if (!baseSeconds) return null;

  const recoveryFloorSeconds = 4 * 60 + 30; // 4:30 per km floor (recovery should not be faster than this)
  const easyFloorSeconds = 4 * 60; // 4:00 per km floor (easy should not be faster than this)
  const aerobicFloorSeconds = 3 * 60 + 30; // 3:30 per km floor (aerobic should not be faster than this)
  
  // Ensure paces are not faster than their respective floors -> pick the slower (larger seconds)
  const recoverySec = Math.max(baseSeconds * 1.40, recoveryFloorSeconds);
  const easySec = Math.max(baseSeconds * 1.25, easyFloorSeconds);
  const aerobicSec = Math.max(baseSeconds * 1.15, aerobicFloorSeconds);
  const tempoSec = baseSeconds * 1.05;
  const thresholdSec = baseSeconds;
  const anaerobicSec = baseSeconds * 0.90;

  return {
    recovery: `${formatPace(recoverySec)}/km`,
    easy: `${formatPace(easySec)}/km`,
    aerobic: `${formatPace(aerobicSec)}/km`,
    tempo: `${formatPace(tempoSec)}/km`,
    threshold: `${formatPace(thresholdSec)}/km`,
    anaerobic: `${formatPace(anaerobicSec)}/km`,
  };
}

export function calculateErgPaces(stationTimes: HyroxStationTimes): ErgPaces | null {
  const result: Partial<ErgPaces> = {};

  if (stationTimes.skiErg) {
    const racePace500 = stationTimes.skiErg / 2;
    result.skiErgEasy = `${formatPace(racePace500 * 1.2)}/500m`;
    result.skiErgHard = `${formatPace(racePace500 * 1.05)}/500m`;
    result.skiErgMax = `${formatPace(racePace500)}/500m`;
  }

  if (stationTimes.rowing) {
    const racePace500 = stationTimes.rowing / 2;
    result.rowEasy = `${formatPace(racePace500 * 1.2)}/500m`;
    result.rowHard = `${formatPace(racePace500 * 1.05)}/500m`;
    result.rowMax = `${formatPace(racePace500)}/500m`;
  }

  if (Object.keys(result).length === 0) return null;

  return {
    skiErgEasy: result.skiErgEasy || 'Steady pace',
    skiErgHard: result.skiErgHard || 'Hard effort',
    skiErgMax: result.skiErgMax || 'Max effort',
    rowEasy: result.rowEasy || 'Steady pace',
    rowHard: result.rowHard || 'Hard effort',
    rowMax: result.rowMax || 'Max effort',
  };
}

export function getHyroxWeights(gender: 'male' | 'female', category: HyroxCategory): HyroxWeights {
  if (category === 'pro') {
    if (gender === 'male') {
      return {
        sledPush: '202kg',
        sledPull: '153kg',
        wallBall: '9kg',
        farmersCarry: '2x32kg',
        lunges: '32kg',
      };
    } else {
      return {
        sledPush: '152kg',
        sledPull: '103kg',
        wallBall: '6kg',
        farmersCarry: '2x24kg',
        lunges: '24kg',
      };
    }
  } else {
    if (gender === 'male') {
      return {
        sledPush: '152kg',
        sledPull: '103kg',
        wallBall: '9kg',
        farmersCarry: '2x24kg',
        lunges: '24kg',
      };
    } else {
      return {
        sledPush: '102kg',
        sledPull: '78kg',
        wallBall: '6kg',
        farmersCarry: '2x16kg',
        lunges: '16kg',
      };
    }
  }
}

export function getHyroxStationWeight(stepId: string, weights: HyroxWeights): string | undefined {
  switch (stepId) {
    case 'farmers-carry':
      return weights.farmersCarry;
    case 'wall-balls':
      return weights.wallBall;
    case 'lunges':
    case 'weighted-lunges':
      return weights.lunges;
    case 'sled-push':
      return weights.sledPush;
    case 'sled-pull':
      return weights.sledPull;
    default:
      return undefined;
  }
}

export function applyHyroxWeights(template: string, weights: HyroxWeights): string {
  return template
    .replace('{farmersCarry}', weights.farmersCarry)
    .replace('{wallBall}', weights.wallBall)
    .replace('{lunges}', weights.lunges)
    .replace('{sledPush}', weights.sledPush)
    .replace('{sledPull}', weights.sledPull);
}

export function getGymWeights(gender: 'male' | 'female', fitnessLevel: string): GymWeights {
  if (gender === 'male') {
    const lowMult = fitnessLevel === 'beginner' ? 0.5 : fitnessLevel === 'advanced' || fitnessLevel === 'elite' ? 0.9 : 0.7;
    const highMult = fitnessLevel === 'beginner' ? 0.8 : fitnessLevel === 'advanced' || fitnessLevel === 'elite' ? 1.3 : 1.1;
    return {
      deadlift: `${Math.round(80 * lowMult)}-${Math.round(80 * highMult)}kg`,
      squat: `${Math.round(60 * lowMult)}-${Math.round(60 * highMult)}kg`,
      romanianDeadlift: `${Math.round(50 * lowMult)}-${Math.round(50 * highMult)}kg`,
      gobletSquat: `${Math.round(20 * lowMult)}-${Math.round(20 * highMult)}kg`,
      kettlebellSwing: `${Math.round(24 * lowMult)}-${Math.round(24 * highMult)}kg`,
      benchPress: `${Math.round(50 * lowMult)}-${Math.round(50 * highMult)}kg`,
      overheadPress: `${Math.round(35 * lowMult)}-${Math.round(35 * highMult)}kg`,
      bentOverRow: `${Math.round(40 * lowMult)}-${Math.round(40 * highMult)}kg`,
      powerClean: `${Math.round(50 * lowMult)}-${Math.round(50 * highMult)}kg`,
      dumbbellRow: `${Math.round(25 * lowMult)}-${Math.round(25 * highMult)}kg`,
    };
  } else {
    const lowMult = fitnessLevel === 'beginner' ? 0.5 : fitnessLevel === 'advanced' || fitnessLevel === 'elite' ? 0.9 : 0.7;
    const highMult = fitnessLevel === 'beginner' ? 0.8 : fitnessLevel === 'advanced' || fitnessLevel === 'elite' ? 1.3 : 1.1;
    return {
      deadlift: `${Math.round(50 * lowMult)}-${Math.round(50 * highMult)}kg`,
      squat: `${Math.round(35 * lowMult)}-${Math.round(35 * highMult)}kg`,
      romanianDeadlift: `${Math.round(30 * lowMult)}-${Math.round(30 * highMult)}kg`,
      gobletSquat: `${Math.round(12 * lowMult)}-${Math.round(12 * highMult)}kg`,
      kettlebellSwing: `${Math.round(16 * lowMult)}-${Math.round(16 * highMult)}kg`,
      benchPress: `${Math.round(25 * lowMult)}-${Math.round(25 * highMult)}kg`,
      overheadPress: `${Math.round(20 * lowMult)}-${Math.round(20 * highMult)}kg`,
      bentOverRow: `${Math.round(25 * lowMult)}-${Math.round(25 * highMult)}kg`,
      powerClean: `${Math.round(30 * lowMult)}-${Math.round(30 * highMult)}kg`,
      dumbbellRow: `${Math.round(15 * lowMult)}-${Math.round(15 * highMult)}kg`,
    };
  }
}
