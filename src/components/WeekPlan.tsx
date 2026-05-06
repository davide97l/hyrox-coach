import { useState } from 'react';
import { motion } from 'framer-motion';
import { TrainingPlan, Workout } from '@/types';
import { WorkoutCard } from './WorkoutCard';
import { Clock, TrendingUp, MessageSquare, Sparkles } from 'lucide-react';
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
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="group relative overflow-hidden rounded-2xl border bg-card shadow-sm transition-all duration-300"
    >
      {/* Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full p-4 flex items-center justify-between transition-colors hover:bg-muted/30"
      >
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <div className="flex h-14 w-14 flex-col items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <span className="text-[10px] font-medium tracking-wide uppercase opacity-90">
              {language === 'zh' ? t('week.label') : 'Week'}
            </span>
            <span className="text-xl font-heading leading-none">
              {language === 'zh' ? `${week.weekNumber}周` : week.weekNumber}
            </span>
          </div>
          <div className="min-w-0 text-left">
            <h3 className="font-heading text-lg tracking-tight text-foreground truncate">{translateFocus(week.focus)}</h3>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="w-3.5 h-3.5" />
                <span>{week.totalVolume} {t('week.total')}</span>
              </div>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>{week.workouts.filter(w => w.type !== 'rest').length} {t('week.workoutsCount')}</span>
              </div>
            </div>
          </div>
        </div>

        <motion.div
          animate={{ rotate: isExpanded ? 180 : 0 }}
          transition={{ duration: 0.2 }}
          className="flex h-8 w-8 items-center justify-center rounded-md border text-muted-foreground transition-colors group-hover:bg-muted"
        >
          <svg
            width="12"
            height="8"
            viewBox="0 0 12 8"
            fill="none"
            className="text-current"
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
        <div className="border-t border-border/40 px-4 pb-4">
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {week.notes && (
              <div className="col-span-full rounded-xl bg-primary/5 p-4 text-sm text-primary flex gap-3 items-start border border-primary/10">
                <div className="rounded-lg bg-primary/10 p-1.5 mt-0.5">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div className="space-y-1">
                  <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-primary/85">{t('week.focus', 'Focus')}</p>
                  <p className="text-[14px] leading-relaxed text-foreground/90 font-sans">{translateNotes(week.notes)}</p>
                </div>
              </div>
            )}
            {week.workouts.map((workout, index) => (
              <WorkoutCard 
                key={workout.id} 
                workout={workout} 
                index={index}
                onClick={() => onSelectWorkout(workout)}
                compact={true}
              />
            ))}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
