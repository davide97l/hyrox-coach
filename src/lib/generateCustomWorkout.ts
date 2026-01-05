import { UserProfile, Workout, WorkoutBlock, WorkoutStep, HyroxCategory, RunningPBs } from '@/types/training';
import { GeneratedWorkoutType, WorkoutIntensity, GeneratedWorkout, GeneratedWorkoutParams } from '@/types/generatedWorkout';

// Training pace calculation (same as generatePlan.ts)
interface TrainingPaces {
  recovery: string;
  easy: string;
  aerobic: string;
  tempo: string;
  threshold: string;
  anaerobic: string;
}

function formatPace(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function calculateTrainingPaces(pbs: RunningPBs): TrainingPaces | null {
  let baseSeconds: number | undefined;
  
  if (pbs.fiveKm) {
    baseSeconds = pbs.fiveKm / 5;
  } else if (pbs.tenKm) {
    baseSeconds = pbs.tenKm / 10;
  } else if (pbs.oneKm) {
    baseSeconds = pbs.oneKm * 1.15;
  }
  
  if (!baseSeconds) return null;
  
  return {
    recovery: `${formatPace(baseSeconds * 1.40)}/km`,
    easy: `${formatPace(baseSeconds * 1.25)}/km`,
    aerobic: `${formatPace(baseSeconds * 1.15)}/km`,
    tempo: `${formatPace(baseSeconds * 1.05)}/km`,
    threshold: `${formatPace(baseSeconds)}/km`,
    anaerobic: `${formatPace(baseSeconds * 0.90)}/km`,
  };
}

// Hyrox weights by category and gender
function getHyroxWeights(gender: 'male' | 'female', category: HyroxCategory) {
  if (category === 'pro') {
    if (gender === 'male') {
      return { sledPush: '202kg', sledPull: '153kg', wallBall: '9kg', farmersCarry: '2x32kg', lunges: '32kg' };
    } else {
      return { sledPush: '152kg', sledPull: '103kg', wallBall: '6kg', farmersCarry: '2x24kg', lunges: '24kg' };
    }
  } else {
    if (gender === 'male') {
      return { sledPush: '152kg', sledPull: '103kg', wallBall: '9kg', farmersCarry: '2x24kg', lunges: '24kg' };
    } else {
      return { sledPush: '102kg', sledPull: '78kg', wallBall: '6kg', farmersCarry: '2x16kg', lunges: '16kg' };
    }
  }
}

// Gym weights by gender and fitness level
function getGymWeights(gender: 'male' | 'female', fitnessLevel: string) {
  const lowMult = fitnessLevel === 'beginner' ? 0.5 : fitnessLevel === 'advanced' || fitnessLevel === 'elite' ? 0.9 : 0.7;
  const highMult = fitnessLevel === 'beginner' ? 0.8 : fitnessLevel === 'advanced' || fitnessLevel === 'elite' ? 1.3 : 1.1;
  
  if (gender === 'male') {
    return {
      deadlift: `${Math.round(80 * lowMult)}-${Math.round(80 * highMult)}kg`,
      squat: `${Math.round(60 * lowMult)}-${Math.round(60 * highMult)}kg`,
      romanianDeadlift: `${Math.round(50 * lowMult)}-${Math.round(50 * highMult)}kg`,
      gobletSquat: `${Math.round(20 * lowMult)}-${Math.round(20 * highMult)}kg`,
      kettlebellSwing: `${Math.round(24 * lowMult)}-${Math.round(24 * highMult)}kg`,
      benchPress: `${Math.round(50 * lowMult)}-${Math.round(50 * highMult)}kg`,
      overheadPress: `${Math.round(35 * lowMult)}-${Math.round(35 * highMult)}kg`,
      bentOverRow: `${Math.round(40 * lowMult)}-${Math.round(40 * highMult)}kg`,
      dumbbellRow: `${Math.round(25 * lowMult)}-${Math.round(25 * highMult)}kg`,
    };
  } else {
    return {
      deadlift: `${Math.round(50 * lowMult)}-${Math.round(50 * highMult)}kg`,
      squat: `${Math.round(35 * lowMult)}-${Math.round(35 * highMult)}kg`,
      romanianDeadlift: `${Math.round(30 * lowMult)}-${Math.round(30 * highMult)}kg`,
      gobletSquat: `${Math.round(12 * lowMult)}-${Math.round(12 * highMult)}kg`,
      kettlebellSwing: `${Math.round(16 * lowMult)}-${Math.round(16 * highMult)}kg`,
      benchPress: `${Math.round(25 * lowMult)}-${Math.round(25 * highMult)}kg`,
      overheadPress: `${Math.round(20 * lowMult)}-${Math.round(20 * highMult)}kg`,
      bentOverRow: `${Math.round(25 * lowMult)}-${Math.round(25 * highMult)}kg`,
      dumbbellRow: `${Math.round(15 * lowMult)}-${Math.round(15 * highMult)}kg`,
    };
  }
}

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

function generateEasyRun(duration: number, intensity: WorkoutIntensity, paces: TrainingPaces | null): { blocks: WorkoutBlock[]; description: string; paceGuidance: string } {
  const warmupTime = Math.min(8, Math.round(duration * 0.15));
  const cooldownTime = Math.min(5, Math.round(duration * 0.1));
  const mainTime = duration - warmupTime - cooldownTime;
  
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

function generateLongRun(duration: number, intensity: WorkoutIntensity, paces: TrainingPaces | null): { blocks: WorkoutBlock[]; description: string; paceGuidance: string } {
  const warmupTime = 10;
  const cooldownTime = 10;
  const mainTime = duration - warmupTime - cooldownTime;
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

function generateTempoRun(duration: number, intensity: WorkoutIntensity, paces: TrainingPaces | null): { blocks: WorkoutBlock[]; description: string; paceGuidance: string } {
  const warmupTime = 10;
  const cooldownTime = 10;
  const mainTime = duration - warmupTime - cooldownTime;
  const tempoTime = Math.round(mainTime * 0.7);
  const easyTime = Math.round((mainTime - tempoTime) / 2);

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

function generateIntervals(duration: number, intensity: WorkoutIntensity, paces: TrainingPaces | null): { blocks: WorkoutBlock[]; description: string; paceGuidance: string } {
  const variations = [
    { name: '400m repeats', distance: '400m', reps: intensity === 'max' ? 8 : intensity === 'high' ? 6 : 4, rest: '90s jog recovery' },
    { name: '800m repeats', distance: '800m', reps: intensity === 'max' ? 5 : intensity === 'high' ? 4 : 3, rest: '2 min jog recovery' },
    { name: '200m sprints', distance: '200m', reps: intensity === 'max' ? 10 : intensity === 'high' ? 8 : 6, rest: '60s walk' },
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

function generateHyroxFunctional(duration: number, intensity: WorkoutIntensity, gender: 'male' | 'female', category: HyroxCategory): { blocks: WorkoutBlock[]; description: string } {
  const weights = getHyroxWeights(gender, category);
  const sets = intensity === 'max' ? 5 : intensity === 'high' ? 4 : 3;
  
  const baseExercises = shuffleArray([
    { name: 'Farmers Carry', distance: '100m', rest: '90s', description: `${weights.farmersCarry} - Grip heavy weights at sides. Walk tall, shoulders back.` },
    { name: 'Wall Balls', reps: '20', rest: '60s', description: `${weights.wallBall} - Squat deep, throw ball to target. Catch and repeat fluidly.` },
    { name: 'Weighted Lunges', distance: '25m', rest: '60s', description: `${weights.lunges} - Hold weight, step and drop knee. Alternate legs forward.` },
    { name: 'Sled Push', distance: '25m', rest: '90s', description: `${weights.sledPush} - Drive through legs, keep arms straight. Stay low, push hard.` },
    { name: 'Burpee Broad Jumps', reps: '15', rest: '60s', description: 'Maintain rhythm - Drop to floor, chest down. Jump up and forward, repeat.' },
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

function generateHyroxCircuit(duration: number, intensity: WorkoutIntensity, gender: 'male' | 'female', category: HyroxCategory): { blocks: WorkoutBlock[]; description: string } {
  const weights = getHyroxWeights(gender, category);
  const amrapDuration = intensity === 'max' ? 35 : intensity === 'high' ? 30 : 25;
  const restBetweenRounds = intensity === 'max' ? 20 : intensity === 'high' ? 30 : 45;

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
            { name: 'Wall Balls', reps: '15', intensity: 'hard' as const, description: `${weights.wallBall} - Squat deep, throw ball to target.` },
            { name: 'Row', distance: '250m', intensity: 'hard' as const, description: 'Drive with legs first, then pull with arms.' },
            { name: 'Burpee Broad Jumps', reps: '10', intensity: 'hard' as const, description: 'Drop to floor, chest down. Jump up and forward.' },
            { name: 'Farmers Carry', distance: '50m', intensity: 'hard' as const, description: `${weights.farmersCarry} - Grip heavy weights at sides.` },
            { name: 'Lunges', reps: '20', intensity: 'hard' as const, description: `${weights.lunges} - Hold weight, step and drop knee.` },
          ]).slice(0, 5)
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

function generateUpperStrength(duration: number, intensity: WorkoutIntensity, gender: 'male' | 'female', fitnessLevel: string): { blocks: WorkoutBlock[]; description: string } {
  const weights = getGymWeights(gender, fitnessLevel);
  const sets = intensity === 'max' ? 5 : intensity === 'high' ? 4 : 3;

  const baseExercises = shuffleArray([
    { name: 'Pull-ups', sets, reps: '10', rest: '90s', intensity: 'hard' as const, description: 'Full range of motion - Hang from bar, pull chest to bar.' },
    { name: 'Dumbbell Bench Press', sets, reps: '12', rest: '90s', intensity: 'hard' as const, description: `${weights.benchPress} - Lie flat, press weights up.` },
    { name: 'Bent Over Rows', sets, reps: '10 each arm', rest: '60s', intensity: 'moderate' as const, description: `${weights.bentOverRow} - Hinge at hips, pull weight to hip.` },
    { name: 'Overhead Press', sets: Math.max(2, sets - 1), reps: '12', rest: '60s', intensity: 'hard' as const, description: `${weights.overheadPress} - Press weight overhead. Lock arms at top.` },
    { name: 'Face Pulls', sets: 3, reps: '15', rest: '45s', intensity: 'moderate' as const, description: 'Shoulder health - Pull rope to face, elbows high.' },
    { name: 'Tricep Dips', sets: 3, reps: '15', rest: '45s', intensity: 'moderate' as const, description: 'Lower body by bending elbows. Push back up.' },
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

function generateLowerStrength(duration: number, intensity: WorkoutIntensity, gender: 'male' | 'female', fitnessLevel: string, category: HyroxCategory): { blocks: WorkoutBlock[]; description: string } {
  const gymWeights = getGymWeights(gender, fitnessLevel);
  const hyroxWeights = getHyroxWeights(gender, category);
  const sets = intensity === 'max' ? 5 : intensity === 'high' ? 4 : 3;

  const baseExercises = shuffleArray([
    { name: 'Back Squats', sets, reps: '8', rest: '2 min', intensity: 'hard' as const, description: `${gymWeights.squat} - Bar on upper back. Sit back and down.` },
    { name: 'Romanian Deadlifts', sets, reps: '10', rest: '90s', intensity: 'hard' as const, description: `${gymWeights.romanianDeadlift} - Hinge at hips, lower bar along legs.` },
    { name: 'Walking Lunges', sets: Math.max(2, sets - 1), reps: '12 each leg', rest: '60s', intensity: 'moderate' as const, description: `${hyroxWeights.lunges} - Step forward, drop back knee.` },
    { name: 'Box Jumps', sets: 3, reps: '8', rest: '60s', intensity: 'hard' as const, description: 'Step down, explode up - Jump onto box with both feet.' },
    { name: 'Calf Raises', sets: 4, reps: '15 each leg', rest: '45s', intensity: 'moderate' as const, description: 'Rise onto toes, pause at top.' },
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
  const { type, duration, intensity } = params;
  const fitnessLevel = profile.hyroxOpenPB || profile.hyroxProPB ? 
    ((profile.hyroxOpenPB || profile.hyroxProPB || 0) < 3600 ? 'advanced' : 
     (profile.hyroxOpenPB || profile.hyroxProPB || 0) < 4500 ? 'intermediate' : 'beginner') 
    : 'intermediate';

  // Calculate training paces from PBs if available
  const trainingPaces = profile.runningPBs ? calculateTrainingPaces(profile.runningPBs) : null;

  let blocks: WorkoutBlock[];
  let title: string;
  let description: string;
  let workoutType: Workout['type'];
  let paceGuidance: string | undefined;

  switch (type) {
    case 'easy-run':
      const easyRun = generateEasyRun(duration, intensity, trainingPaces);
      blocks = easyRun.blocks;
      description = easyRun.description;
      paceGuidance = easyRun.paceGuidance;
      title = 'Easy Recovery Run';
      workoutType = 'run';
      break;
    case 'long-run':
      const longRun = generateLongRun(duration, intensity, trainingPaces);
      blocks = longRun.blocks;
      description = longRun.description;
      paceGuidance = longRun.paceGuidance;
      title = 'Long Run';
      workoutType = 'run';
      break;
    case 'tempo':
      const tempo = generateTempoRun(duration, intensity, trainingPaces);
      blocks = tempo.blocks;
      description = tempo.description;
      paceGuidance = tempo.paceGuidance;
      title = 'Tempo Run';
      workoutType = 'run';
      break;
    case 'intervals':
      const intervals = generateIntervals(duration, intensity, trainingPaces);
      blocks = intervals.blocks;
      description = intervals.description;
      paceGuidance = intervals.paceGuidance;
      title = 'Track Intervals';
      workoutType = 'run';
      break;
    case 'hyrox-functional':
      const functional = generateHyroxFunctional(duration, intensity, profile.gender, category);
      blocks = functional.blocks;
      description = functional.description;
      title = 'Hyrox Functional Strength';
      workoutType = 'hyrox-specific';
      break;
    case 'hyrox-circuit':
      const circuit = generateHyroxCircuit(duration, intensity, profile.gender, category);
      blocks = circuit.blocks;
      description = circuit.description;
      title = 'Hyrox Circuit Training';
      workoutType = 'hyrox-specific';
      break;
    case 'upper-strength':
      const upper = generateUpperStrength(duration, intensity, profile.gender, fitnessLevel);
      blocks = upper.blocks;
      description = upper.description;
      title = 'Upper Body Strength';
      workoutType = 'strength';
      break;
    case 'lower-strength':
      const lower = generateLowerStrength(duration, intensity, profile.gender, fitnessLevel, category);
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

  const now = new Date();

  return {
    id: `gen-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    day: now.toLocaleDateString('en-US', { weekday: 'long' }),
    date: now,
    type: workoutType,
    title,
    duration,
    description,
    blocks,
    intensity,
    paceGuidance,
    isGenerated: true,
    planId,
    generatedAt: now,
  };
}
