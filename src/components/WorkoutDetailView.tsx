import { useMemo, useState, useEffect, type ChangeEvent } from 'react';
import { motion } from 'framer-motion';
import { Workout, WorkoutBlock, WorkoutStep } from '@/types/training';
import { ArrowLeft, Timer, Flame, Dumbbell, Heart, Moon, Activity, CheckCircle2, Repeat, Play, Trash2, Share2, Download, ImageUp, Loader2, CalendarDays } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/contexts/LanguageContext';
import { generateWorkoutShareImage, saveImageToDevice } from '@/lib/shareImage';
import { extractMainWorkoutSteps, formatWorkoutDate } from '@/lib/shareWorkout';

interface WorkoutDetailViewProps {
  workout: Workout;
  onBack: () => void;
  showBackButton?: boolean;
  onStartWorkout?: (workout: Workout) => void;
  isGenerated?: boolean;
  onDelete?: () => void;
}

const typeConfig = {
  run: { icon: Activity, color: 'text-blue-400', bg: 'bg-blue-400/10', border: 'border-blue-400/30', accent: 'bg-blue-400' },
  strength: { icon: Dumbbell, color: 'text-green-400', bg: 'bg-green-400/10', border: 'border-green-400/30', accent: 'bg-green-400' },
  'hyrox-specific': { icon: Flame, color: 'text-primary', bg: 'bg-primary/10', border: 'border-primary/30', accent: 'bg-primary' },
  recovery: { icon: Heart, color: 'text-purple-400', bg: 'bg-purple-400/10', border: 'border-purple-400/30', accent: 'bg-purple-400' },
  rest: { icon: Moon, color: 'text-muted-foreground', bg: 'bg-muted/50', border: 'border-muted', accent: 'bg-muted-foreground' },
};

const intensityColors = {
  recovery: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  easy: 'bg-green-500/20 text-green-400 border-green-500/30',
  moderate: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  hard: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
  max: 'bg-red-500/20 text-red-400 border-red-500/30',
};

// Map step names to translation keys
export const stepNameMap: Record<string, string> = {
  'Easy jog': 'step.easyJog',
  'Light jog': 'step.lightJog',
  'Dynamic stretches': 'step.dynamicStretches',
  'Static stretching': 'step.staticStretching',
  'Steady easy run': 'step.steadyEasyRun',
  'Aerobic pace run': 'step.aerobicPaceRun',
  'Build to tempo': 'step.buildToTempo',
  'Tempo effort': 'step.tempoEffort',
  'Easy finish': 'step.easyFinish',
  '400m repeats': 'step.repeats400m',
  '800m repeats': 'step.repeats800m',
  'Recovery jog between sets': 'step.recoveryJog',
  '200m finishers': 'step.finishers200m',
  '200m sprints': 'step.sprints200m',
  'Easy start': 'step.easyStart',
  'Aerobic cruise': 'step.aerobicCruise',
  'jog recovery': 'stepDesc.jogRecoveryGeneric',
  'Progressive finish': 'step.progressiveFinish',
  'Easy running': 'step.easyRunning',
  'Hard surge': 'step.hardSurge',
  'Recovery': 'step.recovery',
  'Sprint': 'step.sprint',
  'Repeat cycle': 'step.repeatCycle',
  'Run': 'step.run',
  'Ski Erg': 'step.skiErg',
  'Ski Erg intervals': 'step.skiErgIntervals',
  'Row': 'step.row',
  'Rowing': 'step.rowing',
  'Row intervals': 'step.rowIntervals',
  'Sled Push': 'step.sledPush',
  'Sled Pull': 'step.sledPull',
  'Sled Push technique': 'step.sledPushTechnique',
  'Burpee Broad Jumps': 'step.burpeeBroadJump',
  'Burpee Broad Jump practice': 'step.burpeeBroadJumpPractice',
  'Wall Balls': 'step.wallBalls',
  'Farmers Carry': 'step.farmersCarry',
  'Lunges': 'step.lunges',
  'Weighted Lunges': 'step.weightedLunges',
  'Rest': 'step.rest',
  'Active recovery': 'step.activeRecovery',
  'Transition practice': 'step.transitionPractice',
  'Dynamic mobility': 'step.dynamicMobility',
  'Movement prep': 'step.movementPrep',
  'Movement activation': 'step.movementActivation',
  'Easy walk/jog': 'step.easyWalkJog',
  'Foam rolling': 'step.foamRolling',
  'Rest between rounds': 'step.restBetweenRounds',
  'Cardio': 'step.cardio',
  'Dynamic stretching': 'step.dynamicStretching',
  'Activation': 'step.activation',
  'Light cardio': 'step.lightCardio',
  'Pull-ups or Lat Pulldown': 'step.pullUps',
  'Dumbbell Bench Press': 'step.dumbbellBenchPress',
  'Bent Over Rows': 'step.bentOverRows',
  'Overhead Press': 'step.overheadPress',
  'Face Pulls': 'step.facePulls',
  'Tricep Dips': 'step.tricepDips',
  'Back Squats': 'step.backSquats',
  'Romanian Deadlifts': 'step.romanianDeadlifts',
  'Walking Lunges': 'step.walkingLunges',
  'Box Jumps': 'step.boxJumps',
  'Calf Raises': 'step.calfRaises',
  'Core - Plank': 'step.corePlank',
  'Deadlifts': 'step.deadlifts',
  'Push-ups or Bench Press': 'step.pushUpsBenchPress',
  'Goblet Squats': 'step.gobletSquats',
  'Kettlebell Swings': 'step.kettlebellSwings',
  'Power Cleans': 'step.powerCleans',
  'Medicine Ball Slams': 'step.medicineBallSlams',
  'Broad Jumps': 'step.broadJumps',
  'Plyo Push-ups': 'step.plyoPushups',
  'Core circuit': 'step.coreCircuit',
  'Easy walk or bike': 'step.easyWalkBike',
  'Hip openers': 'step.hipOpeners',
  'Thoracic spine mobility': 'step.thoracicSpine',
  'Shoulder mobility': 'step.shoulderMobility',
  'Easy jog / bike': 'step.cardio',
  'Pacing': 'step.pacing',
  'Transitions': 'step.transitions',
  'Mental game': 'step.mentalGame',
  'Nutrition': 'step.nutrition',
  'Equipment': 'step.equipment',
  'Short accelerations': 'step.shortAccelerations',
  'Mental focus': 'step.mentalFocus',
  'Run 1': 'step.run1',
  'Run 2': 'step.run2',
  'Run 3': 'step.run3',
  'Run 4': 'step.run4',
  'Run 5': 'step.run5',
  'Run 6': 'step.run6',
  'Run 7': 'step.run7',
  'Run 8 - Final Push': 'step.run8FinalPush',
  'Sandbag Lunges': 'step.sandbagLunges',
  'Walk': 'step.walk',
  'Hydrate & refuel': 'step.hydrateRefuel',
  'Light stretching': 'step.lightStretching',
  'Strides': 'step.strides',
  'Easy walk': 'step.easyWalk',
  'Very easy jog': 'step.veryEasyJog',
  'Cool-down walk': 'step.cooldownWalk',
  'Complete rest': 'step.completeRest',
  'Optional light walking': 'step.optionalLightWalking',
  'Light walking only': 'step.lightWalkingOnly',
  'Race prep': 'step.racePrep',
  'Early sleep': 'step.earlySleep',
};

// Map block names to translation keys
export const blockNameMap: Record<string, string> = {
  'Warm-up': 'block.warmup',
  'Main Set': 'block.mainSet',
  'Cool-down': 'block.cooldown',
  'Movement': 'block.movement',
  'Mobility': 'block.mobility',
  'Recovery': 'block.recovery',
  'Rest & Recovery': 'block.restRecovery',
  'Main Set - Race Simulation': 'block.raceSim',
  'Main Set - Station Circuits': 'block.stationCircuits',
  'Main Set - Race Pace Work': 'block.racePace',
  'Main Set - Circuit': 'block.circuit',
  'Main Set - Endurance Mix': 'block.enduranceMix',
  'Pre-Race Warm-up': 'block.preRaceWarmup',
  'Race': 'block.race',
  'Post-Race Cool-down': 'block.postRaceCooldown',
  'Race Strategy Tips': 'block.raceStrategy',
  'Rest Day': 'block.restDay',
  'Easy Session': 'block.easySession',
};

// Map pace to translation keys
export const paceMap: Record<string, string> = {
  'Recovery (very slow)': 'run.recovery',
  'Easy (conversational)': 'run.easy',
  'Aerobic (slightly breathless)': 'run.aerobic',
  'Tempo (comfortably hard)': 'run.tempo',
  'Threshold (race effort)': 'run.threshold',
  'Anaerobic (max effort)': 'run.anaerobic',
  'Steady pace': 'pace.steady',
  'Hard effort': 'pace.hard',
  'Race pace': 'pace.race',
  'Easy jog': 'pace.easyJog',
  'Race pace effort': 'pace.racePace',
  'Mixed paces': 'pace.mixed',
  'Max effort': 'pace.max',
  'Very easy pace': 'pace.veryEasy',
};

export const formatDuration = (duration: string, t: (key: string, params?: Record<string, string | number>) => string) => {
  const trimmed = duration.trim();

  // Translate any trailing text (e.g., "jog recovery") using the same lookup tables as descriptions
  const translateTail = (text: string) => {
    const tail = text.trim();
    if (!tail) return '';

    const key = descriptionTextMap[tail] || descriptionMap[tail] || noteMap[tail] || stepNameMap[tail];
    if (key) return t(key);

    const found = Object.keys(descriptionTextMap).find((k) => k.toLowerCase() === tail.toLowerCase())
      || Object.keys(descriptionMap).find((k) => k.toLowerCase() === tail.toLowerCase())
      || Object.keys(noteMap).find((k) => k.toLowerCase() === tail.toLowerCase())
      || Object.keys(stepNameMap).find((k) => k.toLowerCase() === tail.toLowerCase());
    if (found) {
      return (descriptionTextMap[found] && t(descriptionTextMap[found]))
        || (descriptionMap[found] && t(descriptionMap[found]))
        || (noteMap[found] && t(noteMap[found]))
        || (stepNameMap[found] && t(stepNameMap[found]))
        || tail;
    }

    const allKnown = [...Object.keys(descriptionTextMap), ...Object.keys(descriptionMap), ...Object.keys(noteMap), ...Object.keys(stepNameMap)];
    for (const known of allKnown) {
      const normKnown = known.trim().toLowerCase();
      if (!normKnown) continue;
      const escaped = known.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
      const wordRegex = new RegExp(`\\b${escaped}\\b`, 'i');
      if (wordRegex.test(tail)) {
        const translated = (descriptionTextMap[known] && t(descriptionTextMap[known]))
          || (descriptionMap[known] && t(descriptionMap[known]))
          || (noteMap[known] && t(noteMap[known]))
          || (stepNameMap[known] && t(stepNameMap[known]));
        if (translated) {
          return tail.replace(wordRegex, translated);
        }
      }
    }

    return tail;
  };

  // Pattern: "2 min jog recovery" -> translate minutes and the tail
  const minuteMatch = trimmed.match(/^(\d+(?:\.\d+)?)\s*min\b(.*)$/i);
  if (minuteMatch) {
    const minutes = t('workout.durationMinutes', { n: minuteMatch[1] });
    const tail = translateTail(minuteMatch[2]);
    return tail ? `${minutes} ${tail}` : minutes;
  }

  // Fallback: replace bare "min" and try to translate any tail text
  const translatedTail = translateTail(trimmed);
  const withMin = translatedTail.replace(/\bmin\b/gi, t('workout.min'));
  return withMin;
};
export const formatReps = (reps: string, t: (key: string) => string) => {
  const trimmed = reps.trim();
  // Handle patterns like '12 each leg' or '12 each arm' with localized ordering for languages like Chinese
  const eachLegMatch = trimmed.match(/^(\d+)\s+each leg$/i);
  if (eachLegMatch) {
    const num = eachLegMatch[1];
    const eachLeg = t('workout.eachLeg');
    const unit = t('workout.reps');
    // If the localized 'each leg' differs from the English phrase, assume non-English ordering is desired
    if (eachLeg.toLowerCase() !== 'each leg') {
      return `${eachLeg}${num}${unit}`;
    }
    return `${num} ${eachLeg}`;
  }
  const eachArmMatch = trimmed.match(/^(\d+)\s+each arm$/i);
  if (eachArmMatch) {
    const num = eachArmMatch[1];
    const eachArm = t('workout.eachArm');
    const unit = t('workout.reps');
    if (eachArm.toLowerCase() !== 'each arm') {
      return `${eachArm}${num}${unit}`;
    }
    return `${num} ${eachArm}`;
  }

  return reps.replace(/each leg/gi, t('workout.eachLeg')).replace(/each arm/gi, t('workout.eachArm'));
};

export const formatRepsWithUnit = (reps: string, t: (key: string) => string) => {
  const formatted = formatReps(reps, t);
  const unit = t('workout.reps');
  // If formatted already includes the unit, return as-is; otherwise append with a space for English and no-space for Chinese
  if (formatted.includes(unit)) return formatted;
  const sep = unit.toLowerCase() === 'reps' ? ' ' : '';
  return `${formatted}${sep}${unit}`;
};

// Map notes to translation keys
export const noteMap: Record<string, string> = {
  'Leg swings, high knees, butt kicks': 'note.legSwings',
  'Hold each stretch 30s': 'note.holdStretch30s',
  'Keep heart rate in Zone 2, should be able to hold a conversation': 'note.zone2Conversation',
  'Slightly faster than easy, controlled breathing': 'note.slightlyFaster',
  'Comfortably hard - sustainable but challenging': 'note.sustainableChallenging',
  'Each rep should feel hard but controlled': 'note.hardButControlled',
  'Start conservatively': 'note.startConservatively',
  'Optional: build to tempo if feeling good': 'note.optionalBuildTempo',
  'Continue alternating until time complete': 'note.continueAlternating',
  'Hip circles, arm circles, leg swings, torso twists': 'note.hipCircles',
  '10 air squats, 10 lunges, 10 push-ups, 10 burpees (easy)': 'note.movementPrepExercises',
  'Focus on consistent pulls': 'note.focusConsistentPulls',
  'Pace yourself, maintain rhythm': 'note.paceYourself',
  'Rest and recover, practice quick transitions': 'note.restRecover',
  'Shake out arms': 'note.shakeOutArms',
  'Race pace': 'note.racePace',
  'Race pace effort': 'note.racePaceEffort',
  'unbroken if possible': 'note.unbrokenIfPossible',
  'Complete as many rounds as possible': 'note.completeRounds',
  'Catch breath, stay focused': 'note.catchBreath',
  'Steady aerobic effort': 'note.steadyAerobic',
  "Target muscles for today's session": 'note.targetMuscles',
  'Light sets of main movements': 'note.lightSets',
  'Hold each stretch 30-60s': 'note.holdStretch60s',
  'Full range of motion': 'note.fullRangeMotion',
  'Shoulder health': 'note.shoulderHealth',
  'Heavy, controlled descent': 'note.heavyControlled',
  'Feel the hamstring stretch': 'note.feelHamstring',
  'Add weight as able': 'note.addWeight',
  'Step down, explode up': 'note.stepDownExplodeUp',
  'Maintain neutral spine': 'note.maintainSpine',
  'Hip drive': 'note.hipDrive',
  'Explosive hip extension': 'note.explosiveHipExtension',
  'Maximum height, step down': 'note.maxHeight',
  'Focus on form and drive': 'note.focusFormDrive',
  'Maintain rhythm': 'note.maintainRhythm',
  'Keep heart rate very low': 'note.keepHeartRateLow',
  '30s plank, 30s side plank each side, 20 hollow rocks': 'note.coreCircuitDetails',
  '90/90 stretch, pigeon pose': 'note.hipOpenerDetails',
  'Cat-cow, thread the needle': 'note.thoracicDetails',
  'Wall slides, band pull-aparts': 'note.shoulderDetails',
  'Target tight areas: quads, IT band, back': 'note.targetTightAreas',
  'Hold each stretch 60s, breathe deeply': 'note.holdBreatheDeeply',
  'Row, bike, or jump rope': 'note.rowBikeJumpRope',
  'Quads, hamstrings, calves, back': 'note.quadsHamsCalvesBack',
  'Focus on hips and shoulders': 'note.focusHipsShoulder',
  'Focus on consistent pulls - Pull handles down with straight arms. Drive with core and hips.': 'note.focusConsistentPulls',
  'Focus on hips and shoulders - Hold each stretch. Relax into it, no bouncing.': 'note.focusHipsShoulder',
  'Recovery week - reduce intensity and focus on technique. Listen to your body.': 'notes.recovery',
  'Focus on learning the movements and establishing good habits this week.': 'notes.week1',
  'Push hard but prioritize recovery. Nutrition and sleep are crucial for adaptation.': 'notes.default',
  'Base Building': 'focus.base',
  'Strength & Endurance': 'focus.strength',
  'Taper & Peak': 'focus.taper',
  'Race Specific': 'focus.race',
};

// Map workout titles to translation keys
export const titleMap: Record<string, string> = {
  'Easy Recovery Run': 'workout.easyRun',
  'Aerobic Base Run': 'workout.aerobicRun',
  'Tempo Run': 'workout.tempoRun',
  'Track Intervals': 'workout.intervals',
  'Long Run': 'workout.longRun',
  'Fartlek Run': 'workout.fartlek',
  'Hyrox Race Simulation': 'workout.hyroxSim',
  'Station Technique & Pacing': 'workout.hyroxStations',
  'Race Prep Workout': 'workout.hyroxRacePrep',
  'Hyrox Circuit Training': 'workout.hyroxCircuit',
  'Hyrox Endurance Mix': 'workout.hyroxEndurance',
  'Upper Body Strength': 'workout.upperStrength',
  'Lower Body Power': 'workout.lowerStrength',
  'Full Body Strength': 'workout.fullStrength',
  'Power & Explosiveness': 'workout.powerExplosive',
  'Hyrox Functional Strength': 'workout.hyroxStrength',
  'Race Day': 'workout.raceDay',
  'Pre-Race Rest': 'workout.preRaceRest',
  'Easy Taper Run': 'workout.easyTaper',
  'Custom Workout': 'workout.custom',
  'Active Recovery': 'workout.activeRecovery',
  'Rest Day': 'workout.restDay',
  'Run': 'workout.run',
  'Strength Training': 'workout.strengthTraining',
  'Hyrox Training': 'workout.hyroxTraining',
};

// Map descriptions to translation keys
export const descriptionMap: Record<string, string> = {
  'Zone 2 aerobic maintenance': 'desc.zone2',
  'Building aerobic engine': 'desc.aerobicEngine',
  'Lactate threshold training': 'desc.lactate',
  'VO2max development': 'desc.vo2max',
  'Aerobic endurance builder': 'desc.endurance',
  'Speed play with varied pace': 'desc.speedPlay',
  'Full race-style workout with transitions': 'desc.raceSim',
  'Focus on individual station execution': 'desc.stationFocus',
  'Sharpen skills and build confidence': 'desc.sharpen',
  'High-intensity circuit for race conditioning': 'desc.circuitTraining',
  'Mixed endurance with running and stations': 'desc.enduranceMix',
  'Push and pull development': 'desc.pushPull',
  'Leg strength and explosiveness': 'desc.legPower',
  'Complete body conditioning': 'desc.fullBody',
  'Athletic power development': 'desc.athleticPower',
  'Race-specific functional movements': 'desc.functionalStrength',
  'Restore and regenerate': 'desc.restore',
  'Complete rest for optimal recovery': 'desc.completeRest',
  'Running workout': 'desc.running',
  'General strength work': 'desc.generalStrength',
  'Mixed Hyrox workout': 'desc.mixedHyrox',
  'Give it your all - this is what you trained for!': 'desc.raceDay',
  'Recovery run to maintain fitness': 'desc.recoveryRunMaintain',
  'Light aerobic session': 'desc.lightAerobicSession',
  'Custom workout': 'desc.customWorkout',
  'All-out 200m sprints to finish.': 'desc.finishers200m',
  'Start conservative - you have 8 runs! Save energy for second half.': 'desc.pacingTip',
  'Practice quick transitions. Have a plan for each station.': 'desc.transitionsTip',
  'Break race into segments. Focus only on current station.': 'desc.mentalGameTip',
  'Light breakfast 2-3h before. Caffeine 30-45min before if used to it.': 'desc.nutritionTip',
  'Wear tested shoes and clothes. Bring extra socks if needed.': 'desc.equipmentTip',
  '10 air squats, 5 lunges each leg, 5 push-ups.': 'desc.movementActivationDetail',
  '3x20m build-ups to race pace, full recovery between.': 'desc.shortAccelerationsDetail',
  'Deep breathing, visualize your race plan and pacing.': 'desc.mentalFocusDetail',
  'Start controlled, find your rhythm.': 'desc.startControlled',
  'Consistent pulls, drive with hips.': 'desc.consistentPulls',
  'Steady rhythm, control your breathing.': 'desc.steadyRhythm',
  'Power through the legs, stay efficient.': 'desc.powerThroughLegs',
  'Leave it all on the course!': 'desc.leaveItAll',
  'Finish strong!': 'desc.finishStrong',
  'Keep moving, let heart rate settle.': 'desc.keepMoving',
  'Drink water/electrolytes, eat carbs + protein within 30 min.': 'desc.hydrateRefuelDetail',
  'Gentle stretches for legs, back, shoulders.': 'desc.gentleStretches',
};

// Map day names
const dayMap: Record<string, string> = {
  'Monday': 'day.monday',
  'Tuesday': 'day.tuesday',
  'Wednesday': 'day.wednesday',
  'Thursday': 'day.thursday',
  'Friday': 'day.friday',
  'Saturday': 'day.saturday',
  'Sunday': 'day.sunday',
};

// Map step descriptions to translation keys
export const descriptionTextMap: Record<string, string> = {
  'Light jog to warm up muscles and raise heart rate.': 'stepDesc.lightJogWarmup',
  'Dynamic movements to prepare legs for running.': 'stepDesc.dynamicMovements',
  'Gradually slow down to lower heart rate.': 'stepDesc.slowDownHR',
  'Hold each stretch. Relax into it, no bouncing.': 'stepDesc.holdStretch',
  'Relaxed pace. Should feel comfortable and sustainable.': 'stepDesc.relaxedPace',
  'Keep heart rate in Zone 2. Conversational pace.': 'stepDesc.zone2Conversation',
  'Steady effort. Slightly faster than easy pace.': 'stepDesc.steadyEffort',
  'Gradually increase pace to tempo effort.': 'stepDesc.gradualIncrease',
  'Controlled hard effort. Challenging but sustainable.': 'stepDesc.controlledHard',
  'Fast 400m. Hard but controlled effort.': 'stepDesc.fast400mHard',
  'Controlled breathing. Slightly faster than easy.': 'desc.controlledBreathing',
  'Comfortably hard. Sustainable but challenging.': 'desc.tempoEffort',
  'Slow down and recover while still moving.': 'stepDesc.slowRecover',
  'Fast 400m. Recover with easy jog between.': 'stepDesc.fast400m',
  'Easy jog to recover before next set.': 'stepDesc.easyJogRecover',
  'All-out 200m sprints to finish the session.': 'stepDesc.allOut200m',
  'Start slow. Save energy for later in the run.': 'stepDesc.startSlow',
  'Settle into steady aerobic pace.': 'stepDesc.settleAerobic',
  'If feeling good, pick up pace to finish strong.': 'stepDesc.pickUpPace',
  'Start conservatively. Save energy for later.': 'desc.startConservatively',
  'Optional: pick up pace to finish strong.': 'desc.finishStrong',
  'Easy warmup jog to settle into the run.': 'stepDesc.easyWarmupJog',
  'Get blood flowing, stay relaxed.': 'desc.getBloodFlowing',
  'Push hard for 1 minute.': 'stepDesc.pushHard1min',
  'Slow down and recover.': 'stepDesc.slowRecover2',
  'Slow down and recover while moving.': 'desc.easyFinishRecover',
  'Steady tempo pace, controlled effort.': 'stepDesc.steadyTempo',
  'All-out sprint effort.': 'stepDesc.allOutSprint',
  'Light activity to raise heart rate and warm muscles.': 'stepDesc.lightActivity',
  // keep single mapping below for this phrase
  'Keep heart rate very low - Very light activity. Focus on relaxed breathing.': 'note.keepHeartRateLow',
  'Move joints through full range of motion.': 'stepDesc.moveJoints',
  'Light leg swings, easy mobility.': 'desc.lightLegSwingsMobility',
  'Light versions of exercises to activate muscles.': 'stepDesc.lightVersions',
  'Gradually lower heart rate with easy movement.': 'stepDesc.lowerHR',
  'Roll slowly over muscles. Pause on tender spots.': 'stepDesc.rollSlowly',
  'Maintain steady pace, control breathing throughout.': 'stepDesc.maintainSteady',
  'Pull handles down with straight arms. Drive with core and hips.': 'stepDesc.skiErgTechnique',
  'Pull handles down with straight arms.': 'stepDesc.skiErgTechnique',
  'Pull rope to face, elbows high.': 'stepDesc.facePullShort',
  'Drive through legs, keep arms straight. Stay low, push hard.': 'stepDesc.sledPushTechnique',
  'Hand over hand, pull rope towards you. Lean back, use legs.': 'stepDesc.sledPullTechnique',
  'Drop to floor, chest down. Jump up and forward, repeat.': 'stepDesc.burpeeJump',
  'Pace yourself, maintain rhythm - Drop to floor, chest down. Jump up and forward, repeat.': 'stepDesc.burpeeJump',
  'Drop to floor, chest down. Jump up and forward.': 'stepDesc.burpeeJump',
  'Practice moving quickly between stations.': 'stepDesc.transitionPractice',
  'Light movement to recover, keep blood flowing.': 'stepDesc.lightMovement',
  'Leg swings, high knees, butt kicks - Dynamic movements to prepare legs for running.': 'stepDesc.legSwingsHighKnees',
  'Hip circles, arm circles, leg swings, torso twists - Move joints through full range of motion.': 'stepDesc.moveJoints',
  '90/90 stretch, pigeon pose - Hold stretches gently. Breathe into tight spots.': 'note.hipOpenerDetails',
  'Cat-cow, thread the needle - Move slowly through each position. Feel spine release.': 'note.thoracicDetails',
  'Wall slides, band pull-aparts - Gentle movements, focus on range of motion.': 'note.shoulderDetails',
  'Light sets of main movements - Empty bar or light weight to prime the movement.': 'stepDesc.lightSetsMainMovements',
  'Target tight areas: quads, IT band, back - Roll slowly over muscles. Pause on tender spots.': 'note.targetTightAreas',
  'Quads, hamstrings, calves, back - Roll slowly over muscles. Pause on tender spots.': 'note.quadsHamsCalvesBack',
  'Light movement to stay fresh for race day': 'desc.easyTaper',
  'Complete rest - save energy for race day': 'desc.preRaceRest',
  'Push hard but prioritize recovery. Nutrition and sleep are crucial for adaptation.': 'notes.default',
  'Leg swings, arm circles, hip rotations.': 'desc.legSwingsArmCirclesHipRotations',
  'Drive with legs first, then pull with arms. Return controlled.': 'stepDesc.rowTechnique',
  'Race pace - Drive with legs first, then pull with arms. Return controlled.': 'stepDesc.rowTechnique',
  'Drive with legs first, then pull with arms.': 'stepDesc.rowTechnique',
  'Squat deep, throw ball to target. Catch and repeat fluidly.': 'stepDesc.wallBallTechnique',
  'Squat deep, throw ball to target.': 'stepDesc.wallBallTechnique',
  'Shake out arms and legs, stay loose.': 'stepDesc.shakeOut',
  'Shake out arms - Shake out arms and legs, stay loose.': 'note.shakeOutArms',
  'Grip heavy weights at sides. Walk tall, shoulders back.': 'stepDesc.farmersCarryTechnique',
  'Grip heavy weights at sides.': 'stepDesc.farmersCarryTechnique',
  '2x24kg, unbroken if possible': 'stepDesc.farmersCarry2x24kg',
  'Hold weight, step and drop knee. Alternate legs forward.': 'stepDesc.lungeTechnique',
  'Hold weight, step and drop knee.': 'stepDesc.lungeTechnique',
  'Catch breath, stay focused for next effort.': 'stepDesc.catchBreath',
  'Easy conversational pace, focus on form.': 'stepDesc.easyConversational',
  'Keep effort very light.': 'desc.keepEffortVeryLight',
  'Relaxed accelerations at 80% effort.': 'desc.relaxedAccelerations',
  'No training today. Focus on mental preparation.': 'desc.noTrainingMentalPrep',
  'If you feel restless, a gentle walk is fine.': 'desc.gentleWalkOk',
  'Prepare race gear, review race plan, visualize success.': 'desc.prepareGearPlan',
  'Get to bed early, aim for 8+ hours of sleep.': 'desc.earlySleep',
  'No structured training. Focus on sleep, nutrition, and hydration.': 'desc.noStructuredTraining',
  'Only if you feel restless': 'desc.onlyIfRestless',
  'Hang from bar, pull chest to bar. Lower with control.': 'stepDesc.pullUpTechnique',
  'Hang from bar, pull chest to bar.': 'stepDesc.pullUp',
  'Lie flat, press weights up. Keep shoulder blades squeezed.': 'stepDesc.benchPressTechnique',
  'Hinge at hips, pull weight to hip. Keep back flat.': 'stepDesc.rowBentTechnique',
  'Press weight overhead. Lock arms at top, core tight.': 'stepDesc.overheadPressTechnique',
  'Pull rope to face, elbows high. Squeeze shoulder blades.': 'stepDesc.facePullTechnique',
  'Lower body by bending elbows. Push back up to straight arms.': 'stepDesc.dipTechnique',
  'Bar on upper back. Sit back and down, knees track toes.': 'stepDesc.squatTechnique',
  'Hinge at hips, lower bar along legs. Keep back straight.': 'stepDesc.rdlTechnique',
  'Step forward, drop back knee. Push through front heel.': 'stepDesc.walkingLungeTechnique',
  'Jump onto box with both feet. Land softly, stand tall.': 'stepDesc.boxJumpTechnique',
  'Jump onto box with both feet.': 'stepDesc.boxJumpShort',
  'Rise onto toes, pause at top. Lower slowly with control.': 'stepDesc.calfRaiseTechnique',
  'Hold straight line from head to heels. Engage core tight.': 'stepDesc.plankTechnique',
  'Grip bar, drive through heels. Keep bar close, back flat.': 'stepDesc.deadliftTechnique',
  'Lower chest to floor/bar. Push up with arms extended.': 'stepDesc.pushUpTechnique',
  'Hold weight at chest. Squat deep, keep chest up.': 'stepDesc.gobletSquatTechnique',
  'Hinge and snap hips forward. Let arms swing naturally.': 'stepDesc.kbSwingTechnique',
  'Pull bar explosively, catch at shoulders. Extend hips fast.': 'stepDesc.powerCleanTechnique',
  'Lift ball overhead, slam down hard. Use whole body.': 'stepDesc.medBallSlamTechnique',
  'Swing arms, jump forward max distance. Land soft.': 'stepDesc.broadJumpTechnique',
  'Explosive push-up, hands leave floor. Land soft, repeat.': 'stepDesc.plyoPushUpTechnique',
  'Rotate through core exercises with minimal rest.': 'stepDesc.coreCircuitTechnique',
  '30s plank, 30s side plank each side, 20 hollow rocks - Rotate through core exercises with minimal rest.': 'stepDesc.coreCircuitFull',
  'Very light activity. Focus on relaxed breathing.': 'stepDesc.veryLightActivity',
  'Full recovery walk back': 'stepDesc.fullRecoveryWalkBack',
  'Steady aerobic effort - Easy conversational pace, focus on form.': 'stepDesc.easyConversational',
  'Hold stretches gently. Breathe into tight spots.': 'stepDesc.holdGently',
  'Move slowly through each position. Feel spine release.': 'stepDesc.moveSlowly',
  'Gentle movements, focus on range of motion.': 'stepDesc.gentleMovements',
  'Empty bar or light weight to prime the movement.': 'stepDesc.emptyBar',
  'Full range of motion - Hang from bar, pull chest to bar. Lower with control.': 'stepDesc.pullUpTechnique',
  'Hold each stretch 30s - Hold each stretch. Relax into it, no bouncing.': 'stepDesc.holdStretch30s',
  'Hold each stretch 30-60s - Hold each stretch. Relax into it, no bouncing.': 'stepDesc.holdStretch3060s',
  'Hold each stretch 60s, breathe deeply - Hold each stretch. Relax into it, no bouncing.': 'note.holdBreatheDeeply',
  'Maximum height, step down - Jump onto box with both feet. Land softly, stand tall.': 'stepDesc.boxJumpTechnique',
  'Race pace - Drop to floor, chest down. Jump up and forward, repeat.': 'stepDesc.burpeeJump',
  'Race pace - Pull handles down with straight arms. Drive with core and hips.': 'stepDesc.skiErgTechnique',
  'Race pace effort - Maintain steady pace, control breathing throughout.': 'stepDesc.maintainSteady',
  'Rest and recover, practice quick transitions - Practice moving quickly between stations.': 'note.restRecover',
  'Shoulder health - Pull rope to face, elbows high. Squeeze shoulder blades.': 'stepDesc.facePullTechnique',
  'Step down, explode up - Jump onto box with both feet. Land softly, stand tall.': 'stepDesc.boxJumpTechnique',
  // Generated workout descriptions
  'Light activity to raise heart rate.': 'stepDesc.lightActivityHR',
  'Hip circles, arm circles, leg swings.': 'stepDesc.hipCirclesArmCircles',
  '10 air squats, 10 lunges, 10 push-ups.': 'stepDesc.movementPrepDetail',
  'Row, bike, or jump rope - Light activity to raise heart rate and warm muscles.': 'stepDesc.rowBikeJumpRope',
  'Gradually lower heart rate.': 'stepDesc.lowerHRGradually',
  '60s walk': 'stepDesc.walk60s',
  '90s jog recovery': 'stepDesc.jogRecovery90s',
  '2 min jog recovery': 'stepDesc.jogRecovery2min',
  'Hold each stretch 30s.': 'stepDesc.holdStretch30s',
  'Fast but controlled. Focus on form.': 'stepDesc.fastControlledForm',
  'Gradual accelerations to prepare for speed work.': 'stepDesc.gradualAccelerations',
  'Leg swings, high knees, butt kicks.': 'stepDesc.legSwingsHighKnees',
  'Maintain rhythm - Drop to floor, chest down. Jump up and forward, repeat.': 'stepDesc.maintainRhythmBurpee',
  'Target muscles for session.': 'stepDesc.targetMusclesSession',
  'Light sets of main movements.': 'stepDesc.lightSetsMainMovements',
  'Hold each stretch 30-60s.': 'stepDesc.holdStretch3060s',
  'Row, bike, or jump rope.': 'stepDesc.rowBikeJumpRope',
  'Strides': 'step.strides',
  'Easy walk': 'step.easyWalk',
  // Short generator descriptions
  'Rise onto toes, pause at top.': 'stepDesc.calfRaiseShort',
  'Hold straight line from head to heels.': 'stepDesc.plankShort',
  'Quads, hamstrings, calves, back.': 'stepDesc.foamRollingMuscles',
  'Focus on hips and shoulders.': 'stepDesc.focusHipsShouldersShort',
  'Full range of motion - Hang from bar, pull chest to bar.': 'stepDesc.pullUpFull',
  'Lie flat, press weights up.': 'stepDesc.benchPressShort',
  'Hinge at hips, pull weight to hip.': 'stepDesc.rowBentShort',
  'Press weight overhead. Lock arms at top.': 'stepDesc.overheadPressShort',
  'Shoulder health - Pull rope to face, elbows high.': 'stepDesc.facePullShort',
  'Lower body by bending elbows. Push back up.': 'stepDesc.dipShort',
  'Bar on upper back. Sit back and down.': 'stepDesc.squatShort',
  'Hinge at hips, lower bar along legs.': 'stepDesc.rdlShort',
  'Step forward, drop back knee.': 'stepDesc.lungeShort',
  'Step down, explode up - Jump onto box with both feet.': 'stepDesc.boxJumpShort',
  // Short variants reuse main mappings above to avoid duplicate keys
  'No training today.': 'stepDesc.noTrainingToday',
  // Duration/res rep literals that may appear directly
  '1 min': 'duration.1min',
  '2 min': 'duration.2min',
  '3 min': 'duration.3min',
  '5 min': 'duration.5min',
  '8 min': 'duration.8min',
  '10 min': 'duration.10min',
  '20 min': 'duration.20min',
  '22 min': 'duration.22min',
  '25 min': 'duration.25min',
  '10 each arm': 'reps.10eachArm',
  '12 each leg': 'reps.12eachLeg',
  '15 each leg': 'reps.15eachLeg',
};



function CircuitStepCard({ step, index, t }: { step: WorkoutStep; index: number; t: (key: string, params?: Record<string, string | number>) => string }) {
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
    const normalize = (s: string) => s.trim().replace(/[\u2013\u2014–—:,()]+/g, '').replace(/\s+/g, ' ').toLowerCase();
    const normValue = normalize(value);
    const substringFound = Object.keys(stepNameMap).find((k) => normalize(k) === normValue || normValue.includes(normalize(k)) || normalize(k).includes(normValue));
    if (substringFound) return t(stepNameMap[substringFound]) + setSuffix;

    return value + setSuffix;
  };

  const translateNote = (note: string) => {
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

  const translateDescription = (desc: string) => {
    // Handle AMRAP descriptions with dynamic rest values
    if (desc.startsWith('AMRAP_DESC:')) {
      const restSeconds = desc.split(':')[1];
      return t('step.amrapDescription', { rest: restSeconds });
    }
    const restMatch = desc.match(/Complete as many rounds as possible\. Rest (\d+)s between rounds as needed\./);
    if (restMatch) {
      return t('step.amrapDescription', { rest: restMatch[1] });
    }

    const directKey = descriptionTextMap[desc] || descriptionMap[desc] || noteMap[desc];
    if (directKey) return t(directKey);

    const translatePart = (part: string) => {
      const trimmed = part.trim();
      // Try description/descriptionText/note maps first
      const key = descriptionTextMap[trimmed] || descriptionMap[trimmed] || noteMap[trimmed];
      if (key) return t(key);

      // Case-insensitive fallback for description and note maps
      const foundDesc = Object.keys(descriptionTextMap).find((k) => k.toLowerCase() === trimmed.toLowerCase());
      if (foundDesc) return t(descriptionTextMap[foundDesc]);
      const foundDescMap = Object.keys(descriptionMap).find((k) => k.toLowerCase() === trimmed.toLowerCase());
      if (foundDescMap) return t(descriptionMap[foundDescMap]);
      const foundNote = Object.keys(noteMap).find((k) => k.toLowerCase() === trimmed.toLowerCase());
      if (foundNote) return t(noteMap[foundNote]);

      // Also try matching known step names (e.g., "jog recovery") which may appear as part of a description/rest string
      const foundStepName = Object.keys(stepNameMap).find((k) => k.toLowerCase() === trimmed.toLowerCase());
      if (foundStepName) return t(stepNameMap[foundStepName]);

      // Try substring matches: if the trimmed text contains a known key, replace that part with its translation
      const allKnownKeys = [...Object.keys(descriptionTextMap), ...Object.keys(descriptionMap), ...Object.keys(noteMap), ...Object.keys(stepNameMap)];
      for (const known of allKnownKeys) {
        const normKnown = known.trim().toLowerCase();
        if (!normKnown) continue;
        const escaped = known.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
        const wordRegex = new RegExp(`\\b${escaped}\\b`, 'i');
        if (wordRegex.test(trimmed)) {
          const translated = (descriptionTextMap[known] && t(descriptionTextMap[known])) || (descriptionMap[known] && t(descriptionMap[known])) || (noteMap[known] && t(noteMap[known])) || (stepNameMap[known] && t(stepNameMap[known]));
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

  const translateIntensity = (intensity: string) => {
    return t(`intensity.${intensity}`);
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
              {formatDuration(step.duration, t)}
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
              {formatRepsWithUnit(step.reps, t)}
            </span>
          )}
          {step.pace && (
            <span className="text-primary font-medium">
              @ {paceMap[step.pace] ? t(paceMap[step.pace]) : step.pace}
            </span>
          )}
        </div>
        
        {step.description && (
          <p className="text-[10px] text-muted-foreground/70 italic mt-0.5">
            {translateDescription(step.description)}
          </p>
        )}
      </div>
    </div>
  );
}

const isRestStep = (step?: WorkoutStep) => {
  if (!step?.name) return false;
  const lower = step.name.trim().toLowerCase();
  return lower === 'rest' || lower.startsWith('rest ');
};

function StepCard({ step, index, t, nextStep }: { step: WorkoutStep; index: number; t: (key: string, params?: Record<string, string | number>) => string; nextStep?: WorkoutStep }) {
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
    const normalize = (s: string) => s.trim().replace(/[\u2013\u2014–—:,()]+/g, '').replace(/\s+/g, ' ').toLowerCase();
    const normValue = normalize(value);
    const substringFound = Object.keys(stepNameMap).find((k) => normalize(k) === normValue || normValue.includes(normalize(k)) || normalize(k).includes(normValue));
    if (substringFound) return t(stepNameMap[substringFound]) + setSuffix;

    return value + setSuffix;
  };

  const translateNote = (note: string) => {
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

  const translateDescription = (desc: string) => {
    const translatePart = (part: string) => {
      const trimmed = part.trim();
      // Try description/descriptionText/note maps first
      const key = descriptionTextMap[trimmed] || descriptionMap[trimmed] || noteMap[trimmed];
      if (key) return t(key);

      // Case-insensitive fallback for description and note maps
      const foundDesc = Object.keys(descriptionTextMap).find((k) => k.toLowerCase() === trimmed.toLowerCase());
      if (foundDesc) return t(descriptionTextMap[foundDesc]);
      const foundDescMap = Object.keys(descriptionMap).find((k) => k.toLowerCase() === trimmed.toLowerCase());
      if (foundDescMap) return t(descriptionMap[foundDescMap]);
      const foundNote = Object.keys(noteMap).find((k) => k.toLowerCase() === trimmed.toLowerCase());
      if (foundNote) return t(noteMap[foundNote]);

      // Also try matching known step names (e.g., "jog recovery") which may appear as part of a description/rest string
      const foundStepName = Object.keys(stepNameMap).find((k) => k.toLowerCase() === trimmed.toLowerCase());
      if (foundStepName) return t(stepNameMap[foundStepName]);

      // Try substring matches: if the trimmed text contains a known key, replace that part with its translation
      const allKnownKeys = [...Object.keys(descriptionTextMap), ...Object.keys(descriptionMap), ...Object.keys(noteMap), ...Object.keys(stepNameMap)];
      for (const known of allKnownKeys) {
        const normKnown = known.trim().toLowerCase();
        if (!normKnown) continue;
        const escaped = known.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
        const wordRegex = new RegExp(`\\b${escaped}\\b`, 'i');
        if (wordRegex.test(trimmed)) {
          const translated = (descriptionTextMap[known] && t(descriptionTextMap[known])) || (descriptionMap[known] && t(descriptionMap[known])) || (noteMap[known] && t(noteMap[known])) || (stepNameMap[known] && t(stepNameMap[known]));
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

  const translateIntensity = (intensity: string) => {
    return t(`intensity.${intensity}`);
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
                  {formatDuration(step.duration, t)}
                </span>
              )}
              {step.distance && (
                <span className="flex items-center gap-1">
                  <Activity className="w-3 h-3" />
                  {step.distance}
                </span>
              )}
              {!step.sets && step.reps && (
                <span className="flex items-center gap-1">
                  <Dumbbell className="w-3 h-3" />
                  {appendRepUnit(formatReps(step.reps, t))}
                </span>
              )}
              {step.sets && step.reps && (
                <span className="flex items-center gap-1">
                  <Dumbbell className="w-3 h-3" />
                  {step.sets} × {appendRepUnit(formatReps(step.reps, t))}
                </span>
              )}
              {step.sets && !step.reps && step.distance && (
                <span className="flex items-center gap-1">
                  <Dumbbell className="w-3 h-3" />
                  {step.sets} × {step.distance}
                </span>
              )}
              {step.pace && (
                <span className="text-primary font-medium">
                  @ {paceMap[step.pace] ? t(paceMap[step.pace]) : step.pace}
                </span>
              )}
              {step.rest && !isRestStep(nextStep) && (
                <span className="text-muted-foreground/70">
                  {t('step.rest')}: {translateDescription(step.rest)}
                </span>
              )}
            </div>
          )}
          
          {step.description && !isCircuit && (
            <p className="text-xs text-muted-foreground/70 italic">
              {translateDescription(step.description)}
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
              t={t} 
            />
          ))}
          {step.notes && (
            <p className="text-xs text-primary/80 italic text-center pt-1">
              {translateNote(step.notes)}
            </p>
          )}
        </div>
      )}
    </motion.div>
  );
}

// Expand steps with sets/reps and rest into individual sequential steps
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

function BlockSection({ block, blockIndex, t }: { block: WorkoutBlock; blockIndex: number; t: (key: string) => string }) {
  const blockColors = {
    'Warm-up': 'border-l-yellow-500',
    'Main Set': 'border-l-primary',
    'Main Set - Race Simulation': 'border-l-primary',
    'Main Set - Station Circuits': 'border-l-primary',
    'Main Set - Race Pace Work': 'border-l-primary',
    'Cool-down': 'border-l-blue-400',
    'Movement': 'border-l-green-400',
    'Mobility': 'border-l-purple-400',
    'Recovery': 'border-l-cyan-400',
    'Rest': 'border-l-muted-foreground',
    'Rest & Recovery': 'border-l-muted-foreground',
    'Main Set - Circuit': 'border-l-primary',
    'Main Set - Endurance Mix': 'border-l-primary',
  };
  
  const borderColor = blockColors[block.name as keyof typeof blockColors] || 'border-l-primary';
  const translatedBlockName = blockNameMap[block.name] ? t(blockNameMap[block.name]) : block.name;
  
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
        <CheckCircle2 className="w-4 h-4 text-primary" />
        {translatedBlockName}
      </h3>
      
      <div className="space-y-2">
        {expandedSteps.map((step, stepIndex) => (
          <StepCard key={stepIndex} step={step} index={stepIndex} t={t} nextStep={expandedSteps[stepIndex + 1]} />
        ))}
      </div>
    </motion.div>
  );
}

export function WorkoutDetailView({ workout, onBack, showBackButton = true, onStartWorkout, isGenerated, onDelete }: WorkoutDetailViewProps) {
  const { t } = useLanguage();
  const config = typeConfig[workout.type];
  const Icon = config.icon;
  // Share state
  const [shareOpen, setShareOpen] = useState(false);
  const [shareImage, setShareImage] = useState<string | null>(null);
  const [backgroundImage, setBackgroundImage] = useState<string | null>(null);
  const [backgroundFileName, setBackgroundFileName] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight'>('topLeft');
  const [textColor, setTextColor] = useState<'white' | 'black'>('white');
  const [fontSize, setFontSize] = useState<'small' | 'medium' | 'large'>('medium');
  const [editableTitle, setEditableTitle] = useState('');
  const [editableDate, setEditableDate] = useState('');
  const [showEditDialog, setShowEditDialog] = useState(false);
  
  const intensityLabels: Record<string, string> = {
    low: t('intensity.low'),
    moderate: t('intensity.moderate'),
    high: t('intensity.high'),
    max: t('intensity.max'),
  };

  const translateTitle = (title: string) => {
    const value = title.trim();
    const key = titleMap[value];
    if (key) return t(key);
    // case-insensitive fallback
    const found = Object.keys(titleMap).find((k) => k.toLowerCase() === value.toLowerCase());
    if (found) return t(titleMap[found]);
    return value;
  };

  const translateDescription = (desc: string) => {
    const value = desc.trim();
    // Try common description maps first
    const key = descriptionTextMap[value] || descriptionMap[value] || noteMap[value];
    if (key) return t(key);
    // case-insensitive fallback for descriptions and notes
    const found = Object.keys(descriptionTextMap).find((k) => k.toLowerCase() === value.toLowerCase())
      || Object.keys(descriptionMap).find((k) => k.toLowerCase() === value.toLowerCase())
      || Object.keys(noteMap).find((k) => k.toLowerCase() === value.toLowerCase());
    if (found) {
      return (descriptionTextMap[found] && t(descriptionTextMap[found])) || (descriptionMap[found] && t(descriptionMap[found])) || (noteMap[found] && t(noteMap[found])) || value;
    }

    // Fallback: if the description contains a known step name (like 'jog recovery'), translate that part
    const stepFound = Object.keys(stepNameMap).find((k) => value.toLowerCase().includes(k.toLowerCase()));
    if (stepFound) {
      return value.replace(new RegExp(stepFound.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&'), 'i'), t(stepNameMap[stepFound]));
    }

    return value;
  };

  const translateDay = (day: string) => {
    const key = dayMap[day];
    return key ? t(key) : day;
  };

  // Memoized share data
  const shareData = useMemo(() => ({
    dateLabel: formatWorkoutDate(workout, translateDay),
    title: translateTitle(workout.title),
    steps: extractMainWorkoutSteps(workout, t),
  }), [workout, t]);

  // Initialize editable text when share data changes
  useEffect(() => {
    if (shareData.title && !editableTitle) {
      setEditableTitle(shareData.title);
    }
    if (shareData.dateLabel && !editableDate) {
      setEditableDate(shareData.dateLabel);
    }
  }, [shareData]);

  // Handle background image upload
  const handleBackgroundChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      setBackgroundFileName('');
      setBackgroundImage(null);
      return;
    }
    
    setBackgroundFileName(file.name);
    
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setBackgroundImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Handle modal open/close with state reset
  const handleShareModalChange = (open: boolean) => {
    setShareOpen(open);
    if (!open) {
      // Reset all state when closing
      setShareImage(null);
      setBackgroundImage(null);
      setBackgroundFileName('');
      setIsGenerating(false);
      setSelectedTemplate('topLeft');
      setTextColor('white');
      setFontSize('medium');
      setEditableTitle('');
      setEditableDate('');
      setShowEditDialog(false);
    }
  };

  // Auto-generate image when modal opens or settings change
  useEffect(() => {
    if (shareOpen && shareData.steps.length > 0 && editableTitle && editableDate) {
      handleGenerateImage();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shareOpen, backgroundImage, selectedTemplate, textColor, fontSize, editableTitle, editableDate]);

  // Generate share image
  const handleGenerateImage = async () => {
    if (!shareData.steps.length || !editableTitle || !editableDate) return;
    
    setIsGenerating(true);
    try {
      const imageDataUrl = await generateWorkoutShareImage({
        width: 1080,
        height: 1440,
        workoutTitle: editableTitle,
        dateLabel: editableDate,
        steps: shareData.steps,
        backgroundImage,
        logoUrl: '/hyroxpert_logo.jpeg',
        template: selectedTemplate,
        textColor: textColor,
        fontSize: fontSize,
      });
      
      setShareImage(imageDataUrl);
    } catch (error) {
      console.error('Failed to generate share image:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  // Save share image to device
  const handleSaveImage = () => {
    if (!shareImage) return;
    saveImageToDevice(shareImage, `hyrox-workout-${Date.now()}.jpg`);
  };
  
  // Fallback to exercises if no blocks (legacy workouts)
  const hasBlocks = workout.blocks && workout.blocks.length > 0;
  
  return (
    <Dialog open={shareOpen} onOpenChange={handleShareModalChange}>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={onBack}
            className="shrink-0 h-9 w-9"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          
          <div className="flex-1 min-w-0">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">
              {translateDay(workout.day)}
            </p>
            <h1 className="font-heading text-xl text-foreground truncate">
              {translateTitle(workout.title)}
            </h1>
          </div>
          
          <div className="flex items-center gap-2">
            <DialogTrigger asChild>
              <Button 
                variant="outline" 
                size="icon" 
                className="h-9 w-9" 
                disabled={workout.type === 'rest'}
              >
                <Share2 className="w-4 h-4" />
              </Button>
            </DialogTrigger>
            <div className={cn('p-2.5 rounded-xl flex-shrink-0', config.bg)}>
              <Icon className={cn('w-6 h-6', config.color)} />
            </div>
          </div>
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
        
        {workout.paceGuidance && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 rounded-lg border border-primary/30">
            <Activity className="w-3.5 h-3.5 text-primary" />
            <span className="text-xs font-medium text-primary">{paceMap[workout.paceGuidance] ? t(paceMap[workout.paceGuidance]) : workout.paceGuidance}</span>
          </div>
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
            <BlockSection key={blockIndex} block={block} blockIndex={blockIndex} t={t} />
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

      <DialogContent className="sm:max-w-lg p-0 gap-0 overflow-hidden max-h-[100dvh] h-[100dvh] sm:h-auto sm:max-h-[90vh] flex flex-col">
        {/* Header */}
        <DialogHeader className="px-6 pt-6 pb-4">
          <DialogTitle className="text-lg">{t('workout.shareTitle')}</DialogTitle>
        </DialogHeader>

        {/* Main Image Display - Garmin Style */}
        <div className="relative bg-black flex-1 overflow-y-auto flex items-center justify-center">
          {isGenerating ? (
            <div className="w-full flex items-center justify-center">
              <div className="text-center space-y-3">
                <Loader2 className="w-8 h-8 mx-auto animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">{t('workout.shareGenerating')}</p>
              </div>
            </div>
          ) : shareImage ? (
            <>
              <div className="relative w-full h-full flex items-center justify-center">
                <img 
                  src={shareImage} 
                  alt={t('workout.sharePreviewAlt')} 
                  className="w-full h-full object-contain cursor-pointer" 
                  onClick={() => setShowEditDialog(true)}
                />
                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 px-3 py-1 bg-black/60 backdrop-blur-sm rounded-full text-xs text-white/80">
                  Tap to edit text
                </div>
              </div>
              {showEditDialog && (
                <div className="absolute inset-0 bg-black/80 flex items-center justify-center p-6" onClick={() => setShowEditDialog(false)}>
                  <div className="bg-background rounded-lg p-6 space-y-4 w-full max-w-sm max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                    <h3 className="font-semibold text-lg">Edit Text</h3>
                    <div className="space-y-3">
                      <div>
                        <Label className="text-xs text-muted-foreground">Title</Label>
                        <Input
                          value={editableTitle}
                          onChange={(e) => setEditableTitle(e.target.value)}
                          className="mt-1"
                          placeholder="Workout title"
                        />
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground">Date</Label>
                        <Input
                          value={editableDate}
                          onChange={(e) => setEditableDate(e.target.value)}
                          className="mt-1"
                          placeholder="Date"
                        />
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground mb-2 block">Font Size</Label>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setFontSize('small')}
                            className={cn(
                              'flex-1 py-2 rounded-lg border-2 transition-all text-sm font-medium',
                              fontSize === 'small' ? 'border-primary bg-primary/10' : 'border-border hover:border-border/80'
                            )}
                          >
                            Small
                          </button>
                          <button
                            onClick={() => setFontSize('medium')}
                            className={cn(
                              'flex-1 py-2 rounded-lg border-2 transition-all text-sm font-medium',
                              fontSize === 'medium' ? 'border-primary bg-primary/10' : 'border-border hover:border-border/80'
                            )}
                          >
                            Medium
                          </button>
                          <button
                            onClick={() => setFontSize('large')}
                            className={cn(
                              'flex-1 py-2 rounded-lg border-2 transition-all text-sm font-medium',
                              fontSize === 'large' ? 'border-primary bg-primary/10' : 'border-border hover:border-border/80'
                            )}
                          >
                            Large
                          </button>
                        </div>
                      </div>
                    </div>
                    <Button className="w-full" onClick={() => setShowEditDialog(false)}>
                      Done
                    </Button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="w-full flex items-center justify-center">
              <div className="text-center space-y-3">
                <Share2 className="w-8 h-8 mx-auto text-muted-foreground/50" />
                <p className="text-sm text-muted-foreground">{t('workout.shareNoSteps')}</p>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Actions - Compact Layout */}
        <div className="px-4 sm:px-6 py-3 sm:py-4 space-y-2 sm:space-y-3 bg-background flex-shrink-0">
          {/* Row: Left Column (Color + Upload) + Right (Templates) */}
          <div className="flex gap-2 w-full">
            {/* Left Column: Color Toggle + Upload Image */}
            <div className="flex flex-col gap-2 flex-shrink-0" style={{ width: '70px' }}>
              {/* Color Toggle Button - Cycles through white/black */}
              <button
                onClick={() => setTextColor(prev => prev === 'white' ? 'black' : 'white')}
                className={cn(
                  'flex-1 rounded-lg border-2 transition-all flex items-center justify-center gap-1.5 py-2',
                  'border-primary bg-primary/10'
                )}
              >
                <div className={cn(
                  'w-3 h-3 rounded-full border',
                  textColor === 'white' ? 'bg-white border-gray-300' : 'bg-black border-gray-300'
                )} />
                <span className="text-[10px] sm:text-xs font-medium">{textColor === 'white' ? 'White' : 'Black'}</span>
              </button>

              {/* Upload Background Button */}
              <Input
                id="share-bg-upload"
                type="file"
                accept="image/*"
                onChange={handleBackgroundChange}
                className="hidden"
              />
              <Label
                htmlFor="share-bg-upload"
                className="flex-1 flex flex-col items-center justify-center gap-1 px-2 py-2 border-2 border-border rounded-lg cursor-pointer hover:bg-secondary/50 transition-colors"
              >
                <ImageUp className="w-4 h-4" />
                <span className="text-[10px] text-center leading-tight">
                  {backgroundFileName ? 'Change' : 'Upload'}
                </span>
              </Label>
            </div>

            {/* Right: Template Selection - Full-width grid */}
            <div className="flex-1 grid grid-cols-4 gap-1.5 sm:gap-2 min-w-0">
              <button
                onClick={() => setSelectedTemplate('topLeft')}
                className={cn(
                  'relative w-full aspect-[3/4] rounded-lg border-2 transition-all overflow-hidden',
                  selectedTemplate === 'topLeft' ? 'border-primary ring-2 ring-primary/20' : 'border-border/50 hover:border-border'
                )}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-gray-900 to-gray-800 flex flex-col items-start justify-start p-1.5">
                  <div className="text-left w-full">
                    <div className="text-[5px] font-bold text-white leading-tight">Title</div>
                    <div className="text-[3px] text-white/60 mt-0.5">Date</div>
                    <div className="mt-1 space-y-0.5">
                      <div className="h-0.5 w-8 bg-white/30 rounded" />
                      <div className="h-0.5 w-6 bg-white/30 rounded" />
                    </div>
                  </div>
                </div>
              </button>
              <button
                onClick={() => setSelectedTemplate('topRight')}
                className={cn(
                  'relative w-full aspect-[3/4] rounded-lg border-2 transition-all overflow-hidden',
                  selectedTemplate === 'topRight' ? 'border-primary ring-2 ring-primary/20' : 'border-border/50 hover:border-border'
                )}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-gray-900 to-gray-800 flex flex-col items-end justify-start p-1.5">
                  <div className="text-right w-full">
                    <div className="text-[5px] font-bold text-white leading-tight">Title</div>
                    <div className="text-[3px] text-white/60 mt-0.5">Date</div>
                    <div className="mt-1 space-y-0.5 flex flex-col items-end">
                      <div className="h-0.5 w-8 bg-white/30 rounded" />
                      <div className="h-0.5 w-6 bg-white/30 rounded" />
                    </div>
                  </div>
                </div>
              </button>
              <button
                onClick={() => setSelectedTemplate('bottomLeft')}
                className={cn(
                  'relative w-full aspect-[3/4] rounded-lg border-2 transition-all overflow-hidden',
                  selectedTemplate === 'bottomLeft' ? 'border-primary ring-2 ring-primary/20' : 'border-border/50 hover:border-border'
                )}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-gray-900 to-gray-800 flex flex-col items-start justify-end p-1.5">
                  <div className="text-left w-full">
                    <div className="text-[5px] font-bold text-white leading-tight">Title</div>
                    <div className="text-[3px] text-white/60 mt-0.5">Date</div>
                    <div className="mt-1 space-y-0.5">
                      <div className="h-0.5 w-8 bg-white/30 rounded" />
                      <div className="h-0.5 w-6 bg-white/30 rounded" />
                    </div>
                  </div>
                </div>
              </button>
              <button
                onClick={() => setSelectedTemplate('bottomRight')}
                className={cn(
                  'relative w-full aspect-[3/4] rounded-lg border-2 transition-all overflow-hidden',
                  selectedTemplate === 'bottomRight' ? 'border-primary ring-2 ring-primary/20' : 'border-border/50 hover:border-border'
                )}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-gray-900 to-gray-800 flex flex-col items-end justify-end p-1.5">
                  <div className="text-right w-full">
                    <div className="text-[5px] font-bold text-white leading-tight">Title</div>
                    <div className="text-[3px] text-white/60 mt-0.5">Date</div>
                    <div className="mt-1 space-y-0.5 flex flex-col items-end">
                      <div className="h-0.5 w-8 bg-white/30 rounded" />
                      <div className="h-0.5 w-6 bg-white/30 rounded" />
                    </div>
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Save Button - Prominent */}
          <Button
            className="w-full"
            size="lg"
            onClick={handleSaveImage}
            disabled={!shareImage || isGenerating}
          >
            <Download className="w-4 h-4 mr-2" />
            {t('workout.shareSave')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}