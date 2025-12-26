import { motion } from 'framer-motion';
import { OnboardingForm } from '@/components/OnboardingForm';
import { UserProfile } from '@/types/training';
import { useLanguage } from '@/contexts/LanguageContext';
import { LanguageToggle } from '@/components/LanguageToggle';

interface ProfileViewProps {
  profile: UserProfile;
  onUpdate: (profile: UserProfile) => void;
}

export function ProfileView({ profile, onUpdate }: ProfileViewProps) {
  const { t } = useLanguage();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-2xl text-foreground">
          {t('profile.title')}
        </h2>
        <LanguageToggle />
      </div>
      
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="gradient-card rounded-2xl border border-border/50 p-6 md:p-8 shadow-card"
      >
        <OnboardingForm onSubmit={onUpdate} initialProfile={profile} />
      </motion.div>
    </div>
  );
}
