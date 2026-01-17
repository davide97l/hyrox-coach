# Workout Generation Logic (Plans + Custom)

This document describes the shared logic used for both training plans and custom workouts, including pacing, weights, and fitness-based scaling.

## Shared Architecture

Both plan and custom generation use the same underlying generator modules:

```
lib/workouts/
  generators/
    run/        easy, aerobic, long, tempo, fartlek, intervals
    hyrox/      functional, stations, enduranceMix, circuit
    strength/   upper, lower, fullBody, power
  planBuilders.ts   (plan wrappers around generators)
  workoutCommon.ts  (paces, weights, utilities)
```

- **Training plans** call `buildRunWorkout`, `buildHyroxWorkout`, and `buildStrengthWorkout` in `planBuilders.ts`.
- **Custom workouts** call the same generators directly via `generateCustomWorkout.ts`.

This keeps workout content consistent across the app while allowing plans to schedule and scale workouts across weeks.

---

## Fitness Inputs

### Hyrox Fitness Level
Both plan and custom generation use Hyrox PBs to determine the athlete’s general fitness level:

- `getHyroxPB(category, openPB, proPB)` selects the PB by category.
- `getFitnessLevel(pbSeconds)` maps PB → `beginner | intermediate | advanced | elite`.

This fitness level is used for:
- Strength training volume and load scaling.
- Some interval run rep scaling.

### Running Fitness
Running PBs are used to calculate pace zones and to scale running volume:

- `calculateTrainingPaces(runningPBs)` → recovery/easy/aerobic/tempo/threshold/anaerobic.
- `getRunningFitnessMultiplier(runningPBs)` → increases run durations for fitter runners.

The running multiplier **only lengthens runs** (no reduction for slower runners).

---

## Pace Calculations

### Running Paces
From a base pace (prefer 5K → 10K → 1K), pace zones are derived:

- Recovery, Easy, Aerobic, Tempo, Threshold, Anaerobic
- Safety floors prevent overly aggressive recovery/aerobic targets.

### Erg Paces (Ski Erg / Row)
From station PBs:

- `calculateErgPaces(stationTimes)` → `skiErgEasy/Hard/Max`, `rowEasy/Hard/Max`.
- Erg paces are injected into Hyrox station and circuit workouts for Ski Erg and Row steps.

---

## Weight Calculations

### Hyrox Station Weights
`getHyroxWeights(gender, category)` returns official race-appropriate loads:

- Sled Push, Sled Pull, Wall Ball, Farmers Carry, Lunges

These weights are applied in:
- Hyrox stations
- Hyrox circuit
- Hyrox functional
- Lower body strength (when Hyrox movements appear)

### Strength Training Weights
`getGymWeights(gender, fitnessLevel, { height, weight })` supports two modes:

1. **Bodyweight-based scaling** (when weight is present)
   - Exercise-specific multipliers are applied to bodyweight.
   - Fitness level and BMI adjustments fine-tune the range.

2. **Fallback fixed ranges** (when weight is not provided)
   - Uses gender- and fitness-based ranges.

This keeps strength prescriptions realistic while respecting available profile data.

---

## Plan Generation (Multi-Week)

1. Calculate paces, erg paces, fitness level, and running multiplier.
2. Apply periodization multipliers (recovery, taper, progressive overload).
3. For each day in each week:
   - Determine workout type from the schedule.
   - Build workouts using shared generators.
   - Run duration is scaled by the running multiplier.
   - Strength loads use gender + optional height/weight.

Special plan-only workouts (race day, taper, recovery) are handled separately.

---

## Custom Workout Generation (On-Demand)

1. Build the same context as plans:
   - Training paces, erg paces
   - Hyrox fitness level
   - Running fitness multiplier
   - Anthropometrics
2. Call the same generator modules with that context.
3. Duration is estimated from workout structure.

Run generators apply the running multiplier to extend the main set duration.

---

## Key Files

- `src/lib/workouts/generateCustomWorkout.ts`
- `src/lib/plans/generatePlan.ts`
- `src/lib/workouts/planBuilders.ts`
- `src/lib/workouts/workoutCommon.ts`
- `src/lib/workouts/generationParams.ts`  // single source for general params
- `src/lib/workouts/generators/*`

---

## Notes

- If station PBs exist, Ski Erg and Row steps will now show personalized pace targets.
- Running workouts get longer as running fitness improves, in both plans and custom workouts.
- Strength weights adapt to gender, and to height/weight when available.

---

**Parameters & Formulas**

This section lists the key input parameters and the exact formulas the generators use.

- Running base pace selection:
   - If `5km PB` provided: baseSeconds = fiveKm / 5
   - Else if `10km PB` provided: baseSeconds = tenKm / 10
   - Else if `1km PB` provided: baseSeconds = oneKm * 1.15

- Running pace zones (seconds per km):
   - recoverySec = max(baseSeconds * 1.40, 4*60 + 30)
   - easySec     = max(baseSeconds * 1.25, 4*60)
   - aerobicSec  = max(baseSeconds * 1.15, 3*60 + 30)
   - tempoSec    = baseSeconds * 1.05
   - thresholdSec= baseSeconds
   - anaerobicSec= baseSeconds * 0.90
   - Display format: `formatPace(seconds)` → `M:SS` and appended with `/km` in UI.

- Erg pace (Ski Erg / Row) computation (assumes stored PB is 1000m time):
   - racePace500 = stationTime / 2  // seconds per 500m
   - easy = racePace500 * 1.20 (display `/500m`)
   - hard = racePace500 * 1.05
   - max  = racePace500

   These values are exported as `ErgPaces` and injected into Hyrox station/circuit steps. When a Ski/Row step is built, the generator picks `easy|hard|max` according to the workout intensity.

- Hyrox fitness level (from PB minutes):
   - if pbMinutes < 65 → `elite`
   - else if pbMinutes < 75 → `advanced`
   - else if pbMinutes > 100 → `beginner`
   - else → `intermediate`

- Running fitness multiplier (scales run durations upward):
   - baseSeconds = fiveKm/5 (or fallback)
   - if baseSeconds <= 4:00/km → multiplier = 1.20
   - else if <= 4:30/km → multiplier = 1.15
   - else if <= 5:00/km → multiplier = 1.10
   - else if <= 5:30/km → multiplier = 1.05
   - else → multiplier = 1.00

- Strength (gym) load formula when `weight` available:
   - For each exercise we have base multipliers (example: deadlift [1.0, 1.6]).
   - loadLow  = baseMultiplierLow  * bodyweight * levelMultiplier * bmiMultiplier
   - loadHigh = baseMultiplierHigh * bodyweight * levelMultiplier * bmiMultiplier
   - levelMultiplier: `beginner`→0.9, `advanced`→1.1, `elite`→1.2, default→1.0
   - bmiMultiplier: if BMI < 20 → 0.9, if BMI > 27 → 1.05, else 1.0
   - Loads are rounded to nearest 2.5kg and returned as `low-highkg` ranges.

- Strength fallback (no bodyweight): gender & fitness-based fixed ranges are used (same as previous behaviour).

---

**Plan & Custom Generation Logic (formulas)**

- Run duration in plans (minutes):
   - runDuration = round(BASE_DURATIONS[availability].run * runTypeMultiplier * weekMultiplier * fitnessMultiplier * runFitnessMultiplier)
      - `runTypeMultiplier` comes from `RUN_TYPE_MULTIPLIERS` (e.g., `long` ~ 1.6)
      - `weekMultiplier` handles recovery/taper/progression (e.g., recovery 0.65)
      - `fitnessMultiplier` maps Hyrox fitness level to overall volume (e.g., intermediate 0.9)
      - `runFitnessMultiplier` lengthens runs for faster runners (see above)

- Strength/hyrox durations are similar but do not use `runFitnessMultiplier` (they use `fitnessMultiplier` and `weekMultiplier`).

---

**Duration → Intensity mapping (used by `planBuilders.ts`)**

- Running (examples):
   - `long` workout: <75min → `easy`, <105 → `moderate`, <135 → `high`, else `max`.
   - `tempo` workout: <45 → `easy`, <60 → `moderate`, <80 → `high`, else `max`.

- Hyrox workloads:
   - `circuit`: <35→easy, <45→moderate, <55→high, else max
   - `stations`/`endurance-mix`/`simulation`: <50→moderate, <65→high, else max

- Strength: different thresholds for `power` vs `upper/lower/full` to select sets/loads.

These mappings determine the `WorkoutIntensity` passed to individual generators which then pick durations, sets, reps, rest, and weights from their config tables.

---

**How intensity affects custom workouts**

- Generators accept `intensity: 'easy'|'moderate'|'high'|'max'` and choose values from `*_CONFIG.durationByIntensity`, `setsByIntensity`, `restByIntensity`, etc.
- Examples (from generator configs):
   - Long run main set durations: `easy` 60min, `moderate` 90min, `high` 120min, `max` 150min (config-driven)
   - Strength sets: `easy` 3 sets, `moderate` 3-4, `high` 4-5, `max` 5 sets (generator-config-driven)
   - Hyrox stations: sets and rest increase with intensity (e.g., max 5 sets, shorter rest; easy 2 sets, longer rest)

In short: intensity selects the row in each generator's config. The generator composes the workout (warmup/main/cooldown) using those selected values and optional runtime multipliers (e.g., running fitness multiplier for run durations).

---

If you want, I can:
- Add a small example calculation block to the UI (showing how a 21:00 5K → paces and a 70-min Hyrox PB → fitness level produce run durations and erg targets).
- Add unit tests that assert the numeric formulas (pace outputs, weight ranges, duration scaling).
