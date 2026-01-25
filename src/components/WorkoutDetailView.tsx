import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Workout, WorkoutBlock, WorkoutStep } from '@/types';
import { ArrowLeft, Timer, Dumbbell, Moon, Activity, CheckCircle2, Repeat, Play, Trash2, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BackButton } from '@/components/ui/action-button';
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/contexts/LanguageContext';
import { WorkoutShareModal } from '@/components/WorkoutShareModal';
import { getPaceLabel } from '@/lib/translationHelpers';
import { useWorkoutTranslations } from '@/hooks/useWorkoutTranslations';
import { workoutTypeConfig, intensityColors, getBlockBorderColor } from '@/lib/workoutUIConfig';
import { formatReps } from '@/lib/formatters';

interface WorkoutDetailViewProps {
  workout: Workout;
  onBack: () => void;
  showBackButton?: boolean;
  onStartWorkout?: (workout: Workout) => void;
  isGenerated?: boolean;
  onDelete?: () => void;
  onMarkCompleted?: (workout: Workout) => void;
  isCompleted?: boolean;
  canComplete?: boolean;
}

import { stepNameMap, descriptionMap, paceMap, titleEffortMap } from '@/lib/translationMaps';


/**
 * Circuit Step Card Component
 * Displays individual exercises within a circuit/AMRAP block
 * Shows name, intensity, duration/reps/distance, pace, and description
 */
function CircuitStepCard({ step, index }: { step: WorkoutStep; index: number }) {
  const { t } = useLanguage();
  const { formatDuration, formatReps, translateStepName, translateDescription, translateIntensity } = useWorkoutTranslations();

  // Local translate for step names with fraction suffix handling
  const translateName = (name: string) => {
    // Handle legacy fraction suffixes like " 1/3"
    const fractionMatch = name.trim().match(/^(.*)\s+(\d+)\/(\d+)$/);
    let base = name.trim();
    let setSuffix = '';
    if (fractionMatch) {
      base = fractionMatch[1].trim();
      const setNum = parseInt(fractionMatch[2], 10);
      const total = parseInt(fractionMatch[3], 10);
      setSuffix = ` - ${t('workout.setOf', { current: setNum, total })}`;
    }

    const value = base;
    const key = stepNameMap[value];
    if (key) return t(key) + setSuffix;
    // Case-insensitive exact match
    const found = Object.keys(stepNameMap).find((k) => k.toLowerCase() === value.toLowerCase());
    if (found) return t(stepNameMap[found]) + setSuffix;

    // Fallback: normalize and try substring matches to handle variants like "Back Squats:" or "Back Squats (heavy)"
    // Prioritize longer matches to prevent "Bent Over Rows" matching "Row"
    const normalize = (s: string) => s.trim().replace(/[\u2013\u2014–—:,()]+/g, '').replace(/\s+/g, ' ').toLowerCase();
    const normValue = normalize(value);
    const candidates = Object.keys(stepNameMap).filter((k) => {
      const normKey = normalize(k);
      return normKey === normValue || normValue.includes(normKey) || normKey.includes(normValue);
    });
    // Sort by length descending to prefer longer, more specific matches
    const substringFound = candidates.sort((a, b) => b.length - a.length)[0];
    if (substringFound) return t(stepNameMap[substringFound]) + setSuffix;

    return value + setSuffix;
  };

  // Local translateDescription for circuit steps with AMRAP handling
  const translateDesc = (desc: string) => {
    // Handle AMRAP descriptions with dynamic rest values
    if (desc.startsWith('AMRAP_DESC:')) {
      const restSeconds = desc.split(':')[1];
      return t('step.amrapDescription', { rest: restSeconds });
    }
    const restMatch = desc.match(/Complete as many rounds as possible\. Rest (\d+)s between rounds as needed\./);
    if (restMatch) {
      return t('step.amrapDescription', { rest: restMatch[1] });
    }

    const directKey = descriptionMap[desc];
    if (directKey) return t(directKey);

    const translatePart = (part: string) => {
      const trimmed = part.trim();
      // Try description maps first
      const key = descriptionMap[trimmed];
      if (key) return t(key);

      // Case-insensitive fallback for description maps
      const foundDescMap = Object.keys(descriptionMap).find((k) => k.toLowerCase() === trimmed.toLowerCase());
      if (foundDescMap) return t(descriptionMap[foundDescMap]);

      // Also try matching known step names (e.g., "jog recovery") which may appear as part of a description/rest string
      const foundStepName = Object.keys(stepNameMap).find((k) => k.toLowerCase() === trimmed.toLowerCase());
      if (foundStepName) return t(stepNameMap[foundStepName]);

      // Try substring matches: if the trimmed text contains a known key, replace that part with its translation
      const allKnownKeys = [...Object.keys(descriptionMap), ...Object.keys(stepNameMap)];
      for (const known of allKnownKeys) {
        const normKnown = known.trim().toLowerCase();
        if (!normKnown) continue;
        const escaped = known.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
        const wordRegex = new RegExp(`\\b${escaped}\\b`, 'i');
        if (wordRegex.test(trimmed)) {
          const translated = (descriptionMap[known] && t(descriptionMap[known])) || (stepNameMap[known] && t(stepNameMap[known]));
          if (translated) {
            return trimmed.replace(wordRegex, translated);
          }
        }
      }

      return trimmed;
    };

    if (desc.includes(' - ')) {
      return desc
        .split(' - ')
        .map((part) => translatePart(part.trim()))
        .join(' - ');
    }

    return translatePart(desc);
  };

  return (
    <div className="flex gap-2 p-2 bg-background/50 rounded-md border border-primary/20">
      <div className="flex-shrink-0 w-5 h-5 rounded-full bg-primary/30 flex items-center justify-center">
        <span className="text-[10px] font-bold text-primary">{index + 1}</span>
      </div>
      
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <h5 className="font-medium text-foreground text-xs uppercase">{translateName(step.name)}</h5>
          {step.intensity && (
            <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border flex-shrink-0', intensityColors[step.intensity])}>
              {translateIntensity(step.intensity)}
            </span>
          )}
        </div>
        
        <div className="flex flex-wrap gap-1.5 text-[10px] text-muted-foreground mt-0.5">
          {step.duration && (
            <span className="flex items-center gap-0.5">
              <Timer className="w-2.5 h-2.5" />
              {formatDuration(step.duration)}
            </span>
          )}
          {step.distance && (
            <span className="flex items-center gap-0.5">
              <Activity className="w-2.5 h-2.5" />
              {step.distance}
            </span>
          )}
          {step.reps && (
            <span className="flex items-center gap-0.5">
              <Dumbbell className="w-2.5 h-2.5" />
              {formatReps(step.reps)}
            </span>
          )}
          {step.pace && (
            <span className="text-primary font-medium">
              @ {getPaceLabel(step.pace, t) ?? step.pace}
            </span>
          )}
        </div>
        
        {step.description && (
          <p className="text-[10px] text-muted-foreground/70 italic mt-0.5">
            {(() => {
              const translated = translateDesc(step.description);
              if (step.weight && translated && !translated.startsWith(step.weight) && !translated.includes(step.weight)) {
                return `${step.weight} - ${translated}`;
              }
              return translated;
            })()}
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Check if step is a rest/recovery step (explicit rest only)
 */
const isRestStep = (step?: WorkoutStep) => {
  if (!step?.name) return false;
  const lower = step.name.trim().toLowerCase();
  return lower === 'rest' || lower.startsWith('rest ');
};

/**
 * Step Card Component
 * Displays a single workout step or circuit block
 * Handles circuit expansion, set/rep formatting, and translations
 */
function StepCard({ step, index, nextStep }: { step: WorkoutStep; index: number; nextStep?: WorkoutStep }) {
  const { t } = useLanguage();
  const { formatDuration, formatReps, translateIntensity } = useWorkoutTranslations();

  const appendRepUnit = (text: string) => {
    const unit = t('workout.reps');
    const trimmed = text.trim();
    const sep = unit.toLowerCase() === 'reps' ? ' ' : '';
    if (/^\d+(\s*-\s*\d+)?$/.test(trimmed)) {
      return `${trimmed}${sep}${unit}`;
    }
    if (/^\d+\s*x$/i.test(trimmed)) {
      return `${trimmed.replace(/x$/i, '').trim()}${sep}${unit}`;
    }
    return trimmed;
  };

  const translateName = (name: string) => {
    // Check if it starts with AMRAP
    if (name.startsWith('AMRAP')) {
      const mins = name.match(/\d+/)?.[0] || '20';
      return t('step.amrap').replace('{n}', mins);
    }
    // Check if it starts with Repeat cycle
    if (name.startsWith('Repeat cycle')) {
      const reps = name.match(/×(\d+)/)?.[1] || '3';
      return t('step.repeatCycle').replace('{n}', reps);
    }
    // Handle legacy fraction suffixes like " 1/3" and render as localized "Set X of Y"
    const fractionMatch = name.trim().match(/^(.*)\s+(\d+)\/(\d+)$/);
    let base = name.trim();
    let setSuffix = '';
    if (fractionMatch) {
      base = fractionMatch[1].trim();
      const setNum = parseInt(fractionMatch[2], 10);
      const total = parseInt(fractionMatch[3], 10);
      setSuffix = ` - ${t('workout.setOf', { current: setNum, total })}`;
    }

    const value = base;
    const key = stepNameMap[value];
    if (key) return t(key) + setSuffix;
    const found = Object.keys(stepNameMap).find((k) => k.toLowerCase() === value.toLowerCase());
    if (found) return t(stepNameMap[found]) + setSuffix;

    // Robust fallback: normalize and try substring matches to handle variants like "Back Squats:" or "Back Squats (heavy)"
    // Prioritize longer matches to prevent "Bent Over Rows" matching "Row"
    const normalize = (s: string) => s.trim().replace(/[\u2013\u2014–—:,()]+/g, '').replace(/\s+/g, ' ').toLowerCase();
    const normValue = normalize(value);
    const candidates = Object.keys(stepNameMap).filter((k) => {
      const normKey = normalize(k);
      return normKey === normValue || normValue.includes(normKey) || normKey.includes(normValue);
    });
    // Sort by length descending to prefer longer, more specific matches
    const substringFound = candidates.sort((a, b) => b.length - a.length)[0];
    if (substringFound) return t(stepNameMap[substringFound]) + setSuffix;

    return value + setSuffix;
  };

  const translateDesc = (desc: string) => {
    const trimmedDesc = desc.trim();
    // Try direct lookups with punctuation variants before splitting
    const directCandidates = [trimmedDesc];
    if (!trimmedDesc.endsWith('.')) {
      directCandidates.push(`${trimmedDesc}.`);
    }
    directCandidates.push(trimmedDesc.replace(/\.+$/, ''));

    for (const candidate of directCandidates) {
      const directKey = descriptionMap[candidate];
      if (directKey) return t(directKey);
    }

    const translatePart = (part: string) => {
      const trimmed = part.trim();
      // Try description maps first
      const key = descriptionMap[trimmed];
      if (key) return t(key);

      // Case-insensitive fallback for description maps
      const foundDescMap = Object.keys(descriptionMap).find((k) => k.toLowerCase() === trimmed.toLowerCase());
      if (foundDescMap) return t(descriptionMap[foundDescMap]);

      // Also try matching known step names (e.g., "jog recovery") which may appear as part of a description/rest string
      const foundStepName = Object.keys(stepNameMap).find((k) => k.toLowerCase() === trimmed.toLowerCase());
      if (foundStepName) return t(stepNameMap[foundStepName]);

      // Try substring matches: if the trimmed text contains a known key, replace that part with its translation
      const allKnownKeys = [...Object.keys(descriptionMap), ...Object.keys(stepNameMap)];
      for (const known of allKnownKeys) {
        const normKnown = known.trim().toLowerCase();
        if (!normKnown) continue;
        const escaped = known.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
        const wordRegex = new RegExp(`\\b${escaped}\\b`, 'i');
        if (wordRegex.test(trimmed)) {
          const translated = (descriptionMap[known] && t(descriptionMap[known])) || (stepNameMap[known] && t(stepNameMap[known]));
          if (translated) {
            return trimmed.replace(wordRegex, translated);
          }
        }
      }

      return trimmed;
    };

    if (desc.includes(' - ')) {
      return desc
        .split(' - ')
        .map((part) => translatePart(part.trim()))
        .join(' - ');
    }

    return translatePart(desc);
  };

  const isCircuit = step.circuitSteps && step.circuitSteps.length > 0;

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05 }}
      className={cn(
        "p-3 rounded-lg border",
        isCircuit 
          ? "bg-primary/5 border-primary/30" 
          : "bg-secondary/30 border-border/50"
      )}
    >
      <div className="flex gap-3">
        <div className={cn(
          "flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center",
          isCircuit ? "bg-primary/30" : "bg-primary/20"
        )}>
          {isCircuit ? (
            <Repeat className="w-3.5 h-3.5 text-primary" />
          ) : (
            <span className="text-xs font-bold text-primary">{index + 1}</span>
          )}
        </div>
        
        <div className="flex-1 space-y-1.5 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h4 className={cn(
              "font-medium text-foreground text-sm",
              isCircuit && "text-primary"
            )}>
              {translateName(step.name)}
            </h4>
            {step.intensity && (
              <span className={cn('text-xs px-2 py-0.5 rounded-full border flex-shrink-0', intensityColors[step.intensity])}>
                {translateIntensity(step.intensity)}
              </span>
            )}
          </div>
          
          {!isCircuit && (
            <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
              {step.duration && (
                <span className="flex items-center gap-1">
                  <Timer className="w-3 h-3" />
                  {formatDuration(step.duration)}
                </span>
              )}
              {step.sets && step.reps && (
                <span className="flex items-center gap-1">
                  <Dumbbell className="w-3 h-3" />
                  {step.sets} × {appendRepUnit(formatReps(step.reps))}
                </span>
              )}
              {!step.sets && step.reps && (
                <span className="flex items-center gap-1">
                  <Dumbbell className="w-3 h-3" />
                  {appendRepUnit(formatReps(step.reps))}
                </span>
              )}
              {step.sets && !step.reps && step.distance && (
                <span className="flex items-center gap-1">
                  <Dumbbell className="w-3 h-3" />
                  {step.sets} × {step.distance}
                </span>
              )}
              {!step.sets && !step.reps && step.distance && (
                <span className="flex items-center gap-1">
                  <Activity className="w-3 h-3" />
                  {step.distance}
                </span>
              )}
              {step.pace && (
                <span className="text-primary font-medium">
                  @ {getPaceLabel(step.pace, t) ?? step.pace}
                </span>
              )}
              {step.rest && !isRestStep(nextStep) && (
                <span className="text-muted-foreground/70">
                  {t('step.rest')}: {translateDesc(step.rest)}
                </span>
              )}
            </div>
          )}
          
          {step.description && !isCircuit && (
            <p className="text-xs text-muted-foreground/70 italic">
              {translateDesc(step.description)}
            </p>
          )}
        </div>
      </div>

      {/* Circuit exercises */}
      {isCircuit && (
        <div className="mt-3 space-y-2">
          <div className="flex items-center gap-2 mb-2">
            <div className="h-px flex-1 bg-primary/20" />
            <span className="text-[10px] text-primary font-medium uppercase tracking-wider">
              {t('circuit.repeatExercises')}
            </span>
            <div className="h-px flex-1 bg-primary/20" />
          </div>
          {step.circuitSteps!.map((circuitStep, circuitIndex) => (
            <CircuitStepCard 
              key={circuitIndex} 
              step={circuitStep} 
              index={circuitIndex}
            />
          ))}
        </div>
      )}
    </motion.div>
  );
}

/**
 * Expand steps with sets and rest into individual sequential steps for display
 * E.g., "3 × 12 reps Back Squats (rest: 90s)" becomes:
 * - Back Squats - Set 1 of 3
 * - Rest (90s)
 * - Back Squats - Set 2 of 3
 * - Rest (90s)
 * - Back Squats - Set 3 of 3
 */
function expandStepsForDisplay(steps: WorkoutStep[], t: (key: string, params?: Record<string, string | number>) => string): WorkoutStep[] {
  const expandedSteps: WorkoutStep[] = [];
  
  for (let si = 0; si < steps.length; si++) {
    const step = steps[si];
    // Skip circuit steps - they have their own display logic
    if (step.circuitSteps && step.circuitSteps.length > 0) {
      expandedSteps.push(step);
      continue;
    }

    // Check if step has sets and rest (needs expansion)
    const setsCount = step.sets ?? 0;
    const hasRest = !!(step.rest && step.rest.trim() !== '');

    if (setsCount > 1 && hasRest) {
      // Preserve unit when creating rest steps so "2 min" doesn't become "2s"
      const restRaw = (step.rest || '').toLowerCase();
      const numMatch = restRaw.match(/(\d+(?:\.\d+)?)/);
      const restNum = numMatch ? numMatch[1] : '60';
      const useMinutes = /min/i.test(restRaw);
      const durationStr = useMinutes ? `${restNum} min` : `${restNum}s`;

      for (let i = 0; i < setsCount; i++) {
        // Add the exercise step (Set X)
        expandedSteps.push({
          ...step,
          name: `${step.name} - ${t('workout.setOf', { current: i + 1, total: setsCount })}`,
          sets: undefined, // Remove sets since we're showing individual
          rest: undefined, // Remove rest since we add it as separate step
        });

        // Add rest step after each set except the last one
        if (i < setsCount - 1) {
          expandedSteps.push({
            name: t('step.rest'),
            duration: durationStr,
            intensity: 'recovery' as const,
            description: 'Catch breath, stay focused for next effort.',
          });
        }
      }
    } else {
      // Keep step as-is; generator already adds explicit Rest steps between exercises
      expandedSteps.push(step);
    }
  }
  
  return expandedSteps;
}

/**
 * Block Section Component
 * Renders a workout block (Warm-up, Main Set, Cool-down, etc.)
 * with color-coded border and expanded steps
 */
function BlockSection({ block, blockIndex }: { block: WorkoutBlock; blockIndex: number }) {
  const { t } = useLanguage();
  const { translateBlockName } = useWorkoutTranslations();
  
  const borderColor = getBlockBorderColor(block.name);
  const translatedBlockName = translateBlockName(block.name);
  
  // Expand steps with sets and rest into individual steps
  const expandedSteps = expandStepsForDisplay(block.steps, t);
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: blockIndex * 0.1 }}
      className={cn('border-l-4 pl-4', borderColor)}
    >
      <h3 className="font-heading text-lg text-foreground mb-3 flex items-center gap-2">
        <div className="w-1.5 h-1.5 rounded-full bg-primary" />
        {translatedBlockName}
      </h3>
      
      <div className="space-y-2">
        {expandedSteps.map((step, stepIndex) => (
          <StepCard key={stepIndex} step={step} index={stepIndex} nextStep={expandedSteps[stepIndex + 1]} />
        ))}
      </div>
    </motion.div>
  );
}

export function WorkoutDetailView({ workout, onBack, showBackButton = true, onStartWorkout, isGenerated, onDelete, onMarkCompleted, isCompleted, canComplete }: WorkoutDetailViewProps) {
  const { t } = useLanguage();
  const { 
    translateTitle, 
    translateDescription, 
    translateDay, 
    intensityLabels,
    getPaceLabel: hookGetPaceLabel
  } = useWorkoutTranslations();
  
  const config = workoutTypeConfig[workout.type];
  const Icon = config.icon;
  // Share state
  const [shareOpen, setShareOpen] = useState(false);

  // For running workouts, surface an effort label (easy, tempo, etc.) instead of a raw pace string
  const runEffortLabel = useMemo(() => {
    if (workout.type !== 'run') return null;

    // Prefer explicit pace guidance keys that map to translations
    if (workout.paceGuidance) {
      const paceKey = paceMap[workout.paceGuidance];
      if (paceKey) return t(paceKey);
    }

    // Fall back to title-based hints for common run workouts (shared map)
    const titleKey = titleEffortMap[workout.title];
    if (titleKey) return t(titleKey);

    // Last resort: use overall intensity label (low/moderate/high/max)
    return intensityLabels[workout.intensity] || null;
  }, [t, workout.intensity, workout.paceGuidance, workout.title, workout.type, intensityLabels]);
  
  // Fallback to exercises if no blocks (legacy workouts)
  const hasBlocks = workout.blocks && workout.blocks.length > 0;
  
  return (
    <>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center gap-3">
          <BackButton onClick={onBack} className="shrink-0" />
          
          <div className="flex-1 min-w-0">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">
              {translateDay(workout.day)}
            </p>
            <h1 className="font-heading text-xl text-foreground truncate">
              {translateTitle(workout.title)}
            </h1>
          </div>
          
          {workout.type !== 'recovery' && workout.type !== 'rest' && (
            <div className="flex items-center gap-2">
              {onMarkCompleted && (canComplete || isCompleted) && (
                <Button
                  variant="ghost"
                  size="icon"
                  className={cn(
                    'h-9 w-9 border',
                    isCompleted
                      ? 'bg-green-500/15 text-green-600 border-green-500/30 hover:bg-green-500/20 hover:text-green-600'
                      : 'bg-orange-500/15 text-orange-600 border-orange-500/30 hover:bg-orange-500/20 hover:text-orange-600'
                  )}
                  onClick={() => onMarkCompleted(workout)}
                  title={isCompleted ? t('workout.completed') : t('workout.markCompleted')}
                  aria-label={isCompleted ? t('workout.completed') : t('workout.markCompleted')}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <div className="w-4 h-4 rounded-full border border-current" />
                  )}
                </Button>
              )}
              <Button 
                variant="outline" 
                size="icon" 
                className="h-9 w-9" 
                onClick={() => setShareOpen(true)}
              >
                <Share2 className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>
      
      {/* Meta info */}
      <div className="flex flex-wrap gap-2">
        {workout.duration > 0 && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-secondary/50 rounded-lg">
            <Timer className="w-3.5 h-3.5 text-muted-foreground" />
            <span className="text-xs font-medium">{workout.duration} {t('workout.min')}</span>
          </div>
        )}
        
        <div className={cn('flex items-center gap-1.5 px-3 py-1.5 rounded-lg border', 
          workout.intensity === 'low' ? intensityColors.easy :
          workout.intensity === 'moderate' ? intensityColors.moderate :
          workout.intensity === 'high' ? intensityColors.hard :
          intensityColors.max
        )}>
          <span className="text-xs font-medium">{intensityLabels[workout.intensity]} {t('workout.intensity')}</span>
        </div>

        {workout.type === 'run' ? (
          runEffortLabel && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 rounded-lg border border-primary/30">
              <Activity className="w-3.5 h-3.5 text-primary" />
              <span className="text-xs font-medium text-primary">{runEffortLabel}</span>
            </div>
          )
        ) : (
          workout.paceGuidance && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 rounded-lg border border-primary/30">
              <Activity className="w-3.5 h-3.5 text-primary" />
              <span className="text-xs font-medium text-primary">{getPaceLabel(workout.paceGuidance, t) ?? workout.paceGuidance}</span>
            </div>
          )
        )}
      </div>
      
      {/* Description */}
      <p className="text-sm text-muted-foreground">
        {translateDescription(workout.description)}
      </p>

      {onStartWorkout && workout.type !== 'rest' && (
        <div className="pt-2">
          <Button className="w-full" size="lg" onClick={() => onStartWorkout(workout)}>
            <Play className="w-4 h-4 mr-2" />
            {t('workout.start')}
          </Button>
        </div>
      )}
      
      {/* Workout content */}
      {hasBlocks ? (
        <div className="space-y-6 pt-2">
          {workout.blocks!.map((block, blockIndex) => (
            <BlockSection key={blockIndex} block={block} blockIndex={blockIndex} />
          ))}
        </div>
      ) : workout.exercises && workout.exercises.length > 0 ? (
        <div className="space-y-3 pt-2">
          <h3 className="font-heading text-lg text-foreground">{t('workout.exercises')}</h3>
          <div className="space-y-2">
            {workout.exercises.map((exercise, i) => (
              <div key={i} className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg border border-border/50">
                <span className="text-sm text-foreground">{exercise.name}</span>
                <span className="text-muted-foreground text-xs">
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
          <Moon className="w-10 h-10 mx-auto mb-3 opacity-50" />
          <p className="text-sm">{t('workout.restDayMessage')}</p>
        </div>
      )}
      
      {/* Delete button for generated workouts */}
      {isGenerated && onDelete && (
        <div className="pt-4">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" className="w-full text-destructive border-destructive/30 hover:bg-destructive/10">
                <Trash2 className="w-4 h-4 mr-2" />
                {t('generate.deleteButton')}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t('generate.deleteConfirmTitle')}</AlertDialogTitle>
                <AlertDialogDescription>
                  {t('generate.deleteConfirmDescription')}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t('generate.deleteConfirmCancel')}</AlertDialogCancel>
                <AlertDialogAction onClick={onDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                  {t('generate.deleteConfirmConfirm')}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      )}
      
        {/* Back button at bottom - only show if showBackButton is true */}
        {showBackButton && (
          <div className="pt-6">
            <Button variant="outline" onClick={onBack} className="w-full">
              <ArrowLeft className="w-4 h-4 mr-2" />
              {t('workout.back')}
            </Button>
          </div>
        )}
      </div>

      {/* Share Modal */}
      <WorkoutShareModal
        workout={workout}
        open={shareOpen}
        onOpenChange={setShareOpen}
        translateTitle={translateTitle}
        translateDay={translateDay}
      />
    </>
  );
}