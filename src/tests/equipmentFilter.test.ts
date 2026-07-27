/**
 * Tests for equipment filtering utilities
 */
import { describe, it, expect } from 'vitest';
import {
  isStepAllowed,
  filterExercisesByEquipment,
  filterStationsByEquipment,
} from '@/lib/workouts/utils/equipmentFilter';
import type { HyroxEquipment } from '@/types';

const ALL_EQUIPMENT: HyroxEquipment[] = ['med-ball', 'kettlebell', 'ski-erg', 'rowing-machine', 'sled', 'sandbag'];

describe('isStepAllowed', () => {
  it('allows all steps when equipment is undefined', () => {
    expect(isStepAllowed('ski-erg', undefined)).toBe(true);
    expect(isStepAllowed('sled-push', undefined)).toBe(true);
    expect(isStepAllowed('any-step', undefined)).toBe(true);
  });

  it('allows step when user has required equipment', () => {
    expect(isStepAllowed('ski-erg', ALL_EQUIPMENT)).toBe(true);
    expect(isStepAllowed('sled-push', ALL_EQUIPMENT)).toBe(true);
    expect(isStepAllowed('rowing', ALL_EQUIPMENT)).toBe(true);
  });

  it('blocks ski-erg when ski-erg is missing', () => {
    const equipment: HyroxEquipment[] = ['med-ball', 'kettlebell', 'rowing-machine', 'sled', 'sandbag'];
    expect(isStepAllowed('ski-erg', equipment)).toBe(false);
  });

  it('blocks sled-push when sled is missing', () => {
    const equipment: HyroxEquipment[] = ['med-ball', 'kettlebell', 'ski-erg', 'rowing-machine', 'sandbag'];
    expect(isStepAllowed('sled-push', equipment)).toBe(false);
    expect(isStepAllowed('sled-pull', equipment)).toBe(false);
  });

  it('blocks rowing when rowing-machine is missing', () => {
    const equipment: HyroxEquipment[] = ['med-ball', 'kettlebell', 'ski-erg', 'sled', 'sandbag'];
    expect(isStepAllowed('rowing', equipment)).toBe(false);
    expect(isStepAllowed('row', equipment)).toBe(false);
  });

  it('blocks farmers-carry when kettlebell is missing', () => {
    const equipment: HyroxEquipment[] = ['med-ball', 'ski-erg', 'rowing-machine', 'sled', 'sandbag'];
    expect(isStepAllowed('farmers-carry', equipment)).toBe(false);
    expect(isStepAllowed('weighted-lunges', equipment)).toBe(false);
  });

  it('allows wall-balls even when med-ball is missing (substituted)', () => {
    const equipment: HyroxEquipment[] = ['kettlebell', 'ski-erg', 'rowing-machine', 'sled', 'sandbag'];
    expect(isStepAllowed('wall-balls', equipment)).toBe(true);
  });

  it('allows lunges even when sandbag is missing (substituted)', () => {
    const equipment: HyroxEquipment[] = ['med-ball', 'kettlebell', 'ski-erg', 'rowing-machine', 'sled'];
    expect(isStepAllowed('lunges', equipment)).toBe(true);
  });
});

describe('filterExercisesByEquipment', () => {
  it('returns all exercises when equipment is undefined', () => {
    const exercises = [{ id: 'ski-erg' }, { id: 'sled-push' }, { id: 'wall-balls' }];
    const result = filterExercisesByEquipment(exercises, undefined);
    expect(result).toHaveLength(3);
  });

  it('filters out exercises requiring missing equipment', () => {
    const exercises = [
      { id: 'ski-erg' },
      { id: 'sled-push' },
      { id: 'wall-balls' },
      { id: 'rowing' },
    ];
    const equipment: HyroxEquipment[] = ['med-ball', 'kettlebell', 'ski-erg'];
    const result = filterExercisesByEquipment(exercises, equipment);
    // ski-erg and wall-balls allowed, sled-push and rowing blocked
    expect(result.map((e) => e.id)).toEqual(['ski-erg', 'wall-balls']);
  });
});

describe('filterStationsByEquipment', () => {
  const nameToStepId = {
    'Ski Erg': 'ski-erg',
    'Sled Push': 'sled-push',
    'Sled Pull': 'sled-pull',
    'Burpee Broad Jump': 'burpee-broad-jump',
    'Rowing': 'rowing',
    'Farmers Carry': 'farmers-carry',
    'Wall Balls': 'wall-balls',
    'Lunges': 'lunges',
  };

  it('returns all stations when equipment is undefined', () => {
    const stations = [
      { name: 'Ski Erg' },
      { name: 'Sled Push' },
      { name: 'Wall Balls' },
    ];
    const result = filterStationsByEquipment(stations, nameToStepId, undefined);
    expect(result).toHaveLength(3);
  });

  it('filters out stations requiring missing equipment', () => {
    const stations = [
      { name: 'Ski Erg' },
      { name: 'Sled Push' },
      { name: 'Wall Balls' },
      { name: 'Rowing' },
    ];
    const equipment: HyroxEquipment[] = ['med-ball', 'kettlebell', 'ski-erg'];
    const result = filterStationsByEquipment(stations, nameToStepId, equipment);
    // ski-erg and wall-balls allowed, sled-push and rowing blocked
    expect(result.map((s) => s.name)).toEqual(['Ski Erg', 'Wall Balls']);
  });
});