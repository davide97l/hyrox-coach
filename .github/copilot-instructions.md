# Copilot Instructions for HyXpert

## App Overview

HyXpert is a Hyrox training app built with React, TypeScript, Vite, and Capacitor (iOS/Android). It generates personalized multi-week training plans and on-demand custom workouts for Hyrox athletes.

## Architecture

```
App.tsx (Providers: QueryClient, Language, Router, Toaster)
    └── Index.tsx (Central state: profile, plans, activePlan, tab)
        ├── ProfileView (Profile tab)
        ├── PlansView (Plans tab)
        ├── WorkoutsView (Workouts tab)
        │   └── WorkoutDetailView → WorkoutPlayer
        └── BottomNav (Tab navigation)
```

## State Management

All core state lives in `pages/Index.tsx`:
- `profile: UserProfile | null` - User fitness data
- `savedPlans: SavedTrainingPlan[]` - All training plans
- `activePlanId: string | null` - Currently active plan
- `activeTab: TabType` - Current navigation tab

### LocalStorage Keys
| Key | Data |
|-----|------|
| `hyrox-profile` | UserProfile |
| `hyrox-plans` | SavedTrainingPlan[] |
| `hyrox-active-plan` | string (plan ID) |
| `hyrox-generated-workouts-{planId}` | GeneratedWorkout[] |
| `hyrox-language` | 'en' \| 'zh' |

## High-level Flow

- `src/main.tsx` boots the app and lets `App.tsx` wrap the UI with `QueryClientProvider`, `LanguageProvider`, shadcn `TooltipProvider`/`Toaster`, and a `BrowserRouter` that renders `pages/Index.tsx` plus the catch-all `NotFound` page.
- `pages/Index.tsx` drives the experience: it stores `UserProfile`, saved plans, and active plan state, persists them to localStorage, and orchestrates the hero, onboarding, plans, workouts, and bottom navigation views.
- `lib/plans/` creates periodized multi-week training plans with workout scheduling, fitness-based scaling, and race day handling, using shared generators from `lib/workouts/planBuilders.ts`.
- `lib/workouts/generateCustomWorkout.ts` creates on-demand single workouts with intensity-driven scaling and the same modular generator library.

## Key Directories

```
src/
├── pages/
│   └── Index.tsx          # Main state management, routing between views
├── components/
│   ├── OnboardingFlow.tsx # Multi-step onboarding wizard
│   ├── ProfileView.tsx    # Profile tab (view/edit profile, FAQ)
│   ├── PlansView.tsx      # Plans tab (list, create, delete plans)
│   ├── WorkoutsView.tsx   # Workouts tab (today's workout, week view)
│   ├── WorkoutDetailView.tsx # Full workout breakdown + translation maps
│   ├── WorkoutPlayer.tsx  # Guided workout execution with timer
│   ├── GenerateWorkoutModal.tsx # Custom workout generation UI
│   ├── BottomNav.tsx      # Tab navigation
│   └── ui/                # shadcn/ui primitives
├── lib/
│   ├── plans/
│   │   └── generatePlan.ts    # Plan generator implementation
│   ├── workouts/
│   │   ├── generateCustomWorkout.ts # Custom workout generator (single)
│   │   ├── workoutCommon.ts   # Pace/weight calculations (shared)
│   │   ├── generators/        # Modular run/hyrox/strength generators
│   │   ├── builders/
│   │   ├── planBuilders.ts
│   │   ├── specialWorkouts.ts
│   │   └── utils/
│   ├── generatedWorkoutStorage.ts # Generated workout persistence
│   ├── translationHelpers.ts # Translation utility functions
│   ├── shareImage.ts      # Share card image generation
│   └── shareWorkout.ts    # Share functionality
├── contexts/
│   ├── LanguageContext.tsx # i18n with all EN/ZH strings + t()
│   └── RevenueCatContext.tsx # Subscription management
├── types/
│   └── index.ts          # Core + generated workout types
└── config/
    ├── appConfig.ts       # App constants (APP_NAME, MAX_ACTIVE_PLANS)
    └── features.ts        # Feature flags
```

## Developer Workflows

- Standard scripts live in `package.json`: use `npm run dev` for hot reload, `npm run build` / `npm run preview` for production builds, and `npm run lint` before commits.
- React Query is wired into `App.tsx`; reset caches through its provider if you add fetches.
- Add meta tags by editing `index.html` instead of runtime logic.

## Workout Generation

### Training Plan Generator (`lib/plans/`)
Creates periodized multi-week plans:
- **Input**: UserProfile + TrainingPlanConfig
- **Output**: TrainingPlan[] (array of weeks with workouts)
- **Features**: Week structure (partial first week), periodization phases (Base/Build/Peak/Taper), recovery weeks (every 4th), fitness-based scaling, race day handling
- **Implementation**: delegates to `lib/workouts/planBuilders.ts` so plan workouts share the same modular generators as custom workouts

### Custom Workout Generator (`lib/workouts/generateCustomWorkout.ts`)
Creates on-demand single workouts:
- **Input**: type, intensity, profile, category, planId
- **Output**: GeneratedWorkout
- **Types**: easy-run, aerobic-run, long-run, tempo, fartlek, intervals, hyrox-functional, hyrox-stations, hyrox-endurance, hyrox-circuit, upper-strength, lower-strength, full-body-strength, power-strength
- **Features**: Intensity-driven scaling (easy→max), duration calculated from composition, uses modular `lib/workouts/generators/{run,hyrox,strength}`

### Shared Calculations (`lib/workouts/workoutCommon.ts`)
- `calculateTrainingPaces(runningPBs)` → pace zones (recovery, easy, aerobic, tempo, threshold, anaerobic)
- `calculateErgPaces(stationTimes)` → erg targets
- `getHyroxWeights(gender, category)` → station weights
- `getGymWeights(gender, fitnessLevel)` → gym weights

## Translation System

### LanguageContext.tsx
- Exports `useLanguage()` hook with `{ t, language, setLanguage }`
- Contains all EN/ZH strings with dot-notation keys
- Supports parameterized strings: `t('plans.daysLeft', { n: 5 })`

### Translation Maps (WorkoutDetailView.tsx)
Maps English workout content to translation keys:
- `stepNameMap`: Step names → `step.*` keys
- `blockNameMap`: Block names → `block.*` keys
- `noteMap`: Technique notes → `note.*` keys
- `descriptionMap`/`descriptionTextMap`: Descriptions → `desc.*`/`stepDesc.*` keys
- `titleMap`: Workout titles → `workout.*` keys
- `dayMap`: Day names → `day.*` keys
- `paceMap`: Pace labels → `pace.*` keys

### Translation Helpers (`lib/translationHelpers.ts`)
- `translateStepName(name, t, options)` - Handles AMRAP, set labels, fractions
- `translateNote(note, t)` - Handles multi-part notes
- `translateDescription(desc, t)` - Handles complex descriptions
- `translateBlockName(name, t)`, `translateTitle(title, t)`, `translateDay(day, t)`
- `translateIntensity(intensity, t)`, `getPaceLabel(pace, t)`

### Adding New Strings
1. Add to both `en` and `zh` in `LanguageContext.tsx`
2. For workout content, add mapping in `WorkoutDetailView.tsx`
3. Use `t('key')` in components

## Components & UI Patterns

- Onboarding flows: `OnboardingFlow.tsx`, `OnboardingForm.tsx`, `PlanCreationForm.tsx`
- Workout features: `WorkoutCard.tsx`, `WorkoutDetailView.tsx`, `WorkoutPlayer.tsx`, `WorkoutShareModal.tsx`
- Visual primitives from `components/ui/*` (shadcn/Tailwind wrappers)
- Prefer semantic variants (`variant="hero"`, `gradient-card` utilities)
- Mobile-first design with Tailwind breakpoints
- Animations with `framer-motion` variants (`hidden/visible`)

## Data Types (types/index.ts)

```typescript
interface UserProfile {
  gender: 'male' | 'female';
  hyroxOpenPB?: number;      // seconds
  hyroxProPB?: number;       // seconds
  runningPBs?: { oneKm?, fiveKm?, tenKm? };  // seconds
  stationTimes?: { skiErg?, sledPush?, ... };  // seconds
}

interface TrainingPlanConfig {
  category: 'open' | 'pro';
  weeklyAvailability: 3 | 4 | 5 | 6 | 7;
  weeksUntilRace?: number;
  raceDate?: Date;
  raceLocation?: string;
}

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

## Tips & Conventions

- Pass shared plan state (`profile`, `savedPlans`, `activePlanId`, setters) from `Index.tsx` into children
- When `TrainingPlan`/`Workout` types change, update all consumers at once
- Use `hooks/use-mobile.tsx` for responsive detection
- Use `hooks/use-toast.ts` for toast messaging
- Keep metadata changes in `index.html` and colors in `tailwind.config.ts`
- The `android`, `ios`, `screens`, and `resources` folders are Capacitor/mobile assets

## Documentation

See `doc/` for detailed documentation:
- [app-logic.md](../doc/app-logic.md) - Overall app architecture and flow
- [workout-plan-generator.md](../doc/workout-plan-generator.md) - Training plan generation
- [custom-workout-generator.md](../doc/custom-workout-generator.md) - Custom workout generation
- [translation-system.md](../doc/translation-system.md) - Internationalization system
