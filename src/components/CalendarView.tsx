import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SavedTrainingPlan, Workout } from '@/types';
import { useLanguage } from '@/contexts/LanguageContext';
import { useRevenueCat } from '@/contexts/RevenueCatContext';
import { FEATURES, handleWorkoutDetailAccess, handleWorkoutPlayerAccess, hasFeatureAccess } from '@/config/features';
import { OfflineAlertDialog } from '@/components/ui/offline-alert-dialog';
import { WeekPlan } from '@/components/WeekPlan';
import { WorkoutDetailView } from '@/components/WorkoutDetailView';
import { WorkoutPlayer } from '@/components/WorkoutPlayer';
import { Calendar as CalendarIcon } from 'lucide-react';

interface CalendarViewProps {
  activePlan: SavedTrainingPlan | null;
  showTitle?: boolean;
}

export function CalendarView({ activePlan, showTitle = true }: CalendarViewProps) {
  const { t } = useLanguage();
  const { isPro, presentPaywall } = useRevenueCat();
  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null);
  const [activePlayerWorkout, setActivePlayerWorkout] = useState<Workout | null>(null);
  const [offlineDialogOpen, setOfflineDialogOpen] = useState(false);
  const canViewWorkoutDetails = hasFeatureAccess(FEATURES.PREMIUM.VIEW_WORKOUT_DETAILS, isPro);
  const canStartWorkoutPlayer = hasFeatureAccess(FEATURES.PREMIUM.START_WORKOUT_PLAYER, isPro);

  useEffect(() => {
    if (!canViewWorkoutDetails && selectedWorkout) {
      setSelectedWorkout(null);
    }

    if (!canStartWorkoutPlayer && activePlayerWorkout) {
      setActivePlayerWorkout(null);
    }
  }, [canViewWorkoutDetails, canStartWorkoutPlayer, selectedWorkout, activePlayerWorkout]);

  const handleWorkoutClick = async (workout: Workout) => {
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

  if (!activePlan) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <CalendarIcon className="w-12 h-12 text-muted-foreground/50 mb-4" />
        <p className="text-muted-foreground">{t('calendar.noPlan')}</p>
        <p className="text-sm text-muted-foreground/70 mt-1">{t('calendar.createPlanFirst')}</p>
      </div>
    );
  }

  if (activePlayerWorkout && canStartWorkoutPlayer) {
    return (
      <WorkoutPlayer
        workout={activePlayerWorkout}
        onExit={() => {
          setActivePlayerWorkout(null);
          setSelectedWorkout(null);
        }}
      />
    );
  }

  if (selectedWorkout && canViewWorkoutDetails) {
    return (
      <WorkoutDetailView 
        workout={selectedWorkout} 
        onBack={() => {
          setSelectedWorkout(null);
          setActivePlayerWorkout(null);
        }} 
        showBackButton={false}
        onStartWorkout={handleStartWorkout}
      />
    );
  }

  return (
    <div className="space-y-6">
      {showTitle && (
        <h2 className="font-heading text-2xl text-foreground">
          {t('plan.title')}
        </h2>
      )}

      {/* Weeks */}
      <div className="space-y-4">
        {activePlan.weeks.map((week) => (
          <WeekPlan
            key={week.id}
            week={week}
            onSelectWorkout={handleWorkoutClick}
          />
        ))}
      </div>
      
      <OfflineAlertDialog 
        open={offlineDialogOpen} 
        onOpenChange={setOfflineDialogOpen}
        type="feature"
      />
    </div>
  );
}
