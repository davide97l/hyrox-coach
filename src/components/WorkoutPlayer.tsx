import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Workout, WorkoutStep, Exercise } from '@/types/training';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Timer, Pause, Play, X, Check, ChevronLeft, ChevronRight, Gauge } from 'lucide-react';
import { blockNameMap, descriptionTextMap, descriptionMap, formatReps, noteMap, paceMap, stepNameMap } from '@/components/WorkoutDetailView';

interface PlayerStep {
  id: string;
  name: string;
  blockName?: string;
  durationSec: number | null;
  reps?: string;
  distance?: string;
  restSec?: number; // rest duration in seconds for countdown
  restLabel?: string; // original rest label for display
  note?: string;
  description?: string;
  amrapStations?: { name: string; detail?: string }[];
  pace?: string;
  intensity?: 'easy' | 'moderate' | 'hard' | 'max' | 'recovery';
  round?: number;
  roundTotal?: number;
  parentName?: string;
}

const parseRestToSeconds = (rest?: string): number | null => {
  if (!rest) return null;
  const lower = rest.toLowerCase();
  const match = lower.match(/(\d+(?:\.\d+)?)/);
  if (!match) return null;
  const value = parseFloat(match[1]);
  if (lower.includes('min')) return Math.round(value * 60);
  return Math.round(value); // assume seconds
};

const formatRestForSpeech = (rest: string, language: string) => {
  const lower = rest.toLowerCase();
  const match = lower.match(/(\d+(?:\.\d+)?)/);
  if (!match) return rest;
  const value = match[1];

  const isMinutes = lower.includes('min');
  const isSeconds = !isMinutes && lower.includes('s');

  if (language === 'zh') {
    if (isMinutes) return `${value} 分钟`;
    if (isSeconds) return `${value} 秒`;
    return `${value} 秒`;
  }

  if (isMinutes) return `${value} ${Number(value) === 1 ? 'minute' : 'minutes'}`;
  if (isSeconds) return `${value} ${Number(value) === 1 ? 'second' : 'seconds'}`;
  return `${value} ${Number(value) === 1 ? 'second' : 'seconds'}`;
};

const translateString = (text: string, t: (key: string, params?: Record<string, string | number>) => string) => {
  if (!text) return text;
  const trimmed = text.trim();
  const key = descriptionTextMap[trimmed] || descriptionMap[trimmed] || noteMap[trimmed];
  if (key) return t(key);
  const foundDesc = Object.keys(descriptionTextMap).find((k) => k.toLowerCase() === trimmed.toLowerCase());
  if (foundDesc) return t(descriptionTextMap[foundDesc]);
  const foundDescMap = Object.keys(descriptionMap).find((k) => k.toLowerCase() === trimmed.toLowerCase());
  if (foundDescMap) return t(descriptionMap[foundDescMap]);
  const foundNote = Object.keys(noteMap).find((k) => k.toLowerCase() === trimmed.toLowerCase());
  if (foundNote) return t(noteMap[foundNote]);
  return trimmed;
};

const chooseVoice = (language: string, voices: SpeechSynthesisVoice[]) => {
  if (!voices || voices.length === 0) return undefined;
  const langPrefix = language === 'zh' ? 'zh' : 'en';
  const matching = voices.filter((v) => v.lang?.toLowerCase().startsWith(langPrefix));
  if (matching.length) {
    const preferred = matching.find((v) => /google|microsoft|chinese|mandarin/i.test(v.name));
    return preferred || matching[0];
  }
  return voices.find((v) => v.default) || voices[0];
};

const parseDurationToSeconds = (duration?: string | number | null): number | null => {
  if (duration === null || duration === undefined) return null;

  // Handle numeric durations (assume minutes)
  if (typeof duration === 'number' && !Number.isNaN(duration)) {
    return Math.round(duration * 60);
  }

  const lower = (duration as string).toLowerCase();
  const numbers = lower.match(/(\d+(?:\.\d+)?)/g);
  if (!numbers || numbers.length === 0) return null;
  const first = parseFloat(numbers[0]);
  const isMinutes = lower.includes('min');
  // If pattern like "1 min hard / 1 min easy", sum the first two numbers
  if (lower.includes('/') && numbers.length >= 2) {
    const second = parseFloat(numbers[1]);
    return Math.round((first + second) * (isMinutes ? 60 : 1));
  }
  return Math.round(first * (isMinutes ? 60 : 1));
};

interface TranslateStepNameOptions {
  forVoice?: boolean;
  setTotal?: number;
}

const translateStepName = (name: string, t: (key: string, params?: Record<string, string | number>) => string, options?: TranslateStepNameOptions) => {
  let value = name.trim();
  const { forVoice = false, setTotal } = options || {};
  
  // Handle "- SET_LABEL X" suffix for expanded steps
  let setLabelSuffix = '';
  const setMatch = value.match(/ - SET_LABEL (\d+)$/);
  if (setMatch) {
    value = value.replace(/ - SET_LABEL \d+$/, '');
    const setNum = parseInt(setMatch[1], 10);
    if (forVoice && setTotal && setTotal > 1) {
      // For voice: say "repetition X out of Y"
      setLabelSuffix = `, ${t('workout.repetitionOf', { current: setNum, total: setTotal })}`;
    } else {
      // For display: show "- Set X"
      setLabelSuffix = ` - ${t('workout.set')} ${setMatch[1]}`;
    }
  }
  
  if (value.startsWith('AMRAP')) {
    const mins = value.match(/\d+/)?.[0] || '20';
    return t('step.amrap').replace('{n}', mins) + setLabelSuffix;
  }
  if (value.startsWith('Repeat cycle')) {
    const reps = value.match(/×(\d+)/)?.[1] || '3';
    return t('step.repeatCycle').replace('{n}', reps) + setLabelSuffix;
  }
  const key = stepNameMap[value];
  if (key) return t(key) + setLabelSuffix;
  const found = Object.keys(stepNameMap).find((k) => k.toLowerCase() === value.toLowerCase());
  if (found) return t(stepNameMap[found]) + setLabelSuffix;
  return value + setLabelSuffix;
};

const translateDetailText = (detail: string, t: (key: string, params?: Record<string, string | number>) => string) => {
  let result = detail;
  // translate reps unit
  result = result.replace(/\breps\b/gi, t('workout.reps'));
  // translate minutes unit
  result = result.replace(/(\d+(?:\.\d+)?)\s*min\b/gi, (_, n) => `${n} ${t('workout.min')}`);
  return result;
};

const appendRepUnit = (text: string, t: (key: string) => string) => {
  const unit = t('workout.reps');
  const trimmed = text.trim();
  if (/^\d+(\s*-\s*\d+)?$/.test(trimmed)) {
    return `${trimmed} ${unit}`;
  }
  if (/^\d+\s*x$/i.test(trimmed)) {
    return `${trimmed.replace(/x$/i, '').trim()} ${unit}`;
  }
  return trimmed;
};

const translateBlockName = (name?: string, t?: (key: string) => string) => {
  if (!name || !t) return name || '';
  const key = blockNameMap[name];
  return key ? t(key) : name;
};


const extractAmrapMinutes = (name: string): number | null => {
  const match = name.match(/amrap\s*(\d+(?:\.\d+)?)\s*min/i);
  if (!match) return null;
  const mins = parseFloat(match[1]);
  return Number.isNaN(mins) ? null : mins;
};

const translateNote = (note: string, t: (key: string, params?: Record<string, string | number>) => string) => {
  if (!note) return '';
  
  // Handle notes with multiple parts separated by ' - '
  if (note.includes(' - ')) {
    const parts = note.split(' - ');
    return parts.map(part => {
      const trimmedPart = part.trim();
      // Handle AMRAP description with dynamic rest value
      if (trimmedPart.startsWith('AMRAP_DESC:')) {
        const restSeconds = trimmedPart.split(':')[1];
        return t('step.amrapDescription', { rest: restSeconds });
      }
      if (trimmedPart.includes('unbroken if possible')) {
        return trimmedPart.replace('unbroken if possible', t('note.unbrokenIfPossible'));
      }
      const restMatch = trimmedPart.match(/Complete as many rounds as possible\. Rest (\d+)s between rounds as needed\./);
      if (restMatch) {
        return t('note.completeRoundsRest').replace('{s}', restMatch[1]);
      }
      const key = noteMap[trimmedPart];
      return key ? t(key) : trimmedPart;
    }).join(' - ');
  }
  
  // Handle AMRAP description with dynamic rest value
  if (note.startsWith('AMRAP_DESC:')) {
    const restSeconds = note.split(':')[1];
    return t('step.amrapDescription', { rest: restSeconds });
  }
  
  // Handle single note
  if (note.includes('unbroken if possible')) {
    return note.replace('unbroken if possible', t('note.unbrokenIfPossible'));
  }
  const restMatch = note.match(/Complete as many rounds as possible\. Rest (\d+)s between rounds as needed\./);
  if (restMatch) {
    return t('note.completeRoundsRest').replace('{s}', restMatch[1]);
  }
  const key = noteMap[note];
  if (key) return t(key);
  return note;
};

const buildPlayerSteps = (workout: Workout): PlayerStep[] => {
  const steps: PlayerStep[] = [];

  const buildCircuitSummary = (items: WorkoutStep[]) =>
    items
      .map((cs) => {
        const parts: string[] = [cs.name];
        if (cs.reps) parts.push(cs.reps);
        else if (cs.distance) parts.push(cs.distance);
        else if (cs.duration) parts.push(cs.duration);
        return parts.join(' - ');
      })
      .join(' | ');

  const buildCircuitStations = (items: WorkoutStep[]) =>
    items.map((cs) => {
      const details: string[] = [];
      if (cs.reps) {
        const raw = cs.reps.trim();
        // if it's a plain number like '15' or '10 x' treat as reps
        if (/^\d+\s*x?$/i.test(raw)) {
          const num = raw.replace(/x$/i, '').trim();
          details.push(`${num} reps`);
        } else {
          details.push(raw);
        }
      } else if (cs.distance) {
        details.push(cs.distance);
      } else if (cs.duration) {
        details.push(cs.duration ?? '');
      }
      return { name: cs.name, detail: details.filter(Boolean).join(' · ') };
    });

  const pushStep = (
    data: WorkoutStep | Exercise,
    meta: { blockName?: string; round?: number; roundTotal?: number; parentName?: string; appendSetLabel?: boolean }
  ) => {
    const restValue = (data as WorkoutStep).rest;
    // For expanded sets (not repeat cycle children), append "- Set X" to the name
    let displayName = data.name;
    if (meta.appendSetLabel && meta.round && meta.roundTotal && meta.roundTotal > 1) {
      displayName = `${data.name} - SET_LABEL ${meta.round}`;
    }
    steps.push({
      id: `${meta.blockName || 'block'}-${steps.length}`,
      name: displayName,
      blockName: meta.blockName,
      durationSec: parseDurationToSeconds((data as WorkoutStep).duration ?? (data as Exercise).duration ?? null),
      reps: (data as WorkoutStep).reps ?? (data as Exercise).reps,
      distance: (data as WorkoutStep).distance,
      restSec: parseRestToSeconds(restValue),
      restLabel: restValue,
      note: (data as WorkoutStep).notes ?? (data as Exercise).notes,
      description: (data as WorkoutStep).description,
      amrapStations: (data as any).amrapStations,
      pace: (data as WorkoutStep).pace,
      intensity: (data as WorkoutStep).intensity,
      round: meta.round,
      roundTotal: meta.roundTotal,
      parentName: meta.parentName,
    });
  };

  if (workout.blocks && workout.blocks.length > 0) {
    workout.blocks.forEach((block) => {
      block.steps.forEach((step) => {
        if (step.circuitSteps && step.circuitSteps.length > 0) {
          // AMRAP: show as single timed block with total countdown
          if (step.name.startsWith('AMRAP')) {
            const summary = buildCircuitSummary(step.circuitSteps);
            const stations = buildCircuitStations(step.circuitSteps);
            const amrapMins = extractAmrapMinutes(step.name);
            const durationStr = step.duration ?? (amrapMins ? `${amrapMins} min` : undefined);
            pushStep(
              {
                ...step,
                duration: durationStr,
                // Use guidance (notes) as description; keep stations separately. Fallback to summary only if nothing else.
                description: step.notes ?? step.description ?? summary,
                notes: undefined,
                circuitSteps: undefined,
                amrapStations: stations,
              },
              { blockName: block.name }
            );
          } else {
            const repeats = step.sets ?? 1;
            // For mixed-pace repeat cycles, show each part individually in the player
            if (step.name.startsWith('Repeat cycle')) {
              for (let round = 0; round < repeats; round++) {
                step.circuitSteps.forEach((circuitStep) => {
                  pushStep(circuitStep, {
                    blockName: block.name,
                    round: round + 1,
                    roundTotal: repeats,
                    parentName: step.name,
                  });
                });
              }
            } else {
              // Otherwise keep the single summary for circuit-style steps
              const summary = buildCircuitSummary(step.circuitSteps);
              const stations = buildCircuitStations(step.circuitSteps);
              pushStep(
                {
                  name: step.name,
                  duration: step.duration,
                  reps: step.reps,
                  distance: step.distance,
                  rest: step.rest,
                  note: step.notes,
                  description: step.notes ?? step.description ?? summary,
                  amrapStations: stations,
                  pace: step.pace,
                  intensity: step.intensity,
                } as any,
                { blockName: block.name, roundTotal: repeats > 1 ? repeats : undefined, parentName: undefined }
              );
            }
          }
        } else {
          // Expand steps with sets into individual sequential steps (e.g., 2 × 15 reps → 2 separate steps)
          const repeats = step.sets && (step.reps || step.distance || step.duration) ? step.sets : 1;
          if (repeats > 1) {
            for (let rep = 0; rep < repeats; rep++) {
              pushStep(step, { blockName: block.name, round: rep + 1, roundTotal: repeats, appendSetLabel: true });
            }
          } else {
            pushStep(step, { blockName: block.name });
          }
        }
      });
    });
  } else if (workout.exercises && workout.exercises.length > 0) {
    workout.exercises.forEach((exercise) => {
      // Expand exercises with sets into individual sequential steps
      const repeats = exercise.sets && (exercise.reps || exercise.duration) ? exercise.sets : 1;
      if (repeats > 1) {
        for (let rep = 0; rep < repeats; rep++) {
          pushStep(exercise, { round: rep + 1, roundTotal: repeats, appendSetLabel: true });
        }
      } else {
        pushStep(exercise, {});
      }
    });
  }

  return steps;
};

const formatClock = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.max(seconds % 60, 0);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

interface WorkoutPlayerProps {
  workout: Workout;
  onExit: () => void;
}

export function WorkoutPlayer({ workout, onExit }: WorkoutPlayerProps) {
  const { t, language } = useLanguage();
  const steps = useMemo(() => buildPlayerSteps(workout), [workout]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [remaining, setRemaining] = useState<number>(steps[0]?.durationSec ?? 0);
  const [showLeaveDialog, setShowLeaveDialog] = useState(false);
  const [finished, setFinished] = useState(false);
  const [isResting, setIsResting] = useState(false);
  const [restRemaining, setRestRemaining] = useState(0);
  const countdownAnnounced = useRef<Set<number>>(new Set());
  const restCountdownAnnounced = useRef<Set<number>>(new Set());
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);

  const currentStep = steps[currentIndex];
  const nextStep = steps[currentIndex + 1];
  const remainingCount = Math.max(0, steps.length - (currentIndex + 1));
  const completedCount = Math.max(0, currentIndex);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    const loadVoices = () => {
      voicesRef.current = window.speechSynthesis!.getVoices();
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  const speak = useCallback(
    (text: string) => {
      if (typeof window === 'undefined') return;
      if (!('speechSynthesis' in window) || !(window as Window & typeof globalThis & { SpeechSynthesisUtterance?: any }).SpeechSynthesisUtterance) {
        return;
      }
      const Utterance = (window as any).SpeechSynthesisUtterance;
      if (!Utterance) return;
      const utterance = new Utterance(text);

      // Prefer a clearer voice that matches the active UI language
      const voice = chooseVoice(language, voicesRef.current);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      } else {
        utterance.lang = language === 'zh' ? 'zh-CN' : 'en-US';
      }
      utterance.rate = 1;
      utterance.pitch = 1;
      utterance.volume = 1;

      window.speechSynthesis!.cancel();
      window.speechSynthesis!.speak(utterance);
    },
    [language]
  );

  const announceStep = useCallback(
    (step: PlayerStep | undefined) => {
      if (!step) return;
      const parts: string[] = [];
      
      // Check if this is an expanded set step (name contains SET_LABEL)
      const isExpandedSet = step.name.includes('SET_LABEL');
      const setTotal = isExpandedSet ? step.roundTotal : undefined;
      
      // Translate step name with voice option for "repetition X out of Y"
      parts.push(translateStepName(step.name, t, { forVoice: true, setTotal }));
      const isAmrapStep = step.name.trim().toLowerCase().startsWith('amrap');
      
      // For repeat cycles (not expanded set steps), still announce repetition separately
      if (step.round && step.roundTotal && step.parentName?.startsWith('Repeat cycle') && !isExpandedSet) {
        parts.push(t('workout.repetitionOf', { current: step.round, total: step.roundTotal }));
      }
      
      if (step.durationSec && !isAmrapStep) {
        const mins = Math.round(step.durationSec / 60);
        if (mins >= 1) {
          parts.push(`${mins} ${t('workout.min')}`);
        } else {
          parts.push(`${step.durationSec} s`);
        }
      } else if (step.reps) {
        parts.push(formatReps(step.reps, t));
      } else if (step.distance) {
        parts.push(step.distance);
      }
      if (step.pace) {
        const paceLabel = getPaceLabel(step.pace, t);
        if (paceLabel) {
          // Strip units like /km, /500m for cleaner voice announcement
          const paceValue = paceLabel.replace(/\/\w+/g, '').trim();
          parts.push(`${t('workout.paceLabel')}, ${paceValue}`);
        }
      }
      // Don't announce rest - it will be shown as a timer after the step
      speak(parts.join(', '));
    },
    [language, speak, t]
  );

  const lastAnnouncedStep = useRef<string | null>(null);
  useEffect(() => {
    if (!currentStep) return;
    countdownAnnounced.current.clear();
    restCountdownAnnounced.current.clear();
    setRemaining(currentStep.durationSec ?? 0);
    setIsResting(false);
    setRestRemaining(0);
    if (lastAnnouncedStep.current !== currentStep.id) {
      announceStep(currentStep);
      lastAnnouncedStep.current = currentStep.id;
    }
    setIsPaused(false);
  }, [currentStep, announceStep]);

  const advanceStep = useCallback(() => {
    setCurrentIndex((prev) => {
      const nextIndex = prev + 1;
      if (nextIndex >= steps.length) {
        setFinished(true);
        speak(t('workout.workoutComplete'));
        return prev;
      }
      return nextIndex;
    });
  }, [steps.length, speak, t]);

  // Main step timer effect
  useEffect(() => {
    if (!currentStep || !currentStep.durationSec || isPaused || finished || isResting) return;
    const interval = setInterval(() => {
      setRemaining((prev) => {
        const nextVal = prev - 1;
        const safeNext = Math.max(nextVal, 0);
        if (safeNext <= 5 && safeNext > 0 && !countdownAnnounced.current.has(safeNext)) {
          countdownAnnounced.current.add(safeNext);
          speak(`${safeNext}`);
        }
        if (nextVal <= 0) {
          clearInterval(interval);
          // Check if there's rest to do
          if (currentStep.restSec && currentStep.restSec > 0) {
            setIsResting(true);
            setRestRemaining(currentStep.restSec);
            restCountdownAnnounced.current.clear();
            speak(t('workout.restNow'));
          } else {
            advanceStep();
          }
          return 0;
        }
        return safeNext;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [advanceStep, currentStep, finished, isPaused, isResting, speak, t]);

  // Rest timer effect
  useEffect(() => {
    if (!isResting || isPaused || finished) return;
    const interval = setInterval(() => {
      setRestRemaining((prev) => {
        const nextVal = prev - 1;
        const safeNext = Math.max(nextVal, 0);
        if (safeNext <= 5 && safeNext > 0 && !restCountdownAnnounced.current.has(safeNext)) {
          restCountdownAnnounced.current.add(safeNext);
          speak(`${safeNext}`);
        }
        if (nextVal <= 0) {
          clearInterval(interval);
          setIsResting(false);
          advanceStep();
          return 0;
        }
        return safeNext;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [advanceStep, finished, isPaused, isResting, speak]);

  const handleManualNext = () => {
    if (isResting) {
      // Skip rest and go to next step
      setIsResting(false);
      setRestRemaining(0);
      advanceStep();
    } else if (currentStep?.restSec && currentStep.restSec > 0) {
      // Start rest countdown
      setRemaining(0);
      setIsResting(true);
      setRestRemaining(currentStep.restSec);
      restCountdownAnnounced.current.clear();
      speak(t('workout.restNow'));
    } else {
      // No rest, go to next step
      setRemaining(0);
      advanceStep();
    }
  };

  const getGroupingStart = (index: number) => {
    if (index <= 0) return 0;
    const step = steps[index];
    if (step?.parentName?.startsWith('Repeat cycle')) return index;
    if (!step?.round || !step.roundTotal) return index;
    let start = index;
    while (start > 0) {
      const prev = steps[start - 1];
      if (
        !prev?.parentName?.startsWith('Repeat cycle') &&
        prev?.name === step.name &&
        prev.blockName === step.blockName &&
        prev.roundTotal === step.roundTotal
      ) {
        start -= 1;
      } else {
        break;
      }
    }
    return start;
  };

  const groupStarts = useMemo(() => {
    const starts: number[] = [];
    steps.forEach((step, idx) => {
      if (idx === 0) {
        starts.push(0);
        return;
      }
      const prev = steps[idx - 1];
      const sameGroup =
        step.roundTotal &&
        prev.roundTotal &&
        !step.parentName?.startsWith('Repeat cycle') &&
        !prev.parentName?.startsWith('Repeat cycle') &&
        step.name === prev.name &&
        prev.blockName === prev.blockName &&
        step.roundTotal === prev.roundTotal;
      if (!sameGroup) {
        starts.push(idx);
      }
    });
    return starts;
  }, [steps]);

  const currentGroupStart = getGroupingStart(currentIndex);
  const displayIndex = useMemo(() => {
    const pos = groupStarts.indexOf(currentGroupStart);
    return pos >= 0 ? pos + 1 : currentIndex + 1;
  }, [currentGroupStart, currentIndex, groupStarts]);
  const displayTotal = useMemo(() => groupStarts.length || steps.length, [groupStarts.length, steps.length]);

  const currentProgress = useMemo(() => {
    if (!displayTotal) return 0;
    const stepPortion = currentStep?.durationSec
      ? 1 - (remaining / Math.max(currentStep.durationSec, 1))
      : 0;
    
    const setsInGroup = currentStep?.roundTotal || 1;
    const currentSetInGroup = (currentStep?.round || 1) - 1;
    
    const progressInGroup = (currentSetInGroup + stepPortion) / setsInGroup;
    
    return Math.min(100, ((displayIndex - 1 + progressInGroup) / displayTotal) * 100);
  }, [currentStep, remaining, displayIndex, displayTotal]);

  const handleManualPrevious = () => {
    if (currentIndex === 0) return;
    const currentGroupStart = getGroupingStart(currentIndex);
    const targetIndex = Math.max(0, currentGroupStart - 1);
    const previousGroupStart = getGroupingStart(targetIndex);
    setCurrentIndex(previousGroupStart);
  };

  const formatRepLabel = (step?: PlayerStep) => {
    if (!step) return '';
    const pieces: string[] = [];
    // Don't show "Repetition X out of Y" in text - we show it as badges in UI
    // If this is a grouped sets step (roundTotal present with reps) and not a repeat-cycle child, show sets × reps
    if (!step.round && step.roundTotal && step.reps && !step.parentName?.startsWith('Repeat cycle')) {
      const repsText = formatReps(step.reps, t).trim();
      const withUnit = appendRepUnit(repsText, t);
      pieces.push(`${step.roundTotal} × ${withUnit}`);
      // Rest will be shown via countdown, not inline label
      return pieces.join(' • ');
    }
    if (step.durationSec) {
      const mins = Math.floor(step.durationSec / 60);
      const secs = step.durationSec % 60;
      if (secs === 0) {
        pieces.push(`${mins} ${t('workout.min')}`);
      } else {
        pieces.push(formatClock(step.durationSec));
      }
    }
    if (step.reps) {
      const formattedReps = formatReps(step.reps, t).trim();
      if (/^\d+(\s*-\s*\d+)?$/.test(formattedReps)) {
        pieces.push(`${formattedReps} ${t('workout.reps')}`);
      } else if (/^\d+\s*x$/i.test(formattedReps)) {
        pieces.push(`${formattedReps.replace(/x$/i, '').trim()} ${t('workout.reps')}`);
      } else {
        pieces.push(formattedReps);
      }
    }
    if (step.distance) {
      pieces.push(step.distance);
    }
    // Rest label only shown in "up next" list, not when step is active (rest uses countdown)
    if (step.restLabel && step.restSec) {
      pieces.push(`${t('step.rest')}: ${translateString(step.restLabel, t)}`);
    }
    if (!step.durationSec && !step.reps && !step.distance && pieces.length === 0) {
      pieces.push(t('workout.tapDone'));
    }
    return pieces.join(' • ');
  };

  const getPaceLabel = (pace: string | undefined, t: (key: string) => string) => {
    if (!pace) return null;
    const key = paceMap[pace];
    return key ? t(key) : pace;
  };

  if (!steps.length) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-xl text-foreground">{t('workouts.title')}</h2>
          <Button variant="ghost" size="icon" onClick={onExit}>
            <X className="w-5 h-5" />
          </Button>
        </div>
        <div className="rounded-2xl border border-border/50 p-6 text-muted-foreground bg-secondary/30">
          <p>{t('workouts.noWorkout')}</p>
        </div>
      </div>
    );
  }

  if (finished) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-xl text-foreground">{t('workout.workoutComplete')}</h2>
        </div>
        <div className="gradient-card rounded-2xl border border-border/50 p-6 shadow-card space-y-3 text-center">
          <Check className="w-10 h-10 text-primary mx-auto" />
          <p className="text-muted-foreground">{t('workout.leave')}</p>
          <Button onClick={onExit} className="w-full">
            {t('workout.leave')}
          </Button>
        </div>
      </div>
    );
  }

  const getIntensityConfig = (intensity?: string) => {
    switch (intensity) {
      case 'recovery':
        return { label: t('intensity.recovery'), color: 'bg-purple-500/20 text-purple-400 border-purple-500/30' };
      case 'easy':
        return { label: t('intensity.easy'), color: 'bg-green-500/20 text-green-400 border-green-500/30' };
      case 'moderate':
        return { label: t('intensity.moderate'), color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' };
      case 'hard':
        return { label: t('intensity.hard'), color: 'bg-orange-500/20 text-orange-400 border-orange-500/30' };
      case 'max':
        return { label: t('intensity.max'), color: 'bg-red-500/20 text-red-400 border-red-500/30' };
      default:
        return null;
    }
  };

  const currentIntensity = getIntensityConfig(currentStep.intensity);

  const translateDescriptionText = (description?: string) => {
    if (!description) return '';
    
    // Handle AMRAP description with dynamic rest value (new format)
    if (description.startsWith('AMRAP_DESC:')) {
      const restSeconds = description.split(':')[1];
      return t('step.amrapDescription', { rest: restSeconds });
    }

    // Handle legacy AMRAP description text that may exist in saved plans
    const restMatch = description.match(/Complete as many rounds as possible\. Rest (\d+)s between rounds as needed\./);
    if (restMatch) {
      return t('step.amrapDescription', { rest: restMatch[1] });
    }

    const translatePart = (part: string) => translateString(part, t);

    if (description.includes(' - ')) {
      return description
        .split(' - ')
        .map((part) => translatePart(part.trim()))
        .join(' - ');
    }

    return translatePart(description.trim());
  };

  const getDisplayDescription = (step: PlayerStep) => {
    return step.description ? translateDescriptionText(step.description) : '';
  };

  const currentDescription = getDisplayDescription(currentStep);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground uppercase tracking-wide">
            {t('workout.stepCounter', { n: displayIndex, total: displayTotal })}
          </p>
          <h2 className="font-heading text-xl text-foreground truncate">{translateStepName(currentStep.name, t)}</h2>
          {currentStep.parentName && (
            <p className="text-xs text-muted-foreground mt-0.5 truncate">
              {translateStepName(currentStep.parentName, t)}
            </p>
          )}
        </div>
        <div className="flex items-center gap-1">
          {currentStep.durationSec && (
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => setIsPaused((prev) => !prev)}
              className="h-9 w-9"
            >
              {isPaused ? (
                <Play className="w-4 h-4" />
              ) : (
                <Pause className="w-4 h-4" />
              )}
            </Button>
          )}
          <Button 
            variant="ghost" 
            size="icon"
            onClick={() => setShowLeaveDialog(true)}
            className="h-9 w-9 text-muted-foreground hover:text-foreground"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <Progress value={currentProgress} className="h-2" />

      <div className="gradient-card rounded-2xl border border-border/50 p-5 shadow-card space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-sm text-muted-foreground">{translateBlockName(currentStep.blockName, t)}</span>
            {currentStep.pace && (
              <>
                <span className="text-muted-foreground">•</span>
                <div className="flex items-center gap-1.5">
                  <Gauge className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                  <span className="text-xs font-medium text-primary">{getPaceLabel(currentStep.pace, t)}</span>
                </div>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            {currentIntensity && (
              <span className={`text-xs px-2 py-1 rounded-full border ${currentIntensity.color}`}>
                {currentIntensity.label}
              </span>
            )}
            {/* Round badge only for Repeat cycle steps (expanded sets show set number in name) */}
            {currentStep.round && currentStep.roundTotal && currentStep.parentName?.startsWith('Repeat cycle') && (
              <span className="text-xs font-medium text-primary flex-shrink-0">
                {currentStep.round}/{currentStep.roundTotal}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col items-center justify-center py-4">
          {isResting ? (
            <>
              <p className="text-xs uppercase text-primary tracking-wide mb-1 font-semibold">{t('workout.restTime')}</p>
              <div className="flex items-center gap-2 text-5xl font-bold text-primary">
                <Timer className="w-8 h-8" />
                <span>{formatClock(restRemaining)}</span>
              </div>
              <p className="text-sm text-muted-foreground mt-1">{t('workout.restRemaining')}</p>
              <p className="text-xs text-muted-foreground mt-2">{t('workout.tapToSkipRest')}</p>
            </>
          ) : currentStep.durationSec ? (
            <>
              {isPaused && (
                <p className="text-xs uppercase text-muted-foreground tracking-wide mb-1">{t('workout.paused')}</p>
              )}
              {/* Round badges only for Repeat cycle steps - expanded sets show set in name */}
              {currentStep.round && currentStep.roundTotal && currentStep.parentName?.startsWith('Repeat cycle') && (
                <div className="flex items-center gap-2 mb-2">
                  <span className="h-8 w-8 rounded-full bg-primary/20 border border-primary/40 text-primary text-sm font-bold flex items-center justify-center">
                    {currentStep.round}
                  </span>
                  <span className="text-sm text-muted-foreground">/</span>
                  <span className="h-8 w-8 rounded-full bg-secondary border border-border text-muted-foreground text-sm font-medium flex items-center justify-center">
                    {currentStep.roundTotal}
                  </span>
                </div>
              )}
              <div className="flex items-center gap-2 text-5xl font-bold text-foreground">
                <Timer className="w-8 h-8 text-primary" />
                <span>{formatClock(remaining)}</span>
              </div>
              <p className="text-sm text-muted-foreground mt-1">{t('workout.timeRemaining')}</p>
            </>
          ) : (
            <>
              {/* Round badges only for Repeat cycle steps - expanded sets show set in name */}
              {currentStep.round && currentStep.roundTotal && currentStep.parentName?.startsWith('Repeat cycle') && (
                <div className="flex items-center gap-2 mb-3">
                  <span className="h-10 w-10 rounded-full bg-primary/20 border-2 border-primary/50 text-primary text-lg font-bold flex items-center justify-center">
                    {currentStep.round}
                  </span>
                  <span className="text-lg text-muted-foreground font-medium">/</span>
                  <span className="h-10 w-10 rounded-full bg-secondary border-2 border-border text-muted-foreground text-lg font-medium flex items-center justify-center">
                    {currentStep.roundTotal}
                  </span>
                </div>
              )}
              <div className="flex items-center gap-2 text-3xl font-semibold text-foreground">
                <Check className="w-7 h-7 text-primary" />
                <span>{translateStepName(currentStep.name, t)}</span>
              </div>
              <p className="text-sm text-muted-foreground mt-1">{formatRepLabel(currentStep)}</p>
              <p className="text-xs text-muted-foreground">{t('workout.tapDone')}</p>
            </>
          )}
        </div>


        {(currentDescription || (currentStep.amrapStations && currentStep.amrapStations.length > 0)) && (
          <div className="rounded-lg bg-secondary/50 border border-border/50 p-3 text-sm text-muted-foreground space-y-3">
            {currentStep.amrapStations && currentStep.amrapStations.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{t('workout.stations')}</p>
                <div className="space-y-1.5">
                  {currentStep.amrapStations.map((station, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <span className="h-6 w-6 rounded-full bg-primary/10 border border-primary/30 text-primary text-[11px] font-semibold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <p className="text-sm text-foreground leading-tight">
                        <span>{translateStepName(station.name, t)}</span>
                        {station.detail ? (
                          <span className="text-muted-foreground"> · {translateDetailText(station.detail, t)}</span>
                        ) : null}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {currentDescription && (
              <p className="leading-relaxed text-foreground/80">{currentDescription}</p>
            )}
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleManualPrevious}
            disabled={currentIndex === 0}
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            {t('workout.previousStep')}
          </Button>
          <Button size="sm" onClick={handleManualNext}>
            {isResting ? (
              <>
                {t('workout.skipRest')}
                <ChevronRight className="w-4 h-4 ml-1" />
              </>
            ) : currentStep.durationSec ? (
              <>
                {t('workout.nextStep')}
                <ChevronRight className="w-4 h-4 ml-1" />
              </>
            ) : (
              <>
                {t('workout.markDone')}
                <Check className="w-4 h-4 ml-1" />
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Next steps */}
      {currentIndex < steps.length - 1 && (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground uppercase tracking-wide">
            {t('workout.upNext')}
            <span className="ml-2 text-xs font-medium text-primary">{`(${remainingCount})`}</span>
          </p>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {steps.slice(currentIndex + 1).map((step) => {
              const stepIntensity = getIntensityConfig(step.intensity);
              return (
                <div key={step.id} className="rounded-lg border border-border/50 p-2.5 bg-secondary/30 flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground">{translateStepName(step.name, t)}</p>
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-xs text-muted-foreground">{formatRepLabel(step)}</p>
                      {step.pace && (
                        <>
                          <span className="text-muted-foreground">•</span>
                          <div className="flex items-center gap-1">
                            <Gauge className="w-3 h-3 text-primary flex-shrink-0" />
                            <span className="text-xs text-primary">{getPaceLabel(step.pace, t)}</span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                  {stepIntensity && (
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full border flex-shrink-0 ${stepIntensity.color}`}>
                      {stepIntensity.label}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Completed steps */}
      {currentIndex > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground uppercase tracking-wide">
            {t('workout.previousSteps')}
            <span className="ml-2 text-xs font-medium text-primary">{`(${completedCount})`}</span>
          </p>
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {steps.slice(0, currentIndex).map((step) => {
              const stepIntensity = getIntensityConfig(step.intensity);
              return (
                <div key={step.id} className="rounded-lg border border-border/30 p-2.5 bg-secondary/20 opacity-60 flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0 flex-1">
                    <Check className="w-3.5 h-3.5 text-primary flex-shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground">{translateStepName(step.name, t)}</p>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-xs text-muted-foreground">{formatRepLabel(step)}</p>
                        {step.pace && (
                          <>
                            <span className="text-muted-foreground">•</span>
                            <div className="flex items-center gap-1">
                              <Gauge className="w-3 h-3 text-primary flex-shrink-0" />
                              <span className="text-xs text-primary">{getPaceLabel(step.pace, t)}</span>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  {stepIntensity && (
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full border flex-shrink-0 ${stepIntensity.color}`}>
                      {stepIntensity.label}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <AlertDialog open={showLeaveDialog} onOpenChange={setShowLeaveDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('workout.leaveConfirmTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('workout.leaveConfirmDescription')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('workout.keepGoing')}</AlertDialogCancel>
            <AlertDialogAction onClick={onExit}>{t('workout.confirmLeave')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
