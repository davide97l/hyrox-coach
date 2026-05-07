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

type WorkoutCategory = 'rest' | 'recovery' | 'run' | 'strength' | 'hyrox';

function getWorkoutCategory(workoutType: ScheduleWorkoutType): WorkoutCategory {
  if (workoutType === 'rest') return 'rest';
  if (workoutType === 'recovery') return 'recovery';
  if (workoutType.startsWith('strength')) return 'strength';
  if (workoutType.startsWith('hyrox')) return 'hyrox';
  return 'run';
}

function isPrimaryEligibleForDoubleDay(workoutType: ScheduleWorkoutType): boolean {
  return workoutType !== 'rest' && workoutType !== 'recovery';
}

/**
 * Selects and sanitizes an optional secondary workout for a double day.
 * Balances run/strength/hyrox pairings, honors recovery-week intensity rules,
 * and avoids repeating yesterday's primary or secondary choices.
 */
function selectSecondaryWorkoutType(params: {
  workoutType: ScheduleWorkoutType;
  weekPhase: 'base' | 'build' | 'peak';
  isRecovery: boolean;
  prevPrimaryType: ScheduleWorkoutType | null;
  prevSecondaryType: ScheduleWorkoutType | null;
}): ScheduleWorkoutType | null {
  const { workoutType, weekPhase, isRecovery, prevPrimaryType, prevSecondaryType } = params;
  const primaryCategory = getWorkoutCategory(workoutType);

  let secondaryType: ScheduleWorkoutType | null = null;
  if (primaryCategory === 'run') {
    if ((workoutType === 'easy' || workoutType === 'aerobic') && weekPhase === 'build') {
      secondaryType = 'hyrox-stations';
    } else {
      secondaryType = 'strength-upper';
    }
  } else if (primaryCategory === 'strength') {
    if (workoutType !== 'strength-power') {
      secondaryType = weekPhase === 'base' ? 'easy' : 'hyrox-stations';
    }
  } else if (primaryCategory === 'hyrox') {
    if (workoutType !== 'hyrox-circuit' && workoutType !== 'hyrox-endurance') {
      secondaryType = 'strength-upper';
    }
  }

  if (!secondaryType || secondaryType === workoutType) return null;

  if (isRecovery) {
    secondaryType = primaryCategory === 'run' ? 'recovery' : 'easy';
  }

  if (secondaryType === prevPrimaryType || secondaryType === prevSecondaryType) {
    secondaryType = getNextDifferentTypeInCategory(secondaryType, weekPhase);
  }

  const duplicates = new Set<ScheduleWorkoutType | null>([
    workoutType,
    prevPrimaryType,
    prevSecondaryType,
  ]);

  if (duplicates.has(secondaryType) || secondaryType === 'rest') {
    return null;
  }

  return secondaryType;
}

/**
 * Normalize the primary schedule type for a day based on context.
 * Handles rest/recovery adjacency, phase-specific intensity caps, and
 * prevents exact back-to-back repeats of the same non-rest workout.
 */
function normalizeWorkoutType(params: {
  workoutType: ScheduleWorkoutType;
  prevPrimaryType: ScheduleWorkoutType | null;
  nextPlannedType: ScheduleWorkoutType | null;
  weekPhase: 'base' | 'build' | 'peak';
  isRecovery: boolean;
  isTaper: boolean;
}): ScheduleWorkoutType {
  const { prevPrimaryType, nextPlannedType, weekPhase, isRecovery, isTaper } = params;
  let workoutType = params.workoutType;

  if (workoutType === 'rest' && (prevPrimaryType === 'recovery' || nextPlannedType === 'recovery')) {
    workoutType = 'recovery';
  }

  if (workoutType === 'recovery' && prevPrimaryType === 'rest') {
    workoutType = weekPhase === 'base' ? 'easy' : 'aerobic';
  }

  if (weekPhase === 'base' && workoutType === 'intervals') {
    workoutType = 'fartlek';
  }

  if (weekPhase === 'base' && workoutType === 'tempo') {
    workoutType = 'aerobic';
  }

  if ((isRecovery || isTaper) && (workoutType === 'intervals' || workoutType === 'tempo' || workoutType === 'fartlek')) {
    workoutType = 'aerobic';
  }

  if (
    prevPrimaryType &&
    workoutType === prevPrimaryType &&
    workoutType !== 'rest' &&
    workoutType !== 'recovery'
  ) {
    workoutType = getNextDifferentTypeInCategory(workoutType, weekPhase);
  }

  return workoutType;
}

/**
 * Rotate within the same category (run / hyrox / strength) to find a
 * different workout type, respecting phase (e.g. no intervals in base).
 * Used to avoid identical consecutive primaries or secondaries.
 */
function getNextDifferentTypeInCategory(
  current: ScheduleWorkoutType,
  weekPhase: 'base' | 'build' | 'peak'
): ScheduleWorkoutType {
  const runOrder: ScheduleWorkoutType[] = ['easy', 'aerobic', 'tempo', 'intervals', 'fartlek', 'long'];
  const hyroxOrder: ScheduleWorkoutType[] = ['hyrox-stations', 'hyrox-endurance', 'hyrox-circuit'];
  const strengthOrder: ScheduleWorkoutType[] = ['strength-upper', 'strength-lower', 'strength-full', 'strength-functional', 'strength-power'];

  const category = getWorkoutCategory(current);

  const isAllowedRun = (type: ScheduleWorkoutType) => {
    if (type === 'intervals') return weekPhase !== 'base';
    return true;
  };

  const rotate = (order: ScheduleWorkoutType[], predicate?: (t: ScheduleWorkoutType) => boolean) => {
    const idx = Math.max(0, order.indexOf(current));
    for (let i = 1; i <= order.length; i++) {
      const next = order[(idx + i) % order.length];
      if (next !== current && (!predicate || predicate(next))) return next;
    }
    return current;
  };

  if (category === 'run') return rotate(runOrder, isAllowedRun);
  if (category === 'hyrox') return rotate(hyroxOrder);
  if (category === 'strength') return rotate(strengthOrder);
  return current;
}

/**
 * Pick which day offsets in a week should get optional double sessions.
 * Scores candidate days based on surrounding rest/recovery and strength bias,
 * limits count by availability, allows fewer doubles in recovery weeks, and
 * keeps double days spaced apart.
 */
function getDoubleDayOffsets(params: {
  enableDoubleDays: boolean;
  weeklyAvailability: number;
  isRecovery: boolean;
  isTaper: boolean;
  weekSchedule: ScheduleWorkoutType[];
  weekStartDate: Date;
  daysInThisWeek: number;
  raceDate: Date;
  dayBeforeRace: Date;
  dayAfterRace: Date;
}): number[] {
  const {
    enableDoubleDays,
    weeklyAvailability,
    isRecovery,
    isTaper,
    weekSchedule,
    weekStartDate,
    daysInThisWeek,
    raceDate,
    dayBeforeRace,
    dayAfterRace,
  } = params;

  if (!enableDoubleDays) return [];
  if (isTaper) return [];

  const candidates: { dayOffset: number; score: number }[] = [];

  for (let dayOffset = 0; dayOffset < daysInThisWeek; dayOffset++) {
    const workoutDate = addDays(weekStartDate, dayOffset);
    if (
      isSameDate(workoutDate, raceDate) ||
      isSameDate(workoutDate, dayBeforeRace) ||
      isSameDate(workoutDate, dayAfterRace)
    ) {
      continue;
    }

    const scheduleIndex = getScheduleIndex(workoutDate.getDay());
    const primaryType = weekSchedule[scheduleIndex] || 'rest';
    if (!isPrimaryEligibleForDoubleDay(primaryType)) continue;

    let score = 0;
    const prevDate = addDays(workoutDate, -1);
    const nextDate = addDays(workoutDate, 1);
    if (dayOffset > 0) {
      const prevType = weekSchedule[getScheduleIndex(prevDate.getDay())] || 'rest';
      if (prevType === 'rest' || prevType === 'recovery') score += 1;
    }
    if (dayOffset < daysInThisWeek - 1) {
      const nextType = weekSchedule[getScheduleIndex(nextDate.getDay())] || 'rest';
      if (nextType === 'rest' || nextType === 'recovery') score += 2;
    }
    if (getWorkoutCategory(primaryType) === 'strength') score += 1;

    candidates.push({ dayOffset, score });
  }

  if (candidates.length === 0) return [];

  const baseMaxDoubleDays =
    weeklyAvailability >= 7 ? 4 : weeklyAvailability >= 5 ? 3 : weeklyAvailability >= 4 ? 3 : 2;
  const maxDoubleDays = Math.min(
    candidates.length,
    isRecovery ? (weeklyAvailability >= 6 ? 2 : 1) : baseMaxDoubleDays
  );

  const sorted = candidates
    .slice()
    .sort((a, b) => (b.score - a.score) || (a.dayOffset - b.dayOffset));

  const selected: number[] = [];
  for (const candidate of sorted) {
    if (selected.length >= maxDoubleDays) break;
    if (selected.some(offset => Math.abs(offset - candidate.dayOffset) <= 1)) continue;
    selected.push(candidate.dayOffset);
  }

  return selected.sort((a, b) => a - b);
}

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
  let prevPrimaryType: ScheduleWorkoutType | null = null;
  let prevSecondaryType: ScheduleWorkoutType | null = null;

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

    if (week === 1) {
      const firstIndex = getScheduleIndex(weekStartDate.getDay());
      if (weekSchedule[firstIndex] === 'rest' || weekSchedule[firstIndex] === 'recovery') {
        let swapIndex: number | null = null;
        for (let i = 0; i < weekSchedule.length; i++) {
          if (weekSchedule[i] && weekSchedule[i] !== 'rest' && weekSchedule[i] !== 'recovery') {
            swapIndex = i;
            break;
          }
        }

        if (swapIndex !== null) {
          const tmp = weekSchedule[firstIndex];
          weekSchedule[firstIndex] = weekSchedule[swapIndex];
          weekSchedule[swapIndex] = tmp;
        } else {
          weekSchedule[firstIndex] = weekPhase === 'base' ? 'easy' : 'aerobic';
        }
      }
    }

    const doubleDayOffsets = new Set(getDoubleDayOffsets({
      enableDoubleDays: Boolean(config.enableDoubleDays),
      weeklyAvailability: config.weeklyAvailability,
      isRecovery,
      isTaper,
      weekSchedule,
      weekStartDate,
      daysInThisWeek,
      raceDate,
      dayBeforeRace,
      dayAfterRace,
    }));

    // Generate workout for each day
    for (let dayOffset = 0; dayOffset < daysInThisWeek; dayOffset++) {
      const workoutDate = addDays(weekStartDate, dayOffset);
      const scheduleIndex = getScheduleIndex(workoutDate.getDay());
      let workoutType = weekSchedule[scheduleIndex] || 'rest';
      const day = getDayName(workoutDate);
      const nextPlannedType: ScheduleWorkoutType | null =
        dayOffset < daysInThisWeek - 1
          ? (weekSchedule[getScheduleIndex(addDays(workoutDate, 1).getDay())] || 'rest')
          : null;

      workoutType = normalizeWorkoutType({
        workoutType,
        prevPrimaryType,
        nextPlannedType,
        weekPhase,
        isRecovery,
        isTaper,
      });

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

      let didAddSecondary = false;
      let finalSecondaryType: ScheduleWorkoutType | null = null;

      if (doubleDayOffsets.has(dayOffset)) {
        finalSecondaryType = selectSecondaryWorkoutType({
          workoutType,
          weekPhase,
          isRecovery,
          prevPrimaryType,
          prevSecondaryType,
        });

        if (finalSecondaryType) {
          const secondaryWeekMultiplier = isRecovery ? weekMultiplier * 0.7 : weekMultiplier;
          const secondaryWorkout = buildScheduledWorkout(finalSecondaryType, {
            workoutId: `w${week}-${dayOffset + 1}-2`,
            day,
            workoutDate,
            trainingPaces,
            ergPaces,
            fitnessLevel,
            fitnessMultiplier,
            runFitnessMultiplier,
            weekMultiplier: secondaryWeekMultiplier,
            weekPhase,
            durations,
            profile,
            config,
          });
          secondaryWorkout.isOptional = true;
          workouts.push(secondaryWorkout);
          didAddSecondary = true;
        }
      }

      prevPrimaryType = workoutType;
      prevSecondaryType = didAddSecondary ? finalSecondaryType : null;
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
    const taperData = buildTaperWorkout('easy-taper', trainingPaces);
    return {
      id: workoutId,
      day,
      date: workoutDate,
      type: 'run',
      title: taperData.title,
      duration: 35,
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
  if (['easy', 'aerobic', 'tempo', 'intervals', 'long', 'fartlek'].includes(workoutType)) {
    const runType = workoutType as 'easy' | 'aerobic' | 'tempo' | 'intervals' | 'long' | 'fartlek';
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
      fitnessLevel,
      profile.availableEquipment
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
