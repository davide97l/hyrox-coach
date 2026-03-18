import { Suspense, lazy, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { addDays, startOfDay } from 'date-fns';
import { BottomNav, TabType } from '@/components/BottomNav';
import { HeroLanding } from '@/components/HeroLanding';
import { LoadingPage } from '@/components/LoadingPage';
import { generateTrainingPlan } from '@/lib/plans';
import { classifyTrainingPlans } from '@/lib/planStatus';
import { MAX_ACTIVE_PLANS } from '@/config/appConfig';
import { UserProfile, TrainingPlanConfig, SavedTrainingPlan } from '@/types';
import { useAuth } from '@/contexts/AuthContext';
import { loadUserState, saveUserState, type UserStateBlob } from '@/lib/cloud/userState';
import { isOnline } from '@/lib/network';
import { WORKOUT_TIMER_SETTINGS_KEY } from '@/lib/workoutTimerSettings';

const AuthView = lazy(() => import('@/components/AuthView').then((m) => ({ default: m.AuthView })));
const OnboardingFlow = lazy(() => import('@/components/OnboardingFlow').then((m) => ({ default: m.OnboardingFlow })));
const ProfileView = lazy(() => import('@/components/ProfileView').then((m) => ({ default: m.ProfileView })));
const PlansView = lazy(() => import('@/components/PlansView').then((m) => ({ default: m.PlansView })));
const WorkoutsView = lazy(() => import('@/components/WorkoutsView').then((m) => ({ default: m.WorkoutsView })));

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toDate(value: unknown): Date {
  if (value instanceof Date) return value;
  if (typeof value === 'string' || typeof value === 'number') return new Date(value);
  return new Date(String(value ?? ''));
}

function parsePlans(plans: unknown): SavedTrainingPlan[] {
  if (!Array.isArray(plans)) return [];

  const parsed = plans
    .map((plan) => {
      if (!isRecord(plan)) return null;

      const weeksRaw = plan.weeks;
      const weeks = Array.isArray(weeksRaw)
        ? weeksRaw
            .map((week) => {
              if (!isRecord(week)) return null;

              const workoutsRaw = week.workouts;
              const workouts = Array.isArray(workoutsRaw)
                ? workoutsRaw
                    .map((workout) => {
                      if (!isRecord(workout)) return null;

                      return {
                        ...workout,
                        date: workout.date ? toDate(workout.date) : undefined,
                      };
                    })
                    .filter(Boolean)
                : [];

              return {
                ...week,
                startDate: week.startDate ? toDate(week.startDate) : undefined,
                workouts,
              };
            })
            .filter(Boolean)
        : [];

      return {
        ...plan,
        createdAt: toDate(plan.createdAt),
        startDate: toDate(plan.startDate),
        raceDate: toDate(plan.raceDate),
        weeks,
      };
    })
    .filter(Boolean);

  return parsed as unknown as SavedTrainingPlan[];
}

function clearLocalTrainingCache() {
  localStorage.removeItem('hyrox-profile');
  localStorage.removeItem('hyrox-plans');
  localStorage.removeItem('hyrox-active-plan');
  localStorage.removeItem('hyrox-language');
  localStorage.removeItem('generated_workouts');
  localStorage.removeItem(WORKOUT_TIMER_SETTINGS_KEY);

  // Remove any per-plan generated workouts.
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const key = localStorage.key(i);
    if (key && key.startsWith('hyrox-generated-workouts-')) {
      localStorage.removeItem(key);
    }
  }
}

const Index = () => {
  const { isLoading: authLoading, supabaseJwt, userId, phone, loginSeq } = useAuth();
  const [loggedOutScreen, setLoggedOutScreen] = useState<'hero' | 'auth'>('hero');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [savedPlans, setSavedPlans] = useState<SavedTrainingPlan[]>([]);
  const [activePlanId, setActivePlanId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('workouts');
  const [isOnboarding, setIsOnboarding] = useState(true);
  const [syncedLoginSeq, setSyncedLoginSeq] = useState<number | null>(null);
  const { activePlans } = classifyTrainingPlans(savedPlans);
  const activePlanLimitReached = activePlans.length >= MAX_ACTIVE_PLANS;

  // Load from localStorage on mount (cache/fallback)
  useEffect(() => {
    try {
      const savedProfile = localStorage.getItem('hyrox-profile');
      const savedPlansData = localStorage.getItem('hyrox-plans');
      const savedActivePlan = localStorage.getItem('hyrox-active-plan');

      if (savedProfile) {
        setProfile(JSON.parse(savedProfile));
        setIsOnboarding(false);
      }
      if (savedPlansData) {
        const plans = JSON.parse(savedPlansData);
        setSavedPlans(parsePlans(plans));
      }
      if (savedActivePlan) {
        setActivePlanId(savedActivePlan);
      }
    } catch {
      // If local cache is corrupted, ignore it and continue.
    }
  }, []);

  // If we are logged out, always start at the Hero landing (not the auth form).
  useEffect(() => {
    if (!supabaseJwt) setLoggedOutScreen('hero');
  }, [supabaseJwt]);

  // Cloud -> local sync ONLY on explicit login.
  useEffect(() => {
    if (!supabaseJwt || !userId) return;
    if (loginSeq === 0) return; // app launch auto-session should not trigger sync
    if (syncedLoginSeq === loginSeq) return; // already synced for this login

    let cancelled = false;
    (async () => {
      try {
          // First, skip database sync while offline.
          if (!isOnline()) return;

          // ALWAYS clear local state on an explicit login to prevent cross-account
          // data leakage. This runs before fetching remote so a new user (no remote
          // data) always starts with a clean slate instead of seeing the previous
          // account's cached data.
          clearLocalTrainingCache();
          setProfile(null);
          setSavedPlans([]);
          setActivePlanId(null);
          setActiveTab('workouts');
          setIsOnboarding(true);

          // Fetch remote user state and hydrate if it exists.
          const remote = await loadUserState(supabaseJwt);
          if (cancelled) return;

          if (remote) {
            if (remote.profile) {
              setProfile(remote.profile as UserProfile);
              setIsOnboarding(false);
              localStorage.setItem('hyrox-profile', JSON.stringify(remote.profile));
            }

            if (Array.isArray(remote.savedPlans)) {
              const parsed = parsePlans(remote.savedPlans);
              setSavedPlans(parsed);
              localStorage.setItem('hyrox-plans', JSON.stringify(remote.savedPlans));
            }

            if (typeof remote.activePlanId === 'string' || remote.activePlanId === null) {
              setActivePlanId(remote.activePlanId);
              if (remote.activePlanId) localStorage.setItem('hyrox-active-plan', remote.activePlanId);
            }

            // Hydrate generated workouts local cache
            if (remote.generatedWorkouts) {
              localStorage.setItem('generated_workouts', JSON.stringify(remote.generatedWorkouts));
              window.dispatchEvent(new Event('hyrox-generated-workouts-changed'));
            }
          }
        } catch (e) {
          // If remote fetch fails after clearing local state, the user will see
          // onboarding. Their data is safe in the cloud and will re-sync next login.
          console.error('[sync] login sync failed:', e);
        } finally {
          if (!cancelled) setSyncedLoginSeq(loginSeq);
        }
    })();

    return () => {
      cancelled = true;
    };
  }, [supabaseJwt, userId, loginSeq, syncedLoginSeq]);

  // Save to localStorage
  useEffect(() => {
    if (profile) {
      localStorage.setItem('hyrox-profile', JSON.stringify(profile));
    }
  }, [profile]);

  useEffect(() => {
    localStorage.setItem('hyrox-plans', JSON.stringify(savedPlans));
  }, [savedPlans]);

  useEffect(() => {
    if (activePlanId) {
      localStorage.setItem('hyrox-active-plan', activePlanId);
    }
  }, [activePlanId]);

  // Save everything to Supabase (debounced) when state or generated workouts change.
  useEffect(() => {
    if (!supabaseJwt || !userId) return;
    // Don't save until we've completed the one-time login sync for this login.
    if (loginSeq !== 0 && syncedLoginSeq !== loginSeq) return;

    let timer: number | null = null;
    const schedule = () => {
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(async () => {
        // Skip database sync while offline.
        if (!isOnline()) return;

        const generatedRaw = localStorage.getItem('generated_workouts');
        const generatedWorkouts = generatedRaw ? JSON.parse(generatedRaw) : null;

        const state: UserStateBlob = {
          profile,
          savedPlans,
          activePlanId,
          generatedWorkouts,
        };

        try {
          await saveUserState(supabaseJwt, phone || '', state);
        } catch (e) {
          console.error('Failed to save user state to cloud:', e);
        }
      }, 400);
    };

    const onGeneratedChanged = () => schedule();
    window.addEventListener('hyrox-generated-workouts-changed', onGeneratedChanged);

    // schedule on mount/change
    schedule();

    return () => {
      window.removeEventListener('hyrox-generated-workouts-changed', onGeneratedChanged);
      if (timer) window.clearTimeout(timer);
    };
  }, [supabaseJwt, userId, phone, profile, savedPlans, activePlanId, loginSeq, syncedLoginSeq]);

  const handleOnboardingComplete = (userProfile: UserProfile, planConfig: TrainingPlanConfig) => {
    setProfile(userProfile);
    setIsOnboarding(false);

    // Immediately create the first plan
    const startDate = startOfDay(new Date());
    const weeksToGenerate = Math.min(planConfig.weeksUntilRace || 12, 16);

    // Week structure matches generator: week 1 starts today and ends Sunday; week 2+ runs Monday-Sunday
    const startDayOfWeek = startDate.getDay();
    const daysInWeek1 = startDayOfWeek === 0 ? 1 : 7 - startDayOfWeek + 1;
    const lastWeekSunday = addDays(startDate, (daysInWeek1 - 1) + (weeksToGenerate - 1) * 7);
    const defaultRaceSaturday = addDays(lastWeekSunday, -1);

    const raceDate = (() => {
      if (planConfig.raceDate) {
        const selected = startOfDay(planConfig.raceDate);
        const day = selected.getDay();
        if (day === 0) return addDays(selected, -1); // Sunday -> Saturday
        if (day === 6) return selected; // Saturday
        return defaultRaceSaturday; // enforce weekend-only
      }
      return defaultRaceSaturday;
    })();

    const normalizedConfig: TrainingPlanConfig = { ...planConfig, raceDate };
    const weeks = generateTrainingPlan(userProfile, normalizedConfig);

    // Generate plan name: Hyrox (category) (city_name) (Year) or Hyrox (category) (Year)
    const year = raceDate.getFullYear();
    const categoryLabel = normalizedConfig.category === 'pro' ? 'Pro' : 'Open';
    const basePlanName = normalizedConfig.raceLocation 
      ? `Hyrox ${categoryLabel} ${normalizedConfig.raceLocation} ${year}`
      : `Hyrox ${categoryLabel} ${year}`;

    const newPlan: SavedTrainingPlan = {
      id: `plan-${Date.now()}`,
      name: basePlanName,
      createdAt: startDate,
      config: normalizedConfig,
      weeks,
      startDate,
      raceDate,
    };
    
    setSavedPlans([newPlan]);
    setActivePlanId(newPlan.id);
    setActiveTab('workouts');
  };

  const handleCreatePlan = (config: TrainingPlanConfig) => {
    if (!profile) return;
    if (activePlanLimitReached) {
      setActiveTab('plans');
      return;
    }

    const startDate = startOfDay(new Date());
    const weeksToGenerate = Math.min(config.weeksUntilRace || 12, 16);

    // Week structure matches generator: week 1 starts today and ends Sunday; week 2+ runs Monday-Sunday
    const startDayOfWeek = startDate.getDay();
    const daysInWeek1 = startDayOfWeek === 0 ? 1 : 7 - startDayOfWeek + 1;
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

    const normalizedConfig: TrainingPlanConfig = { ...config, raceDate };
    const weeks = generateTrainingPlan(profile, normalizedConfig);

    // Generate plan name: Hyrox (category) (city_name) (Year) or Hyrox (category) (Year)
    const year = raceDate.getFullYear();
    const categoryLabel = normalizedConfig.category === 'pro' ? 'Pro' : 'Open';
    const basePlanName = normalizedConfig.raceLocation 
      ? `Hyrox ${categoryLabel} ${normalizedConfig.raceLocation} ${year}`
      : `Hyrox ${categoryLabel} ${year}`;

    const getUniquePlanName = (baseName: string) => {
      let highestDuplicate = 0;
      savedPlans.forEach((plan) => {
        if (plan.name === baseName) {
          highestDuplicate = Math.max(highestDuplicate, 1);
        } else if (plan.name.startsWith(`${baseName} `)) {
          const suffix = parseInt(plan.name.slice(baseName.length + 1), 10);
          if (!Number.isNaN(suffix)) {
            highestDuplicate = Math.max(highestDuplicate, suffix);
          }
        }
      });
      return highestDuplicate === 0 ? baseName : `${baseName} ${highestDuplicate + 1}`;
    };

    const planName = getUniquePlanName(basePlanName);

    const newPlan: SavedTrainingPlan = {
      id: `plan-${Date.now()}`,
      name: planName,
      createdAt: startDate,
      config: normalizedConfig,
      weeks,
      startDate,
      raceDate,
    };
    
    setSavedPlans(prev => [...prev, newPlan]);
    setActivePlanId(newPlan.id);
    setActiveTab('workouts');
  };

  const handleDeletePlan = (planId: string) => {
    setSavedPlans((prevPlans) => {
      const nextPlans = prevPlans.filter((p) => p.id !== planId);

      setActivePlanId((prevActivePlanId) => {
        if (prevActivePlanId !== planId) return prevActivePlanId;
        return nextPlans.length > 0 ? nextPlans[0].id : null;
      });

      if (nextPlans.length === 0) {
        setActiveTab('workouts');
      }

      return nextPlans;
    });
  };

  const handleResetOnboarding = () => {
    clearLocalTrainingCache();

    setProfile(null);
    setSavedPlans([]);
    setActivePlanId(null);
    setActiveTab('workouts');
    setIsOnboarding(true);
  };

  const activePlan = savedPlans.find(p => p.id === activePlanId) || null;

  if (authLoading) {
    return <LoadingPage />;
  }

  if (!supabaseJwt) {
    if (loggedOutScreen === 'hero') {
      return <HeroLanding onStart={() => setLoggedOutScreen('auth')} />;
    }

    return (
      <Suspense fallback={<LoadingPage />}>
        <AuthView />
      </Suspense>
    );
  }

  // After an explicit login, we run a one-time cloud->local sync that may flip
  // isOnboarding from true->false. Avoid flashing the onboarding UI before the
  // sync finishes by showing nothing during the sync.
  if (loginSeq !== 0 && syncedLoginSeq !== loginSeq) {
    return <LoadingPage />;
  }

  if (isOnboarding) {
    return (
      <Suspense fallback={<LoadingPage />}>
        <OnboardingFlow onComplete={handleOnboardingComplete} />
      </Suspense>
    );
  }

  return (
    <div className="bg-background pb-24">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-primary/5 blur-[120px] rounded-full" />
      </div>

      <main className="relative z-10 container mx-auto px-4 py-6 pb-8 max-w-4xl">
        <Suspense fallback={<LoadingPage />}>
          <AnimatePresence mode="wait">
            {activeTab === 'profile' && profile && (
              <motion.div key="profile" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <ProfileView profile={profile} onUpdate={setProfile} onResetOnboarding={handleResetOnboarding} />
              </motion.div>
            )}
            {activeTab === 'plans' && profile && (
              <motion.div key="plans" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <PlansView
                  profile={profile}
                  savedPlans={savedPlans}
                  activePlanId={activePlanId}
                  onCreatePlan={handleCreatePlan}
                  onSelectPlan={setActivePlanId}
                  onDeletePlan={handleDeletePlan}
                  maxActivePlans={MAX_ACTIVE_PLANS}
                />
              </motion.div>
            )}
            {activeTab === 'workouts' && (
              <motion.div key="workouts" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <WorkoutsView activePlan={activePlan} userProfile={profile} onCreatePlan={() => setActiveTab('plans')} />
              </motion.div>
            )}
          </AnimatePresence>
        </Suspense>
      </main>

      <BottomNav
        activeTab={activeTab}
        onTabChange={(tab) => {
          if (tab === 'plans' && savedPlans.length === 0) {
            setActiveTab('plans');
            return;
          }
          setActiveTab(tab);
        }}
      />
    </div>
  );
};

export default Index;
