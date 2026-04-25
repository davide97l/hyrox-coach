import { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { format, isSameDay, addDays, startOfDay, isToday, isAfter } from 'date-fns';
import { zhCN, enUS } from 'date-fns/locale';
import { SavedTrainingPlan, Workout, UserProfile } from '@/types';
import { GeneratedWorkout, GeneratedWorkoutParams } from '@/types';
import { useLanguage } from '@/contexts/LanguageContext';
import { useRevenueCat } from '@/contexts/RevenueCatContext';
import { FEATURES, handleWorkoutDetailAccess, handleWorkoutPlayerAccess, hasFeatureAccess } from '@/config/features';
import { OfflineAlertDialog } from '@/components/ui/offline-alert-dialog';
import { WorkoutDetailView } from '@/components/WorkoutDetailView';
import { WorkoutCard } from '@/components/WorkoutCard';
import { GenerateWorkoutModal } from '@/components/GenerateWorkoutModal';
import { ChevronLeft, ChevronRight, Moon, Dumbbell, Plus, Calendar, Flame, CheckCircle2, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { WorkoutPlayer } from '@/components/WorkoutPlayer';
import { generateCustomWorkout } from '@/lib/workouts/generateCustomWorkout';
import { getGeneratedWorkoutsForDate, saveGeneratedWorkout, deleteGeneratedWorkout, getGeneratedWorkouts } from '@/lib/generatedWorkoutStorage';
import { getCompletedWorkoutMap, markWorkoutCompleted, unmarkWorkoutCompleted } from '@/lib/workoutCompletionStorage';
import { isDayCompleted, calculatePlanStreak } from '@/lib/streakCalculator';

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
  
  // Workouts for the *selected* date
  const [generatedWorkouts, setGeneratedWorkouts] = useState<GeneratedWorkout[]>([]);
  // ALL generated workouts for the plan (for calendar status)
  const [allGeneratedWorkouts, setAllGeneratedWorkouts] = useState<GeneratedWorkout[]>([]);
  
  const [completedWorkouts, setCompletedWorkouts] = useState<Record<string, string>>({});
  const canViewWorkoutDetails = hasFeatureAccess(FEATURES.PREMIUM.VIEW_WORKOUT_DETAILS, isPro);
  const canStartWorkoutPlayer = hasFeatureAccess(FEATURES.PREMIUM.START_WORKOUT_PLAYER, isPro);

  // Reload data when activePlan changes
  useEffect(() => {
    if (activePlan) {
      setAllGeneratedWorkouts(getGeneratedWorkouts(activePlan.id));
      setCompletedWorkouts(getCompletedWorkoutMap(activePlan.id));
    }
  }, [activePlan]);

  // Reload selected date workouts when date or plan changes
  useEffect(() => {
    if (activePlan) {
      const workouts = getGeneratedWorkoutsForDate(activePlan.id, selectedDate);
      setGeneratedWorkouts(workouts);
    }
  }, [activePlan, selectedDate, allGeneratedWorkouts]);

  useEffect(() => {
    if (!activePlan) return;
    const handleCompletionChange = () => {
      setCompletedWorkouts(getCompletedWorkoutMap(activePlan.id));
    };
    window.addEventListener('hyrox-workout-completions-changed', handleCompletionChange);
    return () => window.removeEventListener('hyrox-workout-completions-changed', handleCompletionChange);
  }, [activePlan]);

  useEffect(() => {
    if (!canViewWorkoutDetails && selectedWorkout) {
      setSelectedWorkout(null);
    }

    if (!canStartWorkoutPlayer && activePlayerWorkout) {
      setActivePlayerWorkout(null);
    }
  }, [canViewWorkoutDetails, canStartWorkoutPlayer, selectedWorkout, activePlayerWorkout]);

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

  // Find workouts for a given date
  const getWorkoutsForDate = (date: Date): Workout[] => {
    if (!activePlan) return [];
    const matches: Workout[] = [];
    for (const week of activePlan.weeks) {
      for (const workout of week.workouts) {
        if (workout.date && isSameDay(workout.date, date)) {
          matches.push(workout);
        }
      }
    }
    return matches;
  };

  const planWorkouts = getWorkoutsForDate(selectedDate);
  const requiredPlanWorkouts = planWorkouts.filter(workout => workout.type !== 'rest' && !workout.isOptional);
  const optionalPlanWorkouts = planWorkouts.filter(workout => workout.isOptional);
  const streakCount = useMemo(() => {
    if (!activePlan) return 0;
    return calculatePlanStreak(activePlan, completedWorkouts);
  }, [activePlan, completedWorkouts, allGeneratedWorkouts]);

  const handleGenerateWorkout = (params: GeneratedWorkoutParams) => {
    if (!activePlan || !userProfile) return;
    const workout = generateCustomWorkout(params, userProfile, activePlan.config.category, activePlan.id);
    saveGeneratedWorkout(workout);
    setAllGeneratedWorkouts(prev => [...prev, workout]);
    setGeneratedWorkouts(prev => [...prev, workout]);
  };

  const handleDeleteGenerated = (workoutId: string) => {
    if (!activePlan) return;
    deleteGeneratedWorkout(activePlan.id, workoutId);
    setAllGeneratedWorkouts(prev => prev.filter(w => w.id !== workoutId));
    setGeneratedWorkouts(prev => prev.filter(w => w.id !== workoutId));
    setSelectedWorkout(null);
  };

  const handleMarkCompleted = (workout: Workout) => {
    if (!activePlan) return;
    const isCompleted = Boolean(completedWorkouts[workout.id]);
    if (isCompleted) {
      unmarkWorkoutCompleted(activePlan.id, workout.id);
      setCompletedWorkouts(getCompletedWorkoutMap(activePlan.id));
      return;
    }
    const workoutDate = workout.date ? startOfDay(workout.date) : startOfDay(selectedDate);
    const today = startOfDay(new Date());
    if (isAfter(workoutDate, today)) return;
    markWorkoutCompleted(activePlan.id, workout.id, workoutDate);
    setCompletedWorkouts(getCompletedWorkoutMap(activePlan.id));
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

  const renderPlanWorkoutCard = (workout: Workout, idx: number) => (
    <div key={workout.id} className="relative">
      {activePlan && (
        <div className="absolute -top-2 right-2 z-10 flex gap-2">
          {completedWorkouts[workout.id] ? (
            <span className="flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-green-500/20 text-green-600 rounded-full border border-green-500/30">
              <CheckCircle2 className="w-3 h-3" />
              {t('workout.completedBadge')}
            </span>
          ) : workout.isOptional ? (
            <span className="flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-orange-500/20 text-orange-600 rounded-full border border-orange-500/30">
              <div className="w-3 h-3 rounded-full border border-current" />
              {t('workout.optionalLabel')}
            </span>
          ) : (
            <span className="flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-orange-500/20 text-orange-600 rounded-full border border-orange-500/30">
              <div className="w-3 h-3 rounded-full border border-current" />
              {t('workout.todoBadge')}
            </span>
          )}
          {workout.isOptional && completedWorkouts[workout.id] && (
            <span className="flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-orange-500/20 text-orange-600 rounded-full border border-orange-500/30">
              <div className="w-3 h-3 rounded-full border border-current" />
              {t('workout.optionalLabel')}
            </span>
          )}
        </div>
      )}
      <WorkoutCard
        workout={workout}
        index={idx}
        onClick={() => handleWorkoutCardClick(workout)}
        onStart={() => handleStartWorkout(workout)}
      />
    </div>
  );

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

  if (activePlayerWorkout && canStartWorkoutPlayer) {
    return (
      <WorkoutPlayer
        workout={activePlayerWorkout}
        onExit={() => setActivePlayerWorkout(null)}
      />
    );
  }

  if (selectedWorkout && canViewWorkoutDetails) {
    const isGenerated = (selectedWorkout as { isGenerated?: boolean }).isGenerated === true;
    const workoutDate = selectedWorkout.date ? startOfDay(selectedWorkout.date) : startOfDay(selectedDate);
    const canComplete = !isAfter(workoutDate, startOfDay(new Date()));
    const isCompleted = !!completedWorkouts[selectedWorkout.id];
    return (
      <WorkoutDetailView 
        workout={selectedWorkout} 
        onBack={() => { setSelectedWorkout(null); setActivePlayerWorkout(null); }}
        showBackButton={false}
        onStartWorkout={handleStartWorkout}
        isGenerated={isGenerated}
        onDelete={isGenerated ? () => handleDeleteGenerated(selectedWorkout.id) : undefined}
        onMarkCompleted={handleMarkCompleted}
        isCompleted={isCompleted}
        canComplete={canComplete}
      />
    );
  }

  return (
    <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-heading text-2xl text-foreground">
                  {t('workouts.title')}
                </h2>
                {streakCount > 0 && (
                  <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-500/15 border border-orange-500/30">
                    <Flame className="w-3 h-3 text-orange-500" />
                    <span className="text-[11px] font-semibold text-orange-600">
                      {t('workouts.streak', { n: streakCount })}
                    </span>
                  </div>
                )}
              </div>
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
            const workouts = getWorkoutsForDate(date) || [];
            const isSelected = isSameDay(date, selectedDate);
            const hasRequiredWorkout = workouts.some(w => w.type !== 'rest' && !w.isOptional);
            const isRest = workouts.length > 0 && workouts.every(w => w.type === 'rest');
            
            // Check day completion status using new logic
            const dayCompleted = activePlan ? isDayCompleted(activePlan, date, completedWorkouts, allGeneratedWorkouts) : false;
            
            // Should we show a dot? 
            let dotClass = 'bg-transparent';
            
            if (dayCompleted) {
              // Handled by icon branch
            } else if ((hasRequiredWorkout) || getGeneratedWorkoutsForDate(activePlan?.id || '', date).length > 0) {
              // Has pending workout (plan or generated)
              dotClass = isSelected ? 'bg-primary-foreground' : 'bg-primary';
            } else if (isRest) {
               // Rest day, not completed (means it's in the future OR extras exist and are pending)
               dotClass = 'bg-muted-foreground/30';
            }
            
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
                {dayCompleted ? (
                  <Check className={`w-3 h-3 mt-1 ${isSelected ? 'text-green-300' : 'text-green-500'} stroke-[4px]`} />
                ) : (
                  <div className={`w-2 h-2 rounded-full mt-1 ${dotClass}`} />
                )}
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
          {requiredPlanWorkouts.length > 0 ? (
            requiredPlanWorkouts.map((workout, idx) => renderPlanWorkoutCard(workout, idx))
          ) : planWorkouts.length > 0 ? (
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
            generatedWorkouts.length === 0 && (
              <div className="gradient-card rounded-2xl border border-border/50 p-6 shadow-card text-center py-8 text-muted-foreground">
                <p>{t('workouts.noWorkout')}</p>
              </div>
            )
          )}

          {optionalPlanWorkouts.length > 0 && (
            <div className="space-y-3">
              {optionalPlanWorkouts.map((workout, idx) => renderPlanWorkoutCard(workout, idx))}
            </div>
          )}

          {/* Generated Workouts for this day */}
          {generatedWorkouts.map((workout, idx) => (
            <div key={workout.id} className="relative">
              <div className="absolute -top-2 right-2 z-10 flex gap-2">
                {activePlan && (
                  completedWorkouts[workout.id] ? (
                    <span className="flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-green-500/20 text-green-600 rounded-full border border-green-500/30">
                      <CheckCircle2 className="w-3 h-3" />
                      {t('workout.completedBadge')}
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-orange-500/20 text-orange-600 rounded-full border border-orange-500/30">
                      <div className="w-3 h-3 rounded-full border border-current" />
                      {t('workout.todoBadge')}
                    </span>
                  )
                )}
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
