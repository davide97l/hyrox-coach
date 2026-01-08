import { motion } from 'framer-motion';
import { Workout } from '@/types';
import { Timer, Flame, Dumbbell, Heart, Moon, Activity, ChevronRight, Play } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';

interface WorkoutCardProps {
  workout: Workout;
  index: number;
  onClick?: () => void;
  onStart?: () => void;
}

const typeConfig = {
  run: { icon: Activity, color: 'text-blue-400', bg: 'bg-blue-400/10', border: 'border-blue-400/30' },
  strength: { icon: Dumbbell, color: 'text-green-400', bg: 'bg-green-400/10', border: 'border-green-400/30' },
  'hyrox-specific': { icon: Flame, color: 'text-primary', bg: 'bg-primary/10', border: 'border-primary/30' },
  recovery: { icon: Heart, color: 'text-purple-400', bg: 'bg-purple-400/10', border: 'border-purple-400/30' },
  rest: { icon: Moon, color: 'text-muted-foreground', bg: 'bg-muted/50', border: 'border-muted' },
};

// Map workout titles to translation keys
const titleMap: Record<string, string> = {
  'Easy Recovery Run': 'workout.easyRun',
  'Aerobic Base Run': 'workout.aerobicRun',
  'Tempo Run': 'workout.tempoRun',
  'Track Intervals': 'workout.intervals',
  'Long Run': 'workout.longRun',
  'Fartlek Run': 'workout.fartlek',
  'Hyrox Race Simulation': 'workout.hyroxSim',
  'Station Technique & Pacing': 'workout.hyroxStations',
  'Race Prep Workout': 'workout.hyroxRacePrep',
  'Hyrox Circuit Training': 'workout.hyroxCircuit',
  'Hyrox Endurance Mix': 'workout.hyroxEndurance',
  'Upper Body Strength': 'workout.upperStrength',
  'Lower Body Power': 'workout.lowerStrength',
  'Full Body Strength': 'workout.fullStrength',
  'Power & Explosiveness': 'workout.powerExplosive',
  'Hyrox Functional Strength': 'workout.hyroxStrength',
  'Active Recovery': 'workout.activeRecovery',
  'Rest Day': 'workout.restDay',
  'Run': 'workout.run',
  'Strength Training': 'workout.strengthTraining',
  'Hyrox Training': 'workout.hyroxTraining',
  'Race Day': 'workout.raceDay',
  'Pre-Race Rest': 'workout.preRaceRest',
  'Easy Taper Run': 'workout.easyTaper',
};

// Map descriptions to translation keys
const descriptionMap: Record<string, string> = {
  'Zone 2 aerobic maintenance': 'desc.zone2',
  'Building aerobic engine': 'desc.aerobicEngine',
  'Lactate threshold training': 'desc.lactate',
  'VO2max development': 'desc.vo2max',
  'Aerobic endurance builder': 'desc.endurance',
  'Speed play with varied pace': 'desc.speedPlay',
  'Full race-style workout with transitions': 'desc.raceSim',
  'Focus on individual station execution': 'desc.stationFocus',
  'Sharpen skills and build confidence': 'desc.sharpen',
  'High-intensity circuit for race conditioning': 'desc.circuitTraining',
  'Mixed endurance with running and stations': 'desc.enduranceMix',
  'Station-specific technique and pacing work on all 8 Hyrox race stations': 'desc.stationTechniquePacing',
  'Push and pull development': 'desc.pushPull',
  'Leg strength and explosiveness': 'desc.legPower',
  'Complete body conditioning': 'desc.fullBody',
  'Athletic power development': 'desc.athleticPower',
  'Race-specific functional movements': 'desc.functionalStrength',
  'Restore and regenerate': 'desc.restore',
  'Complete rest for optimal recovery': 'desc.completeRest',
  'Running workout': 'desc.running',
  'General strength work': 'desc.generalStrength',
  'Mixed Hyrox workout': 'desc.mixedHyrox',
  'Give it your all - this is what you trained for!': 'desc.raceDay',
  'Complete rest - save energy for race day': 'desc.preRaceRest',
  'Light movement to stay fresh for race day': 'desc.easyTaper',
  'Recovery run to maintain fitness': 'desc.recoveryRunMaintain',
  'Light aerobic session': 'desc.lightAerobicSession',
};

// Map day names
const dayMap: Record<string, string> = {
  'Monday': 'day.monday',
  'Tuesday': 'day.tuesday',
  'Wednesday': 'day.wednesday',
  'Thursday': 'day.thursday',
  'Friday': 'day.friday',
  'Saturday': 'day.saturday',
  'Sunday': 'day.sunday',
};

// Map pace guidance to translation keys
const paceMap: Record<string, string> = {
  'Easy (conversational)': 'run.easy',
  'Aerobic (slightly breathless)': 'run.aerobic',
  'Tempo (comfortably hard)': 'run.tempo',
  'Threshold (race effort)': 'run.threshold',
  'Anaerobic (max effort)': 'run.anaerobic',
  'Mixed paces': 'pace.mixed',
};

export function WorkoutCard({ workout, index, onClick, onStart }: WorkoutCardProps) {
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

  const translateTitle = (title: string) => {
    const key = titleMap[title];
    if (key) return t(key);
    const found = Object.keys(titleMap).find((k) => k.toLowerCase() === title.toLowerCase());
    if (found) return t(titleMap[found]);
    return title;
  };

  const translateDescription = (desc: string) => {
    const key = descriptionMap[desc];
    return key ? t(key) : desc;
  };

  const translateDay = (day: string) => {
    const key = dayMap[day];
    return key ? t(key) : day;
  };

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
                <div className={cn('w-1.5 h-1.5 rounded-full', intensityStyle.color)} />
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