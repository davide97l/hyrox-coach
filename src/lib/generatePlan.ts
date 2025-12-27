import { UserProfile, TrainingPlan, Workout, WorkoutBlock, WorkoutStep, HyroxStationTimes, RunningPBs, TrainingPlanConfig } from '@/types/training';
import { addDays, startOfDay } from 'date-fns';

// ===== PACE CALCULATIONS =====

interface TrainingPaces {
  recovery: string;
  easy: string;
  aerobic: string;
  tempo: string;
  threshold: string;
  anaerobic: string;
}

interface ErgPaces {
  skiErgEasy: string;
  skiErgHard: string;
  skiErgMax: string;
  rowEasy: string;
  rowHard: string;
  rowMax: string;
}

const runIntensityLabels: Record<string, string> = {
  recovery: 'Recovery (very slow)',
  easy: 'Easy (conversational)',
  aerobic: 'Aerobic (slightly breathless)',
  tempo: 'Tempo (comfortably hard)',
  threshold: 'Threshold (race effort)',
  anaerobic: 'Anaerobic (max effort)',
};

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
    recovery: `${formatPace(baseSeconds * 1.40)}/km`, // Slower than easy for true recovery
    easy: `${formatPace(baseSeconds * 1.25)}/km`,
    aerobic: `${formatPace(baseSeconds * 1.15)}/km`,
    tempo: `${formatPace(baseSeconds * 1.05)}/km`,
    threshold: `${formatPace(baseSeconds)}/km`,
    anaerobic: `${formatPace(baseSeconds * 0.90)}/km`,
  };
}

function calculateErgPaces(stationTimes: HyroxStationTimes): ErgPaces | null {
  const result: Partial<ErgPaces> = {};
  
  if (stationTimes.skiErg) {
    const racePace500 = stationTimes.skiErg / 2;
    result.skiErgEasy = `${formatPace(racePace500 * 1.2)}/500m`;
    result.skiErgHard = `${formatPace(racePace500 * 1.05)}/500m`;
    result.skiErgMax = `${formatPace(racePace500)}/500m`;
  }
  
  if (stationTimes.rowing) {
    const racePace500 = stationTimes.rowing / 2;
    result.rowEasy = `${formatPace(racePace500 * 1.2)}/500m`;
    result.rowHard = `${formatPace(racePace500 * 1.05)}/500m`;
    result.rowMax = `${formatPace(racePace500)}/500m`;
  }
  
  if (Object.keys(result).length === 0) return null;
  
  return {
    skiErgEasy: result.skiErgEasy || 'Steady pace',
    skiErgHard: result.skiErgHard || 'Hard effort',
    skiErgMax: result.skiErgMax || 'Max effort',
    rowEasy: result.rowEasy || 'Steady pace',
    rowHard: result.rowHard || 'Hard effort',
    rowMax: result.rowMax || 'Max effort',
  };
}

// ===== WORKOUT BUILDERS =====

function buildRunWorkout(
  type: 'easy' | 'aerobic' | 'tempo' | 'intervals' | 'long' | 'fartlek',
  duration: number,
  trainingPaces: TrainingPaces | null,
  fitnessLevel: string
): { blocks: WorkoutBlock[]; title: string; description: string; intensity: 'low' | 'moderate' | 'high' | 'max'; paceGuidance: string } {
  
  const getPace = (zone: keyof TrainingPaces): string => {
    return trainingPaces ? trainingPaces[zone] : runIntensityLabels[zone];
  };
  
  const warmupDuration = Math.min(10, Math.round(duration * 0.15));
  const cooldownDuration = Math.min(10, Math.round(duration * 0.1));
  const mainDuration = duration - warmupDuration - cooldownDuration;
  
  const warmupBlock: WorkoutBlock = {
    name: 'Warm-up',
    steps: [
      { name: 'Easy jog', duration: `${warmupDuration} min`, pace: getPace('easy'), intensity: 'recovery', description: 'Light jog to warm up muscles and raise heart rate.' },
      { name: 'Dynamic stretches', duration: '3 min', notes: 'Leg swings, high knees, butt kicks', intensity: 'recovery', description: 'Dynamic movements to prepare legs for running.' },
    ],
  };
  
  const cooldownBlock: WorkoutBlock = {
    name: 'Cool-down',
    steps: [
      { name: 'Easy jog', duration: `${cooldownDuration} min`, pace: getPace('easy'), intensity: 'recovery', description: 'Gradually slow down to lower heart rate.' },
      { name: 'Static stretching', duration: '5 min', notes: 'Hold each stretch 30s', intensity: 'recovery', description: 'Hold each stretch. Relax into it, no bouncing.' },
    ],
  };
  
  let mainBlock: WorkoutBlock;
  let title: string;
  let description: string;
  let intensity: 'low' | 'moderate' | 'high' | 'max';
  let paceGuidance: string;
  
  switch (type) {
    case 'easy':
      title = 'Easy Recovery Run';
      description = 'Zone 2 aerobic maintenance';
      intensity = 'low';
      paceGuidance = getPace('easy');
      mainBlock = {
        name: 'Main Set',
        steps: [
          { name: 'Steady easy run', duration: `${mainDuration} min`, pace: getPace('easy'), intensity: 'easy', notes: 'Keep heart rate in Zone 2, should be able to hold a conversation', description: 'Relaxed pace. Should feel comfortable and sustainable.' },
        ],
      };
      break;
      
    case 'aerobic':
      title = 'Aerobic Base Run';
      description = 'Building aerobic engine';
      intensity = 'moderate';
      paceGuidance = getPace('aerobic');
      mainBlock = {
        name: 'Main Set',
        steps: [
          { name: 'Aerobic pace run', duration: `${mainDuration} min`, pace: getPace('aerobic'), intensity: 'moderate', notes: 'Slightly faster than easy, controlled breathing', description: 'Steady effort. Slightly faster than easy pace.' },
        ],
      };
      break;
      
    case 'tempo':
      title = 'Tempo Run';
      description = 'Lactate threshold training';
      intensity = 'high';
      paceGuidance = getPace('tempo');
      const tempoTime = Math.round(mainDuration * 0.7);
      const easyTime = Math.round((mainDuration - tempoTime) / 2);
      mainBlock = {
        name: 'Main Set',
        steps: [
          { name: 'Build to tempo', duration: `${easyTime} min`, pace: getPace('aerobic'), intensity: 'moderate', description: 'Gradually increase pace to tempo effort.' },
          { name: 'Tempo effort', duration: `${tempoTime} min`, pace: getPace('tempo'), intensity: 'hard', notes: 'Comfortably hard - sustainable but challenging', description: 'Controlled hard effort. Challenging but sustainable.' },
          { name: 'Easy finish', duration: `${easyTime} min`, pace: getPace('easy'), intensity: 'easy', description: 'Slow down and recover while still moving.' },
        ],
      };
      break;
      
    case 'intervals':
      title = 'Track Intervals';
      description = 'VO2max development';
      intensity = 'max';
      paceGuidance = getPace('anaerobic');
      const reps = fitnessLevel === 'beginner' ? 4 : fitnessLevel === 'intermediate' ? 6 : 8;
      mainBlock = {
        name: 'Main Set',
        steps: [
          { name: '400m repeats', sets: reps, distance: '400m', pace: getPace('anaerobic'), intensity: 'max', rest: '90s jog recovery', notes: 'Each rep should feel hard but controlled', description: 'Fast 400m. Recover with easy jog between.' },
          { name: 'Recovery jog between sets', duration: '2 min', pace: getPace('easy'), intensity: 'easy', description: 'Easy jog to recover before next set.' },
          { name: '200m finishers', sets: 2, distance: '200m', pace: getPace('anaerobic'), intensity: 'max', rest: '60s walk', description: 'All-out 200m sprints to finish the session.' },
        ],
      };
      break;
      
    case 'long':
      title = 'Long Run';
      description = 'Aerobic endurance builder';
      intensity = 'moderate';
      paceGuidance = getPace('aerobic');
      const progressionTime = Math.round(mainDuration * 0.2);
      mainBlock = {
        name: 'Main Set',
        steps: [
          { name: 'Easy start', duration: `${Math.round(mainDuration * 0.3)} min`, pace: getPace('easy'), intensity: 'easy', notes: 'Start conservatively', description: 'Start slow. Save energy for later in the run.' },
          { name: 'Aerobic cruise', duration: `${Math.round(mainDuration * 0.5)} min`, pace: getPace('aerobic'), intensity: 'moderate', description: 'Settle into steady aerobic pace.' },
          { name: 'Progressive finish', duration: `${progressionTime} min`, pace: getPace('tempo'), intensity: 'hard', notes: 'Optional: build to tempo if feeling good', description: 'If feeling good, pick up pace to finish strong.' },
        ],
      };
      break;
      
    case 'fartlek':
      title = 'Fartlek Run';
      description = 'Speed play with varied pace';
      intensity = 'high';
      paceGuidance = 'Mixed paces';
      // Calculate number of repetitions based on main duration
      // Each cycle is: 1 + 2 + 3 + 2 + 0.5 + 1.5 = 10 min
      const cycleTime = 10; // minutes per cycle
      const availableTime = mainDuration - 3; // subtract easy running intro
      const fartlekReps = Math.max(2, Math.floor(availableTime / cycleTime));
      mainBlock = {
        name: 'Main Set',
        steps: [
          { name: 'Easy running', duration: '3 min', pace: getPace('easy'), intensity: 'easy', description: 'Easy warmup jog to settle into the run.' },
          { 
            name: `Repeat cycle ×${fartlekReps}`, 
            sets: fartlekReps,
            intensity: 'moderate',
            circuitSteps: [
              { name: 'Hard surge', duration: '1 min', pace: getPace('threshold'), intensity: 'hard', description: 'Push hard for 1 minute.' },
              { name: 'Recovery', duration: '2 min', pace: getPace('recovery'), intensity: 'recovery', description: 'Slow down and recover.' },
              { name: 'Tempo effort', duration: '3 min', pace: getPace('tempo'), intensity: 'hard', description: 'Steady tempo pace, controlled effort.' },
              { name: 'Recovery', duration: '2 min', pace: getPace('recovery'), intensity: 'recovery', description: 'Slow down and recover.' },
              { name: 'Sprint', duration: '30s', pace: getPace('anaerobic'), intensity: 'max', description: 'All-out sprint effort.' },
              { name: 'Recovery', duration: '90s', pace: getPace('recovery'), intensity: 'recovery', description: 'Slow down and recover.' },
            ]
          },
        ],
      };
      break;
      
    default:
      title = 'Run';
      description = 'Running workout';
      intensity = 'moderate';
      paceGuidance = getPace('aerobic');
      mainBlock = { name: 'Main Set', steps: [] };
  }
  
  return {
    blocks: [warmupBlock, mainBlock, cooldownBlock],
    title,
    description,
    intensity,
    paceGuidance,
  };
}

// ===== HYROX WEIGHTS BY CATEGORY AND GENDER =====

interface HyroxWeights {
  sledPush: string;
  sledPull: string;
  wallBall: string;
  farmersCarry: string;
  lunges: string;
}

function getHyroxWeights(gender: 'male' | 'female', category: 'open' | 'pro'): HyroxWeights {
  if (category === 'pro') {
    if (gender === 'male') {
      return {
        sledPush: '202kg',
        sledPull: '153kg',
        wallBall: '9kg',
        farmersCarry: '2x32kg',
        lunges: '32kg',
      };
    } else {
      return {
        sledPush: '152kg',
        sledPull: '103kg',
        wallBall: '6kg',
        farmersCarry: '2x24kg',
        lunges: '24kg',
      };
    }
  } else {
    // Open division
    if (gender === 'male') {
      return {
        sledPush: '152kg',
        sledPull: '103kg',
        wallBall: '9kg',
        farmersCarry: '2x24kg',
        lunges: '24kg',
      };
    } else {
      return {
        sledPush: '102kg',
        sledPull: '78kg',
        wallBall: '6kg',
        farmersCarry: '2x16kg',
        lunges: '16kg',
      };
    }
  }
}

// ===== GYM WEIGHTS BY GENDER =====

interface GymWeights {
  deadlift: string;
  squat: string;
  romanianDeadlift: string;
  gobletSquat: string;
  kettlebellSwing: string;
  benchPress: string;
  overheadPress: string;
  bentOverRow: string;
  powerClean: string;
}

function getGymWeights(gender: 'male' | 'female', fitnessLevel: string): GymWeights {
  // Base weights with ranges for gym exercises
  if (gender === 'male') {
    const lowMult = fitnessLevel === 'beginner' ? 0.5 : fitnessLevel === 'advanced' || fitnessLevel === 'elite' ? 0.9 : 0.7;
    const highMult = fitnessLevel === 'beginner' ? 0.8 : fitnessLevel === 'advanced' || fitnessLevel === 'elite' ? 1.3 : 1.1;
    return {
      deadlift: `${Math.round(80 * lowMult)}-${Math.round(80 * highMult)}kg`,
      squat: `${Math.round(60 * lowMult)}-${Math.round(60 * highMult)}kg`,
      romanianDeadlift: `${Math.round(50 * lowMult)}-${Math.round(50 * highMult)}kg`,
      gobletSquat: `${Math.round(20 * lowMult)}-${Math.round(20 * highMult)}kg`,
      kettlebellSwing: `${Math.round(24 * lowMult)}-${Math.round(24 * highMult)}kg`,
      benchPress: `${Math.round(50 * lowMult)}-${Math.round(50 * highMult)}kg`,
      overheadPress: `${Math.round(35 * lowMult)}-${Math.round(35 * highMult)}kg`,
      bentOverRow: `${Math.round(40 * lowMult)}-${Math.round(40 * highMult)}kg`,
      powerClean: `${Math.round(50 * lowMult)}-${Math.round(50 * highMult)}kg`,
    };
  } else {
    const lowMult = fitnessLevel === 'beginner' ? 0.5 : fitnessLevel === 'advanced' || fitnessLevel === 'elite' ? 0.9 : 0.7;
    const highMult = fitnessLevel === 'beginner' ? 0.8 : fitnessLevel === 'advanced' || fitnessLevel === 'elite' ? 1.3 : 1.1;
    return {
      deadlift: `${Math.round(50 * lowMult)}-${Math.round(50 * highMult)}kg`,
      squat: `${Math.round(35 * lowMult)}-${Math.round(35 * highMult)}kg`,
      romanianDeadlift: `${Math.round(30 * lowMult)}-${Math.round(30 * highMult)}kg`,
      gobletSquat: `${Math.round(12 * lowMult)}-${Math.round(12 * highMult)}kg`,
      kettlebellSwing: `${Math.round(16 * lowMult)}-${Math.round(16 * highMult)}kg`,
      benchPress: `${Math.round(25 * lowMult)}-${Math.round(25 * highMult)}kg`,
      overheadPress: `${Math.round(20 * lowMult)}-${Math.round(20 * highMult)}kg`,
      bentOverRow: `${Math.round(25 * lowMult)}-${Math.round(25 * highMult)}kg`,
      powerClean: `${Math.round(30 * lowMult)}-${Math.round(30 * highMult)}kg`,
    };
  }
}

function buildHyroxWorkout(
  type: 'simulation' | 'stations' | 'race-prep' | 'circuit' | 'endurance-mix',
  duration: number,
  ergPaces: ErgPaces | null,
  trainingPaces: TrainingPaces | null,
  weekPhase: 'base' | 'build' | 'peak',
  gender: 'male' | 'female',
  category: 'open' | 'pro',
  fitnessLevel: string = 'intermediate'
): { blocks: WorkoutBlock[]; title: string; description: string } {
  
  const weights = getHyroxWeights(gender, category);
  
  const getSkiPace = (level: 'easy' | 'hard' | 'max'): string => {
    if (!ergPaces) return level === 'easy' ? 'Steady pace' : level === 'hard' ? 'Hard effort' : 'Race pace';
    return level === 'easy' ? ergPaces.skiErgEasy : level === 'hard' ? ergPaces.skiErgHard : ergPaces.skiErgMax;
  };
  
  const getRowPace = (level: 'easy' | 'hard' | 'max'): string => {
    if (!ergPaces) return level === 'easy' ? 'Steady pace' : level === 'hard' ? 'Hard effort' : 'Race pace';
    return level === 'easy' ? ergPaces.rowEasy : level === 'hard' ? ergPaces.rowHard : ergPaces.rowMax;
  };
  
  const getRunPace = (zone: 'easy' | 'tempo'): string => {
    if (!trainingPaces) return zone === 'easy' ? 'Easy jog' : 'Race pace effort';
    return zone === 'easy' ? trainingPaces.easy : trainingPaces.tempo;
  };
  
  const warmupBlock: WorkoutBlock = {
    name: 'Warm-up',
    steps: [
      { name: 'Easy jog / bike', duration: '5 min', intensity: 'recovery', description: 'Light activity to raise heart rate and warm muscles.' },
      { name: 'Dynamic mobility', duration: '5 min', notes: 'Hip circles, arm circles, leg swings, torso twists', intensity: 'recovery', description: 'Move joints through full range of motion.' },
      { name: 'Movement prep', duration: '5 min', notes: '10 air squats, 10 lunges, 10 push-ups, 10 burpees (easy)', intensity: 'easy', description: 'Light versions of exercises to activate muscles.' },
    ],
  };
  
  const cooldownBlock: WorkoutBlock = {
    name: 'Cool-down',
    steps: [
      { name: 'Easy walk/jog', duration: '5 min', intensity: 'recovery', description: 'Gradually lower heart rate with easy movement.' },
      { name: 'Foam rolling', duration: '5 min', notes: 'Quads, hamstrings, calves, back', intensity: 'recovery', description: 'Roll slowly over muscles. Pause on tender spots.' },
      { name: 'Static stretching', duration: '5 min', notes: 'Focus on hips and shoulders', intensity: 'recovery', description: 'Hold each stretch. Relax into it, no bouncing.' },
    ],
  };
  
  let mainBlock: WorkoutBlock;
  let title: string;
  let description: string;
  
  switch (type) {
    case 'simulation':
      title = 'Hyrox Race Simulation';
      description = 'Full race-style workout with transitions';
      mainBlock = {
        name: 'Main Set - Race Simulation',
        steps: [
          { name: 'Run', distance: '1km', pace: getRunPace('tempo'), intensity: 'hard', description: 'Maintain steady pace, control breathing throughout.' },
          { name: 'Ski Erg', distance: '1000m', pace: getSkiPace('hard'), intensity: 'hard', notes: 'Focus on consistent pulls', description: 'Pull handles down with straight arms. Drive with core and hips.' },
          { name: 'Run', distance: '1km', pace: getRunPace('tempo'), intensity: 'hard', description: 'Maintain steady pace, control breathing throughout.' },
          { name: 'Sled Push', distance: '50m', notes: weights.sledPush, intensity: 'max', description: 'Drive through legs, keep arms straight. Stay low, push hard.' },
          { name: 'Run', distance: '1km', pace: getRunPace('tempo'), intensity: 'hard', description: 'Maintain steady pace, control breathing throughout.' },
          { name: 'Sled Pull', distance: '50m', notes: weights.sledPull, intensity: 'max', description: 'Hand over hand, pull rope towards you. Lean back, use legs.' },
          { name: 'Run', distance: '1km', pace: getRunPace('tempo'), intensity: 'hard', description: 'Maintain steady pace, control breathing throughout.' },
          { name: 'Burpee Broad Jumps', reps: '80', notes: 'Pace yourself, maintain rhythm', intensity: 'hard', description: 'Drop to floor, chest down. Jump up and forward, repeat.' },
          { name: 'Transition practice', duration: '2 min', notes: 'Rest and recover, practice quick transitions', intensity: 'recovery', description: 'Practice moving quickly between stations.' },
        ],
      };
      break;
      
    case 'stations':
      title = 'Station Technique & Pacing';
      description = 'Focus on individual station execution';
      mainBlock = {
        name: 'Main Set - Station Circuits',
        steps: [
          { name: 'Ski Erg intervals', sets: 4, distance: '500m', pace: getSkiPace('hard'), rest: '60s', intensity: 'hard', description: 'Pull handles down with straight arms. Drive with core and hips.' },
          { name: 'Active recovery', duration: '3 min', pace: getRunPace('easy'), intensity: 'recovery', description: 'Light movement to recover, keep blood flowing.' },
          { name: 'Row intervals', sets: 4, distance: '500m', pace: getRowPace('hard'), rest: '60s', intensity: 'hard', description: 'Drive with legs first, then pull with arms. Return controlled.' },
          { name: 'Active recovery', duration: '3 min', pace: getRunPace('easy'), intensity: 'recovery', description: 'Light movement to recover, keep blood flowing.' },
          { name: 'Wall Balls', sets: 4, reps: '25', notes: weights.wallBall, rest: '45s', intensity: 'hard', description: 'Squat deep, throw ball to target. Catch and repeat fluidly.' },
          { name: 'Active recovery', duration: '2 min', notes: 'Shake out arms', intensity: 'recovery', description: 'Shake out arms and legs, stay loose.' },
          { name: 'Farmers Carry', sets: 3, distance: '100m', notes: weights.farmersCarry, rest: '60s', intensity: 'hard', description: 'Grip heavy weights at sides. Walk tall, shoulders back.' },
          { name: 'Lunges', sets: 3, distance: '50m', notes: weights.lunges, rest: '60s', intensity: 'hard', description: 'Hold weight, step and drop knee. Alternate legs forward.' },
        ],
      };
      break;
      
    case 'race-prep':
      title = 'Race Prep Workout';
      description = 'Sharpen skills and build confidence';
      mainBlock = {
        name: 'Main Set - Race Pace Work',
        steps: [
          { name: 'Run', distance: '1km', pace: getRunPace('tempo'), intensity: 'hard', notes: 'Race pace effort', description: 'Maintain steady pace, control breathing throughout.' },
          { name: 'Ski Erg', distance: '500m', pace: getSkiPace('max'), intensity: 'max', notes: 'Race pace', description: 'Pull handles down with straight arms. Drive with core and hips.' },
          { name: 'Rest', duration: '2 min', intensity: 'recovery', description: 'Catch breath, stay focused for next effort.' },
          { name: 'Row', distance: '500m', pace: getRowPace('max'), intensity: 'max', notes: 'Race pace', description: 'Drive with legs first, then pull with arms. Return controlled.' },
          { name: 'Rest', duration: '2 min', intensity: 'recovery', description: 'Catch breath, stay focused for next effort.' },
          { name: 'Burpee Broad Jumps', reps: '40', intensity: 'hard', notes: 'Race pace', description: 'Drop to floor, chest down. Jump up and forward, repeat.' },
          { name: 'Rest', duration: '2 min', intensity: 'recovery', description: 'Catch breath, stay focused for next effort.' },
          { name: 'Wall Balls', reps: '50', notes: `${weights.wallBall}, race pace`, intensity: 'hard', description: 'Squat deep, throw ball to target. Catch and repeat fluidly.' },
        ],
      };
      break;
      
    case 'circuit':
      title = 'Hyrox Circuit Training';
      description = 'High-intensity circuit for race conditioning';
      // AMRAP duration adjusted by fitness: beginner 25min, intermediate 30min, advanced/elite 35min
      const amrapDuration = fitnessLevel === 'beginner' ? 25 : fitnessLevel === 'intermediate' ? 30 : 35;
      // Rest between rounds: beginner 45s, intermediate 30s, advanced/elite 20s
      const restBetweenRounds = fitnessLevel === 'beginner' ? 45 : fitnessLevel === 'intermediate' ? 30 : 20;
      mainBlock = {
        name: 'Main Set - Circuit',
        steps: [
          { 
            name: `AMRAP ${amrapDuration} min`, 
            notes: `Complete as many rounds as possible. Rest ${restBetweenRounds}s between rounds as needed.`, 
            intensity: 'hard',
            circuitSteps: [
              { name: 'Ski Erg', distance: '250m', pace: getSkiPace('hard'), intensity: 'hard', description: 'Pull handles down with straight arms. Drive with core and hips.' },
              { name: 'Wall Balls', reps: '15', notes: weights.wallBall, intensity: 'hard', description: 'Squat deep, throw ball to target. Catch and repeat fluidly.' },
              { name: 'Row', distance: '250m', pace: getRowPace('hard'), intensity: 'hard', description: 'Drive with legs first, then pull with arms. Return controlled.' },
              { name: 'Burpee Broad Jumps', reps: '10', intensity: 'hard', description: 'Drop to floor, chest down. Jump up and forward, repeat.' },
              { name: 'Farmers Carry', distance: '50m', notes: weights.farmersCarry, intensity: 'hard', description: 'Grip heavy weights at sides. Walk tall, shoulders back.' },
              { name: 'Lunges', reps: '20', notes: weights.lunges, intensity: 'hard', description: 'Hold weight, step and drop knee. Alternate legs forward.' },
            ]
          },
        ],
      };
      break;
      
    case 'endurance-mix':
      title = 'Hyrox Endurance Mix';
      description = 'Mixed endurance with running and stations';
      mainBlock = {
        name: 'Main Set - Endurance Mix',
        steps: [
          { name: 'Run', distance: '2km', pace: getRunPace('easy'), intensity: 'moderate', notes: 'Steady aerobic effort', description: 'Easy conversational pace, focus on form.' },
          { name: 'Ski Erg', distance: '1000m', pace: getSkiPace('easy'), intensity: 'moderate', description: 'Pull handles down with straight arms. Drive with core and hips.' },
          { name: 'Run', distance: '1km', pace: getRunPace('tempo'), intensity: 'hard', description: 'Maintain steady pace, control breathing throughout.' },
          { name: 'Row', distance: '1000m', pace: getRowPace('easy'), intensity: 'moderate', description: 'Drive with legs first, then pull with arms. Return controlled.' },
          { name: 'Run', distance: '1km', pace: getRunPace('easy'), intensity: 'moderate', description: 'Easy conversational pace, focus on form.' },
          { name: 'Wall Balls', sets: 2, reps: '30', notes: weights.wallBall, rest: '60s', intensity: 'hard', description: 'Squat deep, throw ball to target. Catch and repeat fluidly.' },
          { name: 'Farmers Carry', distance: '200m', notes: `${weights.farmersCarry}, unbroken if possible`, intensity: 'hard', description: 'Grip heavy weights at sides. Walk tall, shoulders back.' },
        ],
      };
      break;
      
    default:
      title = 'Hyrox Training';
      description = 'Mixed Hyrox workout';
      mainBlock = { name: 'Main Set', steps: [] };
  }
  
  return { blocks: [warmupBlock, mainBlock, cooldownBlock], title, description };
}

function buildStrengthWorkout(
  focus: 'upper' | 'lower' | 'full' | 'power' | 'hyrox-functional',
  duration: number,
  fitnessLevel: string,
  gender: 'male' | 'female',
  category: 'open' | 'pro'
): { blocks: WorkoutBlock[]; title: string; description: string } {
  
  const sets = fitnessLevel === 'beginner' ? 3 : fitnessLevel === 'intermediate' ? 4 : 5;
  const hyroxWeights = getHyroxWeights(gender, category);
  const gymWeights = getGymWeights(gender, fitnessLevel);
  
  const warmupBlock: WorkoutBlock = {
    name: 'Warm-up',
    steps: [
      { name: 'Cardio', duration: '5 min', notes: 'Row, bike, or jump rope', intensity: 'recovery', description: 'Light activity to raise heart rate and warm muscles.' },
      { name: 'Dynamic stretching', duration: '5 min', notes: "Target muscles for today's session", intensity: 'recovery', description: 'Move joints through full range of motion.' },
      { name: 'Activation', duration: '5 min', notes: 'Light sets of main movements', intensity: 'easy', description: 'Empty bar or light weight to prime the movement.' },
    ],
  };
  
  const cooldownBlock: WorkoutBlock = {
    name: 'Cool-down',
    steps: [
      { name: 'Light cardio', duration: '5 min', intensity: 'recovery', description: 'Gradually lower heart rate with easy movement.' },
      { name: 'Static stretching', duration: '5-10 min', notes: 'Hold each stretch 30-60s', intensity: 'recovery', description: 'Hold each stretch. Relax into it, no bouncing.' },
    ],
  };
  
  let mainBlock: WorkoutBlock;
  let title: string;
  let description: string;
  
  switch (focus) {
    case 'upper':
      title = 'Upper Body Strength';
      description = 'Push and pull development';
      mainBlock = {
        name: 'Main Set',
        steps: [
          { name: 'Pull-ups or Lat Pulldown', sets, reps: '8-12', rest: '90s', notes: 'Full range of motion', intensity: 'hard', description: 'Hang from bar, pull chest to bar. Lower with control.' },
          { name: 'Dumbbell Bench Press', sets, reps: '10-12', rest: '90s', notes: gymWeights.benchPress, intensity: 'hard', description: 'Lie flat, press weights up. Keep shoulder blades squeezed.' },
          { name: 'Bent Over Rows', sets, reps: '10 each arm', rest: '60s', notes: gymWeights.bentOverRow, intensity: 'moderate', description: 'Hinge at hips, pull weight to hip. Keep back flat.' },
          { name: 'Overhead Press', sets: sets - 1, reps: '10-12', rest: '60s', notes: gymWeights.overheadPress, intensity: 'hard', description: 'Press weight overhead. Lock arms at top, core tight.' },
          { name: 'Face Pulls', sets: 3, reps: '15', rest: '45s', notes: 'Shoulder health', intensity: 'moderate', description: 'Pull rope to face, elbows high. Squeeze shoulder blades.' },
          { name: 'Tricep Dips', sets: 3, reps: '12-15', rest: '45s', intensity: 'moderate', description: 'Lower body by bending elbows. Push back up to straight arms.' },
        ],
      };
      break;
      
    case 'lower':
      title = 'Lower Body Power';
      description = 'Leg strength and explosiveness';
      mainBlock = {
        name: 'Main Set',
        steps: [
          { name: 'Back Squats', sets, reps: '6-8', rest: '2 min', notes: gymWeights.squat, intensity: 'hard', description: 'Bar on upper back. Sit back and down, knees track toes.' },
          { name: 'Romanian Deadlifts', sets, reps: '8-10', rest: '90s', notes: gymWeights.romanianDeadlift, intensity: 'hard', description: 'Hinge at hips, lower bar along legs. Keep back straight.' },
          { name: 'Walking Lunges', sets: sets - 1, reps: '12 each leg', rest: '60s', notes: hyroxWeights.lunges, intensity: 'moderate', description: 'Step forward, drop back knee. Push through front heel.' },
          { name: 'Box Jumps', sets: 3, reps: '8', rest: '60s', notes: 'Step down, explode up', intensity: 'hard', description: 'Jump onto box with both feet. Land softly, stand tall.' },
          { name: 'Calf Raises', sets: 4, reps: '15', rest: '45s', intensity: 'moderate', description: 'Rise onto toes, pause at top. Lower slowly with control.' },
          { name: 'Core - Plank', sets: 3, duration: '45-60s', rest: '30s', intensity: 'moderate', description: 'Hold straight line from head to heels. Engage core tight.' },
        ],
      };
      break;
      
    case 'full':
      title = 'Full Body Strength';
      description = 'Complete body conditioning';
      mainBlock = {
        name: 'Main Set',
        steps: [
          { name: 'Deadlifts', sets, reps: '5-6', rest: '2 min', notes: gymWeights.deadlift, intensity: 'hard', description: 'Grip bar, drive through heels. Keep bar close, back flat.' },
          { name: 'Push-ups or Bench Press', sets: sets - 1, reps: '12-15', rest: '60s', notes: gymWeights.benchPress, intensity: 'moderate', description: 'Lower chest to floor/bar. Push up with arms extended.' },
          { name: 'Goblet Squats', sets: sets - 1, reps: '12', rest: '60s', notes: gymWeights.gobletSquat, intensity: 'moderate', description: 'Hold weight at chest. Squat deep, keep chest up.' },
          { name: 'Kettlebell Swings', sets: 4, reps: '15', rest: '45s', notes: gymWeights.kettlebellSwing, intensity: 'hard', description: 'Hinge and snap hips forward. Let arms swing naturally.' },
          { name: 'Bent Over Rows', sets: 3, reps: '10', rest: '60s', notes: gymWeights.bentOverRow, intensity: 'moderate', description: 'Hinge at hips, pull weight to hip. Keep back flat.' },
          { name: 'Farmers Carry', sets: 3, distance: '40m', notes: hyroxWeights.farmersCarry, rest: '60s', intensity: 'hard', description: 'Grip heavy weights at sides. Walk tall, shoulders back.' },
        ],
      };
      break;
      
    case 'power':
      title = 'Power & Explosiveness';
      description = 'Athletic power development';
      mainBlock = {
        name: 'Main Set',
        steps: [
          { name: 'Power Cleans', sets: 4, reps: '5', rest: '2 min', notes: gymWeights.powerClean, intensity: 'max', description: 'Pull bar explosively, catch at shoulders. Extend hips fast.' },
          { name: 'Box Jumps', sets: 4, reps: '6', rest: '90s', notes: 'Maximum height, step down', intensity: 'hard', description: 'Jump onto box with both feet. Land softly, stand tall.' },
          { name: 'Medicine Ball Slams', sets: 4, reps: '10', rest: '60s', intensity: 'hard', description: 'Lift ball overhead, slam down hard. Use whole body.' },
          { name: 'Broad Jumps', sets: 4, reps: '5', rest: '60s', intensity: 'hard', description: 'Swing arms, jump forward max distance. Land soft.' },
          { name: 'Plyo Push-ups', sets: 3, reps: '8', rest: '60s', intensity: 'hard', description: 'Explosive push-up, hands leave floor. Land soft, repeat.' },
          { name: 'Sled Push', sets: 4, distance: '25m', notes: hyroxWeights.sledPush, rest: '90s', intensity: 'max', description: 'Drive through legs, keep arms straight. Stay low, push hard.' },
        ],
      };
      break;
      
    case 'hyrox-functional':
      title = 'Hyrox Functional Strength';
      description = 'Race-specific functional movements';
      mainBlock = {
        name: 'Main Set',
        steps: [
          { name: 'Farmers Carry', sets: 4, distance: '100m', notes: hyroxWeights.farmersCarry, rest: '90s', intensity: 'hard', description: 'Grip heavy weights at sides. Walk tall, shoulders back.' },
          { name: 'Wall Balls', sets: 4, reps: '20', notes: hyroxWeights.wallBall, rest: '60s', intensity: 'hard', description: 'Squat deep, throw ball to target. Catch and repeat fluidly.' },
          { name: 'Weighted Lunges', sets: 4, distance: '25m', notes: hyroxWeights.lunges, rest: '60s', intensity: 'hard', description: 'Hold weight, step and drop knee. Alternate legs forward.' },
          { name: 'Sled Push technique', sets: 3, distance: '25m', notes: hyroxWeights.sledPush, rest: '90s', intensity: 'hard', description: 'Drive through legs, keep arms straight. Stay low, push hard.' },
          { name: 'Burpee Broad Jump practice', sets: 3, reps: '15', rest: '60s', notes: 'Maintain rhythm', intensity: 'hard', description: 'Drop to floor, chest down. Jump up and forward, repeat.' },
          { name: 'Core circuit', sets: 2, notes: '30s plank, 30s side plank each side, 20 hollow rocks', rest: '60s', intensity: 'moderate', description: 'Rotate through core exercises with minimal rest.' },
        ],
      };
      break;
      
    default:
      title = 'Strength Training';
      description = 'General strength work';
      mainBlock = { name: 'Main Set', steps: [] };
  }
  
  return { blocks: [warmupBlock, mainBlock, cooldownBlock], title, description };
}

function buildRecoveryWorkout(): { blocks: WorkoutBlock[]; title: string; description: string } {
  return {
    title: 'Active Recovery',
    description: 'Restore and regenerate',
    blocks: [
      {
        name: 'Movement',
        steps: [
          { name: 'Easy walk or bike', duration: '15-20 min', intensity: 'recovery', notes: 'Keep heart rate very low', description: 'Very light activity. Focus on relaxed breathing.' },
        ],
      },
      {
        name: 'Mobility',
        steps: [
          { name: 'Hip openers', duration: '5 min', notes: '90/90 stretch, pigeon pose', intensity: 'recovery', description: 'Hold stretches gently. Breathe into tight spots.' },
          { name: 'Thoracic spine mobility', duration: '5 min', notes: 'Cat-cow, thread the needle', intensity: 'recovery', description: 'Move slowly through each position. Feel spine release.' },
          { name: 'Shoulder mobility', duration: '5 min', notes: 'Wall slides, band pull-aparts', intensity: 'recovery', description: 'Gentle movements, focus on range of motion.' },
        ],
      },
      {
        name: 'Recovery',
        steps: [
          { name: 'Foam rolling', duration: '10 min', notes: 'Target tight areas: quads, IT band, back', intensity: 'recovery', description: 'Roll slowly over muscles. Pause on tender spots.' },
          { name: 'Static stretching', duration: '10 min', notes: 'Hold each stretch 60s, breathe deeply', intensity: 'recovery', description: 'Hold each stretch. Relax into it, no bouncing.' },
        ],
      },
    ],
  };
}

function buildRaceDayWorkout(
  gender: 'male' | 'female',
  category: 'open' | 'pro',
  trainingPaces: TrainingPaces | null,
  ergPaces: ErgPaces | null
): { blocks: WorkoutBlock[]; title: string; description: string } {
  const weights = getHyroxWeights(gender, category);
  
  const getRunPace = (zone: 'easy' | 'tempo'): string => {
    if (!trainingPaces) return zone === 'easy' ? 'Easy jog' : 'Race pace effort';
    return zone === 'easy' ? trainingPaces.easy : trainingPaces.tempo;
  };

  const getSkiPace = (): string => {
    if (!ergPaces) return 'Race pace';
    return ergPaces.skiErgMax;
  };

  return {
    title: 'Race Day',
    description: 'Give it your all - this is what you trained for!',
    blocks: [
      {
        name: 'Pre-Race Warm-up',
        steps: [
          { name: 'Light jog', duration: '10 min', pace: getRunPace('easy'), intensity: 'recovery', notes: 'Get blood flowing, stay relaxed' },
          { name: 'Dynamic stretching', duration: '5 min', notes: 'Leg swings, arm circles, hip rotations', intensity: 'recovery' },
          { name: 'Movement activation', duration: '5 min', notes: '10 air squats, 5 lunges each leg, 5 push-ups', intensity: 'easy' },
          { name: 'Short accelerations', duration: '3 min', notes: '3x20m build-ups to race pace, full recovery between', intensity: 'moderate' },
          { name: 'Mental focus', duration: '2 min', notes: 'Deep breathing, visualize your race plan and pacing', intensity: 'recovery' },
        ],
      },
      {
        name: 'Race',
        steps: [
          { name: 'Run 1', distance: '1km', pace: getRunPace('tempo'), intensity: 'hard', notes: 'Start controlled, find your rhythm' },
          { name: 'Ski Erg', distance: '1000m', pace: getSkiPace(), intensity: 'hard', notes: 'Consistent pulls, drive with hips' },
          { name: 'Run 2', distance: '1km', intensity: 'hard' },
          { name: 'Sled Push', distance: '50m', notes: weights.sledPush, intensity: 'max' },
          { name: 'Run 3', distance: '1km', intensity: 'hard' },
          { name: 'Sled Pull', distance: '50m', notes: weights.sledPull, intensity: 'max' },
          { name: 'Run 4', distance: '1km', intensity: 'hard' },
          { name: 'Burpee Broad Jumps', reps: '80m', intensity: 'hard', notes: 'Steady rhythm, control your breathing' },
          { name: 'Run 5', distance: '1km', intensity: 'hard' },
          { name: 'Rowing', distance: '1000m', intensity: 'hard', notes: 'Power through the legs, stay efficient' },
          { name: 'Run 6', distance: '1km', intensity: 'hard' },
          { name: 'Farmers Carry', distance: '200m', notes: weights.farmersCarry, intensity: 'hard' },
          { name: 'Run 7', distance: '1km', intensity: 'hard' },
          { name: 'Sandbag Lunges', distance: '100m', notes: weights.lunges, intensity: 'hard' },
          { name: 'Run 8 - Final Push', distance: '1km', intensity: 'max', notes: 'Leave it all on the course!' },
          { name: 'Wall Balls', reps: '100', notes: weights.wallBall, intensity: 'max', rest: 'Finish strong!' },
        ],
      },
      {
        name: 'Post-Race Cool-down',
        steps: [
          { name: 'Walk', duration: '10 min', intensity: 'recovery', notes: 'Keep moving, let heart rate settle' },
          { name: 'Hydrate & refuel', notes: 'Drink water/electrolytes, eat carbs + protein within 30 min', intensity: 'recovery' },
          { name: 'Light stretching', duration: '10 min', notes: 'Gentle stretches for legs, back, shoulders', intensity: 'recovery' },
        ],
      },
      {
        name: 'Race Strategy Tips',
        steps: [
          { name: 'Pacing', notes: 'Start conservative - you have 8 runs! Save energy for second half.', intensity: 'recovery' },
          { name: 'Transitions', notes: 'Practice quick transitions. Have a plan for each station.', intensity: 'recovery' },
          { name: 'Mental game', notes: 'Break race into segments. Focus only on current station.', intensity: 'recovery' },
          { name: 'Nutrition', notes: 'Light breakfast 2-3h before. Caffeine 30-45min before if used to it.', intensity: 'recovery' },
          { name: 'Equipment', notes: 'Wear tested shoes and clothes. Bring extra socks if needed.', intensity: 'recovery' },
        ],
      },
    ],
  };
}

function buildTaperWorkout(
  type: 'easy-taper' | 'rest-before-race',
  trainingPaces: TrainingPaces | null
): { blocks: WorkoutBlock[]; title: string; description: string } {
  const getRunPace = (): string => {
    if (!trainingPaces) return 'Very easy pace';
    return trainingPaces.easy;
  };

  if (type === 'rest-before-race') {
    return {
      title: 'Pre-Race Rest',
      description: 'Complete rest - save energy for race day',
      blocks: [
        {
          name: 'Rest Day',
          steps: [
          { name: 'Complete rest', notes: 'No training today. Focus on mental preparation.', intensity: 'recovery' },
          { name: 'Light walking only', duration: '15-20 min', notes: 'If you feel restless, a gentle walk is fine', intensity: 'recovery' },
          { name: 'Race prep', notes: 'Prepare race gear, review race plan, visualize success', intensity: 'recovery' },
          { name: 'Early sleep', notes: 'Get to bed early, aim for 8+ hours of sleep', intensity: 'recovery' },
          ],
        },
      ],
    };
  }

  return {
    title: 'Easy Taper Run',
    description: 'Light movement to stay fresh for race day',
    blocks: [
      {
        name: 'Easy Session',
        steps: [
          { name: 'Very easy jog', duration: '20-25 min', pace: getRunPace(), intensity: 'recovery', notes: 'Keep effort very light' },
          { name: 'Dynamic stretches', duration: '5 min', notes: 'Light leg swings, easy mobility', intensity: 'recovery' },
          { name: 'Strides', sets: 3, distance: '80m', notes: 'Relaxed accelerations at 80% effort', rest: 'Full recovery walk back', intensity: 'moderate' },
          { name: 'Cool-down walk', duration: '5 min', intensity: 'recovery' },
        ],
      },
    ],
  };
}

// ===== MAIN GENERATOR =====


export function generateTrainingPlan(profile: UserProfile, config: TrainingPlanConfig): TrainingPlan[] {
  const plans: TrainingPlan[] = [];
  const weeksToGenerate = Math.min(config.weeksUntilRace || 12, 16);
  const startDate = startOfDay(new Date());

  // Week structure: week 1 starts today and ends Sunday; week 2+ runs Monday-Sunday
  const startDayOfWeek = startDate.getDay(); // 0 = Sunday, 1 = Monday, ... 6 = Saturday
  const daysInWeek1 = startDayOfWeek === 0 ? 1 : 7 - startDayOfWeek + 1; // days until and including Sunday

  // Race day: Saturday of the final week (if user picked Sunday, use that weekend's Saturday)
  const lastWeekSunday = addDays(startDate, (daysInWeek1 - 1) + (weeksToGenerate - 1) * 7);
  const defaultRaceSaturday = addDays(lastWeekSunday, -1);

  const raceDate = (() => {
    if (config.raceDate) {
      const selected = startOfDay(config.raceDate);
      const day = selected.getDay();
      if (day === 0) return addDays(selected, -1); // Sunday -> Saturday
      if (day === 6) return selected; // Saturday
      return defaultRaceSaturday; // enforce weekend-only
    }
    return defaultRaceSaturday;
  })();

  const dayBeforeRace = addDays(raceDate, -1); // Friday
  const dayAfterRace = addDays(raceDate, 1); // Sunday
  
  const trainingPaces = profile.runningPBs ? calculateTrainingPaces(profile.runningPBs) : null;
  const ergPaces = profile.stationTimes ? calculateErgPaces(profile.stationTimes) : null;
  
  // Use the appropriate PB based on category
  const hyroxPB = config.category === 'pro' ? profile.hyroxProPB : profile.hyroxOpenPB;
  
  let fitnessLevel = 'intermediate';
  if (hyroxPB) {
    const pbMinutes = hyroxPB / 60;
    if (pbMinutes < 65) fitnessLevel = 'elite';
    else if (pbMinutes < 75) fitnessLevel = 'advanced';
    else if (pbMinutes > 100) fitnessLevel = 'beginner';
  }
  
  let fitnessMultiplier = {
    beginner: 0.75,
    intermediate: 0.9,
    advanced: 1.0,
    elite: 1.1,
  }[fitnessLevel] || 0.9;
  
  if (config.category === 'pro') {
    fitnessMultiplier *= 1.05;
  }

  // IMPROVED: Better workout distribution with more variety
  // Rules:
  // - 7 days/week: No recovery days except during tapering
  // - Other availability: Max 1 rest day, convert extra rest to recovery
  const getWeeklyWorkoutSchedule = (days: number, weekPhase: 'base' | 'build' | 'peak', weekNum: number, isTaperWeek: boolean = false): string[] => {
    // Rotate workouts based on week number to ensure variety
    const rotation = weekNum % 3;
    
    if (days === 3) {
      // 3 training days, 1 rest day, 3 recovery days
      const schedules = [
        ['hyrox-stations', 'recovery', 'strength-lower', 'recovery', 'aerobic', 'recovery', 'rest'],
        ['strength-full', 'recovery', 'hyrox-circuit', 'recovery', 'long', 'recovery', 'rest'],
        ['hyrox-endurance', 'recovery', 'strength-functional', 'recovery', 'tempo', 'recovery', 'rest'],
      ];
      return schedules[rotation];
    }
    
    if (days === 4) {
      // 4 training days, 1 rest day, 2 recovery days
      const schedules = [
        ['hyrox-stations', 'recovery', 'strength-lower', 'recovery', 'aerobic', 'rest', 'hyrox-circuit'],
        ['strength-full', 'recovery', 'hyrox-endurance', 'recovery', 'tempo', 'rest', 'strength-functional'],
        ['hyrox-circuit', 'recovery', 'strength-upper', 'recovery', 'long', 'rest', 'hyrox-stations'],
      ];
      return schedules[rotation];
    }
    
    if (days === 5) {
      // 5 training days, 1 rest day, 1 recovery day
      const schedules = [
        ['hyrox-stations', 'recovery', 'strength-lower', 'aerobic', 'rest', 'hyrox-circuit', 'easy'],
        ['strength-full', 'recovery', 'hyrox-endurance', 'strength-upper', 'rest', 'tempo', 'long'],
        ['hyrox-circuit', 'recovery', 'strength-functional', 'fartlek', 'rest', 'hyrox-stations', 'easy'],
      ];
      return schedules[rotation];
    }
    
    if (days === 6) {
      // 6 training days, 1 rest day, 0 recovery days
      const schedules = [
        ['hyrox-stations', 'strength-lower', 'easy', 'rest', 'hyrox-circuit', 'strength-upper', 'aerobic'],
        ['strength-full', 'hyrox-endurance', 'easy', 'rest', 'tempo', 'strength-functional', 'hyrox-stations'],
        ['hyrox-circuit', 'strength-lower', 'easy', 'rest', 'hyrox-endurance', 'strength-power', 'long'],
      ];
      return schedules[rotation];
    }
    
    // 7 days - NO rest or recovery except during taper week
    if (isTaperWeek) {
      // During taper, add 1 recovery day
      const schedules = [
        ['hyrox-stations', 'strength-lower', 'easy', 'hyrox-circuit', 'strength-upper', 'aerobic', 'recovery'],
        ['strength-full', 'hyrox-endurance', 'easy', 'strength-functional', 'tempo', 'hyrox-stations', 'recovery'],
        ['hyrox-circuit', 'strength-lower', 'easy', 'hyrox-endurance', 'strength-power', 'fartlek', 'recovery'],
      ];
      return schedules[rotation];
    }
    
    // Normal 7-day week: All training, no recovery
    const schedules = [
      ['hyrox-stations', 'strength-lower', 'easy', 'hyrox-circuit', 'strength-upper', 'aerobic', 'long'],
      ['strength-full', 'hyrox-endurance', 'fartlek', 'strength-functional', 'tempo', 'hyrox-stations', 'easy'],
      ['hyrox-circuit', 'strength-lower', 'aerobic', 'hyrox-endurance', 'strength-power', 'fartlek', 'long'],
    ];
    return schedules[rotation];
  };

  const baseDurations: Record<number, { run: number; strength: number; hyrox: number }> = {
    3: { run: 40, strength: 45, hyrox: 55 },
    4: { run: 45, strength: 50, hyrox: 60 },
    5: { run: 45, strength: 50, hyrox: 60 },
    6: { run: 50, strength: 50, hyrox: 60 },
    7: { run: 45, strength: 45, hyrox: 55 },
  };

  const durations = baseDurations[config.weeklyAvailability];
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  // Helper to check if a date matches race-related days
  const isSameDate = (d1: Date, d2: Date): boolean => {
    return d1.getFullYear() === d2.getFullYear() && 
           d1.getMonth() === d2.getMonth() && 
           d1.getDate() === d2.getDate();
  };

  for (let week = 1; week <= weeksToGenerate; week++) {
    const isRecoveryWeek = week % 4 === 0;
    const isTaperWeek = week >= weeksToGenerate - 1; // Last 2 weeks before race
    const weekMultiplier = isRecoveryWeek ? 0.65 : isTaperWeek ? 0.7 : 1 + (week * 0.02);
    
    const weekPhase = week / weeksToGenerate <= 0.3 ? 'base' : week / weeksToGenerate <= 0.8 ? 'build' : 'peak';
    
    const workouts: Workout[] = [];
    const weekSchedule = getWeeklyWorkoutSchedule(config.weeklyAvailability, weekPhase, week, isTaperWeek);
    
    // Week 1 starts on startDate, subsequent weeks start on the following Monday
    let weekStartDate: Date;
    let daysInThisWeek: number;
    
    if (week === 1) {
      weekStartDate = startDate;
      daysInThisWeek = daysInWeek1;
    } else {
      // Week 2+ starts on the Monday after week 1's Sunday
      weekStartDate = addDays(startDate, daysInWeek1 + (week - 2) * 7);
      daysInThisWeek = 7;
    }

    // Only iterate through the actual days in this week
    for (let dayOffset = 0; dayOffset < daysInThisWeek; dayOffset++) {
      const workoutDate = addDays(weekStartDate, dayOffset);
      // Map dayOffset to the schedule index based on what day of week it is
      const actualDayOfWeek = workoutDate.getDay(); // 0 = Sunday, 6 = Saturday
      // Convert to Monday-first index for schedule lookup (Mon=0, Tue=1, ..., Sun=6)
      const scheduleIndex = actualDayOfWeek === 0 ? 6 : actualDayOfWeek - 1;
      const workoutType = weekSchedule[scheduleIndex] || 'rest';
      // Get actual day name from the date
      const day = dayNames[workoutDate.getDay()];
      let workout: Workout;

      // Race-week overrides (final weekend: Fri rest, Sat race, Sun rest)
      const isRaceDay = isSameDate(workoutDate, raceDate);
      const isDayBeforeRace = isSameDate(workoutDate, dayBeforeRace); // Friday
      const isDayAfterRace = isSameDate(workoutDate, dayAfterRace); // Sunday

      if (isRaceDay) {
        // Race day workout
        const raceData = buildRaceDayWorkout(profile.gender, config.category, trainingPaces, ergPaces);
        workout = {
          id: `w${week}-${dayOffset + 1}`,
          day,
          date: workoutDate,
          type: 'hyrox-specific',
          title: raceData.title,
          duration: 90,
          description: raceData.description,
          intensity: 'max',
          blocks: raceData.blocks,
        };
      } else if (isDayBeforeRace) {
        // Friday - Rest day before race
        const taperData = buildTaperWorkout('rest-before-race', trainingPaces);
        workout = {
          id: `w${week}-${dayOffset + 1}`,
          day,
          date: workoutDate,
          type: 'rest',
          title: taperData.title,
          duration: 0,
          description: taperData.description,
          intensity: 'low',
          blocks: taperData.blocks,
        };
      } else if (isDayAfterRace) {
        // Sunday - Rest day after race
        workout = {
          id: `w${week}-${dayOffset + 1}`,
          day,
          date: workoutDate,
          type: 'rest',
          title: 'Rest Day',
          duration: 0,
          description: 'Complete rest for optimal recovery',
          intensity: 'low',
          blocks: [
            {
              name: 'Rest & Recovery',
              steps: [
                { name: 'Complete rest', notes: 'No structured training. Focus on sleep, nutrition, and hydration.' },
                { name: 'Optional light walking', duration: '20-30 min', notes: 'Only if you feel restless' },
              ],
            },
          ],
        };
      } else if (workoutType === 'rest') {
        workout = {
          id: `w${week}-${dayOffset + 1}`,
          day,
          date: workoutDate,
          type: 'rest',
          title: 'Rest Day',
          duration: 0,
          description: 'Complete rest for optimal recovery',
          intensity: 'low',
          blocks: [
            {
              name: 'Rest & Recovery',
              steps: [
                { name: 'Complete rest', notes: 'No structured training. Focus on sleep, nutrition, and hydration.' },
                { name: 'Optional light walking', duration: '20-30 min', notes: 'Only if you feel restless' },
              ],
            },
          ],
        };
      } else if (workoutType === 'recovery') {
        const recoveryData = buildRecoveryWorkout();
        workout = {
          id: `w${week}-${dayOffset + 1}`,
          day,
          date: workoutDate,
          type: 'recovery',
          title: recoveryData.title,
          duration: 45,
          description: recoveryData.description,
          intensity: 'low',
          blocks: recoveryData.blocks,
        };
      } else if (workoutType === 'easy') {
        const runDuration = Math.round(durations.run * 0.7 * weekMultiplier * fitnessMultiplier);
        const runData = buildRunWorkout('easy', runDuration, trainingPaces, fitnessLevel);
        workout = {
          id: `w${week}-${dayOffset + 1}`,
          day,
          date: workoutDate,
          type: 'run',
          title: runData.title,
          duration: runDuration,
          description: runData.description,
          intensity: runData.intensity,
          paceGuidance: runData.paceGuidance,
          blocks: runData.blocks,
        };
      } else if (workoutType === 'aerobic') {
        const runDuration = Math.round(durations.run * weekMultiplier * fitnessMultiplier);
        const runData = buildRunWorkout('aerobic', runDuration, trainingPaces, fitnessLevel);
        workout = {
          id: `w${week}-${dayOffset + 1}`,
          day,
          date: workoutDate,
          type: 'run',
          title: runData.title,
          duration: runDuration,
          description: runData.description,
          intensity: runData.intensity,
          paceGuidance: runData.paceGuidance,
          blocks: runData.blocks,
        };
      } else if (workoutType === 'tempo') {
        const runDuration = Math.round(durations.run * weekMultiplier * fitnessMultiplier);
        const runData = buildRunWorkout('tempo', runDuration, trainingPaces, fitnessLevel);
        workout = {
          id: `w${week}-${dayOffset + 1}`,
          day,
          date: workoutDate,
          type: 'run',
          title: runData.title,
          duration: runDuration,
          description: runData.description,
          intensity: runData.intensity,
          paceGuidance: runData.paceGuidance,
          blocks: runData.blocks,
        };
      } else if (workoutType === 'long') {
        const longDuration = Math.round(durations.run * 1.6 * weekMultiplier * fitnessMultiplier);
        const runData = buildRunWorkout('long', longDuration, trainingPaces, fitnessLevel);
        workout = {
          id: `w${week}-${dayOffset + 1}`,
          day,
          date: workoutDate,
          type: 'run',
          title: runData.title,
          duration: longDuration,
          description: runData.description,
          intensity: runData.intensity,
          paceGuidance: runData.paceGuidance,
          blocks: runData.blocks,
        };
      } else if (workoutType === 'fartlek') {
        const runDuration = Math.round(durations.run * weekMultiplier * fitnessMultiplier);
        const runData = buildRunWorkout('fartlek', runDuration, trainingPaces, fitnessLevel);
        workout = {
          id: `w${week}-${dayOffset + 1}`,
          day,
          date: workoutDate,
          type: 'run',
          title: runData.title,
          duration: runDuration,
          description: runData.description,
          intensity: runData.intensity,
          paceGuidance: runData.paceGuidance,
          blocks: runData.blocks,
        };
      } else if (workoutType.startsWith('hyrox')) {
        const hyroxType = workoutType === 'hyrox-stations' ? 'stations' 
          : workoutType === 'hyrox-circuit' ? 'circuit'
          : workoutType === 'hyrox-endurance' ? 'endurance-mix'
          : weekPhase === 'peak' ? 'race-prep' : 'stations';
        const hyroxDuration = Math.round(durations.hyrox * weekMultiplier * fitnessMultiplier);
        const hyroxData = buildHyroxWorkout(hyroxType, hyroxDuration, ergPaces, trainingPaces, weekPhase, profile.gender, config.category, fitnessLevel);
        workout = {
          id: `w${week}-${dayOffset + 1}`,
          day,
          date: workoutDate,
          type: 'hyrox-specific',
          title: hyroxData.title,
          duration: hyroxDuration,
          description: hyroxData.description,
          intensity: 'high',
          blocks: hyroxData.blocks,
        };
      } else if (workoutType.startsWith('strength')) {
        const focus = workoutType === 'strength-lower' ? 'lower'
          : workoutType === 'strength-upper' ? 'upper'
          : workoutType === 'strength-power' ? 'power'
          : workoutType === 'strength-functional' ? 'hyrox-functional'
          : 'full';
        const strengthDuration = Math.round(durations.strength * weekMultiplier * fitnessMultiplier);
        const strengthData = buildStrengthWorkout(focus, strengthDuration, fitnessLevel, profile.gender, config.category);
        workout = {
          id: `w${week}-${dayOffset + 1}`,
          day,
          date: workoutDate,
          type: 'strength',
          title: strengthData.title,
          duration: strengthDuration,
          description: strengthData.description,
          intensity: focus === 'power' ? 'high' : 'moderate',
          blocks: strengthData.blocks,
        };
      } else if (workoutType === 'recovery') {
        // Active recovery day
        const recoveryData = buildRecoveryWorkout();
        workout = {
          id: `w${week}-${dayOffset + 1}`,
          day,
          date: workoutDate,
          type: 'recovery',
          title: recoveryData.title,
          duration: 30,
          description: recoveryData.description,
          intensity: 'low',
          blocks: recoveryData.blocks,
        };
      } else if (workoutType === 'rest') {
        // Complete rest day
        workout = {
          id: `w${week}-${dayOffset + 1}`,
          day,
          date: workoutDate,
          type: 'rest',
          title: 'Rest Day',
          duration: 0,
          description: 'Complete rest',
          intensity: 'low',
          blocks: [{ name: 'Rest', steps: [{ name: 'Complete rest', notes: 'No training today' }] }],
        };
      } else {
        // Default to rest for unrecognized types
        workout = {
          id: `w${week}-${dayOffset + 1}`,
          day,
          date: workoutDate,
          type: 'rest',
          title: 'Rest Day',
          duration: 0,
          description: 'Complete rest',
          intensity: 'low',
          blocks: [{ name: 'Rest', steps: [{ name: 'Complete rest', notes: 'No training today' }] }],
        };
      }
      
      workouts.push(workout);
    }

    const totalVolume = workouts.reduce((sum, w) => sum + w.duration, 0);

    // Sort workouts by date to maintain correct order
    plans.push({
      id: `plan-week-${week}`,
      weekNumber: week,
      focus: getFocusForWeek(week, weeksToGenerate),
      workouts: workouts.sort((a, b) => a.date.getTime() - b.date.getTime()),
      totalVolume,
      notes: getNotesForWeek(week, isRecoveryWeek),
      startDate: weekStartDate,
    });
  }

  return plans;
}

function getFocusForWeek(week: number, totalWeeks: number): string {
  const phase = week / totalWeeks;
  
  if (phase <= 0.3) return 'Base Building';
  if (phase <= 0.6) return 'Strength & Endurance';
  if (phase <= 0.85) return 'Race Specific';
  return 'Taper & Peak';
}

function getNotesForWeek(week: number, isRecovery: boolean): string {
  if (isRecovery) {
    return 'Recovery week - reduce intensity and focus on technique. Listen to your body.';
  }
  
  if (week === 1) {
    return 'Focus on learning the movements and establishing good habits this week.';
  }
  
  return 'Push hard but prioritize recovery. Nutrition and sleep are crucial for adaptation.';
}
