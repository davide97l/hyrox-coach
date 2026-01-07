/**
 * Random Utility Functions
 * 
 * Pure helper functions for randomization.
 * No business logic - just random selection utilities.
 */

/**
 * Get a random element from an array
 */
export function getRandomElement<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Shuffle an array (Fisher-Yates algorithm)
 * Returns a new shuffled array without modifying the original
 */
export function shuffleArray<T>(arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Pick N random elements from an array
 * Returns a new array with N shuffled elements
 */
export function pickRandom<T>(arr: T[], count: number): T[] {
  return shuffleArray(arr).slice(0, count);
}
