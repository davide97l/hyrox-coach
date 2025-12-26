import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SavedTrainingPlan, Workout } from '@/types/training';
import { useLanguage } from '@/contexts/LanguageContext';
import { WeekPlan } from '@/components/WeekPlan';
import { WorkoutDetailView } from '@/components/WorkoutDetailView';
import { Calendar as CalendarIcon } from 'lucide-react';

interface CalendarViewProps {
  activePlan: SavedTrainingPlan | null;
}

export function CalendarView({ activePlan }: CalendarViewProps) {
  const { t } = useLanguage();
  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null);

  if (!activePlan) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <CalendarIcon className="w-12 h-12 text-muted-foreground/50 mb-4" />
        <p className="text-muted-foreground">{t('calendar.noPlan')}</p>
        <p className="text-sm text-muted-foreground/70 mt-1">{t('calendar.createPlanFirst')}</p>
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

  const totalVolume = activePlan.weeks.reduce((sum, week) => sum + week.totalVolume, 0);
  const totalWorkouts = activePlan.weeks.reduce((sum, week) => 
    sum + week.workouts.filter(w => w.type !== 'rest').length, 0
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-2xl text-foreground mb-2">
          {t('plan.title')}
        </h2>
        <p className="text-muted-foreground">
          {t('plan.personalized')}
        </p>
      </div>

      {/* Plan Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="gradient-card rounded-xl border border-border/50 p-4 text-center">
          <div className="text-2xl font-bold text-primary">
            {activePlan.weeks.length}
          </div>
          <div className="text-xs text-muted-foreground uppercase tracking-wider">
            {t('plan.duration')}
          </div>
        </div>
        <div className="gradient-card rounded-xl border border-border/50 p-4 text-center">
          <div className="text-2xl font-bold text-primary">
            {Math.round(totalVolume / 60)}h
          </div>
          <div className="text-xs text-muted-foreground uppercase tracking-wider">
            {t('plan.totalVolume')}
          </div>
        </div>
        <div className="gradient-card rounded-xl border border-border/50 p-4 text-center">
          <div className="text-2xl font-bold text-primary">
            {totalWorkouts}
          </div>
          <div className="text-xs text-muted-foreground uppercase tracking-wider">
            {t('plan.workouts')}
          </div>
        </div>
      </div>

      {/* Weeks */}
      <div className="space-y-4">
        {activePlan.weeks.map((week) => (
          <WeekPlan
            key={week.id}
            week={week}
            onSelectWorkout={setSelectedWorkout}
          />
        ))}
      </div>
    </div>
  );
}
