import { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { UserProfile, FitnessLevel, HyroxGoal, WeeklyAvailability } from '@/types/training';
import { Dumbbell, Target, Calendar, Zap } from 'lucide-react';

interface UserProfileFormProps {
  onSubmit: (profile: UserProfile) => void;
}

export function UserProfileForm({ onSubmit }: UserProfileFormProps) {
  const [name, setName] = useState('');
  const [fitnessLevel, setFitnessLevel] = useState<FitnessLevel>('intermediate');
  const [hyroxExperience, setHyroxExperience] = useState(0);
  const [weeklyAvailability, setWeeklyAvailability] = useState<WeeklyAvailability>(4);
  const [goal, setGoal] = useState<HyroxGoal>('compete');
  const [weeksUntilRace, setWeeksUntilRace] = useState(12);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      name,
      fitnessLevel,
      hyroxExperience,
      weeklyAvailability,
      goal,
      weeksUntilRace,
    });
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  };

  return (
    <motion.form
      onSubmit={handleSubmit}
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-8"
    >
      <motion.div variants={itemVariants} className="space-y-3">
        <Label htmlFor="name" className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
          Your Name
        </Label>
        <Input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter your name"
          required
          className="h-14 bg-secondary/50 border-border/50 text-lg placeholder:text-muted-foreground/50 focus:border-primary focus:ring-primary"
        />
      </motion.div>

      <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-3">
          <Label className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <Dumbbell className="w-4 h-4 text-primary" />
            Fitness Level
          </Label>
          <Select value={fitnessLevel} onValueChange={(v) => setFitnessLevel(v as FitnessLevel)}>
            <SelectTrigger className="h-14 bg-secondary/50 border-border/50">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="beginner">Beginner (New to fitness)</SelectItem>
              <SelectItem value="intermediate">Intermediate (Regular training)</SelectItem>
              <SelectItem value="advanced">Advanced (Competitive athlete)</SelectItem>
              <SelectItem value="elite">Elite (Pro-level)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-3">
          <Label className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <Zap className="w-4 h-4 text-primary" />
            Hyrox Races Completed
          </Label>
          <Select value={String(hyroxExperience)} onValueChange={(v) => setHyroxExperience(Number(v))}>
            <SelectTrigger className="h-14 bg-secondary/50 border-border/50">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="0">First Hyrox</SelectItem>
              <SelectItem value="1">1 race</SelectItem>
              <SelectItem value="2">2-3 races</SelectItem>
              <SelectItem value="5">4+ races</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </motion.div>

      <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-3">
          <Label className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            Training Days / Week
          </Label>
          <Select value={String(weeklyAvailability)} onValueChange={(v) => setWeeklyAvailability(Number(v) as WeeklyAvailability)}>
            <SelectTrigger className="h-14 bg-secondary/50 border-border/50">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="3">3 days</SelectItem>
              <SelectItem value="4">4 days</SelectItem>
              <SelectItem value="5">5 days</SelectItem>
              <SelectItem value="6">6 days</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-3">
          <Label className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <Target className="w-4 h-4 text-primary" />
            Your Goal
          </Label>
          <Select value={goal} onValueChange={(v) => setGoal(v as HyroxGoal)}>
            <SelectTrigger className="h-14 bg-secondary/50 border-border/50">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="finish">Finish Strong</SelectItem>
              <SelectItem value="compete">Compete & PR</SelectItem>
              <SelectItem value="podium">Podium Finish</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </motion.div>

      <motion.div variants={itemVariants} className="space-y-3">
        <Label htmlFor="weeks" className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
          Weeks Until Race
        </Label>
        <Input
          id="weeks"
          type="number"
          min={4}
          max={24}
          value={weeksUntilRace}
          onChange={(e) => setWeeksUntilRace(Number(e.target.value))}
          className="h-14 bg-secondary/50 border-border/50 text-lg"
        />
      </motion.div>

      <motion.div variants={itemVariants} className="pt-4">
        <Button type="submit" variant="hero" size="lg" className="w-full">
          Generate My Training Plan
        </Button>
      </motion.div>
    </motion.form>
  );
}
