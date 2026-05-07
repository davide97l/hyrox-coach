/**
 * Equipment filter utilities
 *
 * Maps Hyrox equipment items to exercise step IDs, so generators can
 * exclude exercises the athlete doesn't have equipment for.
 */

import { HyroxEquipment, ALL_HYROX_EQUIPMENT } from '@/types';

/**
 * Step IDs (or partial IDs) that require a specific piece of equipment.
 * A step is excluded when the user doesn't own the required piece.
 * Steps that get *substituted* (not excluded) when equipment is missing are NOT listed here.
 */
const EQUIPMENT_STEP_IDS: Record<HyroxEquipment, string[]> = {
  'ski-erg': ['ski-erg'],
  'sled': ['sled-push', 'sled-pull'],
  'rowing-machine': ['row', 'rowing'],
  'med-ball': [],           // wall-balls → substituted as air squats, not removed
  'kettlebell': ['farmers-carry', 'weighted-lunges'],
  'sandbag': [],            // lunges → bodyweight, wall-balls → squats (substituted)
};

/**
 * Returns true when the given step ID requires equipment the user doesn't have.
 * If `availableEquipment` is undefined every step is allowed (backward-compatible).
 */
export function isStepAllowed(stepId: string, availableEquipment: HyroxEquipment[] | undefined): boolean {
  if (!availableEquipment) return true; // no restriction

  for (const equipment of ALL_HYROX_EQUIPMENT) {
    if (availableEquipment.includes(equipment)) continue; // user has this piece – OK

    const blockedIds = EQUIPMENT_STEP_IDS[equipment];
    if (blockedIds.some((blocked) => stepId === blocked || stepId.startsWith(blocked))) {
      return false; // step requires equipment the user doesn't have
    }
  }

  return true;
}

/**
 * Filter an array of exercise definitions by available equipment.
 * Works with any object that has an `id` property.
 */
export function filterExercisesByEquipment<T extends { id: string }>(
  exercises: T[],
  availableEquipment: HyroxEquipment[] | undefined,
): T[] {
  return exercises.filter((ex) => isStepAllowed(ex.id, availableEquipment));
}

/**
 * Filter station arrays that use a `name` field (HYROX_STATIONS / ENDURANCE_STATIONS).
 * We resolve the station name to its step ID via a provided lookup map.
 */
export function filterStationsByEquipment<T extends { name: string }>(
  stations: T[],
  nameToStepId: Record<string, string>,
  availableEquipment: HyroxEquipment[] | undefined,
): T[] {
  return stations.filter((station) => {
    const stepId = nameToStepId[station.name] ?? '';
    return isStepAllowed(stepId, availableEquipment);
  });
}

/**
 * Equipment-based step overrides.
 * When a piece of equipment is missing, some steps are substituted rather than removed.
 *
 * - No sandbag: lunges → bodyweight lunges, wall balls → air squats
 * - No med ball: wall balls → air squats (same substitution)
 */
export interface StepSubstitution {
  name?: string;
  description: string;
  reps?: string;
}

const SANDBAG_SUBSTITUTIONS: Record<string, StepSubstitution> = {
  'lunges': {
    description: 'Bodyweight only — full depth, steady rhythm. No added weight.',
  },
  'weighted-lunges': {
    description: 'Bodyweight only — step and drop knee, alternate legs forward.',
  },
  'wall-balls': {
    name: 'Air Squats',
    description: 'Bodyweight air squats — full depth, controlled tempo. Same rep target.',
  },
};

const MED_BALL_SUBSTITUTIONS: Record<string, StepSubstitution> = {
  'wall-balls': {
    name: 'Air Squats',
    description: 'Bodyweight air squats — full depth, controlled tempo. Same rep target.',
  },
};

/**
 * Returns substitution overrides for a step when specific equipment is missing.
 * Returns null if no substitution applies.
 */
export function getEquipmentSubstitution(
  stepId: string,
  availableEquipment: HyroxEquipment[] | undefined,
): StepSubstitution | null {
  if (!availableEquipment) return null;

  if (!availableEquipment.includes('sandbag')) {
    const sub = SANDBAG_SUBSTITUTIONS[stepId];
    if (sub) return sub;
  }

  if (!availableEquipment.includes('med-ball')) {
    const sub = MED_BALL_SUBSTITUTIONS[stepId];
    if (sub) return sub;
  }

  return null;
}
