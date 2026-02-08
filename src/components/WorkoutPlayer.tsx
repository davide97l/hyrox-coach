import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Workout, WorkoutStep, Exercise } from '@/types';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { CloseButton } from '@/components/ui/action-button';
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
import { Timer, Pause, Play, Check, ChevronLeft, ChevronRight, Gauge, Share2 } from 'lucide-react';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { App } from '@capacitor/app';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { descriptionMap, titleMap, dayMap } from '@/lib/translationMaps';
import { 
  translateStepName,
  translateBlockName as helperTranslateBlockName,
  getPaceLabel as sharedGetPaceLabel
} from '@/lib/translationHelpers';
import { formatReps, formatDistanceForSpeech } from '@/lib/formatters';
import { WorkoutShareModal } from '@/components/WorkoutShareModal';
import { cn } from '@/lib/utils';
import { loadWorkoutTimerSettings } from '@/lib/workoutTimerSettings';

interface BackgroundAudioPlugin {
  enable(): Promise<void>;
  disable(): Promise<void>;
}

const BackgroundAudio = registerPlugin<BackgroundAudioPlugin>('BackgroundAudio');

// Use shared formatter for reps where appropriate; player keeps speech-specific formatter separate

interface PlayerStep {
  id: string;
  name: string;
  blockName?: string;
  durationSec: number | null;
  reps?: string;
  distance?: string;
  restSec?: number; // rest duration in seconds for countdown
  restLabel?: string; // original rest label for display
  weight?: string;
  description?: string;
  amrapStations?: { name: string; detail?: string }[];
  pace?: string;
  intensity?: 'easy' | 'moderate' | 'hard' | 'max' | 'recovery';
  round?: number;
  roundTotal?: number;
  parentName?: string;
}

/**
 * Determine if a rest period should be inserted after this step
 * Only for expanded multi-set exercises where we show each set separately
 */
const shouldInsertRestAfterStep = (step: PlayerStep) => {
  if (!step.restSec || step.restSec <= 0) return false;
  const name = (step.name || '').trim().toLowerCase();
  if (name === 'rest') return false;
  // Only insert rest after steps that are part of a multi-set expansion (round/roundTotal present)
  if (step.round && step.roundTotal) {
    return step.round < step.roundTotal;
  }
  // Don't insert rest for single-set exercises; generator already adds explicit Rest steps between exercises
  return false;
};

/**
 * Check if a step is a rest/recovery step (explicit rest only, not warmup/mobility)
 */
const isRestLikeStep = (step?: PlayerStep) => {
  if (!step) return false;
  const name = (step.name || '').trim().toLowerCase();
  // Only treat explicit rest-labelled steps as rest; warm-up/mobility should not be auto-rest
  return name === 'rest' || name.includes('rest ');
};

/**
 * Build display steps by expanding rest periods into separate countdown steps
 * Creates a flat list for the player UI with interleaved work/rest segments
 * 
 * @returns displaySteps - Flattened array with rest steps inserted
 * @returns displayIndexMap - Maps source step index to first display index
 * @returns displayToSource - Maps display index back to source step and whether it's a rest
 */
const buildDisplaySteps = (steps: PlayerStep[]) => {
  const displaySteps: PlayerStep[] = [];
  const displayIndexMap: number[] = [];
  const displayToSource: { sourceIndex: number; isRest: boolean; restSec?: number }[] = [];

  steps.forEach((step, idx) => {
    displayIndexMap[idx] = displaySteps.length;
    displaySteps.push({ ...step, id: `${step.id}-display` });
    displayToSource.push({ sourceIndex: idx, isRest: isRestLikeStep(step), restSec: step.durationSec ?? step.restSec });

    if (shouldInsertRestAfterStep(step)) {
      displaySteps.push({
        id: `${step.id}-rest`,
        name: 'Rest',
        durationSec: step.restSec ?? 0,
        intensity: 'recovery',
        description: 'Catch breath, stay focused for next effort.',
        blockName: step.blockName,
        parentName: step.parentName,
      });
      displayToSource.push({ sourceIndex: idx, isRest: true, restSec: step.restSec });
    }
  });

  return { displaySteps, displayIndexMap, displayToSource };
};

/**
 * Parse rest duration string to seconds
 * Handles formats: "90s", "2 min", "1:30", "1min30", "1 min 30s"
 */
const parseRestToSeconds = (rest?: string): number | null => {
  if (!rest) return null;
  const lower = rest.toLowerCase();
  
  // Handle "1:30" format (mm:ss)
  const colonMatch = lower.match(/(\d+):(\d{1,2})/);
  if (colonMatch) {
    const mins = parseInt(colonMatch[1], 10);
    const secs = parseInt(colonMatch[2], 10);
    return mins * 60 + secs;
  }
  
  // Handle "1min30", "1min30s", "1 min 30s", "1 min 30" formats
  const minSecMatch = lower.match(/(\d+(?:\.\d+)?)\s*min\s*(\d+)?/);
  if (minSecMatch) {
    const mins = parseFloat(minSecMatch[1]);
    const secs = minSecMatch[2] ? parseFloat(minSecMatch[2]) : 0;
    return Math.round(mins * 60 + secs);
  }
  
  // Handle "90s" or "90 sec" format
  const secMatch = lower.match(/(\d+(?:\.\d+)?)\s*s(?:ec)?/);
  if (secMatch) {
    return Math.round(parseFloat(secMatch[1]));
  }
  
  // Fallback: extract first number, assume seconds
  const numMatch = lower.match(/(\d+(?:\.\d+)?)/);
  if (!numMatch) return null;
  return Math.round(parseFloat(numMatch[1]));
};

const formatRestForSpeech = (rest: string, language: string) => {
  const secs = parseRestToSeconds(rest);
  if (secs && secs > 0) return formatRestSecondsToSpeech(secs, language);
  return rest;
};

const formatRestSecondsToSpeech = (seconds: number, language: string) => {
  if (Number.isNaN(seconds) || seconds <= 0) return '';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (language === 'zh') {
    if (mins > 0 && secs > 0) return `${mins} 分 ${secs} 秒`;
    if (mins > 0) return `${mins} 分钟`;
    return `${secs} 秒`;
  }
  const minPart = mins > 0 ? `${mins} ${mins === 1 ? 'minute' : 'minutes'}` : '';
  const secPart = secs > 0 ? `${secs} ${secs === 1 ? 'second' : 'seconds'}` : '';
  return [minPart, secPart].filter(Boolean).join(' ');
};

const formatRepsForSpeech = (reps: string, t: (key: string, params?: Record<string, string | number>) => string, language: string) => {
  const trimmed = reps.trim();
  // Range like '8-12' -> '8 to 12 reps' (localized connector)
  const rangeMatch = trimmed.match(/^(\d+)\s*-\s*(\d+)$/);
  const connector = language === 'zh' ? '到' : 'to';
  const unit = t('workout.reps');
  const unitSep = language === 'zh' ? '' : ' ';
  if (rangeMatch) {
    return `${rangeMatch[1]} ${connector} ${rangeMatch[2]}${unitSep}${unit}`;
  }
  // '10 x' -> '10 reps'
  const xMatch = trimmed.match(/^(\d+)\s*x$/i);
  if (xMatch) return `${xMatch[1]}${unitSep}${unit}`;
  // plain number or other text - append unit if plain number
  if (/^\d+$/.test(trimmed)) return `${trimmed}${unitSep}${unit}`;
  return trimmed;
};

const translateString = (text: string, t: (key: string, params?: Record<string, string | number>) => string) => {
  if (!text) return text;
  const trimmed = text.trim();
  const key = descriptionMap[trimmed];
  if (key) return t(key);
  const foundDescMap = Object.keys(descriptionMap).find((k) => k.toLowerCase() === trimmed.toLowerCase());
  if (foundDescMap) return t(descriptionMap[foundDescMap]);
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

/**
 * Parse workout duration to seconds
 * Handles numeric minutes and string formats like "10 min", "90s"
 */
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

const translateDetailText = (detail: string, t: (key: string, params?: Record<string, string | number>) => string) => {
  let result = detail;
  // translate reps unit
  result = result.replace(/\breps\b/gi, t('workout.reps'));
  // translate minutes unit
  result = result.replace(/(\d+(?:\.\d+)?)\s*min\b/gi, (_, n) => `${n} ${t('workout.min')}`);
  return result;
};

// appendRepUnit is now handled by formatReps
const appendRepUnit = (text: string, t: (key: string) => string) => formatReps(text, t);

// Use the imported helperTranslateBlockName as translateBlockName
const translateBlockName = (name?: string, t?: (key: string) => string) => {
  if (!name || !t) return name || '';
  return helperTranslateBlockName(name, t);
};


const extractAmrapMinutes = (name: string): number | null => {
  const match = name.match(/amrap\s*(\d+(?:\.\d+)?)\s*min/i);
  if (!match) return null;
  const mins = parseFloat(match[1]);
  return Number.isNaN(mins) ? null : mins;
};

/**
 * Build player steps from workout data
 * Converts workout blocks/exercises into a flat array of PlayerStep objects
 * Handles circuit expansion, AMRAP formatting, and set expansion
 */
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
      weight: (data as WorkoutStep).weight,
      description: (data as WorkoutStep).description,
      amrapStations:
        'amrapStations' in (data as object)
          ? (data as unknown as { amrapStations?: PlayerStep['amrapStations'] }).amrapStations
          : undefined,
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
                // Use description; keep stations separately. Fallback to summary only if nothing else.
                description: step.description ?? summary,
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
                  description: step.description ?? summary,
                  amrapStations: stations,
                  pace: step.pace,
                  intensity: step.intensity,
                } as unknown as WorkoutStep & { amrapStations?: PlayerStep['amrapStations'] },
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
          pushStep(exercise, { blockName: workout.title, round: rep + 1, roundTotal: repeats, appendSetLabel: true });
        }
      } else {
        pushStep(exercise, { blockName: workout.title });
      }
    });
  }

  // Remove inline rest labels for steps where a rest step will be inserted immediately after
  steps.forEach((step) => {
    if (shouldInsertRestAfterStep(step)) {
      step.restLabel = undefined;
    }
  });

  return steps;
};

const formatClock = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.max(seconds % 60, 0);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

// `formatDistanceForSpeech` moved to shared formatters

interface WorkoutPlayerProps {
  workout: Workout;
  onExit: () => void;
}

export function WorkoutPlayer({ workout, onExit }: WorkoutPlayerProps) {
  const { t, language } = useLanguage();
  const initialTimerSettings = useMemo(() => loadWorkoutTimerSettings(), []);
  const steps = useMemo(() => buildPlayerSteps(workout), [workout]);
  const { displaySteps, displayIndexMap, displayToSource } = useMemo(() => buildDisplaySteps(steps), [steps]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [remaining, setRemaining] = useState<number>(steps[0]?.durationSec ?? 0);
  const [showLeaveDialog, setShowLeaveDialog] = useState(false);
  const [finished, setFinished] = useState(false);
  const [isResting, setIsResting] = useState(false);
  const [restRemaining, setRestRemaining] = useState(0);
  const [currentRestDuration, setCurrentRestDuration] = useState<number | null>(null);
  const countdownAnnounced = useRef<Set<number>>(new Set());
  const restCountdownAnnounced = useRef<Set<number>>(new Set());
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const [preStartEnabled, setPreStartEnabled] = useState(initialTimerSettings.enabled);
  const [isPreStart, setIsPreStart] = useState(initialTimerSettings.enabled);
  const [preStartRemaining, setPreStartRemaining] = useState(initialTimerSettings.enabled ? initialTimerSettings.durationSec : 0);
  const [preStartDuration, setPreStartDuration] = useState(initialTimerSettings.durationSec);
  const preStartAnnounced = useRef<Set<number>>(new Set());
  const preStartCompletionTimeoutRef = useRef<number | null>(null);
  const announceWorkoutTitleRef = useRef(false);
  const prevPausedRef = useRef<boolean>(isPaused);
  const lastStepTickRef = useRef<number | null>(null);
  const lastRestTickRef = useRef<number | null>(null);
  const lastPreStartTickRef = useRef<number | null>(null);
  const backgroundedAtRef = useRef<number | null>(null);
  const stepEndAtRef = useRef<number | null>(null);
  const restEndAtRef = useRef<number | null>(null);
  const preStartEndAtRef = useRef<number | null>(null);
  const pauseAtRef = useRef<number | null>(null);
  const backgroundAudioRef = useRef<HTMLAudioElement | null>(null);
  // Scheduled countdown announcement timeouts (for background reliability)
  const scheduledCountdownsRef = useRef<number[]>([]);
  const scheduledCompletionRef = useRef<number | null>(null);
  const finishedAnnouncedRef = useRef(false);
  
  // Share state
  const [shareOpen, setShareOpen] = useState(false);

  const clearPreStartCompletionTimeout = useCallback(() => {
    if (preStartCompletionTimeoutRef.current !== null) {
      if (typeof window !== 'undefined') {
        window.clearTimeout(preStartCompletionTimeoutRef.current);
      }
      preStartCompletionTimeoutRef.current = null;
    }
  }, []);

  // Clear any scheduled countdown announcements
  const clearScheduledCountdowns = useCallback(() => {
    if (typeof window === 'undefined') return;
    scheduledCountdownsRef.current.forEach((id) => window.clearTimeout(id));
    scheduledCountdownsRef.current = [];
    if (scheduledCompletionRef.current !== null) {
      window.clearTimeout(scheduledCompletionRef.current);
      scheduledCompletionRef.current = null;
    }
  }, []);

  const startStepTimer = useCallback((durationSec: number) => {
    const now = Date.now();
    stepEndAtRef.current = now + Math.max(durationSec, 0) * 1000;
    setRemaining(Math.max(durationSec, 0));
  }, []);

  const startRestTimer = useCallback((restSec: number) => {
    const now = Date.now();
    restEndAtRef.current = now + Math.max(restSec, 0) * 1000;
    setRestRemaining(Math.max(restSec, 0));
  }, []);

  const currentStep = steps[currentIndex];
  const nextStep = steps[currentIndex + 1];

  const findRestDisplayIndex = useCallback(
    (sourceIndex: number) => displayToSource.findIndex((d) => d.sourceIndex === sourceIndex && d.isRest),
    [displayToSource]
  );

  const currentDisplayStartIndex = useMemo(() => {
    if (!currentStep) return 0;
    if (isResting) {
      const restDisplayIdx = findRestDisplayIndex(currentIndex);
      return restDisplayIdx >= 0 ? restDisplayIdx : displayIndexMap[currentIndex] ?? 0;
    }
    return displayIndexMap[currentIndex] ?? 0;
  }, [currentStep, currentIndex, displayIndexMap, displayToSource, findRestDisplayIndex, isResting]);

  const remainingCount = currentStep ? Math.max(displaySteps.length - (currentDisplayStartIndex + 1), 0) : 0;
  const completedCount = currentStep ? Math.max(currentDisplayStartIndex, 0) : 0;

  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    const loadVoices = () => {
      voicesRef.current = window.speechSynthesis!.getVoices();
      try {
        console.debug('WorkoutPlayer: loaded voices', voicesRef.current.map((v) => `${v.name} (${v.lang})`));
      } catch (e) {
        /* ignore */
      }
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
      if (Capacitor.isNativePlatform()) {
        TextToSpeech.speak({
          text,
          lang: language === 'zh' ? 'zh-CN' : 'en-US',
          rate: 1.0,
          pitch: 1.0,
          volume: 1.0,
        }).catch((err) => console.warn('speak: native tts failed', err));
        return;
      }
      if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
        console.warn('speak: speechSynthesis unavailable');
        return;
      }
      const synth = window.speechSynthesis;
      if (synth.paused) {
        synth.resume();
      }

      const utterance = new SpeechSynthesisUtterance(text);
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

      const speakNow = () => {
        try {
          if (!voicesRef.current || voicesRef.current.length === 0) {
            try {
              voicesRef.current = synth.getVoices();
              console.debug('WorkoutPlayer: refreshed voices before speak', voicesRef.current.map((v) => `${v.name} (${v.lang})`));
            } catch (e) {
              console.debug('WorkoutPlayer: getVoices failed', e);
            }
          }
          synth.cancel();
          synth.speak(utterance);
        } catch (e) {
          console.warn('speak: utterance failed', e);
        }
      };

      utterance.onstart = () => console.debug('WorkoutPlayer: utterance onstart', { text, voice: utterance.voice?.name, lang: utterance.lang });
      utterance.onerror = (err) => console.warn('WorkoutPlayer: utterance.onerror', err);
      utterance.onend = () => console.debug('WorkoutPlayer: utterance onend', { text });

      speakNow();
    },
    [language]
  );

  const stopSpeech = useCallback(() => {
    if (Capacitor.isNativePlatform()) {
      TextToSpeech.stop().catch((err) => console.warn('speak: native tts stop failed', err));
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  useEffect(() => {
    if (!finished) {
      finishedAnnouncedRef.current = false;
      return;
    }
    if (finishedAnnouncedRef.current) return;
    finishedAnnouncedRef.current = true;
    speak(t('workout.workoutComplete'));
  }, [finished, speak, t]);

  const getCountdownSpeech = useCallback(
    (value: number) => {
      if (language === 'zh') {
        const zhMap: Record<number, string> = {
          1: '一',
          2: '二',
          3: '三',
          4: '四',
          5: '五',
          6: '六',
          7: '七',
          8: '八',
          9: '九',
          10: '十',
        };
        return zhMap[value] ?? `${value}`;
      }
      return `${value}`;
    },
    [language]
  );

  /**
   * Schedule countdown announcements (5, 4, 3, 2, 1) plus a completion callback
   * using setTimeout with absolute delays. This is more reliable for background
   * execution than relying on setInterval.
   */
  const scheduleCountdownAnnouncements = useCallback(
    (
      endAt: number,
      onComplete: () => void,
      announcedSet: React.MutableRefObject<Set<number>>
    ) => {
      if (typeof window === 'undefined') return;
      clearScheduledCountdowns();
      const now = Date.now();
      const newTimeouts: number[] = [];

      // Schedule countdown announcements for 5, 4, 3, 2, 1 seconds
      for (let sec = 5; sec >= 1; sec--) {
        const announceAt = endAt - sec * 1000;
        const delay = announceAt - now;
        if (delay > 0 && !announcedSet.current.has(sec)) {
          const timeoutId = window.setTimeout(() => {
            if (!announcedSet.current.has(sec)) {
              announcedSet.current.add(sec);
              speak(getCountdownSpeech(sec));
            }
          }, delay);
          newTimeouts.push(timeoutId);
        }
      }

      // Schedule the completion callback
      const completeDelay = endAt - now;
      if (completeDelay > 0) {
        scheduledCompletionRef.current = window.setTimeout(() => {
          scheduledCompletionRef.current = null;
          onComplete();
        }, completeDelay);
      }

      scheduledCountdownsRef.current = newTimeouts;
    },
    [clearScheduledCountdowns, getCountdownSpeech, speak]
  );

  const translateWorkoutTitle = useCallback(
    (title: string) => {
      const trimmed = title.trim();
      const key = titleMap[trimmed];
      if (key) return t(key);
      const found = Object.keys(titleMap).find((k) => k.toLowerCase() === trimmed.toLowerCase());
      if (found) return t(titleMap[found]);
      return trimmed;
    },
    [t]
  );

  const announceWorkoutStart = useCallback(() => {
    const title = translateWorkoutTitle(workout.title);
    if (title) speak(title);
  }, [speak, translateWorkoutTitle, workout.title]);

  const scheduleWorkoutTitleAnnouncement = useCallback(() => {
    if (!announceWorkoutTitleRef.current) return;
    announceWorkoutTitleRef.current = false;
    if (typeof window === 'undefined') {
      announceWorkoutStart();
      return;
    }
    clearPreStartCompletionTimeout();
    preStartCompletionTimeoutRef.current = window.setTimeout(() => {
      announceWorkoutStart();
      preStartCompletionTimeoutRef.current = null;
    }, 900);
  }, [announceWorkoutStart, clearPreStartCompletionTimeout]);

  const startPreStartCountdown = useCallback(
    (duration: number) => {
      if (duration <= 0) return;
      preStartEndAtRef.current = Date.now() + duration * 1000;
      setIsPreStart(true);
      clearPreStartCompletionTimeout();
      setPreStartDuration(duration);
      setPreStartRemaining(duration);
      preStartAnnounced.current.clear();
      preStartAnnounced.current.add(duration);
      announceWorkoutTitleRef.current = true;
      speak(getCountdownSpeech(duration));
    },
    [getCountdownSpeech, speak, clearPreStartCompletionTimeout]
  );

  useEffect(() => {
    const settings = loadWorkoutTimerSettings();
    setPreStartDuration(settings.durationSec);
    setPreStartEnabled(settings.enabled);
    if (settings.enabled) {
      startPreStartCountdown(settings.durationSec);
    } else {
      setIsPreStart(false);
      setPreStartRemaining(0);
      preStartAnnounced.current.clear();
      preStartEndAtRef.current = null;
    }
  }, [startPreStartCountdown]);

  useEffect(() => {
    if (!isPreStart || finished) return;
    if (!preStartEndAtRef.current) {
      preStartEndAtRef.current = Date.now() + preStartRemaining * 1000;
    }
    lastPreStartTickRef.current = Date.now();
    const interval = setInterval(() => {
      const now = Date.now();
      const last = lastPreStartTickRef.current ?? now;
      if (now - last < 200) return;
      lastPreStartTickRef.current = now;
      setPreStartRemaining((prev) => {
        const endAt = preStartEndAtRef.current ?? now;
        const nextVal = Math.max(0, Math.ceil((endAt - now) / 1000));
        const safeNext = Math.max(nextVal, 0);
        if (safeNext > 0 && !preStartAnnounced.current.has(safeNext)) {
          preStartAnnounced.current.add(safeNext);
          speak(getCountdownSpeech(safeNext));
        }
        if (nextVal <= 0) {
          clearInterval(interval);
          setIsPreStart(false);
          setIsPaused(false);
          preStartAnnounced.current.clear();
          preStartEndAtRef.current = null;
          scheduleWorkoutTitleAnnouncement();
          return 0;
        }
        return safeNext;
      });
    }, 1000);

    return () => {
      clearInterval(interval);
      clearPreStartCompletionTimeout();
      lastPreStartTickRef.current = null;
    };
  }, [finished, getCountdownSpeech, isPreStart, speak, scheduleWorkoutTitleAnnouncement, clearPreStartCompletionTimeout]);

  useEffect(() => {
    try {
      if (typeof document !== 'undefined') {
        if (isPreStart) document.body.classList.add('hide-bottom-nav');
        else document.body.classList.remove('hide-bottom-nav');
      }
    } catch (e) {
      // ignore multi-environment DOM errors
    }
    return () => {
      try {
        if (typeof document !== 'undefined') document.body.classList.remove('hide-bottom-nav');
      } catch (e) {
        /* noop */
      }
    };
  }, [isPreStart]);

  useEffect(() => {
    prevPausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    if (isPaused) {
      pauseAtRef.current = Date.now();
      // Clear scheduled countdown announcements when pausing
      clearScheduledCountdowns();
      return;
    }
    if (pauseAtRef.current) {
      const delta = Date.now() - pauseAtRef.current;
      pauseAtRef.current = null;
      if (stepEndAtRef.current) stepEndAtRef.current += delta;
      if (restEndAtRef.current) restEndAtRef.current += delta;
      if (preStartEndAtRef.current) preStartEndAtRef.current += delta;
      // Note: Scheduled countdowns will be re-created by the timer effects
      // when they run next with the adjusted end times
    }
  }, [clearScheduledCountdowns, isPaused]);

  const nativeBgAudioEnabled = useRef(false);

  const startBackgroundAudio = useCallback(async () => {
    if (Capacitor.isNativePlatform()) {
      if (nativeBgAudioEnabled.current) return;
      try {
        await BackgroundAudio.enable();
        nativeBgAudioEnabled.current = true;
      } catch (err) {
        console.warn('WorkoutPlayer: native BackgroundAudio.enable failed', err);
      }
      return;
    }
    // Web fallback: silent HTML5 Audio loop
    if (typeof window === 'undefined') return;
    if (backgroundAudioRef.current) return;
    try {
      const audio = new Audio(
        'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAIlYAAESsAAACABAAZGF0YQAAAAA='
      );
      audio.loop = true;
      audio.volume = 0.001;
      audio.setAttribute('playsinline', 'true');
      await audio.play();
      backgroundAudioRef.current = audio;
    } catch (err) {
      console.warn('WorkoutPlayer: failed to start background audio', err);
    }
  }, []);

  const stopBackgroundAudio = useCallback(async () => {
    if (Capacitor.isNativePlatform()) {
      if (!nativeBgAudioEnabled.current) return;
      try {
        await BackgroundAudio.disable();
        nativeBgAudioEnabled.current = false;
      } catch (err) {
        console.warn('WorkoutPlayer: native BackgroundAudio.disable failed', err);
      }
      return;
    }
    // Web fallback
    if (!backgroundAudioRef.current) return;
    try {
      backgroundAudioRef.current.pause();
      backgroundAudioRef.current.src = '';
      backgroundAudioRef.current.load();
    } catch (err) {
      console.warn('WorkoutPlayer: failed to stop background audio', err);
    } finally {
      backgroundAudioRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (finished) {
      stopBackgroundAudio();
      return;
    }
    if (isPaused) {
      stopBackgroundAudio();
      return;
    }
    startBackgroundAudio();
    return () => {
      stopBackgroundAudio();
    };
  }, [finished, isPaused, startBackgroundAudio, stopBackgroundAudio]);

  const handleSkipCountdown = () => {
    stopSpeech();
    setIsPreStart(false);
    setPreStartRemaining(0);
    preStartAnnounced.current.clear();
    preStartEndAtRef.current = null;
    setIsPaused(false);
    clearPreStartCompletionTimeout();
    if (announceWorkoutTitleRef.current) {
      announceWorkoutTitleRef.current = false;
      announceWorkoutStart();
    }
  };

  const getRestLabelForSource = useCallback(
    (sourceIndex: number, restSec?: number) => {
      const step = steps[sourceIndex];
      // Prefer numeric duration when available to avoid mis-parsing localized text (e.g., Chinese voice incorrectly rounding 90s to 2 min)
      if (step?.restSec || restSec) {
        const sec = step?.restSec ?? restSec ?? 0;
        if (sec) {
          return formatRestSecondsToSpeech(sec, language) || `${sec} ${language === 'zh' ? '秒' : 'seconds'}`;
        }
      }
      if (step?.restLabel) return formatRestForSpeech(step.restLabel, language);
      return '';
    },
    [language, steps]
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
          parts.push(t('workout.setOf', { current: step.round, total: step.roundTotal }));
      }
      
      if (step.durationSec && !isAmrapStep) {
        const spoken = formatRestSecondsToSpeech(step.durationSec, language);
        if (spoken) parts.push(spoken);
      } else if (step.reps) {
        parts.push(formatRepsForSpeech(step.reps, t, language));
      } else if (step.distance) {
        const raw = step.distance.trim();
        const spokenDist = formatDistanceForSpeech(raw, language);
        const titlePart = parts[0] || '';
        // Avoid repeating the distance if it's already present in the translated title
        if (!titlePart.toLowerCase().includes(raw.toLowerCase())) {
          parts.push(spokenDist);
        }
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
  const pausedBeforeDialog = useRef<boolean>(false);
  useEffect(() => {
    if (!currentStep) return;
    if (isPreStart) {
      lastAnnouncedStep.current = null;
      return;
    }
    countdownAnnounced.current.clear();
    // If we're entering a rest view, don't reset timers/paused state here — rest is handled separately
    if (isResting) {
      lastAnnouncedStep.current = null;
      return;
    }

    // Auto-enter rest mode for rest-like steps coming directly from generator (e.g., standalone Rest steps)
    if (isRestLikeStep(currentStep)) {
      const restSec = currentStep.durationSec ?? currentStep.restSec ?? 0;
      setIsResting(true);
      stepEndAtRef.current = null;
      startRestTimer(restSec);
      setCurrentRestDuration(restSec);
      restCountdownAnnounced.current.clear();
      const restLabel = getRestLabelForSource(currentIndex, restSec) || `${restSec} s`;
      if (restLabel) speak(t('workout.restFor', { rest: restLabel }));
      lastAnnouncedStep.current = null;
      return;
    }
    restCountdownAnnounced.current.clear();
    startStepTimer(currentStep.durationSec ?? 0);
    setIsResting(false);
    setRestRemaining(0);
    restEndAtRef.current = null;
    setCurrentRestDuration(null);
    if (lastAnnouncedStep.current !== currentStep.id) {
      announceStep(currentStep);
      lastAnnouncedStep.current = currentStep.id;
    }
    setIsPaused(false);
  }, [announceStep, currentStep, getRestLabelForSource, isPreStart, isResting, speak, startRestTimer, startStepTimer, t]);

  // Ensure remaining is reliably reset when moving to a new active (non-rest) step.
  // Some timing edge-cases can leave the display stuck at the previous value; this
  // effect force-resets the `remaining` and clears announced countdown markers
  // when the current index changes to a new work step.
  useEffect(() => {
    if (!currentStep) return;
    if (isPreStart || finished) return;
    if (isResting || isRestLikeStep(currentStep)) return;
    startStepTimer(currentStep.durationSec ?? 0);
    countdownAnnounced.current.clear();
  }, [currentIndex, currentStep?.id, isResting, isPreStart, finished, startStepTimer]);

  const prevShowLeaveDialog = useRef<boolean>(false);

  // When the leave dialog closes, restore the previous pause state and announce resume if not paused.
  // Only announce resume when the dialog has just closed (avoid announcing on initial mount).
  useEffect(() => {
    if (prevShowLeaveDialog.current && !showLeaveDialog) {
      if (pausedBeforeDialog.current === false) {
        setIsPaused(false);
        speak(t('workout.resumeAnnounce'));
      } else {
        setIsPaused(pausedBeforeDialog.current);
      }
    }
    prevShowLeaveDialog.current = showLeaveDialog;
  }, [showLeaveDialog, speak, t]);

  const advanceStep = useCallback(() => {
    // Clear any scheduled countdowns from previous step/rest
    clearScheduledCountdowns();
    
    setCurrentIndex((prev) => {
      const fallbackDisplayIdx = displayIndexMap[prev] ?? 0;
      const restDisplayIdx = findRestDisplayIndex(prev);
      const currentDisplayIdx = isResting && restDisplayIdx >= 0 ? restDisplayIdx : fallbackDisplayIdx;
      const safeCurrentDisplayIdx = currentDisplayIdx ?? 0;
      const nextDisplayIdx = safeCurrentDisplayIdx + 1;
      if (nextDisplayIdx >= displaySteps.length) {
        setFinished(true);
        speak(t('workout.workoutComplete'));
        return prev;
      }
      const mapping = displayToSource[nextDisplayIdx];
      if (!mapping) return prev;
      if (mapping.isRest) {
        setIsResting(true);
        stepEndAtRef.current = null;
        const restSec = mapping.restSec ?? steps[mapping.sourceIndex]?.restSec ?? 0;
        startRestTimer(restSec);
        setCurrentRestDuration(restSec);
        restCountdownAnnounced.current.clear();
        const restLabel = getRestLabelForSource(mapping.sourceIndex, restSec);
        if (restLabel) speak(t('workout.restFor', { rest: restLabel }));
      } else {
        // Announce the new step immediately when advancing from rest
        const nextStepData = steps[mapping.sourceIndex];
        if (nextStepData) {
          announceStep(nextStepData);
          lastAnnouncedStep.current = nextStepData.id;
        }
        setIsResting(false);
        setRestRemaining(0);
        restEndAtRef.current = null;
        setCurrentRestDuration(null);
        startStepTimer(nextStepData?.durationSec ?? 0);
      }
      return mapping.sourceIndex;
    });
  }, [announceStep, clearScheduledCountdowns, displayIndexMap, displaySteps.length, displayToSource, findRestDisplayIndex, getRestLabelForSource, isResting, speak, startRestTimer, startStepTimer, steps, t]);

  const fastForwardBySeconds = useCallback(
    (overflowSec: number) => {
      if (overflowSec <= 0) return;
      // Clear any scheduled countdowns from previous step/rest
      clearScheduledCountdowns();
      
      const startDisplayIdx = isResting
        ? findRestDisplayIndex(currentIndex)
        : displayIndexMap[currentIndex] ?? 0;
      let idx = Math.max(startDisplayIdx + 1, 0);
      let remainingOverflow = overflowSec;
      while (idx < displaySteps.length && remainingOverflow > 0) {
        const mapping = displayToSource[idx];
        if (!mapping) break;
        const step = steps[mapping.sourceIndex];
        const duration = mapping.isRest
          ? (mapping.restSec ?? step?.restSec ?? 0)
          : (step?.durationSec ?? 0);
        if (duration <= 0) {
          if (!mapping.isRest && step) {
            setIsResting(false);
            setCurrentIndex(mapping.sourceIndex);
            stepEndAtRef.current = null;
            setRemaining(0);
            setRestRemaining(0);
            setCurrentRestDuration(null);
            announceStep(step);
            lastAnnouncedStep.current = step.id;
            return;
          }
          idx += 1;
          continue;
        }
        if (remainingOverflow >= duration) {
          remainingOverflow -= duration;
          idx += 1;
          continue;
        }
        if (mapping.isRest) {
          setIsResting(true);
          setCurrentIndex(mapping.sourceIndex);
          stepEndAtRef.current = null;
          startRestTimer(Math.max(duration - remainingOverflow, 0));
          setCurrentRestDuration(duration);
          restCountdownAnnounced.current.clear();
          // Announce rest when fast-forwarding to a rest period
          const restLabel = getRestLabelForSource(mapping.sourceIndex, duration);
          if (restLabel) speak(t('workout.restFor', { rest: restLabel }));
        } else {
          // Announce the step when fast-forwarding to it
          if (step) {
            announceStep(step);
            lastAnnouncedStep.current = step.id;
          }
          setIsResting(false);
          setCurrentIndex(mapping.sourceIndex);
          startStepTimer(Math.max(duration - remainingOverflow, 0));
          setRestRemaining(0);
          restEndAtRef.current = null;
          setCurrentRestDuration(null);
        }
        return;
      }
      if (idx >= displaySteps.length || remainingOverflow > 0) {
        setFinished(true);
        speak(t('workout.workoutComplete'));
      }
    },
    [announceStep, clearScheduledCountdowns, currentIndex, displayIndexMap, displaySteps.length, displayToSource, findRestDisplayIndex, getRestLabelForSource, isResting, speak, startRestTimer, startStepTimer, steps, t]
  );

  const handleResumeFromBackground = useCallback(
    (elapsedSec: number) => {
      if (elapsedSec <= 0 || finished || isPaused) return;
      const now = Date.now();

      if (isPreStart) {
        setPreStartRemaining(() => {
          const endAt = preStartEndAtRef.current ?? (now + preStartRemaining * 1000);
          const nextVal = Math.max(0, Math.ceil((endAt - now) / 1000));
          if (nextVal <= 0) {
            setIsPreStart(false);
            setIsPaused(false);
            preStartAnnounced.current.clear();
            preStartEndAtRef.current = null;
            scheduleWorkoutTitleAnnouncement();
            return 0;
          }
          return nextVal;
        });
        return;
      }

      if (isResting) {
        setRestRemaining(() => {
          const endAt = restEndAtRef.current ?? now;
          const nextVal = Math.max(0, Math.ceil((endAt - now) / 1000));
          if (nextVal <= 0) {
            const overflow = Math.max(0, Math.floor((now - endAt) / 1000));
            setIsResting(false);
            setRestRemaining(0);
            setCurrentRestDuration(null);
            restEndAtRef.current = null;
            if (overflow > 0) {
              fastForwardBySeconds(overflow);
            } else {
              advanceStep();
            }
            return 0;
          }
          return nextVal;
        });
        return;
      }

      if (currentStep?.durationSec) {
        setRemaining(() => {
          const endAt = stepEndAtRef.current ?? now;
          const nextVal = Math.max(0, Math.ceil((endAt - now) / 1000));
          if (nextVal <= 0) {
            const overflow = Math.max(0, Math.floor((now - endAt) / 1000));
            stepEndAtRef.current = null;
            if (overflow > 0) {
              fastForwardBySeconds(overflow);
            } else if (currentStep.restSec && currentStep.restSec > 0) {
              setIsResting(true);
              startRestTimer(currentStep.restSec);
              setCurrentRestDuration(currentStep.restSec);
              restCountdownAnnounced.current.clear();
              const restLabel = getRestLabelForSource(currentIndex, currentStep.restSec) || `${currentStep.restSec} s`;
              if (restLabel) speak(t('workout.restFor', { rest: restLabel }));
            } else {
              advanceStep();
            }
            return 0;
          }
          return nextVal;
        });
      }
    },
    [advanceStep, currentIndex, currentStep, fastForwardBySeconds, finished, getRestLabelForSource, isPaused, isPreStart, isResting, preStartRemaining, scheduleWorkoutTitleAnnouncement, speak, startRestTimer, t]
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        backgroundedAtRef.current = Date.now();
        return;
      }
      if (backgroundedAtRef.current === null) return;
      const elapsedSec = Math.floor((Date.now() - backgroundedAtRef.current) / 1000);
      backgroundedAtRef.current = null;
      handleResumeFromBackground(elapsedSec);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [handleResumeFromBackground]);

  useEffect(() => {
    let active = true;
    let listener: { remove: () => void } | null = null;
    App.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) {
        backgroundedAtRef.current = Date.now();
        return;
      }
      if (backgroundedAtRef.current === null) return;
      const elapsedSec = Math.floor((Date.now() - backgroundedAtRef.current) / 1000);
      backgroundedAtRef.current = null;
      handleResumeFromBackground(elapsedSec);
    }).then((sub) => {
      if (!active) {
        sub.remove();
        return;
      }
      listener = sub;
    });
    return () => {
      active = false;
      listener?.remove();
    };
  }, [handleResumeFromBackground]);

  /**
   * Main step timer effect
   * Decrements time remaining and handles countdown announcements
   * Transitions to rest or next step when time expires
   * Schedules countdown announcements upfront for background reliability
   */
  useEffect(() => {
    if (!currentStep || !currentStep.durationSec || isPaused || finished || isResting || isRestLikeStep(currentStep) || isPreStart) return;
    if (!stepEndAtRef.current) {
      const fallbackDuration = remaining > 0 ? remaining : Math.max(currentStep.durationSec ?? 0, 0);
      stepEndAtRef.current = Date.now() + Math.max(fallbackDuration, 0) * 1000;
    }

    // Schedule countdown announcements (5, 4, 3, 2, 1) upfront for background reliability
    const handleStepComplete = () => {
      const now = Date.now();
      const endAt = stepEndAtRef.current ?? now;
      const overflow = Math.max(0, Math.floor((now - endAt) / 1000));
      stepEndAtRef.current = null;
      clearScheduledCountdowns();
      if (overflow > 0) {
        fastForwardBySeconds(overflow);
        return;
      }
      // Check if there's rest to do
      if (currentStep.restSec && currentStep.restSec > 0) {
        const nextRest = Math.max(currentStep.restSec, 0);
        setIsResting(true);
        startRestTimer(nextRest);
        setCurrentRestDuration(currentStep.restSec);
        restCountdownAnnounced.current.clear();
        const restLabel = getRestLabelForSource(currentIndex, currentStep.restSec) || `${currentStep.restSec} s`;
        if (restLabel) speak(t('workout.restFor', { rest: restLabel }));
      } else {
        advanceStep();
      }
    };

    scheduleCountdownAnnouncements(
      stepEndAtRef.current,
      handleStepComplete,
      countdownAnnounced
    );

    // Also maintain the interval for UI updates (reduced role - mainly for display sync)
    lastStepTickRef.current = Date.now();
    const interval = setInterval(() => {
      const now = Date.now();
      const last = lastStepTickRef.current ?? now;
      if (now - last < 200) return;
      lastStepTickRef.current = now;
      setRemaining(() => {
        const endAt = stepEndAtRef.current ?? now;
        const nextVal = Math.max(0, Math.ceil((endAt - now) / 1000));
        // Completion is handled by scheduled timeout, just update display here
        return Math.max(nextVal, 0);
      });
    }, 1000);

    return () => {
      clearInterval(interval);
      clearScheduledCountdowns();
      lastStepTickRef.current = null;
    };
  }, [advanceStep, clearScheduledCountdowns, currentIndex, currentStep, fastForwardBySeconds, finished, getRestLabelForSource, isPaused, isResting, isPreStart, scheduleCountdownAnnouncements, speak, startRestTimer, t]);

  /**
   * Rest timer effect
   * Separate timer for rest periods between exercises
   * Auto-advances to next step when rest completes
   * Schedules countdown announcements upfront for background reliability
   */
  useEffect(() => {
    if (!isResting || isPaused || finished || isPreStart) return;
    if (!restEndAtRef.current) {
      restEndAtRef.current = Date.now() + Math.max(restRemaining, 0) * 1000;
    }

    // Schedule countdown announcements (5, 4, 3, 2, 1) upfront for background reliability
    const handleRestComplete = () => {
      const now = Date.now();
      const endAt = restEndAtRef.current ?? now;
      const overflow = Math.max(0, Math.floor((now - endAt) / 1000));
      restEndAtRef.current = null;
      clearScheduledCountdowns();
      if (overflow > 0) {
        fastForwardBySeconds(overflow);
      } else {
        setIsResting(false);
        setRestRemaining(0);
        setCurrentRestDuration(null);
        advanceStep();
      }
    };

    scheduleCountdownAnnouncements(
      restEndAtRef.current,
      handleRestComplete,
      restCountdownAnnounced
    );

    // Also maintain the interval for UI updates (reduced role - mainly for display sync)
    lastRestTickRef.current = Date.now();
    const interval = setInterval(() => {
      const now = Date.now();
      const last = lastRestTickRef.current ?? now;
      if (now - last < 200) return;
      lastRestTickRef.current = now;
      setRestRemaining(() => {
        const endAt = restEndAtRef.current ?? now;
        const nextVal = Math.max(0, Math.ceil((endAt - now) / 1000));
        // Completion is handled by scheduled timeout, just update display here
        return Math.max(nextVal, 0);
      });
    }, 1000);

    return () => {
      clearInterval(interval);
      clearScheduledCountdowns();
      lastRestTickRef.current = null;
    };
  }, [advanceStep, clearScheduledCountdowns, fastForwardBySeconds, finished, isPaused, isResting, isPreStart, scheduleCountdownAnnouncements]);

  const handleManualNext = () => {
    const currentDisplayIdx = isResting ? findRestDisplayIndex(currentIndex) : displayIndexMap[currentIndex] ?? 0;
    const safeCurrentDisplayIdx = currentDisplayIdx ?? 0;
    const nextDisplayIdx = safeCurrentDisplayIdx + 1;

    if (nextDisplayIdx >= displaySteps.length) {
      setFinished(true);
      speak(t('workout.workoutComplete'));
      return;
    }

    const mapping = displayToSource[nextDisplayIdx];
    if (!mapping) return;

    if (mapping.isRest) {
      setCurrentIndex(mapping.sourceIndex);
      setIsResting(true);
      stepEndAtRef.current = null;
      const restSec = mapping.restSec ?? steps[mapping.sourceIndex]?.restSec ?? 0;
      startRestTimer(restSec);
      setCurrentRestDuration(restSec);
      restCountdownAnnounced.current.clear();
      const restLabel = getRestLabelForSource(mapping.sourceIndex, restSec);
      if (restLabel) speak(t('workout.restFor', { rest: restLabel }));
    } else {
      setIsResting(false);
      setRestRemaining(0);
      restEndAtRef.current = null;
      setCurrentRestDuration(null);
      setCurrentIndex(mapping.sourceIndex);
      startStepTimer(steps[mapping.sourceIndex]?.durationSec ?? 0);
    }
  };

  const displayIndex = currentStep ? Math.min(currentDisplayStartIndex + 1, displaySteps.length) : 0;
  const displayTotal = displaySteps.length;

  const currentProgress = useMemo(() => {
    if (!displayTotal) return 0;
    const stepPortion = isResting
      ? currentRestDuration && currentRestDuration > 0
        ? Math.min(1, 1 - restRemaining / Math.max(currentRestDuration, 1))
        : 1
      : currentStep?.durationSec
        ? 1 - (remaining / Math.max(currentStep.durationSec, 1))
        : 1;
    return Math.min(100, ((currentDisplayStartIndex + stepPortion) / displayTotal) * 100);
  }, [currentDisplayStartIndex, displayTotal, currentRestDuration, currentStep, isResting, remaining, restRemaining]);

  const handleManualPrevious = () => {
    const currentDisplayIdx = isResting ? findRestDisplayIndex(currentIndex) : displayIndexMap[currentIndex] ?? 0;
    const safeCurrentDisplayIdx = currentDisplayIdx ?? 0;
    const prevDisplayIdx = safeCurrentDisplayIdx - 1;
    if (prevDisplayIdx < 0) return;

    const mapping = displayToSource[prevDisplayIdx];
    if (!mapping) return;

    if (mapping.isRest) {
      setCurrentIndex(mapping.sourceIndex);
      setIsResting(true);
      stepEndAtRef.current = null;
      const restSec = mapping.restSec ?? steps[mapping.sourceIndex]?.restSec ?? 0;
      startRestTimer(restSec);
      setCurrentRestDuration(restSec);
      restCountdownAnnounced.current.clear();
      const restLabel = getRestLabelForSource(mapping.sourceIndex, restSec);
      if (restLabel) speak(t('workout.restFor', { rest: restLabel }));
    } else {
      setIsResting(false);
      setRestRemaining(0);
      restEndAtRef.current = null;
      setCurrentRestDuration(null);
      setCurrentIndex(mapping.sourceIndex);
      startStepTimer(steps[mapping.sourceIndex]?.durationSec ?? 0);
    }
  };

  const formatRepLabel = (step?: PlayerStep, hideNextRest?: boolean) => {
    if (!step) return '';
    const pieces: string[] = [];
    // Don't show "Repetition X out of Y" in text - we show it as badges in UI
    // If this is a grouped sets step (roundTotal present with reps) and not a repeat-cycle child, show sets × reps
    if (!step.round && step.roundTotal && step.reps && !step.parentName?.startsWith('Repeat cycle')) {
      const repsText = formatReps(step.reps as string, t, language).trim();
      const withUnit = appendRepUnit(repsText, t);
      pieces.push(`${step.roundTotal} × ${withUnit}`);
      // Rest will be shown via countdown, not inline label
      return pieces.join(' • ');
    }
    // If the step has reps, prefer showing reps only (omit duration/time)
    if (!step.reps && step.durationSec) {
      const mins = Math.floor(step.durationSec / 60);
      const secs = step.durationSec % 60;
      if (secs === 0) {
        pieces.push(`${mins} ${t('workout.min')}`);
      } else {
        pieces.push(formatClock(step.durationSec));
      }
    }
    if (step.reps) {
      const formattedReps = formatReps(step.reps as string, t, language).trim();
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
    // If hideNextRest is true (the next step is an explicit Rest), omit the rest label here
    // Also omit rest/time inline when the step already shows reps (we want "just reps").
    if (!step.reps && !hideNextRest && step.restLabel && step.restSec) {
      pieces.push(`${t('step.rest')}: ${translateString(step.restLabel, t)}`);
    }
    if (!step.durationSec && !step.reps && !step.distance && pieces.length === 0) {
      pieces.push(t('workout.tapDone'));
    }
    return pieces.join(' • ');
  };

  const getPaceLabel = (pace: string | undefined, t: (key: string) => string) => {
    return sharedGetPaceLabel(pace, t);
  };

  if (!steps.length) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-xl text-foreground">{t('workouts.title')}</h2>
          <CloseButton onClick={onExit} />
        </div>
        <div className="rounded-2xl border border-border/50 p-6 text-muted-foreground bg-secondary/30">
          <p>{t('workouts.noWorkout')}</p>
        </div>
      </div>
    );
  }

  const translateDay = (day: string) => {
    const key = dayMap[day];
    return key ? t(key) : day;
  };

  if (finished) {
    return (
      <>
        <div className="space-y-4">
          <div className="gradient-card rounded-2xl border border-border/50 p-6 shadow-card space-y-4 text-center">
            <h2 className="font-heading text-xl text-foreground">{t('workout.workoutComplete')}</h2>
            <Check className="w-10 h-10 text-primary mx-auto" />
            <p className="text-muted-foreground">{t('workout.leave')}</p>
            {workout.type !== 'recovery' && workout.type !== 'rest' && (
              <>
                <Button className="w-full" onClick={() => setShareOpen(true)}>
                  <Share2 className="w-4 h-4 mr-2" />
                  {t('workout.share')}
                </Button>
                <WorkoutShareModal
                  workout={workout}
                  open={shareOpen}
                  onOpenChange={setShareOpen}
                  translateTitle={translateWorkoutTitle}
                  translateDay={translateDay}
                />
              </>
            )}
            <Button onClick={onExit} className="w-full">
              {t('workout.leave')}
            </Button>
          </div>
        </div>
        
      </>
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

    const trimmedDesc = description.trim();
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
    if (!step.description) return '';
    const translated = translateDescriptionText(step.description);
    if (step.weight && translated && !translated.startsWith(step.weight) && !translated.includes(step.weight)) {
      return `${step.weight} - ${translated}`;
    }
    return translated;
  };

  const currentDescription = getDisplayDescription(currentStep);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground uppercase tracking-wide">
            {t('workout.stepCounter', { n: displayIndex, total: displayTotal })}
          </p>
          <h2 className="font-heading text-xl text-foreground truncate">{translateStepName(currentStep.name, t, { setTotal: currentStep.roundTotal })}</h2>
          {currentStep.parentName && (
            <p className="text-xs text-muted-foreground mt-0.5 truncate">
              {translateStepName(currentStep.parentName, t, { setTotal: currentStep.roundTotal })}
            </p>
          )}
        </div>
        <div className="flex items-center gap-1">
          <CloseButton 
            onClick={() => {
              pausedBeforeDialog.current = isPaused;
              setIsPaused(true);
              speak(t('workout.pausedAnnounce'));
              setShowLeaveDialog(true);
            }}
            className="text-muted-foreground hover:text-foreground"
          />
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
                <Timer className="w-8 h-8 text-primary" />
                <span className="text-primary">{formatClock(restRemaining)}</span>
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
              <h3 className="font-heading text-2xl text-foreground mb-3 text-center">{translateStepName(currentStep.name, t, { setTotal: currentStep.roundTotal })}</h3>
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
              <h3 className="font-heading text-2xl text-foreground mb-3 text-center">{translateStepName(currentStep.name, t, { setTotal: currentStep.roundTotal })}</h3>
              <p className="text-sm text-muted-foreground mt-1">{formatRepLabel(currentStep, !!(nextStep && isRestLikeStep(nextStep)))}</p>
              <div className="flex items-center gap-1 mt-3">
                <Check className="w-5 h-5 text-primary" />
                <span className="text-xs text-muted-foreground font-normal">{t('workout.tapDone')}</span>
              </div>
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
                        <span>{translateStepName(station.name, t, { setTotal: undefined })}</span>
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
      {remainingCount > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground uppercase tracking-wide">
            {t('workout.upNext')}
            <span className="ml-2 text-xs font-medium text-primary">{`(${remainingCount})`}</span>
          </p>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {displaySteps.slice(currentDisplayStartIndex + 1).map((step) => {
              const stepIntensity = getIntensityConfig(step.intensity);
              return (
                <div key={step.id} className="rounded-lg border border-border/50 p-2.5 bg-secondary/30 flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground">{translateStepName(step.name, t, { setTotal: step.roundTotal })}</p>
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
      {completedCount > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground uppercase tracking-wide">
            {t('workout.previousSteps')}
            <span className="ml-2 text-xs font-medium text-primary">{`(${completedCount})`}</span>
          </p>
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {displaySteps.slice(0, currentDisplayStartIndex).map((step) => {
              const stepIntensity = getIntensityConfig(step.intensity);
              return (
                <div key={step.id} className="rounded-lg border border-border/30 p-2.5 bg-secondary/20 opacity-60 flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0 flex-1">
                    <Check className="w-3.5 h-3.5 text-primary flex-shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground">{translateStepName(step.name, t, { setTotal: step.roundTotal })}</p>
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

      {isPreStart && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center text-center px-6 pt-10 pb-24 safe-area bg-background overflow-hidden">
          <div className="relative z-10 flex flex-col items-center w-full max-w-sm">
            <p className="text-xs uppercase tracking-[0.3em] font-heading font-medium text-primary mb-2">
              {t('workout.countdownStarting')}
            </p>
            <div className="relative h-64 flex items-center justify-center mb-6 w-full">
              <span className="font-heading text-[12rem] leading-none text-gradient drop-shadow-[0_0_30px_rgba(255,102,0,0.3)] select-none">
                {preStartRemaining > 0 ? preStartRemaining : ''}
              </span>
            </div>
          </div>
          <div className="absolute bottom-10 left-6 right-6 z-10">
            <Button
              variant="outline"
              size="lg"
              className="h-14 w-full font-heading text-lg border-primary/20 hover:border-primary/40 bg-background/50 backdrop-blur-sm transition-all hover:bg-primary/5 active:scale-95"
              onClick={handleSkipCountdown}
            >
              <ChevronRight className="w-5 h-5 mr-1" />
              {t('workout.skipCountdown')}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
