/**
 * Hyrox Generators Index
 * 
 * Re-exports all Hyrox workout generators:
 *   import { generateHyroxFunctional, generateHyroxCircuit } from '@/lib/workouts/generators/hyrox';
 */

// Generators
export { generateHyroxFunctional } from './functional';
export { generateHyroxCircuit } from './circuit';
export { generateHyroxStations } from './stations';
export { generateHyroxEnduranceMix } from './enduranceMix';

// Configs (for those who need direct access)
export { HYROX_FUNCTIONAL_CONFIG } from './functional.config';
export { HYROX_CIRCUIT_CONFIG } from './circuit.config';
export { HYROX_STATIONS_CONFIG, HYROX_STATIONS } from './stations.config';
export { HYROX_ENDURANCE_CONFIG, ENDURANCE_STATIONS } from './enduranceMix.config';

// Types
export type { HyroxFunctionalResult } from './functional';
export type { HyroxCircuitResult } from './circuit';
export type { HyroxStationsResult } from './stations';
export type { HyroxEnduranceMixResult } from './enduranceMix';
export type { HyroxStation } from './stations.config';
export type { EnduranceStation } from './enduranceMix.config';
