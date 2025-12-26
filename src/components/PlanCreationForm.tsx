import { useState } from 'react';
import { motion } from 'framer-motion';
import { format, addWeeks, differenceInWeeks, startOfDay } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { TrainingPlanConfig, WeeklyAvailability, HyroxCategory } from '@/types/training';
import { Trophy, Calendar as CalendarIcon, Dumbbell } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';

interface PlanCreationFormProps {
  onSubmit: (config: TrainingPlanConfig) => void;
  onCancel?: () => void;
}

export function PlanCreationForm({ onSubmit, onCancel }: PlanCreationFormProps) {
  const { t } = useLanguage();
  
  const [category, setCategory] = useState<HyroxCategory>('open');
  const [weeklyAvailability, setWeeklyAvailability] = useState<WeeklyAvailability>(4);
  const [weeksUntilRace, setWeeksUntilRace] = useState<string>('');
  const [raceDate, setRaceDate] = useState<Date | undefined>();
  const [inputMode, setInputMode] = useState<'weeks' | 'date'>('weeks');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    let finalWeeks: number | undefined;
    let finalRaceDate: Date | undefined;
    
    if (inputMode === 'weeks' && weeksUntilRace) {
      finalWeeks = parseInt(weeksUntilRace, 10);
      finalRaceDate = addWeeks(new Date(), finalWeeks);
    } else if (inputMode === 'date' && raceDate) {
      finalRaceDate = raceDate;
      finalWeeks = differenceInWeeks(raceDate, new Date());
    }
    
    if (!finalWeeks || finalWeeks < 3 || finalWeeks > 16) {
      return;
    }
    
    onSubmit({
      category,
      weeklyAvailability,
      weeksUntilRace: finalWeeks,
      raceDate: finalRaceDate,
    });
  };

  const isValid = () => {
    if (inputMode === 'weeks') {
      const weeks = parseInt(weeksUntilRace, 10);
      return !isNaN(weeks) && weeks >= 3 && weeks <= 16;
    } else {
      if (!raceDate) return false;
      const weeks = differenceInWeeks(raceDate, new Date());
      return weeks >= 3 && weeks <= 16;
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.08 },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  };

  const minDate = addWeeks(startOfDay(new Date()), 3);
  const maxDate = addWeeks(startOfDay(new Date()), 16);

  return (
    <motion.form
      onSubmit={handleSubmit}
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Category */}
      <motion.div variants={itemVariants} className="space-y-3">
        <Label className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
          <Trophy className="w-4 h-4 text-primary" />
          {t('form.category')}
        </Label>
        <Select value={category} onValueChange={(v) => setCategory(v as HyroxCategory)}>
          <SelectTrigger className="h-14 bg-secondary/50 border-border/50">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="open">{t('form.category.open')}</SelectItem>
            <SelectItem value="pro">{t('form.category.pro')}</SelectItem>
          </SelectContent>
        </Select>
      </motion.div>

      {/* Training Days */}
      <motion.div variants={itemVariants} className="space-y-3">
        <Label className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
          <Dumbbell className="w-4 h-4 text-primary" />
          {t('form.trainingDays')}
        </Label>
        <Select value={String(weeklyAvailability)} onValueChange={(v) => setWeeklyAvailability(Number(v) as WeeklyAvailability)}>
          <SelectTrigger className="h-14 bg-secondary/50 border-border/50">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="3">{t('form.trainingDays.option').replace('{n}', '3')}</SelectItem>
            <SelectItem value="4">{t('form.trainingDays.option').replace('{n}', '4')}</SelectItem>
            <SelectItem value="5">{t('form.trainingDays.option').replace('{n}', '5')}</SelectItem>
            <SelectItem value="6">{t('form.trainingDays.option').replace('{n}', '6')}</SelectItem>
            <SelectItem value="7">{t('form.trainingDays.option').replace('{n}', '7')}</SelectItem>
          </SelectContent>
        </Select>
      </motion.div>

      {/* Race Date Input Mode Toggle */}
      <motion.div variants={itemVariants} className="space-y-3">
        <Label className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
          <CalendarIcon className="w-4 h-4 text-primary" />
          {t('form.raceDate')}
        </Label>
        
        <div className="flex gap-2 mb-4">
          <Button
            type="button"
            variant={inputMode === 'weeks' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setInputMode('weeks')}
            className="flex-1"
          >
            {t('form.weeksMode')}
          </Button>
          <Button
            type="button"
            variant={inputMode === 'date' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setInputMode('date')}
            className="flex-1"
          >
            {t('form.dateMode')}
          </Button>
        </div>

        {inputMode === 'weeks' ? (
          <Select value={weeksUntilRace} onValueChange={setWeeksUntilRace}>
            <SelectTrigger className="h-14 bg-secondary/50 border-border/50">
              <SelectValue placeholder={t('form.selectWeeks')} />
            </SelectTrigger>
            <SelectContent>
              {Array.from({ length: 14 }, (_, i) => i + 3).map((weeks) => (
                <SelectItem key={weeks} value={String(weeks)}>
                  {t('plan.weeks').replace('{n}', String(weeks))}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full h-14 justify-start text-left font-normal bg-secondary/50 border-border/50",
                  !raceDate && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {raceDate ? format(raceDate, "PPP") : t('form.selectRaceDate')}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={raceDate}
                onSelect={setRaceDate}
                disabled={(date) => date < minDate || date > maxDate}
                initialFocus
                className={cn("p-3 pointer-events-auto")}
              />
            </PopoverContent>
          </Popover>
        )}
        
        <p className="text-xs text-muted-foreground">
          {t('form.weeksRange')}
        </p>
      </motion.div>

      <motion.div variants={itemVariants} className="flex gap-3">
        {onCancel && (
          <Button type="button" variant="outline" size="lg" className="flex-1 h-14" onClick={onCancel}>
            {t('form.cancel')}
          </Button>
        )}
        <Button 
          type="submit" 
          variant="hero" 
          size="lg" 
          className="flex-1 h-14 text-lg font-heading"
          disabled={!isValid()}
        >
          {t('form.generatePlan')}
        </Button>
      </motion.div>
    </motion.form>
  );
}
