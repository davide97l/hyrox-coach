import { motion } from 'framer-motion';
import { Workout } from '@/types/training';
import { Timer, Flame, Dumbbell, Heart, Moon, Activity, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/contexts/LanguageContext';

interface WorkoutCardProps {
  workout: Workout;
  index: number;
  onClick?: () => void;
}

const typeConfig = {
  run: { icon: Activity, color: 'text-blue-400', bg: 'bg-blue-400/10', border: 'border-blue-400/30' },
  strength: { icon: Dumbbell, color: 'text-green-400', bg: 'bg-green-400/10', border: 'border-green-400/30' },
  'hyrox-specific': { icon: Flame, color: 'text-primary', bg: 'bg-primary/10', border: 'border-primary/30' },
  recovery: { icon: Heart, color: 'text-purple-400', bg: 'bg-purple-400/10', border: 'border-purple-400/30' },
  rest: { icon: Moon, color: 'text-muted-foreground', bg: 'bg-muted/50', border: 'border-muted' },
};

export function WorkoutCard({ workout, index, onClick }: WorkoutCardProps) {
  const { t } = useLanguage();
  const config = typeConfig[workout.type];
  const Icon = config.icon;
  const hasDetails = workout.blocks && workout.blocks.length > 0;

  const intensityLabels: Record<string, string> = {
    low: t('intensity.low'),
    moderate: t('intensity.moderate'),
    high: t('intensity.high'),
    max: t('intensity.max'),
  };

  const intensityConfig = {
    low: { color: 'bg-green-500' },
    moderate: { color: 'bg-yellow-500' },
    high: { color: 'bg-orange-500' },
    max: { color: 'bg-red-500' },
  };

  const intensityStyle = intensityConfig[workout.intensity];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      onClick={onClick}
      className={cn(
        'group relative rounded-xl border p-5 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg',
        config.bg,
        config.border,
        onClick && 'cursor-pointer'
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
            <p className="text-sm text-muted-foreground line-clamp-2">{workout.description}</p>
            {workout.paceGuidance && (
              <p className="text-sm font-medium text-primary">{workout.paceGuidance}</p>
            )}
          </div>
        </div>

        <div className="flex flex-col items-end gap-2">
          {workout.duration > 0 && (
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Timer className="w-4 h-4" />
              <span className="text-sm font-medium">{workout.duration}{t('workout.min')}</span>
            </div>
          )}
          <div className="flex items-center gap-1.5">
            <div className={cn('w-2 h-2 rounded-full', intensityStyle.color)} />
            <span className="text-xs text-muted-foreground">{intensityLabels[workout.intensity]}</span>
          </div>
        </div>
      </div>

      {/* View details indicator */}
      {hasDetails && onClick && (
        <div className="mt-4 pt-3 border-t border-border/50 flex items-center justify-between">
          <span className="text-xs text-muted-foreground">
            {t('workout.sections').replace('{n}', String(workout.blocks!.length))} • {t('workout.tapForDetails')}
          </span>
          <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
        </div>
      )}
    </motion.div>
  );
}
