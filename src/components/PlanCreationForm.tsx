import { useState } from 'react';
import { motion } from 'framer-motion';
import { format, addWeeks, addMonths, differenceInDays, startOfDay, getDay } from 'date-fns';
import { enUS, zhCN } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { TrainingPlanConfig, WeeklyAvailability, HyroxCategory } from '@/types';
import { Trophy, Calendar as CalendarIcon, Dumbbell, MapPin, Repeat2 } from 'lucide-react';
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
  const [weeksUntilRace, setWeeksUntilRace] = useState<string>('6');
  const [raceDate, setRaceDate] = useState<Date | undefined>();
  const [raceLocation, setRaceLocation] = useState<string>('');
  const [inputMode, setInputMode] = useState<'weeks' | 'date'>('date');
  const [enableDoubleDays, setEnableDoubleDays] = useState<boolean>(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    let finalWeeks: number | undefined;
    let finalRaceDate: Date | undefined;

    if (inputMode === 'weeks' && weeksUntilRace) {
      finalWeeks = parseInt(weeksUntilRace, 10);
      // In weeks mode we let the generator place the race on the final weekend (Saturday)
      finalRaceDate = undefined;
    } else if (inputMode === 'date' && raceDate) {
      finalRaceDate = raceDate;
      const diffDays = differenceInDays(startOfDay(raceDate), startOfDay(new Date()));
      finalWeeks = Math.ceil(diffDays / 7);
    }
    
    if (!finalWeeks || finalWeeks < 3 || finalWeeks > 16) {
      return;
    }
    
    onSubmit({
      category,
      weeklyAvailability,
      enableDoubleDays,
      weeksUntilRace: finalWeeks,
      raceDate: finalRaceDate,
      raceLocation: raceLocation.trim() || undefined,
    });
  };

  const isValid = () => {
    if (inputMode === 'weeks') {
      const weeks = parseInt(weeksUntilRace, 10);
      return !isNaN(weeks) && weeks >= 3 && weeks <= 16;
    } else {
      if (!raceDate) return false;
      const diffDays = differenceInDays(startOfDay(raceDate), startOfDay(new Date()));
      const weeks = Math.ceil(diffDays / 7);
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
  const maxDate = addMonths(startOfDay(new Date()), 4);
  const { language } = useLanguage();
  const locale = language === 'zh' ? zhCN : enUS;

  // Only allow weekends (Saturday = 6, Sunday = 0)
  const isWeekendDay = (date: Date): boolean => {
    const day = getDay(date);
    return day === 0 || day === 6;
  };

  const disableNonWeekendDates = (date: Date): boolean => {
    return date < minDate || date > maxDate || !isWeekendDay(date);
  };

  return (
    <motion.form
      onSubmit={handleSubmit}
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Category */}
      <motion.div variants={itemVariants} className="space-y-2">
        <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
          <Trophy className="w-3.5 h-3.5 text-primary" />
          {t('form.category')}
        </Label>
        <Select value={category} onValueChange={(v) => setCategory(v as HyroxCategory)}>
          <SelectTrigger className="h-12 bg-secondary/50 border-border/50">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="open">{t('form.category.open')}</SelectItem>
            <SelectItem value="pro">{t('form.category.pro')}</SelectItem>
          </SelectContent>
        </Select>
      </motion.div>

      {/* Training Days */}
      <motion.div variants={itemVariants} className="space-y-2">
        <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
          <Dumbbell className="w-3.5 h-3.5 text-primary" />
          {t('form.trainingDays')}
        </Label>
        <Select value={String(weeklyAvailability)} onValueChange={(v) => setWeeklyAvailability(Number(v) as WeeklyAvailability)}>
          <SelectTrigger className="h-12 bg-secondary/50 border-border/50">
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

      {/* Double Days */}
      <motion.div variants={itemVariants} className="space-y-2">
        <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
          <Repeat2 className="w-3.5 h-3.5 text-primary" />
          {t('form.doubleDays')}
        </Label>
        <div className="flex items-center justify-between rounded-lg border border-border/50 bg-secondary/50 px-4 py-3">
          <div className="space-y-1">
            <p className="text-sm font-medium text-foreground">
              {t('form.doubleDays.title')}
            </p>
          </div>
          <Switch
            checked={enableDoubleDays}
            onCheckedChange={setEnableDoubleDays}
          />
        </div>
      </motion.div>

      {/* Race Date Input Mode Toggle */}
      <motion.div variants={itemVariants} className="space-y-2">
        <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
          <CalendarIcon className="w-3.5 h-3.5 text-primary" />
          {t('form.raceDate')}
        </Label>
        
        <div className="grid grid-cols-2 gap-2 mb-3">
          <Button
            type="button"
            variant={inputMode === 'date' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setInputMode('date')}
            className="h-9 text-xs sm:text-sm px-2"
          >
            {t('form.dateMode')}
          </Button>
          <Button
            type="button"
            variant={inputMode === 'weeks' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setInputMode('weeks')}
            className="h-9 text-xs sm:text-sm px-2"
          >
            {t('form.weeksMode')}
          </Button>
        </div>

        {inputMode === 'weeks' ? (
          <div className="overflow-x-auto rounded-lg border border-border/50 bg-secondary/50 py-2">
            <div className="flex gap-1 px-2 min-w-max">
              {Array.from({ length: 14 }, (_, i) => i + 3).map((weeks) => (
                <button
                  key={weeks}
                  type="button"
                  onClick={() => setWeeksUntilRace(String(weeks))}
                  className={`w-10 h-10 flex-shrink-0 rounded-lg text-sm font-medium transition-colors ${
                    weeksUntilRace === String(weeks)
                      ? 'bg-primary text-primary-foreground'
                      : 'hover:bg-secondary'
                  }`}
                >
                  {weeks}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full h-12 justify-start text-left font-normal bg-secondary/50 border-border/50",
                  !raceDate && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {raceDate ? format(raceDate, "PPP", { locale }) : t('form.selectRaceDate')}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={raceDate}
                onSelect={setRaceDate}
                disabled={disableNonWeekendDates}
                initialFocus
                className={cn("p-3 pointer-events-auto")}
              />
            </PopoverContent>
          </Popover>
        )}
        
        <p className="text-xs text-muted-foreground">
          {t('form.weeksRange')} • {t('form.weekendsOnly')}
        </p>
      </motion.div>

      {/* Race Location (Optional) */}
      <motion.div variants={itemVariants} className="space-y-2">
        <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
          <MapPin className="w-3.5 h-3.5 text-primary" />
          {t('form.raceLocation')}
        </Label>
        <Input
          type="text"
          value={raceLocation}
          onChange={(e) => setRaceLocation(e.target.value)}
          placeholder={t('form.raceLocation.placeholder')}
          className="h-12 bg-secondary/50 border-border/50"
        />
      </motion.div>

      <motion.div variants={itemVariants} className="flex flex-col gap-2 pt-2">
        <Button 
          type="submit" 
          variant="hero" 
          size="lg" 
          className="h-12 text-sm font-heading w-full"
          disabled={!isValid()}
        >
          {t('form.generatePlan')}
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" size="lg" className="h-12 text-sm w-full" onClick={onCancel}>
            {t('form.cancel')}
          </Button>
        )}
      </motion.div>
    </motion.form>
  );
}
