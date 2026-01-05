# Copilot Instructions for HyXpert

## High-level flow
- `src/main.tsx` boots the app and lets `App.tsx` wrap the UI with `QueryClientProvider`, `LanguageProvider`, shadcn `TooltipProvider`/`Toaster`, and a `BrowserRouter` that renders `pages/Index.tsx` plus the catch-all `NotFound` page.
- `pages/Index.tsx` drives the experience: it stores `UserProfile`, saved plans, and active plan state, persists them to `localStorage` keys (`hyrox-profile`, `hyrox-plans`, `hyrox-active-plan`), and orchestrates the hero, onboarding, plans, workouts, calendar, and bottom navigation views.
- `lib/generatePlan.ts` is the plan factory that derives pacing from PBs/station times, builds workout blocks by type/phase, and exposes `generateTrainingPlan(profile, config)` for `PlansView`, `WorkoutsView`, and `WorkoutDetailView`.

## Developer workflows
- Standard scripts live in `package.json`: use `npm run dev` for hot reload, `npm run build` / `npm run preview` for production builds, and `npm run lint` before commits.
- React Query is wired into `App.tsx`; reset caches through its provider if you add fetches. Add meta tags by editing `index.html` instead of runtime logic.

## Components & UI patterns
- Onboarding flows live in `components/OnboardingFlow.tsx`, `OnboardingForm.tsx`, and `PlanCreationForm.tsx`; they parse PB inputs, expose `onSubmit`, and rely on `t()` for translated copy.
- Workout features center on `components/WorkoutCard.tsx`, `WorkoutDetailView.tsx`, `WorkoutPlayer.tsx`, and `WorkoutShareModal.tsx`, all of which consume generated plans, use shared translation helpers, and animate with `framer-motion` variants (`hidden/visible`).
- Visual primitives come from `components/ui/*` (shadcn/Tailwind wrappers); prefer their semantic variants (`variant="hero"`, `gradient-card` utilities, `bg-secondary/50 border-border/50`) and avoid inline ad-hoc styles.
- Design is mobile-first—use Tailwind breakpoints to keep cards/buttons legible and match touch-target sizes used elsewhere (e.g., `PlansView`, `BottomNav`).

## Localization & helpers
- `contexts/LanguageContext.tsx` holds every English + Chinese copy key and exposes `t('...')`. Always add new strings through this context and keep the dot notation keys consistent across languages.
- Shared translation maps live in `lib/translationMaps.ts` (`stepNameMap`, `blockNameMap`, `noteMap`, `descriptionMap`, `descriptionTextMap`, `paceMap`, `titleMap`, `dayMap`). `lib/translationHelpers.ts` builds on those maps for step/block/day translations, duration/reps formatting, intensity colors, and voice helpers—keep the maps aligned with `LanguageContext` keys so every workout view, player, and share surface renders consistent copy.
- `lib/shareWorkout.ts` and `lib/shareImage.ts` depend on the same helpers/maps to build translated share cards outside React render loops; keep those utilities small, synchronous, and free of component state.

## Tips & conventions
- Pass shared plan state (`profile`, `savedPlans`, `activePlanId`, setters) from `Index.tsx` into children so you don’t duplicate storage.
- When `TrainingPlan`/`Workout` types change, update every consumer (`pages/Index.tsx`, `PlansView.tsx`, `WorkoutsView.tsx`, `WorkoutDetailView.tsx`) at once—many components assume the same payload shape.
- Use `hooks/use-mobile.tsx` and `hooks/use-toast.ts` anytime you need responsive detection or toast messaging in new components.
- Keep metadata changes in `public/index.html` and new colors/gradients in `tailwind.config.ts` rather than sprinkling ad-hoc tokens throughout the styles.
- The `android`, `ios`, `screens`, and `resources` folders are Capacitor/mobile assets—touch them only for native shipping updates.