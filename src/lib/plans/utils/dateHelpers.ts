/**
 * Date Helper Functions
 * 
 * Utilities for calculating dates in training plans.
 */

import { addDays, differenceInCalendarDays, startOfDay } from 'date-fns';

/**
 * Day names indexed by day of week (0 = Sunday)
 */
export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/**
 * Check if two dates are the same day
 */
export function isSameDate(d1: Date, d2: Date): boolean {
  return d1.getFullYear() === d2.getFullYear() && 
         d1.getMonth() === d2.getMonth() && 
         d1.getDate() === d2.getDate();
}

/**
 * Calculate the number of days in week 1
 * Week 1 starts today and ends on Sunday
 */
export function getDaysInWeek1(startDate: Date): number {
  const startDayOfWeek = startDate.getDay(); // 0 = Sunday, 1 = Monday, ... 6 = Saturday
  return startDayOfWeek === 0 ? 1 : 7 - startDayOfWeek + 1;
}

/**
 * Calculate the race date
 * Race is always on a Saturday; if user picks Sunday, shift to Saturday
 */
export function calculateRaceDate(
  startDate: Date,
  daysInWeek1: number,
  weeksToGenerate: number,
  configRaceDate?: Date
): Date {
  // Last week Sunday
  const lastWeekSunday = addDays(startDate, (daysInWeek1 - 1) + (weeksToGenerate - 1) * 7);
  const defaultRaceSaturday = addDays(lastWeekSunday, -1);

  if (configRaceDate) {
    const selected = startOfDay(configRaceDate);
    const day = selected.getDay();
    if (day === 0) return addDays(selected, -1); // Sunday -> Saturday
    if (day === 6) return selected; // Saturday
    return defaultRaceSaturday; // enforce weekend-only
  }
  
  return defaultRaceSaturday;
}

/**
 * Calculate how many plan weeks are needed to reach a selected race weekend.
 * Mirrors the generator's calendar model where week 1 runs from today to Sunday
 * and later weeks run Monday-Sunday.
 */
export function getWeeksUntilRace(startDate: Date, targetRaceDate: Date): number {
  const normalizedStartDate = startOfDay(startDate);
  const normalizedRaceDate = startOfDay(targetRaceDate);
  const daysInWeek1 = getDaysInWeek1(normalizedStartDate);
  const endOfWeek1 = addDays(normalizedStartDate, daysInWeek1 - 1);

  if (normalizedRaceDate <= endOfWeek1) {
    return 1;
  }

  const remainingDays = differenceInCalendarDays(normalizedRaceDate, endOfWeek1);
  return 1 + Math.ceil(remainingDays / 7);
}

/**
 * Get the start date for a given week
 */
export function getWeekStartDate(
  week: number,
  startDate: Date,
  daysInWeek1: number
): Date {
  if (week === 1) {
    return startDate;
  }
  // Week 2+ starts on the Monday after week 1's Sunday
  return addDays(startDate, daysInWeek1 + (week - 2) * 7);
}

/**
 * Get the number of days in a given week
 */
export function getDaysInWeek(week: number, daysInWeek1: number): number {
  return week === 1 ? daysInWeek1 : 7;
}

/**
 * Convert day of week to Monday-first schedule index
 * (Mon=0, Tue=1, ..., Sun=6)
 */
export function getScheduleIndex(dayOfWeek: number): number {
  return dayOfWeek === 0 ? 6 : dayOfWeek - 1;
}

/**
 * Get day name from date
 */
export function getDayName(date: Date): string {
  return DAY_NAMES[date.getDay()];
}
