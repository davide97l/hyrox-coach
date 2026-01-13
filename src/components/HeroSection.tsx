import { motion } from 'framer-motion';
import { Flame, Zap, Target, CalendarClock } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

export function HeroSection() {
  const { t } = useLanguage();
  
  const features = [
    { icon: Flame, text: t('hero.feature1') },
    { icon: Zap, text: t('hero.feature2') },
    { icon: Target, text: t('hero.feature3') },
    { icon: CalendarClock, text: t('hero.feature4') },
  ];

  return (
    <div className="text-center space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="space-y-2"
      >
        <h1 className="font-heading text-5xl md:text-7xl lg:text-8xl leading-none">
          <span className="text-foreground">{t('hero.title1')}</span>
          <br />
          <span className="text-gradient">{t('hero.title2')}</span>
        </h1>
        
        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto px-4">
          {t('hero.description')}
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.3 }}
        className="grid grid-cols-2 gap-x-4 gap-y-2 max-w-sm mx-auto"
      >
        {features.map((feature, index) => (
          <motion.div
            key={feature.text}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4 + index * 0.1 }}
            className="flex items-center gap-2 text-muted-foreground"
          >
            <feature.icon className="w-5 h-5 text-primary" />
            <span className="text-sm font-medium">{feature.text}</span>
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}
