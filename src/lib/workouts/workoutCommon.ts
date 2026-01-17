import { HyroxCategory, HyroxStationTimes, RunningPBs, WorkoutIntensity } from '@/types';
import { generationParams } from './generationParams';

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

export interface StrengthAnthropometrics {
  height?: number; // cm
  weight?: number; // kg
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
  const baseSeconds = getRunningBaseSeconds(pbs);
  if (!baseSeconds) return null;

  const { runningPaceFloors, runningPaceMultipliers } = generationParams;

  // Ensure paces are not faster than their respective floors -> pick the slower (larger seconds)
  const recoverySec = Math.max(baseSeconds * runningPaceMultipliers.recovery, runningPaceFloors.recovery);
  const easySec = Math.max(baseSeconds * runningPaceMultipliers.easy, runningPaceFloors.easy);
  const aerobicSec = Math.max(baseSeconds * runningPaceMultipliers.aerobic, runningPaceFloors.aerobic);
  const tempoSec = baseSeconds * runningPaceMultipliers.tempo;
  const thresholdSec = baseSeconds * runningPaceMultipliers.threshold;
  const anaerobicSec = baseSeconds * runningPaceMultipliers.anaerobic;

  return {
    recovery: `${formatPace(recoverySec)}/km`,
    easy: `${formatPace(easySec)}/km`,
    aerobic: `${formatPace(aerobicSec)}/km`,
    tempo: `${formatPace(tempoSec)}/km`,
    threshold: `${formatPace(thresholdSec)}/km`,
    anaerobic: `${formatPace(anaerobicSec)}/km`,
  };
}

function getRunningBaseSeconds(pbs: RunningPBs): number | null {
  if (pbs.fiveKm) {
    // Use 5km PB per-km then apply optional fallback multiplier
    return (pbs.fiveKm / 5) * (generationParams.runningBaseMultipliers.fiveKmFallback ?? 1);
  }
  if (pbs.tenKm) {
    // Use 10km PB per-km then apply optional fallback multiplier
    return (pbs.tenKm / 10) * (generationParams.runningBaseMultipliers.tenKmFallback ?? 1);
  }
  if (pbs.oneKm) {
    // 1km PB tends to be much faster; apply conservative multiplier
    return pbs.oneKm * generationParams.runningBaseMultipliers.oneKmFallback;
  }
  return null;
}

export function getRunningFitnessMultiplier(pbs?: RunningPBs): number {
  if (!pbs) return 1;
  const baseSeconds = getRunningBaseSeconds(pbs);
  if (!baseSeconds) return 1;

  for (const band of generationParams.runningFitnessBands) {
    if (baseSeconds <= band.maxBaseSecondsPerKm) return band.multiplier;
  }

  return 1;
}

export function calculateErgPaces(stationTimes: HyroxStationTimes): ErgPaces | null {
  const result: Partial<ErgPaces> = {};

  if (stationTimes.skiErg) {
    const racePace500 = stationTimes.skiErg / 2;
    result.skiErgEasy = `${formatPace(racePace500 * generationParams.ergPaceMultipliers.easy)}/500m`;
    result.skiErgHard = `${formatPace(racePace500 * generationParams.ergPaceMultipliers.hard)}/500m`;
    result.skiErgMax = `${formatPace(racePace500 * generationParams.ergPaceMultipliers.max)}/500m`;
  }

  if (stationTimes.rowing) {
    const racePace500 = stationTimes.rowing / 2;
    result.rowEasy = `${formatPace(racePace500 * generationParams.ergPaceMultipliers.easy)}/500m`;
    result.rowHard = `${formatPace(racePace500 * generationParams.ergPaceMultipliers.hard)}/500m`;
    result.rowMax = `${formatPace(racePace500 * generationParams.ergPaceMultipliers.max)}/500m`;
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

export function getErgPaceForStep(
  stepId: string,
  ergPaces: ErgPaces | null,
  intensity: WorkoutIntensity
): string | undefined {
  if (!ergPaces) return undefined;

  const paceKey = intensity === 'max'
    ? 'max'
    : intensity === 'high'
      ? 'hard'
      : 'easy';

  if (stepId === 'ski-erg') {
    return paceKey === 'max' ? ergPaces.skiErgMax
      : paceKey === 'hard' ? ergPaces.skiErgHard
      : ergPaces.skiErgEasy;
  }

  if (stepId === 'rowing' || stepId === 'row') {
    return paceKey === 'max' ? ergPaces.rowMax
      : paceKey === 'hard' ? ergPaces.rowHard
      : ergPaces.rowEasy;
  }

  return undefined;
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

export function getGymWeights(
  gender: 'male' | 'female',
  fitnessLevel: string,
  anthropometrics?: StrengthAnthropometrics
): GymWeights {
  const weight = anthropometrics?.weight;
  const height = anthropometrics?.height;

  if (weight) {
    const levelMultiplier = generationParams.strengthLevelMultipliers[fitnessLevel as keyof typeof generationParams.strengthLevelMultipliers] ?? 1.0;

    const bmiMultiplier = height
      ? (() => {
        const bmi = weight / Math.pow(height / 100, 2);
        if (bmi < generationParams.bmiMultipliers.lowBmi) return generationParams.bmiMultipliers.lowMultiplier;
        if (bmi > generationParams.bmiMultipliers.highBmi) return generationParams.bmiMultipliers.highMultiplier;
        return generationParams.bmiMultipliers.neutralMultiplier;
      })()
      : generationParams.bmiMultipliers.neutralMultiplier;

    const baseMultipliers = generationParams.gymWeightBaseMultipliers[gender];

    const formatLoad = (value: number) => {
      const rounded = Math.round(value / generationParams.gymWeightRoundingIncrementKg) * generationParams.gymWeightRoundingIncrementKg;
      return Number.isInteger(rounded) ? `${rounded}` : `${rounded.toFixed(1)}`;
    };

    const rangeFor = (low: number, high: number) => {
      const scaledLow = low * weight * levelMultiplier * bmiMultiplier;
      const scaledHigh = high * weight * levelMultiplier * bmiMultiplier;
      return `${formatLoad(scaledLow)}-${formatLoad(scaledHigh)}kg`;
    };

    return {
      deadlift: rangeFor(baseMultipliers.deadlift[0], baseMultipliers.deadlift[1]),
      squat: rangeFor(baseMultipliers.squat[0], baseMultipliers.squat[1]),
      romanianDeadlift: rangeFor(baseMultipliers.romanianDeadlift[0], baseMultipliers.romanianDeadlift[1]),
      gobletSquat: rangeFor(baseMultipliers.gobletSquat[0], baseMultipliers.gobletSquat[1]),
      kettlebellSwing: rangeFor(baseMultipliers.kettlebellSwing[0], baseMultipliers.kettlebellSwing[1]),
      benchPress: rangeFor(baseMultipliers.benchPress[0], baseMultipliers.benchPress[1]),
      overheadPress: rangeFor(baseMultipliers.overheadPress[0], baseMultipliers.overheadPress[1]),
      bentOverRow: rangeFor(baseMultipliers.bentOverRow[0], baseMultipliers.bentOverRow[1]),
      powerClean: rangeFor(baseMultipliers.powerClean[0], baseMultipliers.powerClean[1]),
      dumbbellRow: rangeFor(baseMultipliers.dumbbellRow[0], baseMultipliers.dumbbellRow[1]),
    };
  }

  const fallbackMultipliers = generationParams.gymWeightFallbackFitnessMultipliers[fitnessLevel as keyof typeof generationParams.gymWeightFallbackFitnessMultipliers]
    || generationParams.gymWeightFallbackFitnessMultipliers.intermediate;
  const baseLoads = generationParams.gymWeightFallbackBaseLoads[gender];
  const lowMult = fallbackMultipliers.low;
  const highMult = fallbackMultipliers.high;

  return {
    deadlift: `${Math.round(baseLoads.deadlift * lowMult)}-${Math.round(baseLoads.deadlift * highMult)}kg`,
    squat: `${Math.round(baseLoads.squat * lowMult)}-${Math.round(baseLoads.squat * highMult)}kg`,
    romanianDeadlift: `${Math.round(baseLoads.romanianDeadlift * lowMult)}-${Math.round(baseLoads.romanianDeadlift * highMult)}kg`,
    gobletSquat: `${Math.round(baseLoads.gobletSquat * lowMult)}-${Math.round(baseLoads.gobletSquat * highMult)}kg`,
    kettlebellSwing: `${Math.round(baseLoads.kettlebellSwing * lowMult)}-${Math.round(baseLoads.kettlebellSwing * highMult)}kg`,
    benchPress: `${Math.round(baseLoads.benchPress * lowMult)}-${Math.round(baseLoads.benchPress * highMult)}kg`,
    overheadPress: `${Math.round(baseLoads.overheadPress * lowMult)}-${Math.round(baseLoads.overheadPress * highMult)}kg`,
    bentOverRow: `${Math.round(baseLoads.bentOverRow * lowMult)}-${Math.round(baseLoads.bentOverRow * highMult)}kg`,
    powerClean: `${Math.round(baseLoads.powerClean * lowMult)}-${Math.round(baseLoads.powerClean * highMult)}kg`,
    dumbbellRow: `${Math.round(baseLoads.dumbbellRow * lowMult)}-${Math.round(baseLoads.dumbbellRow * highMult)}kg`,
  };
}

export function getScaledStrengthReps(
  stepId: string,
  reps: string | undefined,
  fitnessLevel: string
): string | undefined {
  const baseReps = generationParams.strengthBaseRepsByStepId?.[stepId];
  if (baseReps == null && !reps) return undefined;

  const multiplier = generationParams.strengthRepMultipliers[
    fitnessLevel as keyof typeof generationParams.strengthRepMultipliers
  ] ?? 1;

  if (typeof baseReps === 'number') {
    const scaledBase = Math.max(1, Math.round(baseReps * multiplier));
    if (!reps) return String(scaledBase);

    const replaceTarget = reps.match(/(\d+)/);
    return replaceTarget ? reps.replace(replaceTarget[1], String(scaledBase)) : reps;
  }

  if (!reps) return undefined;

  const rangeMatch = reps.match(/(\d+)\s*-\s*(\d+)/);
  if (rangeMatch) {
    const low = Math.max(1, Math.round(Number(rangeMatch[1]) * multiplier));
    const high = Math.max(low, Math.round(Number(rangeMatch[2]) * multiplier));
    return reps.replace(rangeMatch[0], `${low}-${high}`);
  }

  const singleMatch = reps.match(/(\d+)/);
  if (!singleMatch) return reps;

  const scaled = Math.max(1, Math.round(Number(singleMatch[1]) * multiplier));
  return reps.replace(singleMatch[1], String(scaled));
}
