import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { OnboardingForm } from '@/components/OnboardingForm';
import { PlanCreationForm } from '@/components/PlanCreationForm';
import { UserProfile, TrainingPlanConfig } from '@/types';
import { useLanguage } from '@/contexts/LanguageContext';
import { useRevenueCat } from '@/contexts/RevenueCatContext';
import { useAuth } from '@/contexts/AuthContext';
import { isAdminAccount } from '@/config/adminAccounts';
import { captureRevenueCatInteraction, captureRevenueCatIssue } from '../lib/sentry';
import { Flame, ChevronLeft } from 'lucide-react';

export type OnboardingStep = 'profile' | 'plan' | 'paywall';

interface OnboardingFlowProps {
  onComplete: (profile: UserProfile, planConfig: TrainingPlanConfig) => void;
  onSkip?: () => void;
}

export function OnboardingFlow({ onComplete, onSkip }: OnboardingFlowProps) {
  const { t } = useLanguage();
  const auth = useAuth();
  const { userId } = auth;
  const rc = useRevenueCat();
  const [currentStep, setCurrentStep] = useState<OnboardingStep>('profile');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [planConfig, setPlanConfig] = useState<TrainingPlanConfig | null>(null);
  const presentingPaywallRef = useRef(false);
  const paywallInitTimeoutRef = useRef<number | null>(null);

  function handlePaywallDone() {
    if (profile && planConfig) {
      onComplete(profile, planConfig);
    } else {
      // Fallback to plan step if data is missing
      setCurrentStep('plan');
    }
  }

  // Handle paywall presentation when reaching paywall step
  useEffect(() => {
    if (currentStep !== 'paywall') return;
    if (presentingPaywallRef.current) return;

    captureRevenueCatInteraction('Onboarding entered paywall step', {
      stage: 'paywall',
      supported: rc.supported,
      configured: rc.configured,
      loading: rc.loading,
      initError: rc.initError,
    });

    if (paywallInitTimeoutRef.current !== null) {
      window.clearTimeout(paywallInitTimeoutRef.current);
      paywallInitTimeoutRef.current = null;
    }

    if (isAdminAccount({ email: auth.email, phone: auth.phone }) || rc.isPro) {
      // Admin/test account or already subscribed: skip paywall
      captureRevenueCatInteraction('Onboarding skipped paywall: user is already pro', {
        stage: 'paywall',
        supported: rc.supported,
      });
      handlePaywallDone();
      return;
    }

    if (!rc.supported) {
      // Web preview: skip paywall and complete
      captureRevenueCatInteraction('Onboarding skipped paywall: unsupported platform', {
        stage: 'paywall',
        supported: rc.supported,
      });
      handlePaywallDone();
      return;
    }

    if (rc.initError) {
      console.error('[RevenueCat] Skipping onboarding paywall after init error:', rc.initError);
      captureRevenueCatIssue('Onboarding skipped paywall after RevenueCat init error', rc.initError, {
        stage: 'onboarding_init_error',
        userId,
        supported: rc.supported,
        configured: rc.configured,
        loading: rc.loading,
        initError: rc.initError,
      });
      handlePaywallDone();
      return;
    }

    // First sign-up should never be blocked by purchases initialization.
    paywallInitTimeoutRef.current = window.setTimeout(() => {
      if (presentingPaywallRef.current) return;
      console.error('[RevenueCat] Onboarding paywall init timed out; continuing without paywall');
      captureRevenueCatIssue('Onboarding paywall init timed out', 'RevenueCat did not become ready within 5 seconds', {
        stage: 'onboarding_timeout',
        userId,
        supported: rc.supported,
        configured: rc.configured,
        loading: rc.loading,
        initError: rc.initError,
      });
      handlePaywallDone();
    }, 5000);

    if (!rc.configured || rc.loading) {
      return () => {
        if (paywallInitTimeoutRef.current !== null) {
          window.clearTimeout(paywallInitTimeoutRef.current);
          paywallInitTimeoutRef.current = null;
        }
      };
    }

    presentingPaywallRef.current = true;
    (async () => {
      try {
        captureRevenueCatInteraction('Onboarding requested RevenueCat paywall', {
          stage: 'paywall',
          supported: rc.supported,
          configured: rc.configured,
          loading: rc.loading,
          initError: rc.initError,
        });
        await rc.presentPaywall();
        captureRevenueCatInteraction('Onboarding RevenueCat paywall finished', {
          stage: 'paywall',
          supported: rc.supported,
          configured: rc.configured,
          loading: rc.loading,
          initError: rc.initError,
        });
      } catch (e) {
        console.error('[RevenueCat] Failed to present paywall during onboarding', e);
      } finally {
        if (paywallInitTimeoutRef.current !== null) {
          window.clearTimeout(paywallInitTimeoutRef.current);
          paywallInitTimeoutRef.current = null;
        }
        handlePaywallDone();
        presentingPaywallRef.current = false;
      }
    })();

    return () => {
      if (paywallInitTimeoutRef.current !== null) {
        window.clearTimeout(paywallInitTimeoutRef.current);
        paywallInitTimeoutRef.current = null;
      }
    };
  }, [currentStep, handlePaywallDone, rc.isPro, rc.supported, rc.configured, rc.loading, rc.initError, rc.presentPaywall, userId]);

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
    <div className="fixed inset-0 bg-background overflow-hidden overscroll-none touch-none">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-primary/5 blur-[120px] rounded-full" />
      </div>

      {/* Uniform header like other pages - no logo/language on onboarding */}
      <div className="safe-area-top h-6 border-b border-border/30" />

      <main className="relative z-10 container mx-auto px-4 py-6 max-w-2xl h-full flex items-center justify-center">
        <AnimatePresence mode="wait">
          {/* Step 1: Profile Setup */}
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
                className="gradient-card rounded-2xl border border-border/50 p-6 md:p-8 shadow-card max-h-[calc(100dvh-8rem)] overflow-auto"
              >
                <OnboardingForm onSubmit={handleProfileSubmit} />
              </motion.div>
            </motion.div>
          )}

          {/* Step 2: Plan Configuration */}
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
                className="gradient-card rounded-2xl border border-border/50 p-6 md:p-8 shadow-card max-h-[calc(100dvh-8rem)] overflow-auto"
              >
                <PlanCreationForm onSubmit={handlePlanSubmit} />
              </motion.div>
            </motion.div>
          )}

          {/* Step 3: Loading Paywall */}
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
