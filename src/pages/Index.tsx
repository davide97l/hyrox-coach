import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { addDays, startOfDay } from 'date-fns';
import { HeroSection } from '@/components/HeroSection';
import { OnboardingForm } from '@/components/OnboardingForm';
import { BottomNav, TabType } from '@/components/BottomNav';
import { ProfileView } from '@/components/ProfileView';
import { PlansView } from '@/components/PlansView';
import { WorkoutsView } from '@/components/WorkoutsView';
import { CalendarView } from '@/components/CalendarView';
import { LanguageToggle } from '@/components/LanguageToggle';
import { generateTrainingPlan } from '@/lib/generatePlan';
import { classifyTrainingPlans } from '@/lib/planStatus';
import { MAX_ACTIVE_PLANS } from '@/config/appConfig';
import { UserProfile, TrainingPlanConfig, SavedTrainingPlan } from '@/types/training';
import { Flame } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useRevenueCat } from '@/contexts/RevenueCatContext';

const Index = () => {
  const { t } = useLanguage();
  const rc = useRevenueCat();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [savedPlans, setSavedPlans] = useState<SavedTrainingPlan[]>([]);
  const [activePlanId, setActivePlanId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('plans');
  const [isOnboarding, setIsOnboarding] = useState(true);
  const [showPaywallAfterOnboarding, setShowPaywallAfterOnboarding] = useState(false);
  const presentingPaywallRef = useRef(false);
  const { activePlans } = classifyTrainingPlans(savedPlans);
  const activePlanLimitReached = activePlans.length >= MAX_ACTIVE_PLANS;

  useEffect(() => {
    if (!showPaywallAfterOnboarding) return;
    if (presentingPaywallRef.current) return;

    const key = 'hyrox-paywall-after-onboarding-shown';
    if (localStorage.getItem(key) === '1') {
      setShowPaywallAfterOnboarding(false);
      return;
    }

    if (!rc.supported) {
      // Web preview: just skip and mark as done so it doesn't keep trying.
      localStorage.setItem(key, '1');
      setShowPaywallAfterOnboarding(false);
      return;
    }

    if (!rc.configured || rc.loading) return;

    presentingPaywallRef.current = true;
    (async () => {
      try {
        await rc.presentPaywallIfNeeded();
      } catch (e) {
        console.error('[RevenueCat] Failed to present paywall after onboarding', e);
      } finally {
        localStorage.setItem(key, '1');
        setShowPaywallAfterOnboarding(false);
        presentingPaywallRef.current = false;
      }
    })();
  }, [showPaywallAfterOnboarding, rc.supported, rc.configured, rc.loading, rc.presentPaywallIfNeeded]);

  // Load from localStorage on mount
  useEffect(() => {
    const savedProfile = localStorage.getItem('hyrox-profile');
    const savedPlansData = localStorage.getItem('hyrox-plans');
    const savedActivePlan = localStorage.getItem('hyrox-active-plan');
    
    if (savedProfile) {
      setProfile(JSON.parse(savedProfile));
      setIsOnboarding(false);
    }
    if (savedPlansData) {
      const plans = JSON.parse(savedPlansData);
      setSavedPlans(plans.map((p: any) => ({
        ...p,
        createdAt: new Date(p.createdAt),
        startDate: new Date(p.startDate),
        raceDate: new Date(p.raceDate),
        weeks: p.weeks.map((w: any) => ({
          ...w,
          workouts: w.workouts.map((wo: any) => ({
            ...wo,
            date: wo.date ? new Date(wo.date) : undefined
          }))
        }))
      })));
    }
    if (savedActivePlan) {
      setActivePlanId(savedActivePlan);
    }
  }, []);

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

  const handleOnboardingComplete = (userProfile: UserProfile) => {
    setProfile(userProfile);
    setIsOnboarding(false);
    setActiveTab('plans');

    // Show paywall once immediately after first onboarding.
    setShowPaywallAfterOnboarding(true);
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
    setSavedPlans(prev => prev.filter(p => p.id !== planId));
    if (activePlanId === planId) {
      setActivePlanId(savedPlans.length > 1 ? savedPlans.find(p => p.id !== planId)?.id || null : null);
    }
  };

  const activePlan = savedPlans.find(p => p.id === activePlanId) || null;

  if (isOnboarding) {
    return (
      <div className="min-h-screen bg-background">
        <div className="fixed inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-primary/5 blur-[120px] rounded-full" />
        </div>

        <header className="relative z-10 border-b border-border/50">
          <div className="container mx-auto px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-lg gradient-hero flex items-center justify-center shadow-glow">
                <Flame className="w-4 h-4 text-primary-foreground" />
              </div>
              <span className="font-heading text-lg text-foreground">{t('app.name')}</span>
            </div>
            <LanguageToggle />
          </div>
        </header>

        <main className="relative z-10 container mx-auto px-4 py-12 max-w-2xl">
          <HeroSection />
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="gradient-card rounded-2xl border border-border/50 p-8 shadow-card mt-12"
          >
            <h2 className="font-heading text-2xl text-foreground mb-6 text-center">
              {t('form.title')}
            </h2>
            <OnboardingForm onSubmit={handleOnboardingComplete} />
          </motion.div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-primary/5 blur-[120px] rounded-full" />
      </div>

      <div className="safe-area-top h-6 border-b border-border/30" />

      <main className="relative z-10 container mx-auto px-4 py-6 pb-16 max-w-4xl">
        <AnimatePresence mode="wait">
          {activeTab === 'profile' && profile && (
            <motion.div key="profile" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <ProfileView profile={profile} onUpdate={setProfile} />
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
              <WorkoutsView activePlan={activePlan} />
            </motion.div>
          )}
          {activeTab === 'calendar' && (
            <motion.div key="calendar" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <CalendarView activePlan={activePlan} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <div className="safe-area-bottom h-6" />

      <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />
    </div>
  );
};

export default Index;
