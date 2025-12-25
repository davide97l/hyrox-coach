import { motion } from 'framer-motion';
import { Workout } from '@/types/training';
import { Timer, Flame, Dumbbell, Heart, Moon, Activity } from 'lucide-react';
import { cn } from '@/lib/utils';

interface WorkoutCardProps {
  workout: Workout;
  index: number;
}

const typeConfig = {
  run: { icon: Activity, color: 'text-blue-400', bg: 'bg-blue-400/10', border: 'border-blue-400/30' },
  strength: { icon: Dumbbell, color: 'text-green-400', bg: 'bg-green-400/10', border: 'border-green-400/30' },
  'hyrox-specific': { icon: Flame, color: 'text-primary', bg: 'bg-primary/10', border: 'border-primary/30' },
  recovery: { icon: Heart, color: 'text-purple-400', bg: 'bg-purple-400/10', border: 'border-purple-400/30' },
  rest: { icon: Moon, color: 'text-muted-foreground', bg: 'bg-muted/50', border: 'border-muted' },
};

const intensityConfig = {
  low: { label: 'Low', color: 'bg-green-500' },
  moderate: { label: 'Moderate', color: 'bg-yellow-500' },
  high: { label: 'High', color: 'bg-orange-500' },
  max: { label: 'Max', color: 'bg-red-500' },
};

export function WorkoutCard({ workout, index }: WorkoutCardProps) {
  const config = typeConfig[workout.type];
  const intensityStyle = intensityConfig[workout.intensity];
  const Icon = config.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className={cn(
        'group relative rounded-xl border p-5 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg',
        config.bg,
        config.border
      )}
    >
      {/* Day badge */}
      <div className="absolute -top-3 left-4 px-3 py-1 bg-background border border-border rounded-full">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {workout.day}
        </span>
      </div>

      <div className="flex items-start justify-between gap-4 mt-2">
        <div className="flex items-start gap-4">
          <div className={cn('p-3 rounded-lg', config.bg)}>
            <Icon className={cn('w-6 h-6', config.color)} />
          </div>
          <div className="space-y-1">
            <h4 className="font-heading text-lg text-foreground">{workout.title}</h4>
            <p className="text-sm text-muted-foreground">{workout.description}</p>
            {workout.paceGuidance && (
              <p className="text-sm font-medium text-primary">{workout.paceGuidance}</p>
            )}
          </div>
        </div>

        <div className="flex flex-col items-end gap-2">
          {workout.duration > 0 && (
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Timer className="w-4 h-4" />
              <span className="text-sm font-medium">{workout.duration}min</span>
            </div>
          )}
          <div className="flex items-center gap-1.5">
            <div className={cn('w-2 h-2 rounded-full', intensityStyle.color)} />
            <span className="text-xs text-muted-foreground">{intensityStyle.label}</span>
          </div>
        </div>
      </div>

      {workout.exercises && workout.exercises.length > 0 && (
        <div className="mt-4 pt-4 border-t border-border/50">
          <ul className="space-y-2">
            {workout.exercises.map((exercise, i) => (
              <li key={i} className="flex items-center justify-between text-sm">
                <span className="text-foreground/80">{exercise.name}</span>
                <span className="text-muted-foreground">
                  {exercise.sets && exercise.reps
                    ? `${exercise.sets} × ${exercise.reps}`
                    : exercise.duration}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </motion.div>
  );
}
