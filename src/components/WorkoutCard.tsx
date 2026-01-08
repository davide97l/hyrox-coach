import { motion } from 'framer-motion';
import { Workout } from '@/types';
import { Timer, ChevronRight, Play } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { useWorkoutTranslations } from '@/hooks/useWorkoutTranslations';
import { workoutTypeConfig, intensityDotColors } from '@/lib/workoutUIConfig';

interface WorkoutCardProps {
  workout: Workout;
  index: number;
  onClick?: () => void;
  onStart?: () => void;
}

export function WorkoutCard({ workout, index, onClick, onStart }: WorkoutCardProps) {
  const { t } = useLanguage();
  const { translateTitle, translateDescription, translateDay, intensityLabels } = useWorkoutTranslations();
  const config = workoutTypeConfig[workout.type];
  const Icon = config.icon;
  const hasDetails = workout.blocks && workout.blocks.length > 0;
  const intensityDotColor = intensityDotColors[workout.intensity] || 'bg-gray-500';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      onClick={onClick}
      className={cn(
        'group relative rounded-xl border p-4 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg',
        config.bg,
        config.border,
        onClick && 'cursor-pointer'
      )}
    >
      {/* Day badge */}
      <div className="absolute -top-2.5 left-3 px-2 py-0.5 bg-background border border-border rounded-full">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          {translateDay(workout.day)}
        </span>
      </div>

      <div className="flex flex-col gap-2 mt-1">
        <div className="flex items-start gap-3">
          <div className={cn('p-2 rounded-lg flex-shrink-0', config.bg)}>
            <Icon className={cn('w-5 h-5', config.color)} />
          </div>
          <div className="space-y-0.5 min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <h4 className="font-heading text-base text-foreground leading-tight">{translateTitle(workout.title)}</h4>
              {workout.duration > 0 && (
                <div className="flex items-center gap-1 text-muted-foreground flex-shrink-0">
                  <Timer className="w-3.5 h-3.5" />
                  <span className="text-xs font-medium">{workout.duration}{t('workout.min')}</span>
                </div>
              )}
            </div>
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs text-muted-foreground">{translateDescription(workout.description)}</p>
              <div className="flex items-center gap-1 flex-shrink-0">
                <div className={cn('w-1.5 h-1.5 rounded-full', intensityDotColor)} />
                <span className="text-[10px] text-muted-foreground whitespace-nowrap">{intensityLabels[workout.intensity]}</span>
              </div>
            </div>
            {/* Pace/effort pill removed per request; keep cards minimal */}
          </div>
        </div>
      </div>

      {/* View details indicator */}
      <div className="mt-3">
        {hasDetails && onClick && (
          <div className="pt-2.5 border-t border-border/50 flex items-center justify-between">
            <span className="text-[10px] text-muted-foreground">
              {t('workout.sections', { n: workout.blocks!.length })} • {t('workout.tapForDetails')}
            </span>
            <ChevronRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
          </div>
        )}

        {onStart && (
          <div className="mt-3">
            <Button
              size="sm"
              className="w-full"
              onClick={(e) => {
                e.stopPropagation();
                onStart();
              }}
            >
              <Play className="w-4 h-4 mr-1" />
              {t('workout.start')}
            </Button>
          </div>
        )}
      </div>
    </motion.div>
  );
}