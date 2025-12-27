# Copilot Instructions for HyroXpert

## Big-picture architecture
- Entry happens in `src/main.tsx` → `App.tsx` wraps the entire UI with `QueryClientProvider`, `LanguageProvider`, shadcn `TooltipProvider`/`Toaster`s, and a `BrowserRouter` that only renders `[src/pages/Index.tsx](src/pages/Index.tsx#L1-L200)` plus a catch-all `NotFound` page.
- `[src/pages/Index.tsx](src/pages/Index.tsx#L1-L220)` is the orchestrator: it keeps the `UserProfile`, saved plans, and tab state in React state, loads/saves them to `localStorage` keys `hyrox-profile`, `hyrox-plans`, and `hyrox-active-plan`, and wires together the hero, onboarding flow, `PlansView`, `WorkoutsView`, `CalendarView`, and `BottomNav`.
- Plan generation lives in `[src/lib/generatePlan.ts](src/lib/generatePlan.ts#L1-L220)`: it derives pacing from running PBs/station times, builds workout blocks by type/phase, and exposes `generateTrainingPlan(profile, config)` for the page-level flow.

## Developer workflows & commands
- Standard scripts live in `[package.json](package.json#L1-L40)`: use `npm run dev` for local hot reload, `npm run build` / `npm run preview` for production bundles, and `npm run lint` to check TypeScript + ESLint rules before a commit.
- There are no backend calls yet, but React Query is configured in case you add fetches; you can dump `queryClient` data using the `QueryClientProvider` wrapper in `App.tsx` when you need to reset caches.
- To update meta tags for previews, edit `[index.html](index.html#L1-L40)` rather than adding runtime logic.

## Data flow & component conventions
- Onboarding data comes from `[src/components/OnboardingForm.tsx](src/components/OnboardingForm.tsx#L1-L200)`: it formats/parse PB inputs, auto-submits when an `initialProfile` exists, and exposes a single `onSubmit(profile)` to the parent.
- Plan creation is handled by `[src/components/PlanCreationForm.tsx](src/components/PlanCreationForm.tsx#L1-L200)` (choose weeks, category, race date/location), and `PlansView` uses the resulting `TrainingPlanConfig` to call `generateTrainingPlan`. `PlansView` also classifies saved plans into active vs. archived with date math (`differenceInDays`, `addDays`) before rendering cards with progress bars and archive toggles.
- Workout detail UI is powered by `components/WorkoutCard.tsx` and `components/WorkoutDetailView.tsx`, both of which map the generated workout types to translation keys defined in the shared language context.

## Styling and UI toolkit
- All UI primitives come from `src/components/ui/*` (shadcn + tailwind wrappers). Follow existing props such as `variant="hero"` on buttons, `gradient-card` utility classes, and `bg-secondary/50 border-border/50` borders when creating new cards so the look stays consistent.
- Animations rely heavily on `framer-motion` (`motion.div`, `AnimatePresence`) across onboarding and plan cards; keep the `hidden/visible` variant pattern if you add new animated sections.
- Design for mobile-first layouts: prioritize responsive behavior for both iOS and Android Safari/Chrome. Use Tailwind utility breakpoints to keep cards legible on phones and ensure tappable areas meet the touch-target sizes used elsewhere (e.g., buttons in `PlansView` and `BottomNav`).

## Localization & copy guidelines
- `src/contexts/LanguageContext.tsx` holds every copy key (English + Chinese). Always add new text via the `t('key')` helper and update both language tables together; keys use dot notation (e.g., `plans.empty`).
- When you need a reusable string, add it to this context so it participates in the language switch triggered by `LanguageToggle`. Avoid hardcoding Chinese or English strings elsewhere.

## Tips for working in this repo
- State is kept mostly in `Index`: pass `profile`, `savedPlans`, `activePlanId`, and the callback setters down to child components rather than duplicating storage.
- Translations and text-heavy cards (workouts, blocks, steps) are defined once in the context and referenced via `t('workout.hyroxSim')`, so keep copy changes centralized there.
- When you change the plan structure (`TrainingPlan`/`Workout` types), update consumers in `src/pages/Index.tsx`, `PlansView`, and `WorkoutsView` together because they all assume the same payload shape.
- Inspect `public/index.html` for metadata updates and `tailwind.config.ts` for theme colors when you need new gradients or palette tokens.

Keep the 