# Training Plan Generator Documentation

## Overview

The training plan generator (`src/lib/plans/`) creates comprehensive, periodized training plans for Hyrox athletes. It generates multi-week training schedules that adapt to user fitness levels, available training days, and race dates. The generator uses a modular architecture with workout builders (`src/lib/workouts/planBuilders.ts`) that wrap individual workout generators.

## Core Concepts

### Inputs

The generator requires two main inputs:

1. **UserProfile** - Athlete fitness data:
   - `gender`: 'male' | 'female'
   - `hyroxOpenPB`: Hyrox Open race PB in seconds (optional)
   - `hyroxProPB`: Hyrox Pro race PB in seconds (optional)
   - `runningPBs`: 1km, 5km, 10km PBs in seconds (optional)
   - `stationTimes`: Individual station PBs in seconds (optional)

2. **TrainingPlanConfig** - Plan parameters:
   - `category`: 'open' | 'pro'
   - `weeklyAvailability`: 3-7 training days per week
   - `weeksUntilRace`: Number of weeks (3-16)
   - `raceDate`: Target race date (optional, weekends only)
   - `raceLocation`: City name for plan naming (optional)

### Output

Returns `TrainingPlan[]` - An array of weekly training plans, each containing:
- `weekNumber`: Week number in the plan
- `focus`: Training focus for this week (Base Building, Strength & Endurance, Race Specific, Taper & Peak)
- `workouts`: Array of daily `Workout` objects
- `totalVolume`: Total training minutes for the week
- `notes`: Coaching notes for the week
- `startDate`: Start date of the week

---

## Training Plan Structure

### Week Calendar Logic

The generator follows a specific calendar structure:
- **Week 1**: Starts on the current day and ends on Sunday
- **Week 2+**: Standard Monday-Sunday weeks
- **Race Day**: Always falls on a Saturday (Sunday selections are shifted to Saturday)
- **Race Weekend**: Friday = Rest, Saturday = Race, Sunday = Rest

### Periodization Phases

Plans are divided into four training phases based on percentage of total weeks:

| Phase | Percentage | Focus |
|-------|------------|-------|
| Base Building | 0-30% | Aerobic capacity, movement quality |
| Strength & Endurance | 30-60% | Intensity and specific strength |
| Race Specific | 60-85% | Race-pace sessions, pacing practice |
| Taper & Peak | 85-100% | Reduced volume, sharpening |

### Weekly Intensity Modulation

The generator applies automatic intensity modulation:
- **Recovery Weeks**: Every 4th week has 65% volume (`weekMultiplier = 0.65`)
- **Taper Weeks**: Last 2 weeks have 70% volume (`weekMultiplier = 0.7`)
- **Progressive Overload**: Non-recovery weeks increase by 2% per week

---

## Workout Types

### Running Workouts

| Type | Description | Intensity | Key Features |
|------|-------------|-----------|--------------|
| `easy` | Recovery runs | Low | Zone 2, conversational pace |
| `aerobic` | Aerobic base | Moderate | Controlled breathing |
| `tempo` | Lactate threshold | High | Comfortably hard, sustainable |
| `long` | Endurance builder | Moderate | Progressive finish option |
| `fartlek` | Speed play | High | Varied pace intervals |
| `intervals` | VO2max work | Max | 400m/800m/200m repeats |

### Hyrox-Specific Workouts

| Type | Description | Format |
|------|-------------|--------|
| `simulation` | Full race simulation | 8 runs + all stations |
| `stations` | Station technique & pacing | Intervals on each station |
| `race-prep` | Race pace sharpening | Race pace efforts |
| `circuit` | AMRAP conditioning | 25-35 min AMRAP |
| `endurance-mix` | Mixed running + stations | Longer aerobic work |

### Strength Workouts

| Type | Description | Focus |
|------|-------------|-------|
| `upper` | Push/pull development | Pull-ups, bench, rows, press |
| `lower` | Leg power | Squats, RDLs, lunges, box jumps |
| `full` | Complete body | Deadlifts, squats, carries |
| `power` | Explosiveness | Cleans, jumps, slams |
| `hyrox-functional` | Race-specific | Carries, wall balls, sled work |

### Recovery & Rest

| Type | Description |
|------|-------------|
| `recovery` | Active recovery: mobility, foam rolling, light movement |
| `rest` | Complete rest day |

---

## Workout Distribution

### Schedule Templates by Availability

The generator uses rotating weekly schedules based on training days available. Each template rotates every 3 weeks for variety.

#### 3 Days/Week
```
Mon: Hyrox Stations | Recovery | Strength Lower | Recovery | Aerobic | Recovery | Rest
```
- 3 training days, 1 rest day, 3 recovery days

#### 4 Days/Week
```
Mon: Hyrox Stations | Recovery | Strength Lower | Recovery | Aerobic | Rest | Hyrox Circuit
```
- 4 training days, 1 rest day, 2 recovery days

#### 5 Days/Week
```
Mon: Hyrox Stations | Recovery | Strength Lower | Aerobic | Rest | Hyrox Circuit | Easy
```
- 5 training days, 1 rest day, 1 recovery day

#### 6 Days/Week
```
Mon: Hyrox Stations | Strength Lower | Easy | Rest | Hyrox Circuit | Strength Upper | Aerobic
```
- 6 training days, 1 rest day

#### 7 Days/Week
```
Mon: Hyrox Stations | Strength Lower | Easy | Hyrox Circuit | Strength Upper | Aerobic | Long
```
- All training days (recovery only during taper weeks)

---

## Fitness-Based Adaptations

### Fitness Level Determination

Based on Hyrox PB (category-specific):
```typescript
if (pbMinutes < 65) fitnessLevel = 'elite';
else if (pbMinutes < 75) fitnessLevel = 'advanced';
else if (pbMinutes > 100) fitnessLevel = 'beginner';
else fitnessLevel = 'intermediate'; // default
```

### Fitness Multipliers

| Level | Multiplier | Pro Category |
|-------|------------|--------------|
| Beginner | 0.75 | +5% |
| Intermediate | 0.90 | +5% |
| Advanced | 1.00 | +5% |
| Elite | 1.10 | +5% |

These multipliers affect workout duration and volume.

### Base Durations by Availability

```typescript
{
  3: { run: 40, strength: 45, hyrox: 55 },
  4: { run: 45, strength: 50, hyrox: 60 },
  5: { run: 45, strength: 50, hyrox: 60 },
  6: { run: 50, strength: 50, hyrox: 60 },
  7: { run: 45, strength: 45, hyrox: 55 },
}
```

---

## Pace & Weight Calculations

### Running Paces

Calculated from running PBs via `calculateTrainingPaces()`:

```typescript
// Base pace derived from 5km PB (or fallback to 10km/1km)
const basePacePerKm = fiveKmPB / 5;

// Training zones as percentage of base pace (with pace floors for safety)
recovery: max(basePace * 1.40, 4:30/km)  // Slowest, not faster than 4:30/km
easy: max(basePace * 1.25, 4:00/km)      // Not faster than 4:00/km
aerobic: max(basePace * 1.15, 3:30/km)   // Not faster than 3:30/km
tempo: basePace * 1.05
threshold: basePace * 1.00  // Race pace
anaerobic: basePace * 0.90  // Fastest
```

**Pace Safety Limits**: To prevent overly aggressive paces for recovery and aerobic work:
- Recovery pace has a floor of 4:30/km (slower is always safe)
- Easy pace has a floor of 4:00/km
- Aerobic pace has a floor of 3:30/km

If no PBs provided, workouts display intensity labels (e.g., "Easy (conversational)").

### Erg Paces

Calculated from station times via `calculateErgPaces()`:

```typescript
// From 1000m Ski Erg or Row time
const racePace500m = stationTime / 2;

skiErgEasy: racePace * 1.20
skiErgHard: racePace * 1.05
skiErgMax: racePace * 1.00
```

### Hyrox Station Weights

Gender and category-specific via `getHyroxWeights()`:

| Station | Male Open | Male Pro | Female Open | Female Pro |
|---------|-----------|----------|-------------|------------|
| Sled Push | 152kg | 202kg | 102kg | 152kg |
| Sled Pull | 103kg | 153kg | 78kg | 103kg |
| Wall Ball | 9kg | 9kg | 6kg | 6kg |
| Farmers Carry | 2×24kg | 2×32kg | 2×16kg | 2×24kg |
| Lunges | 24kg | 32kg | 16kg | 24kg |

### Gym Weights

Scaled by gender and fitness level via `getGymWeights()`, providing ranges like `"40-60kg"`.

---

## Workout Block Structure

Each workout contains structured blocks:

### Standard Running Workout
```typescript
blocks: [
  { name: 'Warm-up', steps: [/* warm-up activities */] },
  { name: 'Main Set', steps: [/* main workout */] },
  { name: 'Cool-down', steps: [/* cool-down activities */] }
]
```

### Workout Step Properties
```typescript
interface WorkoutStep {
  name: string;           // Step name (translatable)
  duration?: string;      // e.g., "10 min"
  distance?: string;      // e.g., "1km", "400m"
  sets?: number;          // Number of sets
  reps?: string;          // e.g., "10", "12 each leg"
  pace?: string;          // Target pace or intensity label
  intensity?: string;     // 'recovery' | 'easy' | 'moderate' | 'hard' | 'max'
  rest?: string;          // Rest between sets
  description?: string;   // How-to explanation
  circuitSteps?: Step[];  // For AMRAP/circuits
}
```

---

## Race Day Special Handling

The generator creates special workouts for race weekend:

### Day Before Race (Friday)
- Complete rest with mental preparation focus
- Gear preparation, race plan review
- Early sleep guidance

### Race Day (Saturday)
Full race simulation workout including:
- Pre-race warm-up protocol
- All 8 runs + 8 stations
- Post-race cool-down

### Day After Race (Sunday)
- Complete rest for recovery
- Optional light walking only

---

## Usage Example

```typescript
import { generateTrainingPlan } from '@/lib/generatePlan';

const profile: UserProfile = {
  gender: 'male',
  hyroxOpenPB: 4200, // 70 minutes
  runningPBs: {
    fiveKm: 1260, // 21:00
  },
};

const config: TrainingPlanConfig = {
  category: 'open',
  weeklyAvailability: 5,
  weeksUntilRace: 12,
  raceLocation: 'Dubai',
};

const plan = generateTrainingPlan(profile, config);
// Returns 12 weeks of training with ~60 workouts
```

---

## Integration Points

### Where It's Called

1. **OnboardingFlow** (`handleOnboardingComplete`): Creates first plan after profile setup
2. **Index.tsx** (`handleCreatePlan`): Creates additional plans from PlansView
3. **PlansView**: Displays and manages multiple saved plans

### Storage

Plans are stored in localStorage as `SavedTrainingPlan`:
```typescript
interface SavedTrainingPlan {
  id: string;
  name: string;         // "Hyrox Open Dubai 2026"
  createdAt: Date;
  config: TrainingPlanConfig;
  weeks: TrainingPlan[];
  startDate: Date;
  raceDate: Date;
}
```

---

## Related Files
| File | Purpose |
|------|---------|
| [plans/](../src/lib/plans/) | Main plan generation logic |
| [planBuilders.ts](../src/lib/workouts/planBuilders.ts) | Workout builders for plans |
| [workoutCommon.ts](../src/lib/workouts/workoutCommon.ts) | Pace/weight calculations |
| [generators/](../src/lib/workouts/generators/) | Individual workout generators |
| [types/](../src/types/) | Type definitions |
| [Index.tsx](../src/pages/Index.tsx) | Plan state management |
| [PlansView.tsx](../src/components/PlansView.tsx) | Plan UI |

## Refactored Code Structure

The plan generation and workout generator code has been refactored for clarity and separation of concerns:

- `src/lib/plans/` contains the multi-week plan generation implementation and exports.
- `src/lib/workouts/` centralizes workout-generation logic, including `generateCustomWorkout.ts`, `workoutCommon.ts`, and the `generators/` subfolders.
- A compatibility re-export `src/lib/generatePlan.ts` points to the new `plans` implementation for callers using the older path.

This reorganization keeps plan orchestration and low-level workout generators in separate, focused modules.


**Last Updated**: January 7, 2026  
**Related**: [Custom Workout Generator](./custom-workout-generator.md) | [App Logic](./app-logic.md)
