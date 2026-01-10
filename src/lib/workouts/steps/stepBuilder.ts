/**
 * Step Builder - Pure Logic for Building WorkoutSteps
 * 
 * This file contains ONLY the builder logic.
 * Data (step templates) lives in stepLibrary.ts.
 * Exercise pools live in exercisePools.ts.
 */

import { WorkoutStep } from '@/types';
import { STEP_TEMPLATES, StepId, StepParams, type StepTemplate } from './stepLibrary';

// ============================================================================
// FORMATTING HELPERS
// ============================================================================

function formatDuration(minutes?: number, seconds?: number): string | undefined {
  const parts: string[] = [];
  if (minutes && minutes > 0) {
    parts.push(`${minutes} min`);
  }
  if (seconds && seconds > 0) {
    parts.push(`${seconds}s`);
  }
  return parts.length ? parts.join(' ') : undefined;
}

function formatDistance(distanceMeters?: number): string | undefined {
  if (distanceMeters === undefined) return undefined;
  if (distanceMeters >= 1000 && distanceMeters % 1000 === 0) {
    return `${distanceMeters / 1000}km`;
  }
  return `${distanceMeters}m`;
}

function formatRest(restSeconds?: number): string | undefined {
  if (restSeconds === undefined) return undefined;
  if (restSeconds >= 60) {
    const mins = Math.floor(restSeconds / 60);
    const secs = restSeconds % 60;
    if (secs === 0) return `${mins} min`;
    return `${mins} min ${secs}s`;
  }
  return `${restSeconds}s`;
}

// ============================================================================
// BUILD STEP
// ============================================================================

/**
 * Build a WorkoutStep from a step template and parameters.
 * 
 * @param id - The step ID from STEP_TEMPLATES
 * @param params - Optional parameters to override defaults
 * @returns A fully constructed WorkoutStep
 * 
 * @example
 * // Basic usage
 * buildStep('easy-jog', { durationMinutes: 10 })
 * 
 * // With pace
 * buildStep('tempo-effort', { durationMinutes: 20, pace: '4:30/km' })
 * 
 * // With sets and reps
 * buildStep('pull-ups', { sets: 4, reps: 10, restSeconds: 90 })
 */
export function buildStep(id: StepId, params: StepParams = {}): WorkoutStep {
  const template = STEP_TEMPLATES[id] as StepTemplate;
  if (!template) {
    throw new Error(`Unknown step template: ${id}`);
  }

  // Determine name (use formatter if available)
  const name = template.nameFormatter
    ? template.nameFormatter(params, template)
    : params.name || template.name;

  // Build the step
  const step: WorkoutStep = {
    name,
    intensity: params.intensity ?? template.defaultIntensity,
    description: params.description ?? template.defaultDescription,
    notes: params.notes,
    circuitSteps: params.circuitSteps,
  };

  // Durations
  const durationFromNumbers = formatDuration(params.durationMinutes, params.durationSeconds);
  step.duration = params.durationLabel || durationFromNumbers;

  // Distances
  const distanceFromNumber = formatDistance(params.distanceMeters);
  step.distance = params.distanceLabel || distanceFromNumber;

  // Sets / reps
  if (params.sets !== undefined) {
    step.sets = params.sets;
  }
  if (params.reps !== undefined) {
    step.reps = typeof params.reps === 'number' ? params.reps.toString() : params.reps;
  }

  // Pace and weight
  if (params.pace) {
    step.pace = params.pace;
  }
  if (params.weight) {
    step.weight = params.weight;
  }

  // Rest
  const restFromNumber = formatRest(params.restSeconds);
  step.rest = params.restLabel || restFromNumber;

  return step;
}