/**
 * Run Generators Index
 * 
 * Re-exports all run workout generators:
 *   import { generateEasyRun, generateLongRun } from '@/lib/workouts/generators/run';
 */

// Generators
export { generateEasyRun } from './easyRun';
export { generateLongRun } from './longRun';
export { generateTempoRun } from './tempoRun';
export { generateIntervals } from './intervals';
export { generateAerobicRun } from './aerobicRun';
export { generateFartlek } from './fartlek';

// Configs (for those who need direct access)
export { EASY_RUN_CONFIG } from './easyRun.config';
export { LONG_RUN_CONFIG } from './longRun.config';
export { TEMPO_RUN_CONFIG } from './tempoRun.config';
export { INTERVALS_CONFIG } from './intervals.config';
export { AEROBIC_RUN_CONFIG } from './aerobicRun.config';
export { FARTLEK_RUN_CONFIG } from './fartlek.config';

// Types
export type { EasyRunResult } from './easyRun';
export type { LongRunResult } from './longRun';
export type { TempoRunResult } from './tempoRun';
export type { IntervalsResult } from './intervals';
export type { AerobicRunResult } from './aerobicRun';
export type { FartlekResult } from './fartlek';
