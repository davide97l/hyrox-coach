import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { format, isSameDay, addDays, startOfDay, isToday } from 'date-fns';
import { zhCN, enUS } from 'date-fns/locale';
import { SavedTrainingPlan, Workout } from '@/types/training';
import { useLanguage } from '@/contexts/LanguageContext';
import { WorkoutDetailView } from '@/components/WorkoutDetailView';
import { ChevronLeft, ChevronRight, Moon, Dumbbell } from 'lucide-react';
import { Button } from '@/components/ui/button';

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
};

interface WorkoutsViewProps {
  activePlan: SavedTrainingPlan | null;
}

export function WorkoutsView({ activePlan }: WorkoutsViewProps) {
  const { t, language } = useLanguage();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [selectedDate, setSelectedDate] = useState<Date>(startOfDay(new Date()));
  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null);

  // Get all dates from the plan
  const getAllDates = (): Date[] => {
    if (!activePlan) return [];
    const dates: Date[] = [];
    const startDate = startOfDay(activePlan.startDate);
    const endDate = startOfDay(activePlan.raceDate);
    let current = startDate;
    while (current <= endDate) {
      dates.push(current);
      current = addDays(current, 1);
    }
    return dates;
  };

  const allDates = getAllDates();

  // Find workout for a given date
  const getWorkoutForDate = (date: Date): Workout | null => {
    if (!activePlan) return null;
    for (const week of activePlan.weeks) {
      for (const workout of week.workouts) {
        if (workout.date && isSameDay(workout.date, date)) {
          return workout;
        }
      }
    }
    return null;
  };

  const currentWorkout = getWorkoutForDate(selectedDate);

  // Scroll to today on mount
  useEffect(() => {
    if (scrollRef.current) {
      const todayIndex = allDates.findIndex(d => isToday(d));
      if (todayIndex >= 0) {
        const itemWidth = 64; // Approximate width of each date item
        const scrollPosition = todayIndex * itemWidth - (scrollRef.current.clientWidth / 2) + (itemWidth / 2);
        scrollRef.current.scrollTo({ left: scrollPosition, behavior: 'smooth' });
      }
    }
  }, [activePlan]);

  const scrollCalendar = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const scrollAmount = 200;
      scrollRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  const getDayName = (date: Date): string => {
    const days = language === 'zh' 
      ? ['日', '一', '二', '三', '四', '五', '六']
      : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return days[date.getDay()];
  };

  if (!activePlan) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <Dumbbell className="w-12 h-12 text-muted-foreground/50 mb-4" />
        <p className="text-muted-foreground">{t('workouts.noPlan')}</p>
        <p className="text-sm text-muted-foreground/70 mt-1">{t('workouts.createPlanFirst')}</p>
      </div>
    );
  }

  if (selectedWorkout) {
    return (
      <WorkoutDetailView 
        workout={selectedWorkout} 
        onBack={() => setSelectedWorkout(null)} 
      />
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="font-heading text-2xl text-foreground">
        {t('workouts.title')}
      </h2>

      {/* Horizontal Calendar */}
      <div className="relative">
        <Button
          variant="ghost"
          size="icon"
          className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-background/80 backdrop-blur-sm"
          onClick={() => scrollCalendar('left')}
        >
          <ChevronLeft className="w-5 h-5" />
        </Button>
        
        <div 
          ref={scrollRef}
          className="flex gap-2 overflow-x-auto scrollbar-hide px-10 py-2"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {allDates.map((date) => {
            const workout = getWorkoutForDate(date);
            const isSelected = isSameDay(date, selectedDate);
            const isRest = workout?.type === 'rest';
            const hasWorkout = workout && !isRest;
            
            return (
              <button
                key={date.toISOString()}
                onClick={() => setSelectedDate(date)}
                className={`flex flex-col items-center min-w-[56px] p-2 rounded-xl transition-all ${
                  isSelected
                    ? 'bg-primary text-primary-foreground scale-105'
                    : isToday(date)
                    ? 'bg-primary/20 text-primary'
                    : 'hover:bg-secondary/50'
                }`}
              >
                <span className="text-xs font-medium opacity-70">
                  {getDayName(date)}
                </span>
                <span className="text-lg font-bold">
                  {format(date, 'd')}
                </span>
                <div className={`w-2 h-2 rounded-full mt-1 ${
                  hasWorkout 
                    ? isSelected ? 'bg-primary-foreground' : 'bg-primary'
                    : isRest 
                    ? 'bg-muted-foreground/30' 
                    : 'bg-transparent'
                }`} />
              </button>
            );
          })}
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-background/80 backdrop-blur-sm"
          onClick={() => scrollCalendar('right')}
        >
          <ChevronRight className="w-5 h-5" />
        </Button>
      </div>

      {/* Selected Date Info */}
      <div className="text-center">
        <p className="text-sm text-muted-foreground">
          {format(selectedDate, 'EEEE, MMMM d, yyyy', { locale: language === 'zh' ? zhCN : enUS })}
        </p>
      </div>

      {/* Workout Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={selectedDate.toISOString()}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="gradient-card rounded-2xl border border-border/50 p-6 shadow-card"
        >
          {currentWorkout ? (
            currentWorkout.type === 'rest' ? (
              <div className="flex flex-col items-center py-8 text-center">
                <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center mb-4">
                  <Moon className="w-8 h-8 text-muted-foreground" />
                </div>
                <h3 className="font-heading text-xl text-foreground mb-2">
                  {t('workout.rest')}
                </h3>
                <p className="text-muted-foreground">
                  {t('workout.restDayMessage')}
                </p>
              </div>
            ) : (
              <div 
                className="cursor-pointer"
                onClick={() => setSelectedWorkout(currentWorkout)}
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex-1 min-w-0">
                    <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium mb-2 ${
                      currentWorkout.type === 'run' ? 'bg-blue-500/20 text-blue-400' :
                      currentWorkout.type === 'strength' ? 'bg-orange-500/20 text-orange-400' :
                      currentWorkout.type === 'hyrox-specific' ? 'bg-primary/20 text-primary' :
                      'bg-green-500/20 text-green-400'
                    }`}>
                      {t(`workoutType.${currentWorkout.type}`)}
                    </span>
                    <h3 className="font-heading text-lg text-foreground leading-tight">
                      {titleMap[currentWorkout.title] ? t(titleMap[currentWorkout.title]) : currentWorkout.title}
                    </h3>
                  </div>
                  <span className="text-xl font-bold text-primary shrink-0">
                    {currentWorkout.duration}<span className="text-sm font-normal ml-0.5">{t('workout.min')}</span>
                  </span>
                </div>
                
                <p className="text-sm text-muted-foreground mb-4">
                  {descriptionMap[currentWorkout.description] ? t(descriptionMap[currentWorkout.description]) : currentWorkout.description}
                </p>

                <div className="flex items-center justify-between">
                  <span className={`px-3 py-1 rounded-full text-sm ${
                    currentWorkout.intensity === 'low' ? 'bg-green-500/20 text-green-400' :
                    currentWorkout.intensity === 'moderate' ? 'bg-yellow-500/20 text-yellow-400' :
                    currentWorkout.intensity === 'high' ? 'bg-orange-500/20 text-orange-400' :
                    'bg-red-500/20 text-red-400'
                  }`}>
                    {t(`intensity.${currentWorkout.intensity}`)}
                  </span>
                  <span className="text-sm text-primary">
                    {t('workout.tapForDetails')} →
                  </span>
                </div>
              </div>
            )
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <p>{t('workouts.noWorkout')}</p>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
