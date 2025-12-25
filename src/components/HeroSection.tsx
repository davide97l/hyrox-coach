import { motion } from 'framer-motion';
import { Flame, Zap, Target } from 'lucide-react';

export function HeroSection() {
  const features = [
    { icon: Flame, text: 'Race-Specific Training' },
    { icon: Zap, text: 'Personalized Intensity' },
    { icon: Target, text: 'Goal-Oriented Plans' },
  ];

  return (
    <div className="text-center space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="space-y-4"
      >
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/30">
          <Flame className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium text-primary uppercase tracking-wider">Hyrox Training</span>
        </div>
        
        <h1 className="font-heading text-5xl md:text-7xl lg:text-8xl leading-none">
          <span className="text-foreground">Train</span>
          <br />
          <span className="text-gradient">Like a Pro</span>
        </h1>
        
        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
          Generate personalized training plans tailored to your fitness level, 
          available time, and race goals. Prepare to crush your next Hyrox.
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.3 }}
        className="flex flex-wrap justify-center gap-6"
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
