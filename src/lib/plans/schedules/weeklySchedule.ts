/**
 * Weekly Workout Schedule Configuration
 * 
 * Defines what workout types are assigned to each day based on:
 *   - Weekly availability (3-7 days)
 *   - Week rotation (for variety)
 *   - Taper period adjustments
 * 
 * Schedule format: Array of 7 strings (Mon-Sun)
 * Each string is a workout type identifier.
 */

/**
 * Available workout type identifiers
 */
export type ScheduleWorkoutType = 
  | 'rest'
  | 'recovery'
  | 'easy'
  | 'aerobic'
  | 'tempo'
  | 'intervals'
  | 'long'
  | 'fartlek'
  | 'hyrox-stations'
  | 'hyrox-circuit'
  | 'hyrox-endurance'
  | 'strength-lower'
  | 'strength-upper'
  | 'strength-full'
  | 'strength-power'
  | 'strength-functional';

/**
 * 3 days/week schedules
 * 3 training days, 1 rest day, 3 recovery days
 */
const SCHEDULES_3_DAYS: ScheduleWorkoutType[][] = [
  ['hyrox-stations', 'recovery', 'strength-lower', 'recovery', 'aerobic', 'recovery', 'rest'],
  ['strength-full', 'recovery', 'hyrox-circuit', 'recovery', 'long', 'recovery', 'rest'],
  ['hyrox-endurance', 'recovery', 'strength-functional', 'recovery', 'tempo', 'recovery', 'rest'],
];

/**
 * 4 days/week schedules
 * 4 training days, 1 rest day, 2 recovery days
 */
const SCHEDULES_4_DAYS: ScheduleWorkoutType[][] = [
  ['hyrox-stations', 'recovery', 'strength-lower', 'recovery', 'aerobic', 'rest', 'tempo'],
  ['strength-full', 'recovery', 'hyrox-endurance', 'recovery', 'easy', 'rest', 'long'],
  ['hyrox-circuit', 'recovery', 'strength-upper', 'recovery', 'aerobic', 'rest', 'long'],
];

/**
 * 5 days/week schedules
 * 5 training days, 1 rest day, 1 recovery day
 */
const SCHEDULES_5_DAYS: ScheduleWorkoutType[][] = [
  ['hyrox-stations', 'recovery', 'strength-lower', 'easy', 'strength-upper', 'rest', 'long'],
  ['strength-full', 'recovery', 'hyrox-endurance', 'easy', 'strength-functional', 'rest', 'long'],
  ['hyrox-circuit', 'recovery', 'strength-lower', 'aerobic', 'tempo', 'rest', 'hyrox-stations'],
];

/**
 * 6 days/week schedules
 * 6 training days, 1 rest day, 0 recovery days
 */
const SCHEDULES_6_DAYS: ScheduleWorkoutType[][] = [
  ['hyrox-stations', 'strength-lower', 'easy', 'hyrox-endurance', 'strength-upper', 'aerobic', 'rest'],
  ['strength-full', 'easy', 'hyrox-circuit', 'strength-lower', 'aerobic', 'hyrox-stations', 'rest'],
  ['hyrox-circuit', 'strength-lower', 'easy', 'hyrox-endurance', 'strength-power', 'tempo', 'rest'],
];

/**
 * 7 days/week schedules (normal weeks)
 * All training, no rest or recovery
 */
const SCHEDULES_7_DAYS: ScheduleWorkoutType[][] = [
  // 7 days/week: keep it balanced with 2 strength + 2 hyrox + 2 runs + 1 recovery.
  ['hyrox-stations', 'strength-lower', 'easy', 'hyrox-endurance', 'strength-upper', 'recovery', 'long'],
  ['strength-full', 'easy', 'hyrox-circuit', 'strength-lower', 'aerobic', 'recovery', 'hyrox-stations'],
  ['hyrox-circuit', 'strength-lower', 'easy', 'hyrox-endurance', 'strength-power', 'recovery', 'intervals'],
];

/**
 * 7 days/week schedules (taper weeks)
 * Add 1 recovery day during taper period
 */
const SCHEDULES_7_DAYS_TAPER: ScheduleWorkoutType[][] = [
  ['hyrox-stations', 'strength-lower', 'easy', 'hyrox-circuit', 'strength-upper', 'aerobic', 'recovery'],
  ['strength-full', 'hyrox-endurance', 'easy', 'strength-functional', 'tempo', 'hyrox-stations', 'recovery'],
  ['hyrox-circuit', 'strength-lower', 'easy', 'hyrox-endurance', 'strength-power', 'fartlek', 'recovery'],
];

/**
 * All schedules organized by days per week
 */
const SCHEDULES_BY_DAYS: Record<number, ScheduleWorkoutType[][]> = {
  3: SCHEDULES_3_DAYS,
  4: SCHEDULES_4_DAYS,
  5: SCHEDULES_5_DAYS,
  6: SCHEDULES_6_DAYS,
  7: SCHEDULES_7_DAYS,
};

/**
 * Get weekly workout schedule based on availability and week context
 * 
 * @param days - Number of training days per week (3-7)
 * @param weekNum - Current week number (for rotation)
 * @param isTaperWeek - Whether this is a taper week (last 2 weeks)
 * @returns Array of 7 workout types (Mon-Sun)
 */
export function getWeeklyWorkoutSchedule(
  days: number,
  weekNum: number,
  isTaperWeek: boolean = false
): ScheduleWorkoutType[] {
  // Rotate schedules based on week number for variety
  const rotation = weekNum % 3;
  
  // Special handling for 7-day taper weeks
  if (days === 7 && isTaperWeek) {
    return SCHEDULES_7_DAYS_TAPER[rotation];
  }
  
  const schedules = SCHEDULES_BY_DAYS[days] || SCHEDULES_7_DAYS;
  return schedules[rotation];
}
