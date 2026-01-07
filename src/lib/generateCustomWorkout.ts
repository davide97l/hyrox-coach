import { UserProfile, Workout, WorkoutBlock, WorkoutStep, HyroxCategory } from '@/types/training';
import { GeneratedWorkoutType, WorkoutIntensity, GeneratedWorkout, GeneratedWorkoutParams } from '@/types/generatedWorkout';
import { TrainingPaces, calculateTrainingPaces, getGymWeights, getHyroxWeights } from './workoutCommon';

/**
 * WORKOUT GENERATOR DOCUMENTATION
 * 
 * Overview:
 * This module generates personalized workouts based on user fitness data and selected intensity.
 * It removes explicit duration parameters and instead calculates workout duration from composition.
 * 
 * Key Principles:
 * 1. Intensity-Driven Scaling: Higher intensity = longer duration, more volume, shorter rest
 * 2. PB-Based Adaptation: Uses Hyrox PB, station PBs, and running PBs to adjust paces and weights
 * 3. Smart Duration: Calculates total time by summing warmup + main set + cooldown + rest periods
 * 4. Fitness-Aware: Beginner (<75min PB), Intermediate (60-75min), Advanced (<60min) scaling
 * 
 * Workout Types:
 * - easy-run: Recovery runs, scales 20-90min based on intensity
 * - long-run: Endurance builders, 60-150min with progressive pacing
 * - tempo: Lactate threshold work, 30-80min tempo blocks
 * - intervals: VO2max development, 4-10 reps based on intensity
 * - hyrox-functional: Race-specific movements, 3-5 sets per exercise
 * - hyrox-circuit: AMRAP circuits, 25-60min based on intensity
 * - upper-strength: Push/pull work, 3-5 sets per exercise
 * - lower-strength: Leg power/strength, 3-5 sets per exercise
 * 
 * Intensity Levels (max → easy):
 * - max: Longest duration, most reps/sets, shortest rest, highest pace demand
 * - high: Long duration, high volume, moderate rest
 * - moderate: Medium duration, moderate volume, standard rest
 * - easy: Shorter duration, lower volume, longer rest
 * 
 * PB Integration:
 * - Running PBs: Calculate training paces (easy, aerobic, tempo, anaerobic zones)
 * - Hyrox PB: Determines fitness level for weight/volume scaling
 * - Station PBs: Future enhancement for station-specific difficulty adjustment
 * 
 * Duration Calculation:
 * - Each step has duration (explicit) or calculated (sets × reps/distance + rest)
 * - Total = warmup + main set + cooldown
 * - Displayed to user as estimated total time
 */

function getRandomElement<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffleArray<T>(arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Calculate total workout duration from blocks
 * Sums all explicit durations and estimates time for sets/reps/distance
 */
function calculateWorkoutDuration(blocks: WorkoutBlock[]): number {
  let totalMinutes = 0;

  blocks.forEach(block => {
    block.steps.forEach(step => {
      // Explicit duration
      if (step.duration) {
        const match = step.duration.match(/(\d+)\s*(min|sec)/i);
        if (match) {
          const value = parseInt(match[1]);
          const unit = match[2].toLowerCase();
          totalMinutes += unit === 'min' ? value : value / 60;
        }
      }

      // Sets × reps (estimate ~3s per rep + rest)
      if (step.sets && step.reps) {
        const repsPerSet = parseInt(step.reps) || 10;
        const restMatch = step.rest?.match(/(\d+)\s*(min|s|sec)/i);
        const restSeconds = restMatch ? 
          (restMatch[2].toLowerCase().includes('min') ? parseInt(restMatch[1]) * 60 : parseInt(restMatch[1])) : 60;
        const workTime = step.sets * repsPerSet * 3; // ~3s per rep
        const totalRest = step.sets * restSeconds;
        totalMinutes += (workTime + totalRest) / 60;
      }

      // Distance work (estimate based on type)
      if (step.distance && !step.sets) {
        const distanceMatch = step.distance.match(/(\d+)\s*m/i);
        if (distanceMatch) {
          const meters = parseInt(distanceMatch[1]);
          
          // If pace is provided, use it for accurate time calculation
          if (step.pace) {
            const paceMatch = step.pace.match(/(\d+):(\d{2})/); // Match "4:30/km" format
            if (paceMatch) {
              const paceMinutes = parseInt(paceMatch[1]);
              const paceSeconds = parseInt(paceMatch[2]);
              const pacePerKm = paceMinutes + (paceSeconds / 60);
              totalMinutes += (meters / 1000) * pacePerKm;
              return; // Skip generic estimation
            }
          }
          
          // Estimate based on effort level (fallback if no pace)
          if (step.name.toLowerCase().includes('run') || step.name.toLowerCase().includes('jog')) {
            // Intervals/fast work: ~3:30/km, easy/recovery: ~6min/km
            if (step.intensity === 'max' || step.intensity === 'hard' || 
                step.name.toLowerCase().includes('repeat') || 
                step.name.toLowerCase().includes('sprint') ||
                step.name.toLowerCase().includes('interval')) {
              totalMinutes += (meters / 1000) * 3.5; // Fast interval pace
            } else {
              totalMinutes += (meters / 1000) * 6; // Easy/recovery pace
            }
          } else if (step.name.toLowerCase().includes('row') || step.name.toLowerCase().includes('ski')) {
            totalMinutes += (meters / 500) * 2;
          } else {
            totalMinutes += (meters / 100) * 1.5; // carries, sleds
          }
        }
      }

      // Circuit steps (AMRAP)
      if (step.circuitSteps && step.name.includes('AMRAP')) {
        const amrapMatch = step.name.match(/(\d+)\s*min/i);
        if (amrapMatch) {
          totalMinutes += parseInt(amrapMatch[1]);
        }
      }
    });
  });

  return Math.round(totalMinutes);
}

function generateEasyRun(intensity: WorkoutIntensity, paces: TrainingPaces | null): { blocks: WorkoutBlock[]; description: string; paceGuidance: string } {
  // Scale duration based on intensity: easy recovery = shorter, max effort = longer volume
  const mainTime = intensity === 'max' ? 90 : intensity === 'high' ? 65 : intensity === 'moderate' ? 40 : 20;
  const warmupTime = 8;
  const cooldownTime = 5;
  
  const variations = [
    { desc: 'Zone 2 aerobic maintenance', pace: paces?.easy || 'Easy (conversational)' },
    { desc: 'Recovery run to maintain fitness', pace: paces?.recovery || 'Recovery (very slow)' },
    { desc: 'Light aerobic session', pace: paces?.easy || 'Easy (conversational)' },
  ];
  const variation = getRandomElement(variations);

  return {
    description: variation.desc,
    paceGuidance: variation.pace,
    blocks: [
      { name: 'Warm-up', steps: [
        { name: 'Easy jog', duration: `${warmupTime} min`, intensity: 'recovery', pace: paces?.easy, description: 'Light jog to warm up muscles and raise heart rate.' },
      ]},
      { name: 'Main Set', steps: [
        { name: 'Steady easy run', duration: `${mainTime} min`, pace: variation.pace, intensity: 'easy', description: 'Keep heart rate in Zone 2. Conversational pace.' },
      ]},
      { name: 'Cool-down', steps: [
        { name: 'Easy jog', duration: `${cooldownTime} min`, intensity: 'recovery', pace: paces?.easy, description: 'Gradually slow down to lower heart rate.' },
        { name: 'Static stretching', duration: '5 min', intensity: 'recovery', description: 'Hold each stretch 30s - Hold each stretch. Relax into it, no bouncing.' },
      ]},
    ],
  };
}

function generateLongRun(intensity: WorkoutIntensity, paces: TrainingPaces | null): { blocks: WorkoutBlock[]; description: string; paceGuidance: string } {
  // Long runs scale 60-150min based on intensity
  const mainTime = intensity === 'max' ? 150 : intensity === 'high' ? 120 : intensity === 'moderate' ? 90 : 60;
  const warmupTime = 10;
  const cooldownTime = 10;
  const progressionTime = Math.round(mainTime * 0.2);
  const cruiseTime = Math.round(mainTime * 0.5);
  const startTime = mainTime - cruiseTime - progressionTime;

  return {
    description: 'Aerobic endurance builder',
    paceGuidance: paces?.aerobic || 'Aerobic (slightly breathless)',
    blocks: [
      { name: 'Warm-up', steps: [
        { name: 'Easy jog', duration: `${warmupTime} min`, intensity: 'recovery', pace: paces?.recovery || 'Recovery (very slow)', description: 'Light jog to warm up muscles and raise heart rate.' },
        { name: 'Dynamic stretches', duration: '3 min', intensity: 'recovery', description: 'Leg swings, high knees, butt kicks - Dynamic movements to prepare legs for running.' },
      ]},
      { name: 'Main Set', steps: [
        { name: 'Easy start', duration: `${startTime} min`, intensity: 'easy', pace: paces?.easy || 'Easy (conversational)', description: 'Start conservatively. Save energy for later.' },
        { name: 'Aerobic cruise', duration: `${cruiseTime} min`, intensity: 'moderate', pace: paces?.aerobic || 'Aerobic (slightly breathless)', description: 'Settle into steady aerobic pace.' },
        { name: 'Progressive finish', duration: `${progressionTime} min`, intensity: 'hard', pace: paces?.tempo || 'Tempo (comfortably hard)', description: 'Optional: pick up pace to finish strong.' },
      ]},
      { name: 'Cool-down', steps: [
        { name: 'Easy jog', duration: `${cooldownTime} min`, intensity: 'recovery', pace: paces?.recovery || 'Recovery (very slow)', description: 'Gradually slow down to lower heart rate.' },
        { name: 'Static stretching', duration: '5 min', intensity: 'recovery', description: 'Hold each stretch 30s - Hold each stretch. Relax into it, no bouncing.' },
      ]},
    ],
  };
}

function generateTempoRun(intensity: WorkoutIntensity, paces: TrainingPaces | null): { blocks: WorkoutBlock[]; description: string; paceGuidance: string } {
  // Tempo runs: 30-80min tempo blocks based on intensity
  const tempoTime = intensity === 'max' ? 80 : intensity === 'high' ? 60 : intensity === 'moderate' ? 45 : 30;
  const warmupTime = 10;
  const cooldownTime = 10;
  const easyTime = 5;

  return {
    description: 'Lactate threshold training',
    paceGuidance: paces?.tempo || 'Tempo (comfortably hard)',
    blocks: [
      { name: 'Warm-up', steps: [
        { name: 'Easy jog', duration: `${warmupTime} min`, intensity: 'recovery', pace: paces?.recovery || 'Recovery (very slow)', description: 'Light jog to warm up muscles and raise heart rate.' },
        { name: 'Dynamic stretches', duration: '3 min', intensity: 'recovery', description: 'Leg swings, high knees, butt kicks.' },
      ]},
      { name: 'Main Set', steps: [
        { name: 'Build to tempo', duration: `${easyTime} min`, intensity: 'moderate', pace: paces?.aerobic || 'Aerobic (slightly breathless)', description: 'Gradually increase pace to tempo effort.' },
        { name: 'Tempo effort', duration: `${tempoTime} min`, intensity: 'hard', pace: paces?.tempo || 'Tempo (comfortably hard)', description: 'Comfortably hard. Sustainable but challenging.' },
        { name: 'Easy finish', duration: `${easyTime} min`, intensity: 'easy', pace: paces?.easy || 'Easy (conversational)', description: 'Slow down and recover while moving.' },
      ]},
      { name: 'Cool-down', steps: [
        { name: 'Easy jog', duration: `${cooldownTime} min`, intensity: 'recovery', pace: paces?.recovery || 'Recovery (very slow)', description: 'Gradually slow down to lower heart rate.' },
        { name: 'Static stretching', duration: '5 min', intensity: 'recovery', description: 'Hold each stretch 30s.' },
      ]},
    ],
  };
}

function generateIntervals(intensity: WorkoutIntensity, paces: TrainingPaces | null): { blocks: WorkoutBlock[]; description: string; paceGuidance: string } {
  // Interval volume and rest scale with intensity
  const variations = [
    { name: '400m repeats', distance: '400m', reps: intensity === 'max' ? 10 : intensity === 'high' ? 8 : intensity === 'moderate' ? 6 : 4, rest: intensity === 'max' ? '60s jog recovery' : '90s jog recovery' },
    { name: '800m repeats', distance: '800m', reps: intensity === 'max' ? 6 : intensity === 'high' ? 5 : intensity === 'moderate' ? 4 : 3, rest: intensity === 'max' ? '90s jog recovery' : '2 min jog recovery' },
    { name: '200m sprints', distance: '200m', reps: intensity === 'max' ? 12 : intensity === 'high' ? 10 : intensity === 'moderate' ? 8 : 6, rest: intensity === 'max' ? '45s walk' : '60s walk' },
  ];
  const variation = getRandomElement(variations);

  // Build individual interval steps instead of grouped sets
  const intervalSteps: WorkoutStep[] = [];
  for (let i = 0; i < variation.reps; i++) {
    intervalSteps.push({
      name: `${variation.name} ${i + 1}/${variation.reps}`,
      distance: variation.distance,
      intensity: 'max' as const,
      pace: paces?.anaerobic || 'Anaerobic (max effort)',
      description: 'Fast but controlled. Focus on form.',
    });
    if (i < variation.reps - 1) {
      intervalSteps.push({
        name: 'Recovery',
        duration: variation.rest.includes('min') ? variation.rest : variation.rest.replace('s', ' sec'),
        intensity: 'recovery' as const,
        pace: paces?.recovery || 'Recovery (very slow)',
        description: 'Easy jog to recover before next set.',
      });
    }
  }

  return {
    description: 'VO2max development',
    paceGuidance: paces?.anaerobic || 'Anaerobic (max effort)',
    blocks: [
      { name: 'Warm-up', steps: [
        { name: 'Easy jog', duration: '10 min', intensity: 'recovery', pace: paces?.recovery || 'Recovery (very slow)', description: 'Light jog to warm up muscles and raise heart rate.' },
        { name: 'Dynamic stretches', duration: '5 min', intensity: 'recovery', description: 'Leg swings, high knees, butt kicks.' },
        { name: 'Strides', sets: 4, distance: '80m', intensity: 'moderate', pace: paces?.tempo || 'Tempo (comfortably hard)', description: 'Gradual accelerations to prepare for speed work.' },
      ]},
      { name: 'Main Set', steps: intervalSteps },
      { name: 'Cool-down', steps: [
        { name: 'Easy jog', duration: '10 min', intensity: 'recovery', pace: paces?.recovery || 'Recovery (very slow)', description: 'Gradually slow down to lower heart rate.' },
        { name: 'Static stretching', duration: '5 min', intensity: 'recovery', description: 'Hold each stretch 30s.' },
      ]},
    ],
  };
}

function generateHyroxFunctional(intensity: WorkoutIntensity, gender: 'male' | 'female', category: HyroxCategory): { blocks: WorkoutBlock[]; description: string } {
  const weights = getHyroxWeights(gender, category);
  // More sets at higher intensity, shorter rest
  const sets = intensity === 'max' ? 5 : intensity === 'high' ? 4 : 3;
  const rest = intensity === 'max' ? '60s' : intensity === 'high' ? '75s' : '90s';
  const sledRest = intensity === 'max' ? '75s' : intensity === 'high' ? '90s' : '90s';
  
  const baseExercises = shuffleArray([
    { name: 'Farmers Carry', distance: '150m', rest, description: `${weights.farmersCarry} - Grip heavy weights at sides. Walk tall, shoulders back.` },
    { name: 'Wall Balls', reps: '30', rest, description: `${weights.wallBall} - Squat deep, throw ball to target. Catch and repeat fluidly.` },
    { name: 'Weighted Lunges', distance: '50m', rest, description: `${weights.lunges} - Hold weight, step and drop knee. Alternate legs forward.` },
    { name: 'Sled Push', distance: '40m', rest: sledRest, description: `${weights.sledPush} - Drive through legs, keep arms straight. Stay low, push hard.` },
    { name: 'Burpee Broad Jumps', reps: '20', rest, description: 'Maintain rhythm - Drop to floor, chest down. Jump up and forward, repeat.' },
  ]).slice(0, 4);

  // Expand exercises into individual sets
  const expandedSteps: WorkoutStep[] = [];
  baseExercises.forEach((exercise, exIdx) => {
    const exerciseSets = exercise.name === 'Sled Push' || exercise.name === 'Burpee Broad Jumps' ? Math.max(2, sets - 1) : sets;

    // Push one step describing the exercise and its sets; the player will expand sets into individual steps
    expandedSteps.push({
      name: exercise.name,
      sets: exerciseSets,
      reps: exercise.reps,
      distance: exercise.distance,
      intensity: 'hard' as const,
      rest: exercise.rest,
      description: exercise.description,
    });

    // Add an explicit rest step between exercises (but not after the final exercise)
    if (exIdx < baseExercises.length - 1 && exercise.rest) {
      expandedSteps.push({
        name: 'Rest',
        duration: exercise.rest,
        intensity: 'recovery' as const,
        description: 'Catch breath, stay focused for next effort.',
      });
    }
  });

  return {
    description: 'Race-specific functional movements',
    blocks: [
      { name: 'Warm-up', steps: [
        { name: 'Easy jog / bike', duration: '5 min', intensity: 'recovery', description: 'Light activity to raise heart rate.' },
        { name: 'Dynamic mobility', duration: '5 min', intensity: 'recovery', description: 'Hip circles, arm circles, leg swings.' },
        { name: 'Movement prep', duration: '5 min', intensity: 'easy', description: '10 air squats, 10 lunges, 10 push-ups.' },
      ]},
      { name: 'Main Set', steps: expandedSteps },
      { name: 'Cool-down', steps: [
        { name: 'Easy walk', duration: '5 min', intensity: 'recovery', description: 'Gradually lower heart rate.' },
        { name: 'Foam rolling', duration: '5 min', intensity: 'recovery', description: 'Quads, hamstrings, calves, back.' },
        { name: 'Static stretching', duration: '5 min', intensity: 'recovery', description: 'Focus on hips and shoulders.' },
      ]},
    ],
  };
}

function generateHyroxCircuit(intensity: WorkoutIntensity, gender: 'male' | 'female', category: HyroxCategory): { blocks: WorkoutBlock[]; description: string } {
  const weights = getHyroxWeights(gender, category);
  // AMRAP duration and rest scale with intensity
  const amrapDuration = (() => {
    if (intensity === 'max') return 60;
    if (intensity === 'high') return 45;
    if (intensity === 'moderate') return 35;
    return 25;
  })();
  const restBetweenRounds = intensity === 'max' ? 15 : intensity === 'high' ? 20 : intensity === 'moderate' ? 30 : 45;

  return {
    description: 'High-intensity circuit for race conditioning',
    blocks: [
      { name: 'Warm-up', steps: [
        { name: 'Easy jog / bike', duration: '5 min', intensity: 'recovery', description: 'Light activity to raise heart rate.' },
        { name: 'Dynamic mobility', duration: '5 min', intensity: 'recovery', description: 'Hip circles, arm circles, leg swings.' },
        { name: 'Movement prep', duration: '5 min', intensity: 'easy', description: '10 air squats, 10 lunges, 10 push-ups.' },
      ]},
      { name: 'Main Set - Circuit', steps: [
        { 
          name: `AMRAP ${amrapDuration} min`, 
          description: `AMRAP_DESC:${restBetweenRounds}`, 
          intensity: 'hard',
          circuitSteps: shuffleArray([
            { name: 'Ski Erg', distance: '250m', intensity: 'hard' as const, description: 'Pull handles down with straight arms.' },
            { name: 'Wall Balls', reps: '30', intensity: 'hard' as const, description: `${weights.wallBall} - Squat deep, throw ball to target.` },
            { name: 'Row', distance: '250m', intensity: 'hard' as const, description: 'Drive with legs first, then pull with arms.' },
            { name: 'Burpee Broad Jumps', reps: '15', intensity: 'hard' as const, description: 'Drop to floor, chest down. Jump up and forward.' },
            { name: 'Farmers Carry', distance: '100m', intensity: 'hard' as const, description: `${weights.farmersCarry} - Grip heavy weights at sides.` },
            { name: 'Lunges', reps: '30', intensity: 'hard' as const, description: `${weights.lunges} - Hold weight, step and drop knee.` },
            { name: 'Sled Push', distance: '50m', intensity: 'hard' as const, description: `${weights.sledPush} - Drive through legs, keep arms straight.` },
            { name: 'Sled Pull', distance: '50m', intensity: 'hard' as const, description: `${weights.sledPull} - Hand over hand, pull rope toward you.` },
          ])
        },
      ]},
      { name: 'Cool-down', steps: [
        { name: 'Easy walk', duration: '5 min', intensity: 'recovery', description: 'Gradually lower heart rate.' },
        { name: 'Foam rolling', duration: '5 min', intensity: 'recovery', description: 'Quads, hamstrings, calves, back.' },
        { name: 'Static stretching', duration: '5 min', intensity: 'recovery', description: 'Focus on hips and shoulders.' },
      ]},
    ],
  };
}

function generateUpperStrength(intensity: WorkoutIntensity, gender: 'male' | 'female', fitnessLevel: string): { blocks: WorkoutBlock[]; description: string } {
  const weights = getGymWeights(gender, fitnessLevel);
  // Sets scale 3-5 based on intensity, rest periods shorten at higher intensity
  const sets = intensity === 'max' ? 5 : intensity === 'high' ? 4 : 3;
  const primaryRest = intensity === 'max' ? '2 min' : intensity === 'high' ? '2 min 30s' : '90s';
  const secondaryRest = intensity === 'max' ? '60s' : intensity === 'high' ? '75s' : '90s';
  const accessoryRest = intensity === 'max' ? '30s' : '45s';

  const baseExercises = shuffleArray([
    { name: 'Pull-ups', sets, reps: '10', rest: primaryRest, intensity: 'hard' as const, description: 'Full range of motion - Hang from bar, pull chest to bar.' },
    { name: 'Dumbbell Bench Press', sets, reps: '12', rest: primaryRest, intensity: 'hard' as const, description: `${weights.benchPress} - Lie flat, press weights up.` },
    { name: 'Bent Over Rows', sets, reps: '10 each arm', rest: secondaryRest, intensity: 'moderate' as const, description: `${weights.bentOverRow} - Hinge at hips, pull weight to hip.` },
    { name: 'Overhead Press', sets: Math.max(2, sets - 1), reps: '12', rest: secondaryRest, intensity: 'hard' as const, description: `${weights.overheadPress} - Press weight overhead. Lock arms at top.` },
    { name: 'Face Pulls', sets: 3, reps: '15', rest: accessoryRest, intensity: 'moderate' as const, description: 'Shoulder health - Pull rope to face, elbows high.' },
    { name: 'Tricep Dips', sets: 3, reps: '15', rest: accessoryRest, intensity: 'moderate' as const, description: 'Lower body by bending elbows. Push back up.' },
  ]).slice(0, 5);

  // Expand exercises into individual sets with explicit rest steps between exercises
  const expandedSteps: WorkoutStep[] = [];
  baseExercises.forEach((exercise, exIdx) => {
    expandedSteps.push({
      name: exercise.name,
      sets: exercise.sets,
      reps: exercise.reps,
      intensity: exercise.intensity,
      rest: exercise.rest,
      description: exercise.description,
    });

    // Add an explicit rest step between exercises (but not after the final exercise)
    if (exIdx < baseExercises.length - 1 && exercise.rest) {
      expandedSteps.push({
        name: 'Rest',
        duration: exercise.rest,
        intensity: 'recovery' as const,
        description: 'Catch breath, stay focused for next effort.',
      });
    }
  });

  return {
    description: 'Push and pull development',
    blocks: [
      { name: 'Warm-up', steps: [
        { name: 'Cardio', duration: '5 min', intensity: 'recovery', description: 'Row, bike, or jump rope.' },
        { name: 'Dynamic stretching', duration: '5 min', intensity: 'recovery', description: 'Target muscles for session.' },
        { name: 'Activation', duration: '5 min', intensity: 'easy', description: 'Light sets of main movements.' },
      ]},
      { name: 'Main Set', steps: expandedSteps },
      { name: 'Cool-down', steps: [
        { name: 'Light cardio', duration: '5 min', intensity: 'recovery', description: 'Gradually lower heart rate.' },
        { name: 'Static stretching', duration: '8 min', intensity: 'recovery', description: 'Hold each stretch 30-60s.' },
      ]},
    ],
  };
}

function generateLowerStrength(intensity: WorkoutIntensity, gender: 'male' | 'female', fitnessLevel: string, category: HyroxCategory): { blocks: WorkoutBlock[]; description: string } {
  const gymWeights = getGymWeights(gender, fitnessLevel);
  const hyroxWeights = getHyroxWeights(gender, category);
  // Sets scale 3-5, rest periods shorten at higher intensity
  const sets = intensity === 'max' ? 5 : intensity === 'high' ? 4 : 3;
  const primaryRest = intensity === 'max' ? '2 min 30s' : intensity === 'high' ? '3 min' : '2 min';
  const secondaryRest = intensity === 'max' ? '75s' : intensity === 'high' ? '90s' : '90s';
  const accessoryRest = intensity === 'max' ? '45s' : '60s';

  const baseExercises = shuffleArray([
    { name: 'Back Squats', sets, reps: '8', rest: primaryRest, intensity: 'hard' as const, description: `${gymWeights.squat} - Bar on upper back. Sit back and down.` },
    { name: 'Romanian Deadlifts', sets, reps: '10', rest: primaryRest, intensity: 'hard' as const, description: `${gymWeights.romanianDeadlift} - Hinge at hips, lower bar along legs.` },
    { name: 'Walking Lunges', sets: Math.max(2, sets - 1), reps: '12 each leg', rest: secondaryRest, intensity: 'moderate' as const, description: `${hyroxWeights.lunges} - Step forward, drop back knee.` },
    { name: 'Box Jumps', sets: 3, reps: '8', rest: secondaryRest, intensity: 'hard' as const, description: 'Step down, explode up - Jump onto box with both feet.' },
    { name: 'Calf Raises', sets: 4, reps: '15 each leg', rest: accessoryRest, intensity: 'moderate' as const, description: 'Rise onto toes, pause at top.' },
    { name: 'Core - Plank', duration: '60s', intensity: 'moderate' as const, description: 'Hold straight line from head to heels.' },
  ]).slice(0, 5);

  // Expand exercises into individual sets with explicit rest steps between exercises
  const expandedSteps: WorkoutStep[] = [];
  baseExercises.forEach((exercise, exIdx) => {
    // Core - Plank doesn't use sets, it has duration
    if (exercise.duration) {
      expandedSteps.push(exercise);
    } else {
      expandedSteps.push({
        name: exercise.name,
        sets: exercise.sets,
        reps: exercise.reps,
        intensity: exercise.intensity,
        rest: exercise.rest,
        description: exercise.description,
      });
    }

    // Add an explicit rest step between exercises (but not after the final exercise)
    if (exIdx < baseExercises.length - 1 && exercise.rest) {
      expandedSteps.push({
        name: 'Rest',
        duration: exercise.rest,
        intensity: 'recovery' as const,
        description: 'Catch breath, stay focused for next effort.',
      });
    }
  });

  return {
    description: 'Leg strength and explosiveness',
    blocks: [
      { name: 'Warm-up', steps: [
        { name: 'Cardio', duration: '5 min', intensity: 'recovery', description: 'Row, bike, or jump rope.' },
        { name: 'Dynamic stretching', duration: '5 min', intensity: 'recovery', description: 'Target muscles for session.' },
        { name: 'Activation', duration: '5 min', intensity: 'easy', description: 'Light sets of main movements.' },
      ]},
      { name: 'Main Set', steps: expandedSteps },
      { name: 'Cool-down', steps: [
        { name: 'Light cardio', duration: '5 min', intensity: 'recovery', description: 'Gradually lower heart rate.' },
        { name: 'Static stretching', duration: '8 min', intensity: 'recovery', description: 'Hold each stretch 30-60s.' },
      ]},
    ],
  };
}

export function generateCustomWorkout(
  params: GeneratedWorkoutParams,
  profile: UserProfile,
  category: HyroxCategory,
  planId: string
): GeneratedWorkout {
  const { type, intensity } = params;
  
  // Determine fitness level from Hyrox PB (if available)
  const fitnessLevel = profile.hyroxOpenPB || profile.hyroxProPB ? 
    ((profile.hyroxOpenPB || profile.hyroxProPB || 0) < 3600 ? 'advanced' : 
     (profile.hyroxOpenPB || profile.hyroxProPB || 0) < 4500 ? 'intermediate' : 'beginner') 
    : 'intermediate';

  // Calculate training paces from running PBs (if available) - these drive run workout pacing
  const trainingPaces = profile.runningPBs ? calculateTrainingPaces(profile.runningPBs) : null;

  let blocks: WorkoutBlock[];
  let title: string;
  let description: string;
  let workoutType: Workout['type'];
  let paceGuidance: string | undefined;

  // Each workout type now self-determines duration based on intensity
  switch (type) {
    case 'easy-run':
      const easyRun = generateEasyRun(intensity, trainingPaces);
      blocks = easyRun.blocks;
      description = easyRun.description;
      paceGuidance = easyRun.paceGuidance;
      title = 'Easy Recovery Run';
      workoutType = 'run';
      break;
    case 'long-run':
      const longRun = generateLongRun(intensity, trainingPaces);
      blocks = longRun.blocks;
      description = longRun.description;
      paceGuidance = longRun.paceGuidance;
      title = 'Long Run';
      workoutType = 'run';
      break;
    case 'tempo':
      const tempo = generateTempoRun(intensity, trainingPaces);
      blocks = tempo.blocks;
      description = tempo.description;
      paceGuidance = tempo.paceGuidance;
      title = 'Tempo Run';
      workoutType = 'run';
      break;
    case 'intervals':
      const intervals = generateIntervals(intensity, trainingPaces);
      blocks = intervals.blocks;
      description = intervals.description;
      paceGuidance = intervals.paceGuidance;
      title = 'Track Intervals';
      workoutType = 'run';
      break;
    case 'hyrox-functional':
      const functional = generateHyroxFunctional(intensity, profile.gender, category);
      blocks = functional.blocks;
      description = functional.description;
      title = 'Hyrox Functional Strength';
      workoutType = 'hyrox-specific';
      break;
    case 'hyrox-circuit':
      const circuit = generateHyroxCircuit(intensity, profile.gender, category);
      blocks = circuit.blocks;
      description = circuit.description;
      title = 'Hyrox Circuit Training';
      workoutType = 'hyrox-specific';
      break;
    case 'upper-strength':
      const upper = generateUpperStrength(intensity, profile.gender, fitnessLevel);
      blocks = upper.blocks;
      description = upper.description;
      title = 'Upper Body Strength';
      workoutType = 'strength';
      break;
    case 'lower-strength':
      const lower = generateLowerStrength(intensity, profile.gender, fitnessLevel, category);
      blocks = lower.blocks;
      description = lower.description;
      title = 'Lower Body Power';
      workoutType = 'strength';
      break;
    default:
      blocks = [];
      description = 'Custom workout';
      title = 'Custom Workout';
      workoutType = 'strength';
  }

  // Calculate total duration from workout composition
  const calculatedDuration = calculateWorkoutDuration(blocks);

  const now = new Date();

  return {
    id: `gen-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    day: now.toLocaleDateString('en-US', { weekday: 'long' }),
    date: now,
    type: workoutType,
    title,
    duration: calculatedDuration, // Now calculated, not user-provided
    description,
    blocks,
    intensity,
    paceGuidance,
    isGenerated: true,
    planId,
    generatedAt: now,
  };
}
