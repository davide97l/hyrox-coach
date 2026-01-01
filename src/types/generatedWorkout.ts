import { Workout } from './training';

export type GeneratedWorkoutType = 
  | 'easy-run' 
  | 'long-run' 
  | 'tempo' 
  | 'intervals' 
  | 'hyrox-functional' 
  | 'hyrox-circuit' 
  | 'upper-strength' 
  | 'lower-strength';

export type WorkoutIntensity = 'low' | 'moderate' | 'high' | 'max';

export interface GeneratedWorkoutParams {
  type: GeneratedWorkoutType;
  duration: number; // minutes (30-300)
  intensity: WorkoutIntensity;
}

export interface GeneratedWorkout extends Workout {
  isGenerated: true;
  planId: string; // The plan ID this workout belongs to
  generatedAt: Date;
}

export interface StoredGeneratedWorkouts {
  [planId: string]: GeneratedWorkout[];
}
