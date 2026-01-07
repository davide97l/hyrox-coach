# HyXpert App Logic Documentation

## Overview

HyXpert is a Hyrox training app that generates personalized training plans and individual workouts. The app is built with React, TypeScript, Vite, and Capacitor for iOS/Android deployment.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         App.tsx                              │
│  (QueryClientProvider, LanguageProvider, Router, Toaster)   │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                        Index.tsx                             │
│     (Main state: profile, plans, activePlan, activeTab)     │
└─────────────────────────────────────────────────────────────┘
        │              │              │              │
        ▼              ▼              ▼              ▼
┌──────────────┬──────────────┬──────────────┬──────────────┐
│ ProfileView  │  PlansView   │ WorkoutsView │  BottomNav   │
└──────────────┴──────────────┴──────────────┴──────────────┘
```

## State Management

### Central State (Index.tsx)

All core application state lives in `pages/Index.tsx`:

```typescript
// Core state
const [profile, setProfile] = useState<UserProfile | null>(null);
const [savedPlans, setSavedPlans] = useState<SavedTrainingPlan[]>([]);
const [activePlanId, setActivePlanId] = useState<string | null>(null);
const [activeTab, setActiveTab] = useState<TabType>('workouts');
const [isOnboarding, setIsOnboarding] = useState(true);
```

### LocalStorage Persistence

State is persisted to localStorage with these keys:

| Key | Data | Purpose |
|-----|------|---------|
| `hyrox-profile` | `UserProfile` | User fitness data |
| `hyrox-plans` | `SavedTrainingPlan[]` | All training plans |
| `hyrox-active-plan` | `string` | Active plan ID |
| `hyrox-generated-workouts-{planId}` | `GeneratedWorkout[]` | Custom workouts per plan |
| `hyrox-language` | `'en' \| 'zh'` | Language preference |

### Data Flow

```
User Action → State Update → localStorage Save → Re-render
                    ↓
              Child Components receive props
```

---

## User Journey

### 1. Onboarding Flow

```
App Launch
    │
    ▼ (no profile in localStorage)
┌─────────────────┐
│ OnboardingFlow  │
│  - HeroSection  │
│  - ProfileStep  │
│  - PlanStep     │
└─────────────────┘
    │
    ▼ (onComplete callback)
handleOnboardingComplete(profile, config)
    │
    ├─► setProfile(profile)
    ├─► generateTrainingPlan()
    ├─► setSavedPlans([newPlan])
    └─► setActivePlanId(newPlan.id)
```

### 2. Main App Navigation

Three tabs accessible via `BottomNav`:

| Tab | Component | Purpose |
|-----|-----------|---------|
| Profile | `ProfileView` | View/edit profile, FAQ, options |
| Plans | `PlansView` | Manage training plans |
| Workouts | `WorkoutsView` | View daily workouts |

### 3. Workout Execution Flow

```
WorkoutsView (today's workout cards)
    │
    ▼ (tap workout)
WorkoutDetailView (full workout details)
    │
    ▼ (tap "Start Workout")
WorkoutPlayer (guided execution with timer)
    │
    ▼ (complete workout)
Back to WorkoutsView
```

---

## Key Components

### OnboardingFlow

**Location**: `src/components/OnboardingFlow.tsx`

Multi-step form collecting:
1. **Profile Data** (OnboardingForm):
   - Gender
   - Running PBs (1km, 5km, 10km)
   - Hyrox PBs (Open/Pro)
   - Station times

2. **Plan Configuration** (PlanCreationForm):
   - Category (Open/Pro)
   - Training days per week (3-7)
   - Race date/weeks until race
   - Race location (optional)

### ProfileView

**Location**: `src/components/ProfileView.tsx`

Features:
- Display current profile data
- Edit profile (updates paces in future plans)
- FAQ section
- Options (reset data)

### PlansView

**Location**: `src/components/PlansView.tsx`

Features:
- List all saved plans (active + archived)
- Create new plans
- Select active plan
- Delete plans
- Plan limit enforcement (configurable via `MAX_ACTIVE_PLANS`)

### WorkoutsView

**Location**: `src/components/WorkoutsView.tsx`

Features:
- Today's workout card
- Week overview
- Generate custom workouts
- View generated workouts

### WorkoutDetailView

**Location**: `src/components/WorkoutDetailView.tsx`

Features:
- Full workout breakdown
- Block-by-block structure
- Pace guidance display
- Share workout card
- Start workout button

### WorkoutPlayer

**Location**: `src/components/WorkoutPlayer.tsx`

Features:
- Step-by-step guidance
- Timer (countdown/count-up)
- Audio cues (voice announcements)
- Set tracking for multi-set exercises
- Rest period management
- Pause/resume functionality
- Progress indicator

---

## Data Types

### Core Types (types/index.ts)

```typescript
// User fitness profile
interface UserProfile {
  gender: 'male' | 'female';
  hyroxOpenPB?: number;      // seconds
  hyroxProPB?: number;       // seconds
  runningPBs?: {
    oneKm?: number;          // seconds
    fiveKm?: number;         // seconds
    tenKm?: number;          // seconds
  };
  stationTimes?: {
    skiErg?: number;         // seconds
    sledPush?: number;
    sledPull?: number;
    burpeeBroadJump?: number;
    rowing?: number;
    farmersCarry?: number;
    lunges?: number;
    wallBalls?: number;
  };
}

// Plan configuration
interface TrainingPlanConfig {
  category: 'open' | 'pro';
  weeklyAvailability: 3 | 4 | 5 | 6 | 7;
  weeksUntilRace?: number;
  raceDate?: Date;
  raceLocation?: string;
}

// Saved plan with metadata
interface SavedTrainingPlan {
  id: string;
  name: string;
  createdAt: Date;
  config: TrainingPlanConfig;
  weeks: TrainingPlan[];
  startDate: Date;
  raceDate: Date;
}

// Weekly plan
interface TrainingPlan {
  id: string;
  weekNumber: number;
  focus: string;
  workouts: Workout[];
  totalVolume: number;
  notes: string;
  startDate?: Date;
}

// Individual workout
interface Workout {
  id: string;
  day: string;
  date?: Date;
  type: 'run' | 'strength' | 'hyrox-specific' | 'recovery' | 'rest';
  title: string;
  duration: number;
  description: string;
  blocks?: WorkoutBlock[];
  intensity: 'low' | 'moderate' | 'high' | 'max';
  paceGuidance?: string;
}

// Workout structure
interface WorkoutBlock {
  name: string;
  steps: WorkoutStep[];
}

interface WorkoutStep {
  name: string;
  duration?: string;
  sets?: number;
  reps?: string;
  distance?: string;
  pace?: string;
  intensity?: 'recovery' | 'easy' | 'moderate' | 'hard' | 'max';
  rest?: string;
  description?: string;
  circuitSteps?: WorkoutStep[];  // For AMRAP circuits
}
```

---

## Key Logic Modules

### Plan Generation (lib/plans/)

Creates periodized multi-week training plans:
- Week structure (partial first week, full weeks after)
- Workout scheduling based on availability
- Fitness-based scaling
- Race day handling
- Uses modular workout builders from `lib/workouts/planBuilders.ts`

See: [Workout Plan Generator Documentation](./workout-plan-generator.md)

### Custom Workout Generation (lib/workouts/generateCustomWorkout.ts)

Creates on-demand single workouts:
- 14 workout types across run/hyrox/strength categories
- Intensity-driven scaling
- Duration calculation
- Uses modular generators from `lib/workouts/generators/`

See: [Custom Workout Generator Documentation](./custom-workout-generator.md)

### Workout Generators (lib/workouts/generators/)

Modular workout generators organized by category:
- **Run**: easyRun, aerobicRun, longRun, tempoRun, fartlek, intervals
- **Hyrox**: functional, stations, enduranceMix, circuit
- **Strength**: upper, lower, fullBody, power
- Each generator has separate `.ts` and `.config.ts` files

### Pace/Weight Calculations (lib/workouts/workoutCommon.ts)

Shared utilities:
- `calculateTrainingPaces()`: Running PBs → pace zones
- `calculateErgPaces()`: Station times → erg targets
- `getHyroxWeights()`: Gender/category → station weights
- `getGymWeights()`: Gender/fitness → gym weights

### Plan Status (lib/planStatus.ts)

Plan classification and progress:
- Active vs archived plans
- Progress calculation
- Days remaining

---

## Refactored Code Structure

The repository's workout and plan generation code was reorganized to better group related functionality:

- `src/lib/plans/` now contains the main plan generation implementation (periodized plan builders and exports). A lightweight `src/lib/generatePlan.ts` re-exports the implementation for backwards compatibility.
- `src/lib/workouts/` contains the custom workout generator, shared utilities, modular workout generators, and plan-related builders:
  - `generateCustomWorkout.ts` — top-level custom workout generator that composes generators.
  - `workoutCommon.ts` — shared pace/weight calculation utilities.
  - `generators/` — per-category generators (`run/`, `hyrox/`, `strength/`) with individual `.ts` and `.config.ts` files.
  - `builders/`, `planBuilders.ts`, `specialWorkouts.ts`, and `utils/` — helper builders and rules used by both plans and generators.

This keeps all workout-generation logic centralized under `src/lib/workouts/` while plan-level orchestration lives in `src/lib/plans/`.


## Configuration

### App Config (config/appConfig.ts)

```typescript
export const APP_NAME = 'HyXpert';
export const APP_NAME_PRO = 'HyXpert PRO';
export const MAX_ACTIVE_PLANS = 2;
```

### Feature Flags (config/features.ts)

Toggle features for development/production.

---

## Mobile (Capacitor)

### Platforms

- **iOS**: `ios/` directory
- **Android**: `android/` directory

### Configuration

- `capacitor.config.ts`: Capacitor settings
- Native assets in `resources/` and `screens/`

### Build Commands

```bash
npm run build          # Build web assets
npx cap sync           # Sync to native projects
npx cap open ios       # Open Xcode
npx cap open android   # Open Android Studio
```

---

## Styling

### Tailwind CSS

- Configuration: `tailwind.config.ts`
- Global styles: `src/index.css`, `src/App.css`

### shadcn/ui Components

Located in `src/components/ui/`:
- All primitives (Button, Card, Dialog, etc.)
- Custom variants defined in each component

### Design Patterns

- Mobile-first responsive design
- Gradient backgrounds for cards
- Consistent color tokens via Tailwind
- Framer Motion for animations

---

## File Structure Summary

```
src/
├── main.tsx              # Entry point
├── App.tsx               # Root component with providers
├── pages/
│   ├── Index.tsx         # Main app with state management
│   └── NotFound.tsx      # 404 page
├── components/
│   ├── OnboardingFlow.tsx    # Onboarding wizard
│   ├── ProfileView.tsx       # Profile tab
│   ├── PlansView.tsx         # Plans tab
│   ├── WorkoutsView.tsx      # Workouts tab
│   ├── WorkoutDetailView.tsx # Workout details
│   ├── WorkoutPlayer.tsx     # Guided workout
│   ├── BottomNav.tsx         # Navigation
│   └── ui/                   # shadcn components
├── lib/
│   ├── plans/                # Multi-week plan generator implementation
│   │   └── generatePlan.ts
│   ├── workouts/             # Centralized workout generation code
│   │   ├── generateCustomWorkout.ts
│   │   ├── workoutCommon.ts
│   │   ├── generators/
│   │   │   ├── run/
│   │   │   ├── hyrox/
│   │   │   └── strength/
│   │   ├── builders/
│   │   ├── planBuilders.ts
│   │   └── specialWorkouts.ts
│   ├── generatedWorkoutStorage.ts
│   ├── planStatus.ts
│   ├── translationHelpers.ts # Translation utilities
│   └── shareImage.ts         # Share card generation
├── contexts/
│   ├── LanguageContext.tsx   # i18n context
│   └── RevenueCatContext.tsx # Subscriptions
├── types/
│   └── index.ts             # Core + generated workout types
└── config/
    ├── appConfig.ts          # App constants
    └── features.ts           # Feature flags
```

---

**Last Updated**: January 7, 2026  
**Related**: [Workout Plan Generator](./workout-plan-generator.md) | [Custom Workout Generator](./custom-workout-generator.md) | [Translation System](./translation-system.md)
