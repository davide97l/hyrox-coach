import { Suspense, lazy, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { addDays, startOfDay } from 'date-fns';
import { useLocation, useNavigate } from 'react-router-dom';
import { BottomNav, TabType } from '@/components/BottomNav';
import { HeroLanding } from '@/components/HeroLanding';
import { LoadingPage } from '@/components/LoadingPage';
import { generateTrainingPlan } from '@/lib/plans';
import { classifyTrainingPlans } from '@/lib/planStatus';
import { MAX_ACTIVE_PLANS } from '@/config/appConfig';
import { UserProfile, TrainingPlanConfig, SavedTrainingPlan, PartnerSearchPost } from '@/types';
import { useAuth } from '@/contexts/AuthContext';
import { loadUserState, saveUserState, type UserStateBlob } from '@/lib/cloud/userState';
import {
  createPartnerSearchPost,
  deletePartnerSearchPost,
  loadPartnerSearchPosts,
  updatePartnerSearchPost,
} from '@/lib/partnerSearchPosts';
import { WORKOUT_TIMER_SETTINGS_KEY } from '@/lib/workoutTimerSettings';
import { WorkoutsView } from '@/components/WorkoutsView';
import { ProfileView } from '@/components/ProfileView';
import { PlansView } from '@/components/PlansView';
import { PartnerSearchView } from '@/components/PartnerSearchView';
import { loadStoredProfile, PROFILE_UPDATED_EVENT } from '@/lib/profileStorage';
import { normalizeProfileContact } from '@/lib/socialContacts';
import { useRevenueCat } from '@/contexts/RevenueCatContext';
import { useLanguage } from '@/contexts/LanguageContext';

interface PartnerPostSubmitResult {
  ok: boolean;
  error?: string;
}

const AuthView = lazy(() => import('@/components/AuthView').then((m) => ({ default: m.AuthView })));
const OnboardingFlow = lazy(() => import('@/components/OnboardingFlow').then((m) => ({ default: m.OnboardingFlow })));

function getRequestedTab(state: unknown): TabType | null {
  if (!isRecord(state)) return null;
  const tab = state.tab;
  if (tab === 'profile' || tab === 'plans' || tab === 'workouts' || tab === 'partner') {
    return tab;
  }
  return null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isUuid(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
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
  localStorage.removeItem('hyrox-last-hyresult-lookup');
  localStorage.removeItem('generated_workouts');
  localStorage.removeItem(WORKOUT_TIMER_SETTINGS_KEY);
  localStorage.removeItem('hyrox-partner-posts');

  // Remove any per-plan generated workouts.
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const key = localStorage.key(i);
    if (key && key.startsWith('hyrox-generated-workouts-')) {
      localStorage.removeItem(key);
    }
  }
}

// Index unmounts when navigating to standalone routes like HYRESULT.
// Keep track of the last consumed explicit-login sequence at module scope so
// returning to Index does not replay the post-login sync loading state.
let consumedLoginSeq = 0;

const Index = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoading: authLoading, supabaseJwt, userId, phone, loginSeq } = useAuth();
  const { t } = useLanguage();
  const [loggedOutScreen, setLoggedOutScreen] = useState<'hero' | 'auth'>('hero');
  // Load from localStorage synchronously for instant first paint (no loading screen).
  const [profile, setProfile] = useState<UserProfile | null>(() => {
    try { const s = localStorage.getItem('hyrox-profile'); return s ? JSON.parse(s) : null; }
    catch { return null; }
  });
  const [savedPlans, setSavedPlans] = useState<SavedTrainingPlan[]>(() => {
    try { const s = localStorage.getItem('hyrox-plans'); return s ? parsePlans(JSON.parse(s)) : []; }
    catch { return []; }
  });
  const [activePlanId, setActivePlanId] = useState<string | null>(() => {
    try { return localStorage.getItem('hyrox-active-plan'); }
    catch { return null; }
  });
  const [activeTab, setActiveTab] = useState<TabType>(() => getRequestedTab(location.state) ?? 'workouts');
  const [isOnboarding, setIsOnboarding] = useState(() => {
    try { return !localStorage.getItem('hyrox-profile'); }
    catch { return true; }
  });
  const { hasFullAccessOverride } = useRevenueCat();
  const { activePlans } = classifyTrainingPlans(savedPlans);
  const activePlanLimitReached = !hasFullAccessOverride && activePlans.length >= MAX_ACTIVE_PLANS;

  // True during the brief window between handleResetOnboarding() and the Supabase
  // signOut completing — ensures we jump straight to HeroLanding, not OnboardingFlow.
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Partner search posts
  const [partnerPosts, setPartnerPosts] = useState<PartnerSearchPost[]>(() => {
    try {
      const s = localStorage.getItem('hyrox-partner-posts');
      if (!s) return [];
      const parsed = JSON.parse(s);
      if (!Array.isArray(parsed)) return [];
      // Filter out old-format posts that lack the new required fields
      return parsed.filter((p: unknown) => {
        if (!p || typeof p !== 'object') return false;
        const post = p as Record<string, unknown>;
        return isUuid(post.id) && typeof post.eventSlug === 'string' && typeof post.eventName === 'string';
      });
    } catch {
      return [];
    }
  });

  // True while a post-login DB pull is in-flight — prevents flashing OnboardingFlow
  // for returning users whose data lives on the server (e.g. fresh install).
  const [syncing, setSyncing] = useState(false);

  // If we are logged out, always start at the Hero landing (not the auth form).
  useEffect(() => {
    if (!supabaseJwt) {
      setLoggedOutScreen('hero');
      setIsLoggingOut(false); // JWT cleared — logout complete, hero is showing
    }
  }, [supabaseJwt]);

  // When the user becomes authenticated, always clear the logging-out flag so
  // the guard never blocks a freshly-logged-in user.
  useEffect(() => {
    if (supabaseJwt || userId) {
      setIsLoggingOut(false);
    }
  }, [supabaseJwt, userId]);

  // Different user logged in → clear local data to avoid cross-account leakage.
  useEffect(() => {
    if (!userId) return;
    const lastUserId = localStorage.getItem('hyrox-last-user-id');
    if (lastUserId && lastUserId !== userId) {
      clearLocalTrainingCache();
      setProfile(null);
      setSavedPlans([]);
      setActivePlanId(null);
      setIsOnboarding(true);
    }
    localStorage.setItem('hyrox-last-user-id', userId);
  }, [userId]);

  // After an explicit login, pull from DB once for that login sequence.
  // If the server has data → hydrate and skip onboarding.
  // If the server has no data → user is new, proceed with onboarding.
  useEffect(() => {
    if (loginSeq === 0 || loginSeq <= consumedLoginSeq || !supabaseJwt || !userId) return;

    consumedLoginSeq = loginSeq;

    setSyncing(true);
    loadUserState()
      .then((remote) => {
        if (!remote || !remote.profile) return; // new user — let onboarding proceed
        setProfile(remote.profile as UserProfile);
        setIsOnboarding(false);
        localStorage.setItem('hyrox-profile', JSON.stringify(remote.profile));
        if (Array.isArray(remote.savedPlans)) {
          setSavedPlans(parsePlans(remote.savedPlans));
          localStorage.setItem('hyrox-plans', JSON.stringify(remote.savedPlans));
        }
        if (typeof remote.activePlanId === 'string' || remote.activePlanId === null) {
          setActivePlanId(remote.activePlanId);
          if (remote.activePlanId) localStorage.setItem('hyrox-active-plan', remote.activePlanId);
        }
        if (remote.generatedWorkouts) {
          localStorage.setItem('generated_workouts', JSON.stringify(remote.generatedWorkouts));
          window.dispatchEvent(new Event('hyrox-generated-workouts-changed'));
        }
      })
      .catch((e) => console.error('[sync] login pull failed:', e))
      .finally(() => setSyncing(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loginSeq]);

  // Save to localStorage
  useEffect(() => {
    if (profile) {
      localStorage.setItem('hyrox-profile', JSON.stringify(profile));
    }
  }, [profile]);

  useEffect(() => {
    const handleProfileUpdated = () => {
      const nextProfile = loadStoredProfile();
      if (nextProfile) {
        setProfile(nextProfile);
      }
    };

    window.addEventListener(PROFILE_UPDATED_EVENT, handleProfileUpdated);
    return () => window.removeEventListener(PROFILE_UPDATED_EVENT, handleProfileUpdated);
  }, []);

  useEffect(() => {
    localStorage.setItem('hyrox-plans', JSON.stringify(savedPlans));
  }, [savedPlans]);

  useEffect(() => {
    localStorage.setItem('hyrox-partner-posts', JSON.stringify(partnerPosts));
  }, [partnerPosts]);

  useEffect(() => {
    if (!supabaseJwt) return;

    let cancelled = false;
    loadPartnerSearchPosts()
      .then((posts) => {
        if (!cancelled) {
          setPartnerPosts(posts);
        }
      })
      .catch((e) => console.error('[partner-search] load failed:', e));

    return () => {
      cancelled = true;
    };
  }, [supabaseJwt]);

  useEffect(() => {
    const nextTab = getRequestedTab(location.state);
    if (!nextTab) return;
    setActiveTab(nextTab);
  }, [location.state]);

  useEffect(() => {
    if (activePlanId) {
      localStorage.setItem('hyrox-active-plan', activePlanId);
    }
  }, [activePlanId]);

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

    // Upload initial user data to cloud on first sign-up
    if (supabaseJwt) {
      const blob: UserStateBlob = {
        profile: userProfile,
        savedPlans: [newPlan],
        activePlanId: newPlan.id,
        generatedWorkouts: null,
      };
      saveUserState(phone || '', blob).catch((e) => console.error('[sync] initial upload failed:', e));
    }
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

  const persistProfileState = (nextProfile: UserProfile) => {
    localStorage.setItem('hyrox-profile', JSON.stringify(nextProfile));
    if (!supabaseJwt) return;

    try {
      const generatedRaw = localStorage.getItem('generated_workouts');
      const blob: UserStateBlob = {
        profile: nextProfile,
        savedPlans,
        activePlanId,
        generatedWorkouts: generatedRaw ? JSON.parse(generatedRaw) : null,
      };
      saveUserState(phone || '', blob).catch((e) => console.error('[sync] profile upload failed:', e));
    } catch (e) {
      console.error('[sync] profile upload failed:', e);
    }
  };

  const syncProfileContactsFromPartnerPost = (post: Omit<PartnerSearchPost, 'id' | 'createdAt'>) => {
    if (!profile) return;

    const nextContactEmail = normalizeProfileContact('email', post.contactEmail);
    const nextContactWechat = normalizeProfileContact('wechat', post.contactWechat);
    const nextContactXiaohongshu = normalizeProfileContact('xiaohongshu', post.contactXiaohongshu);
    const nextContactDouyin = normalizeProfileContact('douyin', post.contactDouyin);

    if (!nextContactEmail && !nextContactWechat && !nextContactXiaohongshu && !nextContactDouyin) return;

    const nextProfile: UserProfile = {
      ...profile,
      contactEmail: nextContactEmail || profile.contactEmail,
      contactWechat: nextContactWechat || profile.contactWechat,
      contactXiaohongshu: nextContactXiaohongshu || profile.contactXiaohongshu,
      contactDouyin: nextContactDouyin || profile.contactDouyin,
    };

    if (
      nextProfile.contactEmail === profile.contactEmail &&
      nextProfile.contactWechat === profile.contactWechat &&
      nextProfile.contactXiaohongshu === profile.contactXiaohongshu &&
      nextProfile.contactDouyin === profile.contactDouyin
    ) {
      return;
    }

    setProfile(nextProfile);
    persistProfileState(nextProfile);
  };

  const handleCreatePartnerPost = async (post: Omit<PartnerSearchPost, 'id' | 'createdAt'>): Promise<PartnerPostSubmitResult> => {
    if (!supabaseJwt) {
      return { ok: false, error: t('partner.signInRequired') };
    }

    try {
      const savedPost = await createPartnerSearchPost(post);
      setPartnerPosts((prev) => [savedPost, ...prev.filter((p) => p.id !== savedPost.id)]);
      syncProfileContactsFromPartnerPost(post);
      return { ok: true };
    } catch (e) {
      console.error('[partner-search] create failed:', e);
      return { ok: false, error: t('partner.createFailed') };
    }
  };

  const handleUpdatePartnerPost = async (postId: string, post: Omit<PartnerSearchPost, 'id' | 'createdAt'>): Promise<PartnerPostSubmitResult> => {
    if (!supabaseJwt) {
      return { ok: false, error: t('partner.signInRequired') };
    }

    try {
      const savedPost = await updatePartnerSearchPost(postId, post);
      setPartnerPosts((prev) => prev.map((p) => (p.id === postId ? savedPost : p)));
      syncProfileContactsFromPartnerPost(post);
      return { ok: true };
    } catch (e) {
      console.error('[partner-search] update failed:', e);
      return { ok: false, error: t('partner.updateFailed') };
    }
  };

  const handleDeletePartnerPost = async (postId: string): Promise<boolean> => {
    if (!supabaseJwt) {
      toast({ title: t('partner.signInRequired'), variant: 'destructive' });
      return false;
    }

    try {
      await deletePartnerSearchPost(postId);
      setPartnerPosts((prev) => prev.filter((p) => p.id !== postId));
      return true;
    } catch (e) {
      console.error('[partner-search] delete failed:', e);
      toast({ title: t('partner.deleteFailed'), variant: 'destructive' });
      return false;
    }
  };

  const handleResetOnboarding = () => {
    // Signal to render logic to jump straight to HeroLanding before the async
    // Supabase signOut clears the JWT (avoids flashing OnboardingFlow).
    setIsLoggingOut(true);
    clearLocalTrainingCache();

    setProfile(null);
    setSavedPlans([]);
    setActivePlanId(null);
    setActiveTab('workouts');
    setIsOnboarding(true);
  };

  const activePlan = savedPlans.find(p => p.id === activePlanId) || null;

  // Only show loading when auth is still resolving AND there's no local data
  // (new users). Returning users always skip this — their profile loaded synchronously.
  if (authLoading && !profile) {
    return <LoadingPage />;
  }

  // Post-login pull in progress — show splash so returning users on a fresh install
  // don't see OnboardingFlow before their profile arrives from the server.
  if (syncing) {
    return <LoadingPage />;
  }

  // Logout triggered — jump to hero immediately even before JWT clears (signOut is async).
  // Also covers: no session AND no local data → user needs to log in.
  // Note: userId may be set for demo mode even when supabaseJwt is null — allow it through.
  if (isLoggingOut || (!supabaseJwt && !userId && !profile)) {
    if (loggedOutScreen === 'hero') {
      return <HeroLanding onStart={() => { setIsLoggingOut(false); setLoggedOutScreen('auth'); }} />;
    }

    return (
      <Suspense fallback={<LoadingPage />}>
        <AuthView onBack={() => setLoggedOutScreen('hero')} />
      </Suspense>
    );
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
          {activeTab === 'partner' && (
            <motion.div key="partner" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <PartnerSearchView
                posts={partnerPosts}
                onCreatePost={handleCreatePartnerPost}
                onUpdatePost={handleUpdatePartnerPost}
                onDeletePost={handleDeletePartnerPost}
                userProfile={profile}
                userId={userId ?? undefined}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <BottomNav
        activeTab={activeTab}
        onTabChange={(tab) => {
          if (tab === 'results') {
            navigate('/profile/hyresult');
            return;
          }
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
