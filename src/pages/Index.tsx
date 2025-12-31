import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { addDays, startOfDay } from 'date-fns';
import { OnboardingFlow } from '@/components/OnboardingFlow';
import { BottomNav, TabType } from '@/components/BottomNav';
import { ProfileView } from '@/components/ProfileView';
import { PlansView } from '@/components/PlansView';
import { WorkoutsView } from '@/components/WorkoutsView';
import { CalendarView } from '@/components/CalendarView';
import { generateTrainingPlan } from '@/lib/generatePlan';
import { classifyTrainingPlans } from '@/lib/planStatus';
import { MAX_ACTIVE_PLANS } from '@/config/appConfig';
import { UserProfile, TrainingPlanConfig, SavedTrainingPlan } from '@/types/training';
import { useLanguage } from '@/contexts/LanguageContext';

const Index = () => {
  const { t } = useLanguage();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [savedPlans, setSavedPlans] = useState<SavedTrainingPlan[]>([]);
  const [activePlanId, setActivePlanId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('workouts');
  const [isOnboarding, setIsOnboarding] = useState(true);
  const { activePlans } = classifyTrainingPlans(savedPlans);
  const activePlanLimitReached = activePlans.length >= MAX_ACTIVE_PLANS;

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
    setSavedPlans(prev => prev.filter(p => p.id !== planId));
    if (activePlanId === planId) {
      setActivePlanId(savedPlans.length > 1 ? savedPlans.find(p => p.id !== planId)?.id || null : null);
    }
  };

  const handleResetOnboarding = () => {
    localStorage.removeItem('hyrox-profile');
    localStorage.removeItem('hyrox-plans');
    localStorage.removeItem('hyrox-active-plan');
    setProfile(null);
    setSavedPlans([]);
    setActivePlanId(null);
    setIsOnboarding(true);
  };

  const activePlan = savedPlans.find(p => p.id === activePlanId) || null;

  if (isOnboarding) {
    return <OnboardingFlow onComplete={handleOnboardingComplete} />;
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
