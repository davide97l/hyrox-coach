import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TrainingPlan, UserProfile, Workout } from '@/types/training';
import { WeekPlan } from './WeekPlan';
import { WorkoutDetailView } from './WorkoutDetailView';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Calendar, Dumbbell, TrendingUp } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

interface TrainingPlanViewProps {
  plans: TrainingPlan[];
  profile: UserProfile;
  onBack: () => void;
}

export function TrainingPlanView({ plans, profile, onBack }: TrainingPlanViewProps) {
  const { t } = useLanguage();
  const [expandedWeek, setExpandedWeek] = useState<number | null>(1);
  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null);

  const totalVolume = plans.reduce((sum, p) => sum + p.totalVolume, 0);
  const totalWorkouts = plans.reduce((sum, p) => sum + p.workouts.filter(w => w.type !== 'rest').length, 0);

  const stats = [
    { icon: Calendar, label: t('plan.duration'), value: t('plan.weeks').replace('{n}', String(plans.length)) },
    { icon: TrendingUp, label: t('plan.totalVolume'), value: `${Math.round(totalVolume / 60)}h` },
    { icon: Dumbbell, label: t('plan.workouts'), value: totalWorkouts.toString() },
  ];

  const handleWorkoutClick = (workout: Workout) => {
    setSelectedWorkout(workout);
  };

  const handleBackFromWorkout = () => {
    setSelectedWorkout(null);
  };

  return (
    <AnimatePresence mode="wait">
      {selectedWorkout ? (
        <motion.div
          key="workout-detail"
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -50 }}
          transition={{ duration: 0.2 }}
        >
          <WorkoutDetailView workout={selectedWorkout} onBack={handleBackFromWorkout} />
        </motion.div>
      ) : (
        <motion.div
          key="plan-view"
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 50 }}
          transition={{ duration: 0.2 }}
          className="space-y-8"
        >
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between"
          >
            <Button variant="ghost" onClick={onBack} className="gap-2">
              <ArrowLeft className="w-4 h-4" />
              {t('plan.back')}
            </Button>
          </motion.div>

          {/* Title */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-center space-y-2"
          >
            <h2 className="font-heading text-3xl md:text-4xl text-foreground">
              {t('plan.title')}
            </h2>
            <p className="text-muted-foreground">
              {t('plan.personalized')}
            </p>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="grid grid-cols-3 gap-4"
          >
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="gradient-card rounded-xl border border-border/50 p-4 text-center shadow-card"
              >
                <stat.icon className="w-5 h-5 mx-auto mb-2 text-primary" />
                <div className="font-heading text-xl text-foreground">{stat.value}</div>
                <div className="text-xs text-muted-foreground uppercase tracking-wider">{stat.label}</div>
              </div>
            ))}
          </motion.div>

          {/* Week plans */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="space-y-4"
          >
            {plans.map((plan) => (
              <WeekPlan
                key={plan.id}
                plan={plan}
                isExpanded={expandedWeek === plan.weekNumber}
                onToggle={() =>
                  setExpandedWeek(expandedWeek === plan.weekNumber ? null : plan.weekNumber)
                }
                onWorkoutClick={handleWorkoutClick}
              />
            ))}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
