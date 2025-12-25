import { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { UserProfile, WeeklyAvailability, Gender, HyroxCategory, RunningPBs, HyroxStationTimes } from '@/types/training';
import { User, Trophy, Timer, ChevronDown, Calendar } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

interface UserProfileFormProps {
  onSubmit: (profile: UserProfile) => void;
}

function parseTimeInput(value: string): number | undefined {
  if (!value) return undefined;
  const parts = value.split(':');
  if (parts.length === 2) {
    const mins = parseInt(parts[0], 10);
    const secs = parseInt(parts[1], 10);
    if (!isNaN(mins) && !isNaN(secs)) {
      return mins * 60 + secs;
    }
  }
  return undefined;
}

export function UserProfileForm({ onSubmit }: UserProfileFormProps) {
  const { t } = useLanguage();
  
  const [gender, setGender] = useState<Gender>('male');
  const [category, setCategory] = useState<HyroxCategory>('open');
  const [weeklyAvailability, setWeeklyAvailability] = useState<WeeklyAvailability>(4);
  const [weeksUntilRace, setWeeksUntilRace] = useState(12);
  
  // Running PBs
  const [oneKmPB, setOneKmPB] = useState('');
  const [fiveKmPB, setFiveKmPB] = useState('');
  const [tenKmPB, setTenKmPB] = useState('');
  
  // Hyrox PB
  const [hyroxPB, setHyroxPB] = useState('');
  
  // Station times
  const [skiErg, setSkiErg] = useState('');
  const [sledPush, setSledPush] = useState('');
  const [sledPull, setSledPull] = useState('');
  const [burpeeBroadJump, setBurpeeBroadJump] = useState('');
  const [rowing, setRowing] = useState('');
  const [farmersCarry, setFarmersCarry] = useState('');
  const [lunges, setLunges] = useState('');
  const [wallBalls, setWallBalls] = useState('');
  
  const [showRunningPBs, setShowRunningPBs] = useState(false);
  const [showStationTimes, setShowStationTimes] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const runningPBs: RunningPBs = {};
    if (oneKmPB) runningPBs.oneKm = parseTimeInput(oneKmPB);
    if (fiveKmPB) runningPBs.fiveKm = parseTimeInput(fiveKmPB);
    if (tenKmPB) runningPBs.tenKm = parseTimeInput(tenKmPB);
    
    const stationTimes: HyroxStationTimes = {};
    if (skiErg) stationTimes.skiErg = parseTimeInput(skiErg);
    if (sledPush) stationTimes.sledPush = parseTimeInput(sledPush);
    if (sledPull) stationTimes.sledPull = parseTimeInput(sledPull);
    if (burpeeBroadJump) stationTimes.burpeeBroadJump = parseTimeInput(burpeeBroadJump);
    if (rowing) stationTimes.rowing = parseTimeInput(rowing);
    if (farmersCarry) stationTimes.farmersCarry = parseTimeInput(farmersCarry);
    if (lunges) stationTimes.lunges = parseTimeInput(lunges);
    if (wallBalls) stationTimes.wallBalls = parseTimeInput(wallBalls);
    
    onSubmit({
      gender,
      category,
      weeklyAvailability,
      weeksUntilRace,
      runningPBs: Object.keys(runningPBs).length > 0 ? runningPBs : undefined,
      hyroxPB: parseTimeInput(hyroxPB),
      stationTimes: Object.keys(stationTimes).length > 0 ? stationTimes : undefined,
    });
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08,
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
      className="space-y-6"
    >
      {/* Gender & Category */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-3">
          <Label className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <User className="w-4 h-4 text-primary" />
            {t('form.gender')}
          </Label>
          <Select value={gender} onValueChange={(v) => setGender(v as Gender)}>
            <SelectTrigger className="h-14 bg-secondary/50 border-border/50">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="male">{t('form.gender.male')}</SelectItem>
              <SelectItem value="female">{t('form.gender.female')}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-3">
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
        </div>
      </motion.div>

      {/* Training Days & Weeks Until Race */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-3">
          <Label className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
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
        </div>

        <div className="space-y-3">
          <Label htmlFor="weeks" className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
            {t('form.weeksUntilRace')}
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
        </div>
      </motion.div>

      {/* Hyrox PB (Optional) */}
      <motion.div variants={itemVariants} className="space-y-3">
        <Label htmlFor="hyroxPB" className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
          <Timer className="w-4 h-4 text-primary" />
          {t('form.hyroxPB')}
        </Label>
        <Input
          id="hyroxPB"
          value={hyroxPB}
          onChange={(e) => setHyroxPB(e.target.value)}
          placeholder={t('form.hyroxPB.placeholder')}
          className="h-14 bg-secondary/50 border-border/50 text-lg placeholder:text-muted-foreground/50"
        />
        <p className="text-xs text-muted-foreground">{t('form.hyroxPB.help')}</p>
      </motion.div>

      {/* Running PBs (Collapsible) */}
      <motion.div variants={itemVariants}>
        <Collapsible open={showRunningPBs} onOpenChange={setShowRunningPBs}>
          <CollapsibleTrigger className="flex items-center justify-between w-full p-4 bg-secondary/30 rounded-lg border border-border/50 hover:bg-secondary/50 transition-colors">
            <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
              {t('form.runningPBs')}
            </span>
            <ChevronDown className={`w-5 h-5 text-primary transition-transform ${showRunningPBs ? 'rotate-180' : ''}`} />
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-4 space-y-4">
            <p className="text-xs text-muted-foreground mb-4">
              {t('form.runningPBs.help')}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="1km" className="text-sm text-muted-foreground">{t('form.runningPBs.1km')}</Label>
                <Input
                  id="1km"
                  value={oneKmPB}
                  onChange={(e) => setOneKmPB(e.target.value)}
                  placeholder="e.g. 3:45"
                  className="h-12 bg-secondary/50 border-border/50"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="5km" className="text-sm text-muted-foreground">{t('form.runningPBs.5km')}</Label>
                <Input
                  id="5km"
                  value={fiveKmPB}
                  onChange={(e) => setFiveKmPB(e.target.value)}
                  placeholder="e.g. 22:00"
                  className="h-12 bg-secondary/50 border-border/50"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="10km" className="text-sm text-muted-foreground">{t('form.runningPBs.10km')}</Label>
                <Input
                  id="10km"
                  value={tenKmPB}
                  onChange={(e) => setTenKmPB(e.target.value)}
                  placeholder="e.g. 46:00"
                  className="h-12 bg-secondary/50 border-border/50"
                />
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>
      </motion.div>

      {/* Station Times (Collapsible) */}
      <motion.div variants={itemVariants}>
        <Collapsible open={showStationTimes} onOpenChange={setShowStationTimes}>
          <CollapsibleTrigger className="flex items-center justify-between w-full p-4 bg-secondary/30 rounded-lg border border-border/50 hover:bg-secondary/50 transition-colors">
            <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
              {t('form.stationTimes')}
            </span>
            <ChevronDown className={`w-5 h-5 text-primary transition-transform ${showStationTimes ? 'rotate-180' : ''}`} />
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-4 space-y-4">
            <p className="text-xs text-muted-foreground mb-4">
              {t('form.stationTimes.help')}
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">{t('form.station.skiErg')}</Label>
                <Input
                  value={skiErg}
                  onChange={(e) => setSkiErg(e.target.value)}
                  placeholder="e.g. 4:30"
                  className="h-12 bg-secondary/50 border-border/50"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">{t('form.station.sledPush')}</Label>
                <Input
                  value={sledPush}
                  onChange={(e) => setSledPush(e.target.value)}
                  placeholder="e.g. 2:00"
                  className="h-12 bg-secondary/50 border-border/50"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">{t('form.station.sledPull')}</Label>
                <Input
                  value={sledPull}
                  onChange={(e) => setSledPull(e.target.value)}
                  placeholder="e.g. 2:15"
                  className="h-12 bg-secondary/50 border-border/50"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">{t('form.station.burpeeBroadJump')}</Label>
                <Input
                  value={burpeeBroadJump}
                  onChange={(e) => setBurpeeBroadJump(e.target.value)}
                  placeholder="e.g. 5:00"
                  className="h-12 bg-secondary/50 border-border/50"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">{t('form.station.rowing')}</Label>
                <Input
                  value={rowing}
                  onChange={(e) => setRowing(e.target.value)}
                  placeholder="e.g. 4:00"
                  className="h-12 bg-secondary/50 border-border/50"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">{t('form.station.farmersCarry')}</Label>
                <Input
                  value={farmersCarry}
                  onChange={(e) => setFarmersCarry(e.target.value)}
                  placeholder="e.g. 2:30"
                  className="h-12 bg-secondary/50 border-border/50"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">{t('form.station.lunges')}</Label>
                <Input
                  value={lunges}
                  onChange={(e) => setLunges(e.target.value)}
                  placeholder="e.g. 6:00"
                  className="h-12 bg-secondary/50 border-border/50"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">{t('form.station.wallBalls')}</Label>
                <Input
                  value={wallBalls}
                  onChange={(e) => setWallBalls(e.target.value)}
                  placeholder="e.g. 4:00"
                  className="h-12 bg-secondary/50 border-border/50"
                />
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>
      </motion.div>

      <motion.div variants={itemVariants}>
        <Button type="submit" variant="hero" size="lg" className="w-full h-14 text-lg font-heading">
          {t('form.submit')}
        </Button>
      </motion.div>
    </motion.form>
  );
}
