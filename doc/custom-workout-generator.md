# Custom Workout Generator Documentation

## Overview

The custom workout generator (`src/lib/workouts/generateCustomWorkout.ts`) creates on-demand, personalized workouts for athletes who want additional training sessions beyond their scheduled plan. Unlike the training plan generator which creates multi-week periodized programs, this generator produces single workouts with intensity-driven scaling.

The generator uses a modular architecture with individual workout generators organized in `src/lib/workouts/generators/{run,hyrox,strength}/`, each with separate `.ts` and `.config.ts` files for maintainability.

## Key Differences from Plan Generator

| Aspect | Plan Generator | Custom Workout Generator |
|--------|---------------|-------------------------|
| Output | Multi-week training plan | Single workout |
| Context | Part of structured periodization | Standalone session |
| Scheduling | Calendar-based | On-demand |
| Duration | Pre-calculated per phase | Calculated from intensity |
| Storage | Saved as `SavedTrainingPlan` | Stored in `generatedWorkoutStorage` |

## Core Design Principles

### 1. **Intensity-Driven Scaling**
Every workout parameter scales with intensity level:
- **Max**: Longest duration, most volume (sets/reps), shortest rest, highest pace demands
- **High**: Long duration, high volume, moderate rest
- **Moderate**: Medium duration, moderate volume, standard rest
- **Easy**: Shorter duration, lower volume, longer rest

### 2. **PB-Based Adaptation**
The generator respects user fitness data:
- **Running PBs** (1km, 5km, 10km): Calculate training pace zones (recovery, easy, aerobic, tempo, anaerobic)
- **Hyrox PB**: Determines fitness level for weight and volume scaling
  - Advanced: <60 minutes (3600 seconds)
  - Intermediate: 60-75 minutes (3600-4500 seconds)
  - Beginner: >75 minutes (4500+ seconds)
- **Station PBs**: Future enhancement for station-specific difficulty adjustment

### 3. **Smart Duration Calculation**
Duration is **calculated** from workout composition, not user-provided:
- Sums warmup + main set + cooldown
- Estimates work time: sets × reps × ~3 seconds per rep
- Estimates distance work based on effort level:
  - Running (fast): ~3:30/km for intervals
  - Running (easy): ~6:00/km for recovery
  - Rowing/Ski Erg: ~2min/500m
  - Carries/Sleds: ~1.5min/100m
- Accounts for all rest periods between sets and exercises
- Returns total estimated duration in minutes

## Workout Types

The generator supports **14 workout types** across three categories:
- **Running**: 6 types (easy-run, aerobic-run, long-run, tempo, fartlek, intervals)
- **Hyrox-Specific**: 4 types (hyrox-functional, hyrox-stations, hyrox-endurance, hyrox-circuit)
- **Strength**: 4 types (upper-strength, lower-strength, full-body-strength, power-strength)

### Running Workouts

#### 1. Easy Run
**Purpose**: Recovery runs, Zone 2 aerobic maintenance  
**Duration Range**: 20-90 min  
**Intensity Scaling**:
- Max: 90 min main set
- High: 65 min main set
- Moderate: 40 min main set
- Easy: 20 min main set

**PB Integration**: Uses calculated easy/recovery paces from running PBs

**Structure**:
- Warmup: 8 min easy jog
- Main Set: Steady Zone 2 run at easy/recovery pace
- Cooldown: 5 min easy jog + 5 min static stretching

---

#### 2. Aerobic Run
**Purpose**: Aerobic base building, Zone 2 training  
**Duration Range**: 30-80 min  
**Intensity Scaling**:
- Max: 80 min main set
- High: 60 min main set
- Moderate: 45 min main set
- Easy: 30 min main set

**PB Integration**: Uses calculated aerobic pace from running PBs

**Structure**:
- Warmup: 8 min easy jog
- Main Set: Steady aerobic pace (controlled breathing, can speak in sentences)
- Cooldown: 5 min easy jog + 5 min static stretching

---

#### 3. Long Run
**Purpose**: Aerobic endurance builder  
**Duration Range**: 60-150 min  
**Intensity Scaling**:
- Max: 150 min main set
- High: 120 min main set
- Moderate: 90 min main set
- Easy: 60 min main set

**PB Integration**: Progressive pacing using easy → aerobic → tempo zones

**Structure**:
- Warmup: 10 min easy jog + 3 min dynamic stretches
- Main Set:
  - Easy start (~30% of main time)
  - Aerobic cruise (~50% of main time)
  - Progressive finish (~20% of main time) - optional pace pickup
- Cooldown: 10 min easy jog + 5 min static stretching

---

#### 4. Tempo Run
**Purpose**: Lactate threshold training  
**Duration Range**: 30-80 min tempo blocks  
**Intensity Scaling**:
- Max: 80 min tempo block
- High: 60 min tempo block
- Moderate: 45 min tempo block
- Easy: 30 min tempo block

**PB Integration**: Uses calculated tempo pace ("comfortably hard")

**Structure**:
- Warmup: 10 min easy jog + 3 min dynamic stretches
- Main Set:
  - Build to tempo: 5 min at aerobic pace
  - Tempo effort: Main tempo block at threshold pace
  - Easy finish: 5 min cooldown
- Cooldown: 10 min easy jog + 5 min static stretching

---

#### 5. Fartlek (Speed Play)
**Purpose**: Varied pace running, speed endurance  
**Duration Range**: 30-75 min  
**Intensity Scaling**:
- Max: 60 min main set (15 cycles)
- High: 45 min main set (11 cycles)
- Moderate: 35 min main set (8 cycles)
- Easy: 30 min main set (7 cycles)

**PB Integration**: Uses multiple pace zones (anaerobic for surges, easy for recovery, tempo for sustained efforts)

**Structure**:
- Warmup: 10 min easy jog + 3 min dynamic stretches
- Main Set: Repeating cycles of:
  - Hard surge (1 min at anaerobic pace)
  - Easy recovery (2 min at easy pace)
  - Tempo effort (3 min at tempo pace)
  - Sprint (30s at max effort)
- Cooldown: 10 min easy jog + 5 min static stretching

---

#### 6. Intervals
**Purpose**: VO2max development, speed work  
**Volume Range**: 4-12 reps per workout  
**Intensity Scaling**:
- Max: 10-12 reps, 45-60s rest
- High: 8-10 reps, 60-90s rest
- Moderate: 6-8 reps, 90s rest
- Easy: 4-6 reps, 90s-2min rest

**Workout Variations** (randomly selected):
- **400m repeats**: 4-10 reps, 60-90s jog recovery
- **800m repeats**: 3-6 reps, 90s-2min jog recovery
- **200m sprints**: 6-12 reps, 45-60s walk recovery

**PB Integration**: Uses anaerobic pace for work intervals, recovery pace for rest

**Structure**:
- Warmup: 10 min easy jog + 5 min dynamic stretches + 4×80m strides
- Main Set: Individual interval steps with explicit recovery steps between each
- Cooldown: 10 min easy jog + 5 min static stretching

---

### Hyrox-Specific Workouts

#### 7. Hyrox Functional
**Purpose**: Race-specific functional movements (non-circuit format)  
**Volume Scaling**:
- Max: 5 sets per exercise, 60s rest
- High: 4 sets per exercise, 75s rest
- Moderate: 3 sets per exercise, 90s rest

**Exercise Pool** (4 randomly selected):
- Farmers Carry (100m)
- Wall Balls (20 reps)
- Weighted Lunges (25m)
- Sled Push (25m)
- Burpee Broad Jumps (15 reps)

**Weight Scaling**: Uses `getHyroxWeights(gender, category)` for race-appropriate loads

**Structure**:
- Warmup: 5 min cardio + 5 min dynamic mobility + 5 min movement prep
- Main Set: Sequential exercises with explicit rest steps between each
- Cooldown: 5 min walk + 5 min foam rolling + 5 min stretching

---

#### 8. Hyrox Stations
**Purpose**: Station-specific technique and pacing work  
**Volume Scaling**:
- Max: 5 sets per station, 90s rest
- High: 4 sets per station, 2 min rest
- Moderate: 3 sets per station, 2.5 min rest
- Easy: 2 sets per station, 3 min rest

**Station Work** (all 8 Hyrox stations):
- Ski Erg (1000m)
- Sled Push (50m)
- Sled Pull (50m)
- Burpee Broad Jumps (80m)
- Row (1000m)
- Farmers Carry (200m)
- Lunges (100m)
- Wall Balls (100 reps)

**Weight Scaling**: Uses `getHyroxWeights(gender, category)` for race-appropriate loads

**Structure**:
- Warmup: 5 min cardio + 5 min dynamic mobility + 5 min movement prep
- Main Set: Sequential station work with rest between sets
- Cooldown: 5 min walk + 5 min foam rolling + 5 min stretching

---

#### 9. Hyrox Endurance Mix
**Purpose**: Combined running and station endurance  
**Volume Scaling**:
- Max: 6 rounds (1200m runs), 2 min rest
- High: 5 rounds (1000m runs), 2.5 min rest
- Moderate: 4 rounds (1000m runs), 3 min rest
- Easy: 3 rounds (800m runs), 3 min rest

**Round Structure** (randomly selected stations per round):
- Run (800-1200m)
- Station work: 2 stations per round from pool:
  - Ski Erg (500m)
  - Row (500m)
  - Sled Push (25m)
  - Burpee Broad Jumps (15 reps)
  - Farmers Carry (100m)

**Structure**:
- Warmup: 10 min easy jog + 5 min dynamic mobility
- Main Set: Rounds of running + station work with rest between rounds
- Cooldown: 5 min walk + 5 min stretching

---

#### 10. Hyrox Circuit
**Purpose**: High-intensity circuit for race conditioning (AMRAP format)  
**Duration Range**: 25-60 min  
**Intensity Scaling**:
- Max: 60 min AMRAP, 15s rest between rounds
- High: 45 min AMRAP, 20s rest between rounds
- Moderate: 35 min AMRAP, 30s rest between rounds
- Easy: 25 min AMRAP, 45s rest between rounds

**Circuit Pool** (5 randomly selected):
- Ski Erg (250m)
- Wall Balls (15 reps)
- Row (250m)
- Burpee Broad Jumps (10 reps)
- Farmers Carry (50m)
- Lunges (20 reps)

**Structure**:
- Warmup: 5 min cardio + 5 min dynamic mobility + 5 min movement prep
- Main Set: AMRAP circuit with `circuitSteps` array
- Cooldown: 5 min walk + 5 min foam rolling + 5 min stretching

---

### Strength Workouts

#### 11. Upper Body Strength
**Purpose**: Push and pull development  
**Volume Scaling**:
- Max: 5 sets per exercise, 2 min rest (primary), 60s rest (secondary), 30s rest (accessory)
- High: 4 sets per exercise, 2.5 min rest (primary), 75s rest (secondary), 45s rest (accessory)
- Moderate: 3 sets per exercise, 90s rest (primary), 90s rest (secondary), 45s rest (accessory)

**Exercise Pool** (5 randomly selected):
- Pull-ups (10 reps) - Primary
- Dumbbell Bench Press (12 reps) - Primary
- Bent Over Rows (10 each arm) - Secondary
- Overhead Press (12 reps) - Secondary
- Face Pulls (15 reps) - Accessory
- Tricep Dips (15 reps) - Accessory

**Weight Scaling**: Uses `getGymWeights(gender, fitnessLevel)` based on Hyrox PB

**Structure**:
- Warmup: 5 min cardio + 5 min dynamic stretching + 5 min activation sets
- Main Set: Sequential exercises with explicit rest steps between each
- Cooldown: 5 min light cardio + 8 min static stretching

---

#### 12. Lower Body Strength
**Purpose**: Leg strength and explosiveness  
**Volume Scaling**:
- Max: 5 sets per exercise, 2.5 min rest (primary), 75s rest (secondary), 45s rest (accessory)
- High: 4 sets per exercise, 3 min rest (primary), 90s rest (secondary), 60s rest (accessory)
- Moderate: 3 sets per exercise, 2 min rest (primary), 90s rest (secondary), 60s rest (accessory)

**Exercise Pool** (5 randomly selected):
- Back Squats (8 reps) - Primary
- Romanian Deadlifts (10 reps) - Primary
- Walking Lunges (12 each leg) - Secondary
- Box Jumps (8 reps) - Secondary
- Calf Raises (15 each leg) - Accessory
- Core - Plank (60s hold) - Accessory

**Weight Scaling**: Uses `getGymWeights()` for gym lifts, `getHyroxWeights()` for lunges

**Structure**:
- Warmup: 5 min cardio + 5 min dynamic stretching + 5 min activation sets
- Main Set: Sequential exercises with explicit rest steps between each
- Cooldown: 5 min light cardio + 8 min static stretching

---

#### 13. Full Body Strength
**Purpose**: Complete full-body strength with compound movements  
**Volume Scaling**:
- Max: 4 sets per exercise, 2.5-3 min rest (primary), 90s rest (secondary)
- High: 3 sets per exercise, 3 min rest (primary), 2 min rest (secondary)
- Moderate: 3 sets per exercise, 2 min rest (primary), 90s rest (secondary)

**Exercise Pool** (6 randomly selected - 3 compound, 3 accessory):
- Deadlifts (6 reps) - Primary
- Front Squats (8 reps) - Primary
- Bench Press (8 reps) - Primary
- Pull-ups (10 reps) - Primary
- Farmers Carry (100m) - Accessory
- Wall Balls (20 reps) - Accessory
- Planks (60s) - Accessory

**Weight Scaling**: Uses `getGymWeights()` for gym lifts, `getHyroxWeights()` for carries/wall balls

**Structure**:
- Warmup: 5 min cardio + 5 min dynamic stretching + 5 min activation sets
- Main Set: Sequential exercises with explicit rest steps between each
- Cooldown: 5 min light cardio + 8 min static stretching

---

#### 14. Explosive Power
**Purpose**: Power development with Olympic lifts and plyometrics  
**Volume Scaling**:
- Max: 5 sets per exercise, 3 min rest (primary), 2 min rest (secondary)
- High: 4 sets per exercise, 3.5 min rest (primary), 2.5 min rest (secondary)
- Moderate: 3 sets per exercise, 2.5 min rest (primary), 2 min rest (secondary)

**Exercise Pool** (5 randomly selected):
- Power Cleans (5 reps) - Primary
- Hang Snatches (5 reps) - Primary
- Box Jumps (8 reps) - Secondary
- Medicine Ball Slams (12 reps) - Secondary
- Broad Jumps (10 reps) - Secondary
- Kettlebell Swings (15 reps) - Secondary

**Weight Scaling**: Uses `getGymWeights()` for barbell lifts, `getHyroxWeights()` for medicine balls

**Structure**:
- Warmup: 5 min cardio + 8 min dynamic stretching + 5 min activation sets
- Main Set: Sequential exercises with longer rest for power output
- Cooldown: 5 min light cardio + 8 min static stretching

---

## Technical Implementation

### Duration Calculation Algorithm

```typescript
function calculateWorkoutDuration(blocks: WorkoutBlock[]): number {
  let totalMinutes = 0;

  blocks.forEach(block => {
    block.steps.forEach(step => {
      // 1. Explicit duration (e.g., "10 min", "60 sec")
      if (step.duration) {
        const match = step.duration.match(/(\d+)\s*(min|sec)/i);
        totalMinutes += unit === 'min' ? value : value / 60;
      }

      // 2. Sets × reps (estimate ~3s per rep + rest)
      if (step.sets && step.reps) {
        const repsPerSet = parseInt(step.reps) || 10;
        const restSeconds = parseRestTime(step.rest);
        const workTime = step.sets * repsPerSet * 3; // ~3s per rep
        const totalRest = step.sets * restSeconds;
        totalMinutes += (workTime + totalRest) / 60;
      }

      // 3. Distance work (type-specific estimates)
      if (step.distance && !step.sets) {
        const meters = parseInt(step.distance.match(/(\d+)m/)[1]);
        if (isRunning) totalMinutes += (meters / 1000) * 5; // ~5min/km
        else if (isErg) totalMinutes += (meters / 500) * 2; // ~2min/500m
        else totalMinutes += (meters / 100) * 1.5; // carries/sleds
      }

      // 4. Circuit steps (AMRAP)
      if (step.circuitSteps) {
        totalMinutes += parseInt(step.name.match(/(\d+)\s*min/)[1]);
      }
    });
  });

  return Math.round(totalMinutes);
}
```

### Fitness Level Determination

```typescript
const fitnessLevel = profile.hyroxOpenPB || profile.hyroxProPB ? 
  ((profile.hyroxOpenPB || profile.hyroxProPB || 0) < 3600 ? 'advanced' :    // <60 min
   (profile.hyroxOpenPB || profile.hyroxProPB || 0) < 4500 ? 'intermediate' : // 60-75 min
   'beginner')                                                                 // >75 min
  : 'intermediate'; // default if no PB
```

### Training Pace Calculation

Running PBs are converted to training zones via `calculateTrainingPaces()`:

```typescript
const trainingPaces = profile.runningPBs ? calculateTrainingPaces(profile.runningPBs) : null;

// Returns object with pace strings:
{
  recovery: "6:30/km",
  easy: "6:00/km",
  aerobic: "5:30/km",
  tempo: "4:45/km",
  anaerobic: "4:00/km"
}
```

These paces are assigned to workout steps based on intensity zone.

---

## Usage Example

### Input
```typescript
const params = {
  type: 'long-run',
  intensity: 'high'
};

const profile = {
  gender: 'male',
  hyroxOpenPB: 4200, // 70 minutes → intermediate
  runningPBs: {
    fiveK: 1260, // 21:00 → calculate training paces
    tenK: null,
    halfMarathon: null
  }
};

const workout = generateCustomWorkout(params, profile, 'open', 'plan-123');
```

### Output
```typescript
{
  id: "gen-1704585600000-abc123",
  type: "run",
  title: "Long Run",
  duration: 143, // calculated: 10 warmup + 120 main + 10 cooldown + 3 dynamic
  intensity: "high",
  description: "Aerobic endurance builder",
  paceGuidance: "5:30/km", // calculated from 5K PB
  blocks: [
    {
      name: "Warm-up",
      steps: [
        { name: "Easy jog", duration: "10 min", pace: "6:00/km", ... },
        { name: "Dynamic stretches", duration: "3 min", ... }
      ]
    },
    {
      name: "Main Set",
      steps: [
        { name: "Easy start", duration: "36 min", pace: "6:00/km", ... },
        { name: "Aerobic cruise", duration: "60 min", pace: "5:30/km", ... },
        { name: "Progressive finish", duration: "24 min", pace: "4:45/km", ... }
      ]
    },
    {
      name: "Cool-down",
      steps: [
        { name: "Easy jog", duration: "10 min", ... },
        { name: "Static stretching", duration: "5 min", ... }
      ]
    }
  ],
  ...
}
```

---

## Intensity Scaling Summary

| Intensity | Easy Run | Aerobic | Long Run | Tempo | Fartlek | Intervals | Stations | AMRAP | Strength Sets | Power Rest |
|-----------|----------|---------|----------|-------|---------|-----------|----------|-------|---------------|------------|
| **Max**   | 90 min   | 80 min  | 150 min  | 80 min| 60 min  | 10-12 reps| 5 sets   | 60 min| 5 sets        | 3 min      |
| **High**  | 65 min   | 60 min  | 120 min  | 60 min| 45 min  | 8-10 reps | 4 sets   | 45 min| 4 sets        | 3.5 min    |
| **Moderate** | 40 min | 45 min | 90 min   | 45 min| 35 min  | 6-8 reps  | 3 sets   | 35 min| 3 sets        | 2.5 min    |
| **Easy**  | 20 min   | 30 min  | 60 min   | 30 min| 30 min  | 4-6 reps  | 2 sets   | 25 min| 3 sets        | 2.5 min    |

---

## API Reference

### Main Function

```typescript
function generateCustomWorkout(
  params: GeneratedWorkoutParams,
  profile: UserProfile,
  category: HyroxCategory,
  planId: string
): GeneratedWorkout
```

### Parameters

```typescript
interface GeneratedWorkoutParams {
  type: GeneratedWorkoutType;
  intensity: WorkoutIntensity;
}

type GeneratedWorkoutType = 
  | 'easy-run' 
  | 'aerobic-run'
  | 'long-run' 
  | 'tempo'
  | 'fartlek'
  | 'intervals'
  | 'hyrox-functional'
  | 'hyrox-stations'
  | 'hyrox-endurance' 
  | 'hyrox-circuit'
  | 'upper-strength' 
  | 'lower-strength'
  | 'full-body-strength'
  | 'power-strength';

type WorkoutIntensity = 'easy' | 'moderate' | 'high' | 'max';
```

### Output

```typescript
interface GeneratedWorkout {
  id: string;                    // Unique ID: "gen-{timestamp}-{random}"
  day: string;                   // Day name
  date: Date;                    // Generation timestamp
  type: Workout['type'];         // 'run' | 'strength' | 'hyrox-specific'
  title: string;                 // Workout title
  duration: number;              // Calculated duration in minutes
  description: string;           // Workout description
  blocks: WorkoutBlock[];        // Workout structure
  intensity: WorkoutIntensity;   // Selected intensity
  paceGuidance?: string;         // Pace target for runs
  isGenerated: true;             // Marker for generated workouts
  planId: string;                // Associated plan ID
  generatedAt: Date;             // Creation timestamp
}
```

---

## Storage & Persistence

Generated workouts are stored separately from training plans using `generatedWorkoutStorage.ts`:

```typescript
// Storage key format: 'hyrox-generated-workouts-{planId}'

// Save a generated workout
saveGeneratedWorkout(planId: string, workout: GeneratedWorkout): void

// Get all generated workouts for a plan
getGeneratedWorkouts(planId: string): GeneratedWorkout[]

// Delete a generated workout
deleteGeneratedWorkout(planId: string, workoutId: string): void
```

---

## UI Integration

### GenerateWorkoutModal Component

The modal (`src/components/GenerateWorkoutModal.tsx`) provides the UI for workout generation:

1. **Type Selection**: Dropdown with all workout types
2. **Intensity Selection**: Four-button toggle (Easy/Mod/High/Max)
3. **Generate Button**: Creates workout and saves to storage
4. **Preview**: Shows generated workout title and estimated duration

### WorkoutsView Integration

Generated workouts appear in the workouts view:
- Marked with "Generated" badge
- Can be deleted (with confirmation dialog)
- Displayed alongside scheduled workouts

---

## Future Enhancements

### 1. Station PB Integration
Use individual station times to adjust station-specific difficulty:
```typescript
if (profile.stationPBs?.sledPush) {
  const sledPace = calculateSledPace(profile.stationPBs.sledPush);
  sledStep.targetTime = sledPace;
}
```

### 2. Progressive Overload
Track workout history to automatically increase volume/intensity:
```typescript
const lastWorkout = getLastWorkoutOfType(type);
if (lastWorkout && intensity === 'max') {
  sets += 1; // Progressive overload
}
```

### 3. Recovery-Aware Generation
Factor in recent workout load:
```typescript
const recentLoad = calculateWeeklyLoad();
if (recentLoad > threshold) {
  restPeriods *= 1.2; // Increase rest when fatigued
}
```

---

## Refactored Code Structure

The custom workout generator and its helpers were moved into a dedicated `workouts` area to keep workout-related code centralized:

- `src/lib/workouts/generateCustomWorkout.ts` — top-level custom workout generator that composes modular generators.
- `src/lib/workouts/workoutCommon.ts` — shared pace/weight calculation utilities used by both plans and generators.
- `src/lib/workouts/generators/` — folder containing run, hyrox, and strength generators (each with `.ts` and `.config.ts`).

This organization makes it easier to add new generator types and keep plan and generator code separate.


## Related Files

| File | Purpose |
|------|---------|
| [generateCustomWorkout.ts](../src/lib/workouts/generateCustomWorkout.ts) | Main generator logic |
| [generators/](../src/lib/workouts/generators/) | Individual workout generators (run, hyrox, strength) |
| [workoutCommon.ts](../src/lib/workouts/workoutCommon.ts) | Shared pace/weight calculations |
| [generatedWorkoutStorage.ts](../src/lib/generatedWorkoutStorage.ts) | LocalStorage persistence |
| [types/](../src/types/) | Type definitions |
| [GenerateWorkoutModal.tsx](../src/components/GenerateWorkoutModal.tsx) | Generation UI |
| [WorkoutsView.tsx](../src/components/WorkoutsView.tsx) | Display integration |

---

**Last Updated**: January 7, 2026  
**Related**: [Workout Plan Generator](./workout-plan-generator.md) | [App Logic](./app-logic.md)
