/**
 * Shared UI configuration for workout components.
 * Centralizes duplicated constants across WorkoutCard, WorkoutDetailView, WorkoutPlayer.
 */
import { Activity, Dumbbell, Flame, Heart, Moon, LucideIcon } from 'lucide-react';

export interface WorkoutTypeConfig {
  icon: LucideIcon;
  color: string;
  bg: string;
  border: string;
  accent?: string;
}

/**
 * Workout type visual configuration (icon, colors)
 * Used by WorkoutCard, WorkoutDetailView
 */
export const workoutTypeConfig: Record<string, WorkoutTypeConfig> = {
  run: { icon: Activity, color: 'text-blue-400', bg: 'bg-blue-400/10', border: 'border-blue-400/30', accent: 'bg-blue-400' },
  strength: { icon: Dumbbell, color: 'text-green-400', bg: 'bg-green-400/10', border: 'border-green-400/30', accent: 'bg-green-400' },
  'hyrox-specific': { icon: Flame, color: 'text-primary', bg: 'bg-primary/10', border: 'border-primary/30', accent: 'bg-primary' },
  recovery: { icon: Heart, color: 'text-purple-400', bg: 'bg-purple-400/10', border: 'border-purple-400/30', accent: 'bg-purple-400' },
  rest: { icon: Moon, color: 'text-muted-foreground', bg: 'bg-muted/50', border: 'border-muted', accent: 'bg-muted-foreground' },
};

/**
 * Intensity color classes for step badges
 * Used by WorkoutDetailView step cards
 */
export const intensityColors: Record<string, string> = {
  recovery: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  easy: 'bg-green-500/20 text-green-400 border-green-500/30',
  moderate: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  hard: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
  max: 'bg-red-500/20 text-red-400 border-red-500/30',
};

/**
 * Intensity dot/badge color for cards
 * Used by WorkoutCard intensity indicator
 */
export const intensityDotColors: Record<string, string> = {
  low: 'bg-green-500',
  moderate: 'bg-yellow-500',
  high: 'bg-orange-500',
  max: 'bg-red-500',
};

/**
 * Block border colors for workout sections
 * Used by WorkoutDetailView BlockSection
 */
export const blockBorderColors: Record<string, string> = {
  'Warm-up': 'border-l-yellow-500',
  'Main Set': 'border-l-primary',
  'Main Set - Race Simulation': 'border-l-primary',
  'Main Set - Station Circuits': 'border-l-primary',
  'Main Set - Race Pace Work': 'border-l-primary',
  'Main Set - Circuit': 'border-l-primary',
  'Main Set - Endurance Mix': 'border-l-primary',
  'Cool-down': 'border-l-blue-400',
  'Movement': 'border-l-green-400',
  'Mobility': 'border-l-purple-400',
  'Recovery': 'border-l-cyan-400',
  'Rest': 'border-l-muted-foreground',
  'Rest & Recovery': 'border-l-muted-foreground',
};

/**
 * Get block border color with fallback
 */
export const getBlockBorderColor = (blockName: string): string =>
  blockBorderColors[blockName] || 'border-l-primary';
