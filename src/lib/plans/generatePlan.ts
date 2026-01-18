/**
 * Training Plan Generator
 * 
 * Main entry point for generating multi-week training plans.
 * Uses shared workout generators from workouts folder for consistency
 * with custom workout generation.
 * 
 * Special workouts (recovery, race day, taper) are unique to plans.
 */

import { UserProfile, TrainingPlan, Workout, TrainingPlanConfig, RunningPBs, HyroxStationTimes } from '@/types';
import { addDays, startOfDay } from 'date-fns';
import { calculateErgPaces, calculateTrainingPaces, getRunningFitnessMultiplier } from '@/lib/workouts/workoutCommon';
import { generationParams } from '@/lib/workouts/generationParams';

// Import shared workout builders (same as custom workouts use)
import { 
  buildRunWorkout, 
  buildHyroxWorkout, 
  buildStrengthWorkout 
} from '@/lib/workouts/planBuilders';

// Import special workouts (unique to plans)
import { 
  buildRecoveryWorkout, 
  buildRaceDayWorkout, 
  buildTaperWorkout,
  buildRestDayBlocks,
  buildSimpleRestBlock,
} from '@/lib/workouts/specialWorkouts';

import { getFitnessLevel, getHyroxPB, type FitnessLevel } from './config/fitnessLevels';

// Import schedule
import { getWeeklyWorkoutSchedule, ScheduleWorkoutType } from './schedules/weeklySchedule';

// Import utilities
import { 
  getFocusForWeek, 
  getNotesForWeek, 
  getWeekPhase,
  isRecoveryWeek,
  isTaperWeek as checkIsTaperWeek,
  getWeekMultiplier,
} from './utils/weekHelpers';
import {
  isSameDate,
  getDaysInWeek1,
  calculateRaceDate,
  getWeekStartDate,
  getDaysInWeek,
  getScheduleIndex,
  getDayName,
} from './utils/dateHelpers';

/**
 * Generate a complete training plan
 */
export function generateTrainingPlan(profile: UserProfile, config: TrainingPlanConfig): TrainingPlan[] {
  const plans: TrainingPlan[] = [];
  const weeksToGenerate = Math.min(config.weeksUntilRace || 12, 16);
  const startDate = startOfDay(new Date());

  // Calculate week structure
  const daysInWeek1 = getDaysInWeek1(startDate);
  
  // Calculate race dates
  const raceDate = calculateRaceDate(startDate, daysInWeek1, weeksToGenerate, config.raceDate);
  const dayBeforeRace = addDays(raceDate, -1); // Friday
  const dayAfterRace = addDays(raceDate, 1); // Sunday
  
  // Calculate paces from PBs
  const trainingPaces = profile.runningPBs ? calculateTrainingPaces(profile.runningPBs) : null;
  const ergPaces = profile.stationTimes ? calculateErgPaces(profile.stationTimes) : null;
  const runFitnessMultiplier = getRunningFitnessMultiplier(profile.runningPBs);
  
  // Determine fitness level
  const hyroxPB = getHyroxPB(config.category, profile.hyroxOpenPB, profile.hyroxProPB);
  const fitnessLevel = getFitnessLevel(hyroxPB);
  
  // Calculate fitness multiplier
  let fitnessMultiplier = generationParams.planFitnessMultipliers[fitnessLevel as keyof typeof generationParams.planFitnessMultipliers] || 0.9;
  if (config.category === 'pro') {
    fitnessMultiplier *= generationParams.planDurationMultipliers.proCategoryBonus;
  }

  // Get base durations for this availability
  const durations = generationParams.planBaseDurations[config.weeklyAvailability];

  // Generate each week
  for (let week = 1; week <= weeksToGenerate; week++) {
    const isRecovery = isRecoveryWeek(week);
    const isTaper = checkIsTaperWeek(week, weeksToGenerate);
    const weekMultiplier = getWeekMultiplier(week, weeksToGenerate);
    const weekPhase = getWeekPhase(week, weeksToGenerate);
    
    const workouts: Workout[] = [];
    // Make a shallow copy so we can adjust the first-week schedule if needed
    const weekSchedule = getWeeklyWorkoutSchedule(config.weeklyAvailability, week, isTaper).slice();
    
    // Calculate week dates
    const weekStartDate = getWeekStartDate(week, startDate, daysInWeek1);
    const daysInThisWeek = getDaysInWeek(week, daysInWeek1);

    // Generate workout for each day
    for (let dayOffset = 0; dayOffset < daysInThisWeek; dayOffset++) {
      const workoutDate = addDays(weekStartDate, dayOffset);
      const scheduleIndex = getScheduleIndex(workoutDate.getDay());
      // If this is the very first day of the plan, ensure it is not a rest day.
      // If schedule places a rest on the start date, rotate the first-week schedule
      // within the available first-week days so the first non-rest falls on the start date.
      if (week === 1 && dayOffset === 0 && weekSchedule[scheduleIndex] === 'rest') {
        // Find the first non-rest index within this first partial week
        let swapIndex: number | null = null;
        for (let look = 0; look < daysInThisWeek; look++) {
          const lookDate = addDays(weekStartDate, look);
          const lookIdx = getScheduleIndex(lookDate.getDay());
          if (weekSchedule[lookIdx] && weekSchedule[lookIdx] !== 'rest') {
            swapIndex = lookIdx;
            break;
          }
        }

        if (swapIndex !== null) {
          // swap entries so the start date gets the non-rest workout
          const tmp = weekSchedule[scheduleIndex];
          weekSchedule[scheduleIndex] = weekSchedule[swapIndex];
          weekSchedule[swapIndex] = tmp;
        }
      }

      const workoutType = weekSchedule[scheduleIndex] || 'rest';
      const day = getDayName(workoutDate);

      // Build the workout
      const workout = buildWorkoutForDay({
        workoutType,
        day,
        workoutDate,
        week,
        dayOffset,
        raceDate,
        dayBeforeRace,
        dayAfterRace,
        trainingPaces,
        ergPaces,
        fitnessLevel,
        fitnessMultiplier,
        runFitnessMultiplier,
        weekMultiplier,
        weekPhase,
        durations,
        profile,
        config,
      });

      workouts.push(workout);
    }

    // Calculate total volume and add week to plan
    const totalVolume = workouts.reduce((sum, w) => sum + w.duration, 0);

    plans.push({
      id: `plan-week-${week}`,
      weekNumber: week,
      focus: getFocusForWeek(week, weeksToGenerate),
      workouts: workouts.sort((a, b) => (a.date?.getTime() || 0) - (b.date?.getTime() || 0)),
      totalVolume,
      notes: getNotesForWeek(week, isRecovery),
      startDate: weekStartDate,
    });
  }

  return plans;
}

/**
 * Context for building a single day's workout
 */
interface WorkoutDayContext {
  workoutType: ScheduleWorkoutType;
  day: string;
  workoutDate: Date;
  week: number;
  dayOffset: number;
  raceDate: Date;
  dayBeforeRace: Date;
  dayAfterRace: Date;
  trainingPaces: ReturnType<typeof calculateTrainingPaces>;
  ergPaces: ReturnType<typeof calculateErgPaces>;
  fitnessLevel: FitnessLevel;
  fitnessMultiplier: number;
  runFitnessMultiplier: number;
  weekMultiplier: number;
  weekPhase: 'base' | 'build' | 'peak';
  durations: { run: number; strength: number; hyrox: number };
  profile: UserProfile;
  config: TrainingPlanConfig;
}

/**
 * Build a workout for a specific day
 */
function buildWorkoutForDay(ctx: WorkoutDayContext): Workout {
  const {
    workoutType,
    day,
    workoutDate,
    week,
    dayOffset,
    raceDate,
    dayBeforeRace,
    dayAfterRace,
    trainingPaces,
    ergPaces,
    fitnessLevel,
    fitnessMultiplier,
    runFitnessMultiplier,
    weekMultiplier,
    weekPhase,
    durations,
    profile,
    config,
  } = ctx;

  const workoutId = `w${week}-${dayOffset + 1}`;

  // Check for race-related special days
  const isRaceDay = isSameDate(workoutDate, raceDate);
  const isDayBeforeRace = isSameDate(workoutDate, dayBeforeRace);
  const isDayAfterRace = isSameDate(workoutDate, dayAfterRace);

  // Race day
  if (isRaceDay) {
    const raceData = buildRaceDayWorkout(profile.gender, config.category, trainingPaces, ergPaces);
    const raceDuration = estimateRaceDayDurationMinutes(profile, config, fitnessLevel);
    return {
      id: workoutId,
      day,
      date: workoutDate,
      type: 'hyrox-specific',
      title: raceData.title,
      duration: raceDuration,
      description: raceData.description,
      intensity: 'max',
      blocks: raceData.blocks,
    };
  }

  // Day before race (Friday)
  if (isDayBeforeRace) {
    const taperData = buildTaperWorkout('rest-before-race', trainingPaces);
    return {
      id: workoutId,
      day,
      date: workoutDate,
      type: 'rest',
      title: taperData.title,
      duration: 0,
      description: taperData.description,
      intensity: 'low',
      blocks: taperData.blocks,
    };
  }

  // Day after race (Sunday)
  if (isDayAfterRace) {
    return {
      id: workoutId,
      day,
      date: workoutDate,
      type: 'rest',
      title: 'Rest Day',
      duration: 0,
      description: 'Complete rest for optimal recovery',
      intensity: 'low',
      blocks: buildRestDayBlocks(),
    };
  }

  // Regular workout based on schedule type
  return buildScheduledWorkout(workoutType, {
    workoutId,
    day,
    workoutDate,
    trainingPaces,
    ergPaces,
    fitnessLevel,
    fitnessMultiplier,
    runFitnessMultiplier,
    weekMultiplier,
    weekPhase,
    durations,
    profile,
    config,
  });
}

/**
 * Build a workout based on schedule type
 */
function buildScheduledWorkout(
  workoutType: ScheduleWorkoutType,
  ctx: {
    workoutId: string;
    day: string;
    workoutDate: Date;
    trainingPaces: ReturnType<typeof calculateTrainingPaces>;
    ergPaces: ReturnType<typeof calculateErgPaces>;
    fitnessLevel: FitnessLevel;
    fitnessMultiplier: number;
    runFitnessMultiplier: number;
    weekMultiplier: number;
    weekPhase: 'base' | 'build' | 'peak';
    durations: { run: number; strength: number; hyrox: number };
    profile: UserProfile;
    config: TrainingPlanConfig;
  }
): Workout {
  const {
    workoutId,
    day,
    workoutDate,
    trainingPaces,
    ergPaces,
    fitnessLevel,
    fitnessMultiplier,
    runFitnessMultiplier,
    weekMultiplier,
    weekPhase,
    durations,
    profile,
    config,
  } = ctx;

  // REST
  if (workoutType === 'rest') {
    return {
      id: workoutId,
      day,
      date: workoutDate,
      type: 'rest',
      title: 'Rest Day',
      duration: 0,
      description: 'Complete rest for optimal recovery',
      intensity: 'low',
      blocks: buildRestDayBlocks(),
    };
  }

  // RECOVERY
  if (workoutType === 'recovery') {
    const recoveryData = buildRecoveryWorkout();
    return {
      id: workoutId,
      day,
      date: workoutDate,
      type: 'recovery',
      title: recoveryData.title,
      duration: 45,
      description: recoveryData.description,
      intensity: 'low',
      blocks: recoveryData.blocks,
    };
  }

  // RUNNING WORKOUTS - Use shared generators
  if (['easy', 'aerobic', 'tempo', 'long', 'fartlek'].includes(workoutType)) {
    const runType = workoutType as 'easy' | 'aerobic' | 'tempo' | 'long' | 'fartlek';
    const typeMultiplier = generationParams.runTypeMultipliers[runType] || 1.0;
    const runDuration = Math.round(
      durations.run * typeMultiplier * weekMultiplier * fitnessMultiplier * runFitnessMultiplier
    );
    const runData = buildRunWorkout(runType, runDuration, trainingPaces, fitnessLevel);
    
    return {
      id: workoutId,
      day,
      date: workoutDate,
      type: 'run',
      title: runData.title,
      duration: runDuration,
      description: runData.description,
      intensity: runData.intensity,
      paceGuidance: runData.paceGuidance,
      blocks: runData.blocks,
    };
  }

  // HYROX WORKOUTS - Use shared generators
  if (workoutType.startsWith('hyrox')) {
    const hyroxType = workoutType === 'hyrox-stations' ? 'stations' 
      : workoutType === 'hyrox-circuit' ? 'circuit'
      : workoutType === 'hyrox-endurance' ? 'endurance-mix'
      : weekPhase === 'peak' ? 'race-prep' : 'stations';
    
    const hyroxDuration = Math.round(durations.hyrox * weekMultiplier * fitnessMultiplier);
    const hyroxData = buildHyroxWorkout(
      hyroxType, 
      hyroxDuration, 
      ergPaces, 
      trainingPaces, 
      weekPhase, 
      profile.gender, 
      config.category, 
      fitnessLevel
    );
    
    return {
      id: workoutId,
      day,
      date: workoutDate,
      type: 'hyrox-specific',
      title: hyroxData.title,
      duration: hyroxDuration,
      description: hyroxData.description,
      intensity: 'high',
      blocks: hyroxData.blocks,
    };
  }

  // STRENGTH WORKOUTS - Use shared generators
  if (workoutType.startsWith('strength')) {
    const focus = workoutType === 'strength-lower' ? 'lower'
      : workoutType === 'strength-upper' ? 'upper'
      : workoutType === 'strength-power' ? 'power'
      : workoutType === 'strength-functional' ? 'hyrox-functional'
      : 'full';
    
    const strengthDuration = Math.round(durations.strength * weekMultiplier * fitnessMultiplier);
    const strengthData = buildStrengthWorkout(
      focus, 
      strengthDuration, 
      fitnessLevel, 
      profile.gender, 
      config.category,
      {
        height: profile.height,
        weight: profile.weight,
      }
    );
    
    return {
      id: workoutId,
      day,
      date: workoutDate,
      type: 'strength',
      title: strengthData.title,
      duration: strengthDuration,
      description: strengthData.description,
      intensity: focus === 'power' ? 'high' : 'moderate',
      blocks: strengthData.blocks,
    };
  }

  // DEFAULT: Rest for unrecognized types
  return {
    id: workoutId,
    day,
    date: workoutDate,
    type: 'rest',
    title: 'Rest Day',
    duration: 0,
    description: 'Complete rest',
    intensity: 'low',
    blocks: buildSimpleRestBlock(),
  };
}

function estimateRaceDayDurationMinutes(
  profile: UserProfile,
  config: TrainingPlanConfig,
  fitnessLevel: FitnessLevel
): number {
  const hyroxPB = getHyroxPB(config.category, profile.hyroxOpenPB, profile.hyroxProPB);
  if (hyroxPB) {
    return Math.round(hyroxPB / 60);
  }

  const baseSeconds = getRunningBaseSecondsFromPBs(profile.runningPBs);
  const runPaceSeconds = baseSeconds ?? FALLBACK_RUN_PACE_SECONDS[fitnessLevel];
  const runSeconds = runPaceSeconds * 8; // 8km run total

  const stationSeconds = estimateStationSeconds(profile.stationTimes, fitnessLevel);

  const transitionSeconds = 6 * 60; // conservative Roxzone + transitions buffer
  const totalSeconds = runSeconds + stationSeconds + transitionSeconds;

  return Math.max(30, Math.round(totalSeconds / 60));
}

const FALLBACK_RUN_PACE_SECONDS: Record<FitnessLevel, number> = {
  beginner: 6 * 60 + 30,
  intermediate: 5 * 60 + 45,
  advanced: 5 * 60,
  elite: 4 * 60 + 30,
};

const FALLBACK_STATION_SECONDS: Record<FitnessLevel, number> = {
  beginner: 4 * 60 + 30,
  intermediate: 3 * 60 + 30,
  advanced: 3 * 60,
  elite: 2 * 60 + 30,
};

function estimateStationSeconds(
  stationTimes: HyroxStationTimes | undefined,
  fitnessLevel: FitnessLevel
): number {
  const stationKeys: (keyof HyroxStationTimes)[] = [
    'skiErg',
    'sledPush',
    'sledPull',
    'burpeeBroadJump',
    'rowing',
    'farmersCarry',
    'lunges',
    'wallBalls',
  ];

  let providedCount = 0;
  let providedSeconds = 0;

  if (stationTimes) {
    for (const key of stationKeys) {
      const value = stationTimes[key];
      if (typeof value === 'number' && value > 0) {
        providedCount += 1;
        providedSeconds += value;
      }
    }
  }

  const missingCount = stationKeys.length - providedCount;
  return providedSeconds + missingCount * FALLBACK_STATION_SECONDS[fitnessLevel];
}

function getRunningBaseSecondsFromPBs(pbs?: RunningPBs): number | null {
  if (!pbs) return null;

  if (pbs.fiveKm) {
    return (pbs.fiveKm / 5) * (generationParams.runningBaseMultipliers.fiveKmFallback ?? 1);
  }
  if (pbs.tenKm) {
    return (pbs.tenKm / 10) * (generationParams.runningBaseMultipliers.tenKmFallback ?? 1);
  }
  if (pbs.oneKm) {
    return pbs.oneKm * generationParams.runningBaseMultipliers.oneKmFallback;
  }
  return null;
}
