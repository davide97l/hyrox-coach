import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { HeroSection } from '@/components/HeroSection';
import { OnboardingForm } from '@/components/OnboardingForm';
import { PlanCreationForm } from '@/components/PlanCreationForm';
import { UserProfile, TrainingPlanConfig } from '@/types/training';
import { useLanguage } from '@/contexts/LanguageContext';
import { useRevenueCat } from '@/contexts/RevenueCatContext';
import { Flame, ChevronLeft } from 'lucide-react';

export type OnboardingStep = 'welcome' | 'profile' | 'plan' | 'paywall';

interface OnboardingFlowProps {
  onComplete: (profile: UserProfile, planConfig: TrainingPlanConfig) => void;
  onSkip?: () => void;
}

export function OnboardingFlow({ onComplete, onSkip }: OnboardingFlowProps) {
  const { t } = useLanguage();
  const rc = useRevenueCat();
  const [currentStep, setCurrentStep] = useState<OnboardingStep>('welcome');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [planConfig, setPlanConfig] = useState<TrainingPlanConfig | null>(null);
  const presentingPaywallRef = useRef(false);

  // Handle paywall presentation when reaching paywall step
  useEffect(() => {
    if (currentStep !== 'paywall') return;
    if (presentingPaywallRef.current) return;

    if (!rc.supported) {
      // Web preview: skip paywall and complete
      handlePaywallDone();
      return;
    }

    if (!rc.configured || rc.loading) return;

    presentingPaywallRef.current = true;
    (async () => {
      try {
        await rc.presentPaywall();
      } catch (e) {
        console.error('[RevenueCat] Failed to present paywall during onboarding', e);
      } finally {
        handlePaywallDone();
        presentingPaywallRef.current = false;
      }
    })();
  }, [currentStep, rc.supported, rc.configured, rc.loading, rc.presentPaywall]);

  const handlePaywallDone = () => {
    if (profile && planConfig) {
      onComplete(profile, planConfig);
    } else {
      // Fallback to plan step if data is missing
      setCurrentStep('plan');
    }
  };

  const handleWelcomeNext = () => {
    setCurrentStep('profile');
  };

  const handleProfileSubmit = (userProfile: UserProfile) => {
    setProfile(userProfile);
    setCurrentStep('plan');
  };

  const handlePlanSubmit = (config: TrainingPlanConfig) => {
    setPlanConfig(config);
    setCurrentStep('paywall');
  };

  const stepVariants = {
    enter: { opacity: 0, x: 50 },
    center: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -50 },
  };

  const transition = { type: 'spring' as const, stiffness: 300, damping: 30 };

  return (
    <div className="bg-background min-h-[100dvh]">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-primary/5 blur-[120px] rounded-full" />
      </div>

      {/* Uniform header like other pages - no logo/language on onboarding */}
      <div className="safe-area-top h-6 border-b border-border/30" />

      <main className="relative z-10 container mx-auto px-4 py-6 pb-16 max-w-2xl min-h-[calc(100dvh-3rem)] flex items-center justify-center">
        <AnimatePresence mode="wait">
          {/* Step 1: Welcome */}
          {currentStep === 'welcome' && (
            <motion.div
              key="welcome"
              variants={stepVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={transition}
              className="w-full space-y-8"
            >
              {/* Logo and App Name */}
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="flex flex-col items-center gap-3 mb-4"
              >
                <div className="w-28 h-28 rounded-2xl gradient-hero flex items-center justify-center shadow-glow">
                  <Flame className="w-14 h-14 text-primary-foreground" />
                </div>
                <h2 className="font-heading text-2xl text-foreground">{t('app.name')}</h2>
              </motion.div>

              <HeroSection />
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
                className="flex gap-3"
              >
                <Button
                  variant="hero"
                  size="lg"
                  className="flex-1 h-12 font-heading"
                  onClick={handleWelcomeNext}
                >
                  {t('onboarding.startTraining')}
                </Button>
              </motion.div>
            </motion.div>
          )}

          {/* Step 2: Profile Setup */}
          {currentStep === 'profile' && (
            <motion.div
              key="profile"
              variants={stepVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={transition}
              className="w-full space-y-6"
            >
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <div className="flex items-center gap-3 mb-2">
                  <Button 
                    variant="secondary" 
                    size="icon" 
                    className="h-9 w-9 rounded-xl bg-secondary/50 border border-border/50"
                    onClick={() => setCurrentStep('welcome')}
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </Button>
                  <div className="flex-1">
                    <h2 className="font-heading text-3xl text-foreground">
                      {t('onboarding.profileTitle')}
                    </h2>
                    <p className="text-muted-foreground text-sm">
                      {t('onboarding.profileSubtitle')}
                    </p>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="gradient-card rounded-2xl border border-border/50 p-6 md:p-8 shadow-card"
              >
                <OnboardingForm onSubmit={handleProfileSubmit} />
              </motion.div>
            </motion.div>
          )}

          {/* Step 3: Plan Configuration */}
          {currentStep === 'plan' && profile && (
            <motion.div
              key="plan"
              variants={stepVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={transition}
              className="w-full space-y-6"
            >
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <div className="flex items-center gap-3 mb-2">
                  <Button 
                    variant="secondary" 
                    size="icon" 
                    className="h-9 w-9 rounded-xl bg-secondary/50 border border-border/50"
                    onClick={() => setCurrentStep('profile')}
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </Button>
                  <div className="flex-1">
                    <h2 className="font-heading text-3xl text-foreground">
                      {t('onboarding.planTitle')}
                    </h2>
                    <p className="text-muted-foreground text-sm">
                      {t('onboarding.planSubtitle')}
                    </p>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="gradient-card rounded-2xl border border-border/50 p-6 md:p-8 shadow-card"
              >
                <PlanCreationForm onSubmit={handlePlanSubmit} />
              </motion.div>
            </motion.div>
          )}

          {/* Step 4: Loading Paywall */}
          {currentStep === 'paywall' && (
            <motion.div
              key="paywall"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="w-full text-center space-y-4"
            >
              <div className="flex justify-center mb-4">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                >
                  <Flame className="w-12 h-12 text-primary" />
                </motion.div>
              </div>
              <p className="text-muted-foreground">{t('onboarding.loadingPaywall')}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
