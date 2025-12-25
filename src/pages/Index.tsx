import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HeroSection } from '@/components/HeroSection';
import { UserProfileForm } from '@/components/UserProfileForm';
import { TrainingPlanView } from '@/components/TrainingPlanView';
import { LanguageToggle } from '@/components/LanguageToggle';
import { generateTrainingPlan } from '@/lib/generatePlan';
import { UserProfile, TrainingPlan } from '@/types/training';
import { Flame } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

const Index = () => {
  const { t } = useLanguage();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [plans, setPlans] = useState<TrainingPlan[]>([]);

  const handleProfileSubmit = (userProfile: UserProfile) => {
    const generatedPlans = generateTrainingPlan(userProfile);
    setProfile(userProfile);
    setPlans(generatedPlans);
  };

  const handleBack = () => {
    setProfile(null);
    setPlans([]);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Background gradient */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-primary/5 blur-[120px] rounded-full" />
        <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-primary/3 blur-[100px] rounded-full" />
      </div>

      {/* Header */}
      <header className="relative z-10 border-b border-border/50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-lg gradient-hero flex items-center justify-center shadow-glow">
              <Flame className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-heading text-xl text-foreground">{t('app.name')}</span>
          </div>
          <LanguageToggle />
        </div>
      </header>

      {/* Main content */}
      <main className="relative z-10 container mx-auto px-4 py-12 md:py-20">
        <AnimatePresence mode="wait">
          {!profile ? (
            <motion.div
              key="form"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, x: -50 }}
              transition={{ duration: 0.3 }}
              className="max-w-2xl mx-auto space-y-12"
            >
              <HeroSection />
              
              <motion.div
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.4 }}
                className="gradient-card rounded-2xl border border-border/50 p-8 md:p-10 shadow-card"
              >
                <h2 className="font-heading text-2xl text-foreground mb-6 text-center">
                  {t('form.title')}
                </h2>
                <UserProfileForm onSubmit={handleProfileSubmit} />
              </motion.div>
            </motion.div>
          ) : (
            <motion.div
              key="plan"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="max-w-4xl mx-auto"
            >
              <TrainingPlanView plans={plans} profile={profile} onBack={handleBack} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-border/50 py-8 mt-20">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>{t('footer.message')}</p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
