import { UserProfile, TrainingPlan, Workout, Exercise } from '@/types/training';

const hyroxExercises: Record<string, Exercise[]> = {
  skiErg: [
    { name: 'Ski Erg Intervals', duration: '8x1min', notes: 'Max effort with 1min rest' },
    { name: 'Ski Erg Steady', duration: '15min', notes: 'Moderate pace, focus on technique' },
  ],
  sled: [
    { name: 'Sled Push', sets: 6, reps: '25m', notes: 'Heavy load, walk back recovery' },
    { name: 'Sled Pull', sets: 6, reps: '25m', notes: 'Arm over arm technique' },
  ],
  burpees: [
    { name: 'Burpee Broad Jumps', sets: 5, reps: '10', notes: 'Explosive movement' },
    { name: 'Chest-to-Ground Burpees', sets: 4, reps: '15', notes: 'Race pace' },
  ],
  rowing: [
    { name: 'Row Intervals', duration: '6x500m', notes: 'Sub 1:50/500m pace' },
    { name: 'Steady State Row', duration: '20min', notes: 'Maintain 2:00/500m' },
  ],
  farmers: [
    { name: 'Farmers Carry', sets: 4, reps: '50m', notes: 'Heavy DBs, quick turnover' },
    { name: 'Farmers Walk + Lunges', sets: 3, reps: '40m each', notes: 'Superset' },
  ],
  lunges: [
    { name: 'Walking Lunges', sets: 4, reps: '20 each leg', notes: 'Weighted if possible' },
    { name: 'Reverse Lunges', sets: 3, reps: '15 each leg', notes: 'Focus on balance' },
  ],
  wallBalls: [
    { name: 'Wall Balls', sets: 5, reps: '20', notes: '9kg/6kg ball, 10ft target' },
    { name: 'Wall Ball Thrusters', sets: 4, reps: '15', notes: 'Continuous movement' },
  ],
};

const runWorkouts = {
  easy: { title: 'Easy Run', description: 'Zone 2 conversational pace', intensity: 'low' as const },
  tempo: { title: 'Tempo Run', description: 'Sustained effort at threshold pace', intensity: 'high' as const },
  intervals: { title: 'Track Intervals', description: '800m repeats with equal rest', intensity: 'max' as const },
  long: { title: 'Long Run', description: 'Build aerobic base with steady pace', intensity: 'moderate' as const },
};

const strengthWorkouts = {
  upper: {
    title: 'Upper Body Strength',
    exercises: [
      { name: 'Pull-ups', sets: 4, reps: '8-12' },
      { name: 'Dumbbell Rows', sets: 4, reps: '10 each' },
      { name: 'Push-ups', sets: 3, reps: '15-20' },
      { name: 'Shoulder Press', sets: 3, reps: '12' },
    ],
  },
  lower: {
    title: 'Lower Body Power',
    exercises: [
      { name: 'Back Squats', sets: 4, reps: '8' },
      { name: 'Romanian Deadlifts', sets: 4, reps: '10' },
      { name: 'Box Jumps', sets: 3, reps: '8' },
      { name: 'Calf Raises', sets: 3, reps: '15' },
    ],
  },
  full: {
    title: 'Full Body Circuit',
    exercises: [
      { name: 'Deadlifts', sets: 4, reps: '6' },
      { name: 'Kettlebell Swings', sets: 4, reps: '15' },
      { name: 'Goblet Squats', sets: 3, reps: '12' },
      { name: 'Plank', sets: 3, reps: '60s' },
    ],
  },
};

export function generateTrainingPlan(profile: UserProfile): TrainingPlan[] {
  const plans: TrainingPlan[] = [];
  const weeksToGenerate = Math.min(profile.weeksUntilRace, 12);
  
  const intensityMultiplier = {
    beginner: 0.7,
    intermediate: 0.85,
    advanced: 1.0,
    elite: 1.15,
  };

  const baseDurations = {
    3: { run: 35, strength: 40, hyrox: 50 },
    4: { run: 40, strength: 45, hyrox: 55 },
    5: { run: 45, strength: 50, hyrox: 60 },
    6: { run: 50, strength: 55, hyrox: 65 },
  };

  const durations = baseDurations[profile.weeklyAvailability];
  const multiplier = intensityMultiplier[profile.fitnessLevel];

  for (let week = 1; week <= weeksToGenerate; week++) {
    const isRecoveryWeek = week % 4 === 0;
    const weekMultiplier = isRecoveryWeek ? 0.7 : 1 + (week * 0.03);
    
    const workouts: Workout[] = [];
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    
    // Generate workouts based on availability
    const activeDays = profile.weeklyAvailability;
    let dayIndex = 0;

    // Day 1: Hyrox Specific
    workouts.push({
      id: `w${week}-1`,
      day: days[dayIndex++],
      type: 'hyrox-specific',
      title: 'Hyrox Simulation',
      duration: Math.round(durations.hyrox * weekMultiplier * multiplier),
      description: 'Practice race-specific movements with running intervals',
      exercises: [
        hyroxExercises.skiErg[week % 2],
        hyroxExercises.burpees[week % 2],
        hyroxExercises.wallBalls[week % 2],
      ],
      intensity: isRecoveryWeek ? 'moderate' : 'high',
    });

    // Day 2: Run
    workouts.push({
      id: `w${week}-2`,
      day: days[dayIndex++],
      type: 'run',
      title: week % 2 === 0 ? runWorkouts.tempo.title : runWorkouts.intervals.title,
      duration: Math.round(durations.run * weekMultiplier * multiplier),
      description: week % 2 === 0 ? runWorkouts.tempo.description : runWorkouts.intervals.description,
      intensity: isRecoveryWeek ? 'moderate' : (week % 2 === 0 ? 'high' : 'max'),
    });

    // Day 3: Strength or Rest
    if (activeDays >= 4) {
      workouts.push({
        id: `w${week}-3`,
        day: days[dayIndex++],
        type: 'strength',
        title: strengthWorkouts.lower.title,
        duration: Math.round(durations.strength * weekMultiplier * multiplier),
        description: 'Build power and endurance for Hyrox stations',
        exercises: strengthWorkouts.lower.exercises,
        intensity: isRecoveryWeek ? 'low' : 'moderate',
      });
    } else {
      workouts.push({
        id: `w${week}-3`,
        day: days[dayIndex++],
        type: 'rest',
        title: 'Active Recovery',
        duration: 30,
        description: 'Light stretching, foam rolling, or easy walk',
        intensity: 'low',
      });
    }

    // Day 4: Hyrox Stations
    if (activeDays >= 4) {
      dayIndex++; // Skip a day for recovery
      workouts.push({
        id: `w${week}-4`,
        day: days[dayIndex++],
        type: 'hyrox-specific',
        title: 'Station Practice',
        duration: Math.round(durations.hyrox * 0.8 * weekMultiplier * multiplier),
        description: 'Focus on technique and pacing for specific stations',
        exercises: [
          hyroxExercises.sled[(week + 1) % 2],
          hyroxExercises.rowing[week % 2],
          hyroxExercises.farmers[week % 2],
        ],
        intensity: 'moderate',
      });
    }

    // Day 5: Strength
    if (activeDays >= 5) {
      workouts.push({
        id: `w${week}-5`,
        day: days[dayIndex++],
        type: 'strength',
        title: strengthWorkouts.upper.title,
        duration: Math.round(durations.strength * weekMultiplier * multiplier),
        description: 'Upper body conditioning for pull and push stations',
        exercises: strengthWorkouts.upper.exercises,
        intensity: isRecoveryWeek ? 'low' : 'moderate',
      });
    }

    // Day 6: Long Run
    if (activeDays >= 5) {
      workouts.push({
        id: `w${week}-6`,
        day: days[5],
        type: 'run',
        title: runWorkouts.long.title,
        duration: Math.round(durations.run * 1.5 * weekMultiplier * multiplier),
        description: runWorkouts.long.description,
        intensity: 'moderate',
      });
    }

    // Day 7: Rest
    workouts.push({
      id: `w${week}-7`,
      day: days[6],
      type: 'rest',
      title: 'Full Rest Day',
      duration: 0,
      description: 'Complete rest for optimal recovery',
      intensity: 'low',
    });

    const totalVolume = workouts.reduce((sum, w) => sum + w.duration, 0);

    plans.push({
      id: `plan-week-${week}`,
      weekNumber: week,
      focus: getFocusForWeek(week, weeksToGenerate, profile.goal),
      workouts: workouts.sort((a, b) => days.indexOf(a.day) - days.indexOf(b.day)),
      totalVolume,
      notes: getNotesForWeek(week, isRecoveryWeek, profile),
    });
  }

  return plans;
}

function getFocusForWeek(week: number, totalWeeks: number, goal: string): string {
  const phase = week / totalWeeks;
  
  if (phase <= 0.3) return 'Base Building';
  if (phase <= 0.6) return 'Strength & Endurance';
  if (phase <= 0.85) return 'Race Specific';
  return 'Taper & Peak';
}

function getNotesForWeek(week: number, isRecovery: boolean, profile: UserProfile): string {
  if (isRecovery) {
    return 'Recovery week - reduce intensity and focus on technique. Listen to your body.';
  }
  
  if (week === 1) {
    return `Welcome to your personalized Hyrox training plan! Focus on learning the movements this week.`;
  }
  
  if (week === profile.weeksUntilRace) {
    return 'Race week! Stay fresh, trust your training, and execute your race plan.';
  }
  
  return 'Push hard but prioritize recovery. Nutrition and sleep are crucial for adaptation.';
}
