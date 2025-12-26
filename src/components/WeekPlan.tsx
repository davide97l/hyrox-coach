import { useState } from 'react';
import { motion } from 'framer-motion';
import { TrainingPlan, Workout } from '@/types/training';
import { WorkoutCard } from './WorkoutCard';
import { Clock, TrendingUp, MessageSquare } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

interface WeekPlanProps {
  week: TrainingPlan;
  onSelectWorkout: (workout: Workout) => void;
}

// Map week focus to translation keys
const focusMap: Record<string, string> = {
  'Base Building': 'focus.base',
  'Strength & Endurance': 'focus.strength',
  'Race Specific': 'focus.race',
  'Taper & Peak': 'focus.taper',
};

// Map week notes to translation keys
const notesMap: Record<string, string> = {
  'Recovery week - reduce intensity and focus on technique. Listen to your body.': 'notes.recovery',
  'Focus on learning the movements and establishing good habits this week.': 'notes.week1',
  'Race week! Stay fresh, trust your training, and execute your race plan.': 'notes.raceWeek',
  'Push hard but prioritize recovery. Nutrition and sleep are crucial for adaptation.': 'notes.default',
};

export function WeekPlan({ week, onSelectWorkout }: WeekPlanProps) {
  const { t, language } = useLanguage();
  const [isExpanded, setIsExpanded] = useState(false);

  const translateFocus = (focus: string): string => {
    const key = focusMap[focus];
    return key ? t(key) : focus;
  };

  const translateNotes = (notes: string): string => {
    const key = notesMap[notes];
    return key ? t(key) : notes;
  };
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="gradient-card rounded-2xl border border-border/50 overflow-hidden shadow-card"
    >
      {/* Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full p-6 flex items-center justify-between hover:bg-foreground/5 transition-colors"
      >
        <div className="flex items-center gap-6">
          <div className="flex flex-col items-center justify-center w-16 h-16 rounded-xl gradient-hero">
            <span className="text-xs font-medium text-primary-foreground/80 uppercase">
              {language === 'zh' ? t('week.label') : 'Week'}
            </span>
            <span className="text-2xl font-heading text-primary-foreground">
              {language === 'zh' ? `${week.weekNumber}周` : week.weekNumber}
            </span>
          </div>
          <div className="text-left">
            <h3 className="font-heading text-xl text-foreground">{translateFocus(week.focus)}</h3>
            <div className="flex items-center gap-4 mt-1">
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <Clock className="w-4 h-4" />
                <span className="text-sm">{week.totalVolume} {t('week.total')}</span>
              </div>
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <TrendingUp className="w-4 h-4" />
                <span className="text-sm">{week.workouts.filter(w => w.type !== 'rest').length} {t('week.workoutsCount')}</span>
              </div>
            </div>
          </div>
        </div>

        <motion.div
          animate={{ rotate: isExpanded ? 180 : 0 }}
          transition={{ duration: 0.2 }}
          className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center"
        >
          <svg
            width="12"
            height="8"
            viewBox="0 0 12 8"
            fill="none"
            className="text-muted-foreground"
          >
            <path
              d="M1 1.5L6 6.5L11 1.5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </motion.div>
      </button>

      {/* Expanded content */}
      <motion.div
        initial={false}
        animate={{
          height: isExpanded ? 'auto' : 0,
          opacity: isExpanded ? 1 : 0,
        }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        className="overflow-hidden"
      >
        <div className="px-6 pb-6 space-y-4">
          {/* Notes */}
          <div className="flex items-start gap-3 p-4 rounded-xl bg-primary/5 border border-primary/20">
            <MessageSquare className="w-5 h-5 text-primary mt-0.5" />
            <p className="text-sm text-foreground/80">{translateNotes(week.notes)}</p>
          </div>

          {/* Workouts grid */}
          <div className="grid gap-4 md:grid-cols-2">
            {week.workouts.map((workout, index) => (
              <WorkoutCard 
                key={workout.id} 
                workout={workout} 
                index={index}
                onClick={() => onSelectWorkout(workout)}
              />
            ))}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
