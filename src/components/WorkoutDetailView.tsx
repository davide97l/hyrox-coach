import { motion } from 'framer-motion';
import { Workout, WorkoutBlock, WorkoutStep } from '@/types/training';
import { ArrowLeft, Timer, Flame, Dumbbell, Heart, Moon, Activity, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/contexts/LanguageContext';

interface WorkoutDetailViewProps {
  workout: Workout;
  onBack: () => void;
}

const typeConfig = {
  run: { icon: Activity, color: 'text-blue-400', bg: 'bg-blue-400/10', border: 'border-blue-400/30', accent: 'bg-blue-400' },
  strength: { icon: Dumbbell, color: 'text-green-400', bg: 'bg-green-400/10', border: 'border-green-400/30', accent: 'bg-green-400' },
  'hyrox-specific': { icon: Flame, color: 'text-primary', bg: 'bg-primary/10', border: 'border-primary/30', accent: 'bg-primary' },
  recovery: { icon: Heart, color: 'text-purple-400', bg: 'bg-purple-400/10', border: 'border-purple-400/30', accent: 'bg-purple-400' },
  rest: { icon: Moon, color: 'text-muted-foreground', bg: 'bg-muted/50', border: 'border-muted', accent: 'bg-muted-foreground' },
};

const intensityColors = {
  easy: 'bg-green-500/20 text-green-400 border-green-500/30',
  moderate: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  hard: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
  max: 'bg-red-500/20 text-red-400 border-red-500/30',
};

function StepCard({ step, index }: { step: WorkoutStep; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05 }}
      className="flex gap-4 p-4 bg-secondary/30 rounded-lg border border-border/50"
    >
      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
        <span className="text-sm font-bold text-primary">{index + 1}</span>
      </div>
      
      <div className="flex-1 space-y-2">
        <div className="flex items-start justify-between gap-4">
          <h4 className="font-medium text-foreground">{step.name}</h4>
          {step.intensity && (
            <span className={cn('text-xs px-2 py-1 rounded-full border', intensityColors[step.intensity])}>
              {step.intensity}
            </span>
          )}
        </div>
        
        <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
          {step.duration && (
            <span className="flex items-center gap-1">
              <Timer className="w-3.5 h-3.5" />
              {step.duration}
            </span>
          )}
          {step.distance && (
            <span className="flex items-center gap-1">
              <Activity className="w-3.5 h-3.5" />
              {step.distance}
            </span>
          )}
          {step.sets && step.reps && (
            <span className="flex items-center gap-1">
              <Dumbbell className="w-3.5 h-3.5" />
              {step.sets} × {step.reps}
            </span>
          )}
          {step.sets && !step.reps && step.distance && (
            <span className="flex items-center gap-1">
              <Dumbbell className="w-3.5 h-3.5" />
              {step.sets} × {step.distance}
            </span>
          )}
          {step.pace && (
            <span className="text-primary font-medium">
              @ {step.pace}
            </span>
          )}
          {step.rest && (
            <span className="text-muted-foreground/70">
              Rest: {step.rest}
            </span>
          )}
        </div>
        
        {step.notes && (
          <p className="text-sm text-muted-foreground/80 italic">
            {step.notes}
          </p>
        )}
      </div>
    </motion.div>
  );
}

function BlockSection({ block, blockIndex }: { block: WorkoutBlock; blockIndex: number }) {
  const blockColors = {
    'Warm-up': 'border-l-yellow-500',
    'Main Set': 'border-l-primary',
    'Main Set - Race Simulation': 'border-l-primary',
    'Main Set - Station Circuits': 'border-l-primary',
    'Main Set - Race Pace Work': 'border-l-primary',
    'Cool-down': 'border-l-blue-400',
    'Movement': 'border-l-green-400',
    'Mobility': 'border-l-purple-400',
    'Recovery': 'border-l-cyan-400',
    'Rest': 'border-l-muted-foreground',
    'Rest & Recovery': 'border-l-muted-foreground',
  };
  
  const borderColor = blockColors[block.name as keyof typeof blockColors] || 'border-l-primary';
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: blockIndex * 0.1 }}
      className={cn('border-l-4 pl-6', borderColor)}
    >
      <h3 className="font-heading text-xl text-foreground mb-4 flex items-center gap-2">
        <CheckCircle2 className="w-5 h-5 text-primary" />
        {block.name}
      </h3>
      
      <div className="space-y-3">
        {block.steps.map((step, stepIndex) => (
          <StepCard key={stepIndex} step={step} index={stepIndex} />
        ))}
      </div>
    </motion.div>
  );
}

export function WorkoutDetailView({ workout, onBack }: WorkoutDetailViewProps) {
  const { t } = useLanguage();
  const config = typeConfig[workout.type];
  const Icon = config.icon;
  
  const intensityLabels: Record<string, string> = {
    low: t('intensity.low'),
    moderate: t('intensity.moderate'),
    high: t('intensity.high'),
    max: t('intensity.max'),
  };
  
  // Fallback to exercises if no blocks (legacy workouts)
  const hasBlocks = workout.blocks && workout.blocks.length > 0;
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={onBack}
          className="shrink-0"
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        
        <div className="flex-1">
          <p className="text-sm text-muted-foreground uppercase tracking-wider">
            {workout.day}
          </p>
          <h1 className="font-heading text-2xl md:text-3xl text-foreground">
            {workout.title}
          </h1>
        </div>
        
        <div className={cn('p-3 rounded-xl', config.bg)}>
          <Icon className={cn('w-8 h-8', config.color)} />
        </div>
      </div>
      
      {/* Meta info */}
      <div className="flex flex-wrap gap-4">
        {workout.duration > 0 && (
          <div className="flex items-center gap-2 px-4 py-2 bg-secondary/50 rounded-lg">
            <Timer className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-medium">{workout.duration} {t('workout.min')}</span>
          </div>
        )}
        
        <div className={cn('flex items-center gap-2 px-4 py-2 rounded-lg border', 
          workout.intensity === 'low' ? intensityColors.easy :
          workout.intensity === 'moderate' ? intensityColors.moderate :
          workout.intensity === 'high' ? intensityColors.hard :
          intensityColors.max
        )}>
          <span className="text-sm font-medium">{intensityLabels[workout.intensity]} {t('workout.intensity')}</span>
        </div>
        
        {workout.paceGuidance && (
          <div className="flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-lg border border-primary/30">
            <Activity className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-primary">{workout.paceGuidance}</span>
          </div>
        )}
      </div>
      
      {/* Description */}
      <p className="text-muted-foreground">
        {workout.description}
      </p>
      
      {/* Workout content */}
      {hasBlocks ? (
        <div className="space-y-8 pt-4">
          {workout.blocks!.map((block, blockIndex) => (
            <BlockSection key={blockIndex} block={block} blockIndex={blockIndex} />
          ))}
        </div>
      ) : workout.exercises && workout.exercises.length > 0 ? (
        <div className="space-y-4 pt-4">
          <h3 className="font-heading text-xl text-foreground">{t('workout.exercises')}</h3>
          <div className="space-y-3">
            {workout.exercises.map((exercise, i) => (
              <div key={i} className="flex items-center justify-between p-4 bg-secondary/30 rounded-lg border border-border/50">
                <span className="text-foreground">{exercise.name}</span>
                <span className="text-muted-foreground text-sm">
                  {exercise.sets && exercise.reps
                    ? `${exercise.sets} × ${exercise.reps}`
                    : exercise.duration}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="py-8 text-center text-muted-foreground">
          <Moon className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>{t('workout.restDayMessage')}</p>
        </div>
      )}
      
      {/* Back button at bottom */}
      <div className="pt-8">
        <Button variant="outline" onClick={onBack} className="w-full md:w-auto">
          <ArrowLeft className="w-4 h-4 mr-2" />
          {t('workout.back')}
        </Button>
      </div>
    </div>
  );
}
