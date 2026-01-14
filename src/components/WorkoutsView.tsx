import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { format, isSameDay, addDays, startOfDay, isToday } from 'date-fns';
import { zhCN, enUS } from 'date-fns/locale';
import { SavedTrainingPlan, Workout, UserProfile } from '@/types';
import { GeneratedWorkout, GeneratedWorkoutParams } from '@/types';
import { useLanguage } from '@/contexts/LanguageContext';
import { useRevenueCat } from '@/contexts/RevenueCatContext';
import { handleWorkoutDetailAccess, handleWorkoutPlayerAccess } from '@/config/features';
import { OfflineAlertDialog } from '@/components/ui/offline-alert-dialog';
import { WorkoutDetailView } from '@/components/WorkoutDetailView';
import { WorkoutCard } from '@/components/WorkoutCard';
import { GenerateWorkoutModal } from '@/components/GenerateWorkoutModal';
import { ChevronLeft, ChevronRight, Moon, Dumbbell, Plus, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { WorkoutPlayer } from '@/components/WorkoutPlayer';
import { generateCustomWorkout } from '@/lib/workouts/generateCustomWorkout';
import { getGeneratedWorkoutsForDate, saveGeneratedWorkout, deleteGeneratedWorkout } from '@/lib/generatedWorkoutStorage';
import { toast } from '@/hooks/use-toast';

interface WorkoutsViewProps {
  activePlan: SavedTrainingPlan | null;
  userProfile: UserProfile | null;
  onCreatePlan?: () => void;
}

export function WorkoutsView({ activePlan, userProfile, onCreatePlan }: WorkoutsViewProps) {
  const { t, language } = useLanguage();
  const { isPro, presentPaywall } = useRevenueCat();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [selectedDate, setSelectedDate] = useState<Date>(startOfDay(new Date()));
  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null);
  const [activePlayerWorkout, setActivePlayerWorkout] = useState<Workout | null>(null);
  const [offlineDialogOpen, setOfflineDialogOpen] = useState(false);
  const [generateModalOpen, setGenerateModalOpen] = useState(false);
  const [generatedWorkouts, setGeneratedWorkouts] = useState<GeneratedWorkout[]>([]);

  // Load generated workouts for selected date
  useEffect(() => {
    if (activePlan) {
      const workouts = getGeneratedWorkoutsForDate(activePlan.id, selectedDate);
      setGeneratedWorkouts(workouts);
    }
  }, [activePlan, selectedDate]);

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

  const handleGenerateWorkout = (params: GeneratedWorkoutParams) => {
    if (!activePlan || !userProfile) return;
    const workout = generateCustomWorkout(params, userProfile, activePlan.config.category, activePlan.id);
    saveGeneratedWorkout(workout);
    setGeneratedWorkouts(prev => [...prev, workout]);
    // toast removed: generation success popup suppressed per user request
  };

  const handleDeleteGenerated = (workoutId: string) => {
    if (!activePlan) return;
    deleteGeneratedWorkout(activePlan.id, workoutId);
    setGeneratedWorkouts(prev => prev.filter(w => w.id !== workoutId));
    setSelectedWorkout(null);
  };


  const handleWorkoutCardClick = async (workout: Workout) => {
    await handleWorkoutDetailAccess(
      isPro,
      () => setOfflineDialogOpen(true),
      presentPaywall,
      () => setSelectedWorkout(workout)
    );
  };

  const handleStartWorkout = async (workout: Workout) => {
    await handleWorkoutPlayerAccess(
      isPro,
      () => setOfflineDialogOpen(true),
      presentPaywall,
      () => {
        setSelectedWorkout(workout);
        setActivePlayerWorkout(workout);
      }
    );
  };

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
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="gradient-card rounded-2xl border border-border/50 p-6 shadow-card w-full max-w-sm">
          <div className="w-14 h-14 rounded-2xl bg-secondary/40 border border-border/50 flex items-center justify-center mx-auto">
            <Dumbbell className="w-7 h-7 text-muted-foreground" />
          </div>

          <div className="mt-5">
            <div className="font-heading text-xl text-foreground">{t('workouts.noPlan')}</div>
          </div>

          <div className="mt-6">
            <Button
              type="button"
              variant="hero"
              className="w-full h-12 font-heading"
              onClick={onCreatePlan}
              disabled={!onCreatePlan}
            >
              {t('plans.createNew')}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (activePlayerWorkout) {
    return (
      <WorkoutPlayer
        workout={activePlayerWorkout}
        onExit={() => setActivePlayerWorkout(null)}
      />
    );
  }

  if (selectedWorkout) {
    const isGenerated = (selectedWorkout as { isGenerated?: boolean }).isGenerated === true;
    return (
      <WorkoutDetailView 
        workout={selectedWorkout} 
        onBack={() => { setSelectedWorkout(null); setActivePlayerWorkout(null); }}
        showBackButton={false}
        onStartWorkout={handleStartWorkout}
        isGenerated={isGenerated}
        onDelete={isGenerated ? () => handleDeleteGenerated(selectedWorkout.id) : undefined}
      />
    );
  }

  return (
    <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-heading text-2xl text-foreground">
                {t('workouts.title')}
              </h2>
              {activePlan?.name && (
            <div className="flex items-center gap-2 mt-1 px-2 py-0.5 w-fit bg-secondary/40 rounded-full border border-border/50">
              <Calendar className="w-3 h-3 text-primary/70" />
              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                {activePlan.name}
              </span>
              {activePlan.startDate && activePlan.raceDate && (
                <>
                  <span className="w-1 h-1 rounded-full bg-border" />
                  <span className="text-[10px] font-medium text-muted-foreground/60">
                    {format(activePlan.startDate, 'MMM d', { locale: language === 'zh' ? zhCN : enUS })} – {format(activePlan.raceDate, 'MMM d', { locale: language === 'zh' ? zhCN : enUS })}
                  </span>
                </>
              )}
            </div>
          )}
        </div>
        <Button
          variant="outline"
          size="icon"
          onClick={() => setGenerateModalOpen(true)}
          className="rounded-full"
        >
          <Plus className="w-5 h-5" />
        </Button>
      </div>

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
                  {format(date, 'MMM', { locale: language === 'zh' ? zhCN : enUS })}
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


      {/* Plan Workout Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={selectedDate.toISOString()}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="space-y-4"
        >
          {currentWorkout ? (
            currentWorkout.type === 'rest' ? (
              <div className="gradient-card rounded-2xl border border-border/50 p-6 shadow-card flex flex-col items-center py-8 text-center">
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
              <WorkoutCard
                workout={currentWorkout}
                index={0}
                onClick={() => handleWorkoutCardClick(currentWorkout)}
                onStart={() => handleStartWorkout(currentWorkout)}
              />
            )
          ) : (
            <div className="gradient-card rounded-2xl border border-border/50 p-6 shadow-card text-center py-8 text-muted-foreground">
              <p>{t('workouts.noWorkout')}</p>
            </div>
          )}

          {/* Generated Workouts for this day */}
          {generatedWorkouts.map((workout, idx) => (
            <div key={workout.id} className="relative">
              <div className="absolute -top-2 right-2 z-10">
                <span className="px-2 py-0.5 text-xs font-medium bg-primary/20 text-primary rounded-full border border-primary/30">
                  {t('generate.generatedBadge')}
                </span>
              </div>
              <WorkoutCard
                workout={workout}
                index={idx + 1}
                onClick={() => handleWorkoutCardClick(workout)}
                onStart={() => handleStartWorkout(workout)}
              />
            </div>
          ))}
        </motion.div>
      </AnimatePresence>
      
      <OfflineAlertDialog 
        open={offlineDialogOpen} 
        onOpenChange={setOfflineDialogOpen}
        type="feature"
      />

      <GenerateWorkoutModal
        open={generateModalOpen}
        onClose={() => setGenerateModalOpen(false)}
        onGenerate={handleGenerateWorkout}
      />
    </div>
  );
}
