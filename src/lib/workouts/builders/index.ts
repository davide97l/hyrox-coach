/**
 * Builders Index
 * 
 * Re-exports all builders for convenient importing:
 *   import { strengthWarmup, strengthCooldown } from '@/lib/workouts/builders';
 */

// Warmup builders
export {
  strengthWarmup,
  hyroxWarmup,
  
} from './warmup';

// Cooldown builders
export {
  strengthCooldown,
  hyroxCooldown,
  
} from './cooldown';
