import { useState, useCallback, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { UserProfile, Gender, RunningPBs, HyroxStationTimes } from '@/types/training';
import { User, Timer, ChevronDown } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

interface OnboardingFormProps {
  onSubmit: (profile: UserProfile) => void;
  initialProfile?: UserProfile;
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

function formatTimeValue(seconds?: number): string {
  if (!seconds) return '';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function OnboardingForm({ onSubmit, initialProfile }: OnboardingFormProps) {
  const { t } = useLanguage();
  
  const [gender, setGender] = useState<Gender>(initialProfile?.gender || 'male');
  
  // Hyrox PBs
  const [hyroxOpenPB, setHyroxOpenPB] = useState(formatTimeValue(initialProfile?.hyroxOpenPB));
  const [hyroxProPB, setHyroxProPB] = useState(formatTimeValue(initialProfile?.hyroxProPB));
  
  // Running PBs
  const [oneKmPB, setOneKmPB] = useState(formatTimeValue(initialProfile?.runningPBs?.oneKm));
  const [fiveKmPB, setFiveKmPB] = useState(formatTimeValue(initialProfile?.runningPBs?.fiveKm));
  const [tenKmPB, setTenKmPB] = useState(formatTimeValue(initialProfile?.runningPBs?.tenKm));
  
  // Station times
  const [skiErg, setSkiErg] = useState(formatTimeValue(initialProfile?.stationTimes?.skiErg));
  const [sledPush, setSledPush] = useState(formatTimeValue(initialProfile?.stationTimes?.sledPush));
  const [sledPull, setSledPull] = useState(formatTimeValue(initialProfile?.stationTimes?.sledPull));
  const [burpeeBroadJump, setBurpeeBroadJump] = useState(formatTimeValue(initialProfile?.stationTimes?.burpeeBroadJump));
  const [rowing, setRowing] = useState(formatTimeValue(initialProfile?.stationTimes?.rowing));
  const [farmersCarry, setFarmersCarry] = useState(formatTimeValue(initialProfile?.stationTimes?.farmersCarry));
  const [lunges, setLunges] = useState(formatTimeValue(initialProfile?.stationTimes?.lunges));
  const [wallBalls, setWallBalls] = useState(formatTimeValue(initialProfile?.stationTimes?.wallBalls));
  
  const [showRunningPBs, setShowRunningPBs] = useState(false);
  const [showStationTimes, setShowStationTimes] = useState(false);

  const buildProfile = useCallback((): UserProfile => {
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
    
    return {
      gender,
      hyroxOpenPB: parseTimeInput(hyroxOpenPB),
      hyroxProPB: parseTimeInput(hyroxProPB),
      runningPBs: Object.keys(runningPBs).length > 0 ? runningPBs : undefined,
      stationTimes: Object.keys(stationTimes).length > 0 ? stationTimes : undefined,
    };
  }, [gender, hyroxOpenPB, hyroxProPB, oneKmPB, fiveKmPB, tenKmPB, skiErg, sledPush, sledPull, burpeeBroadJump, rowing, farmersCarry, lunges, wallBalls]);

  // Auto-save for existing profiles
  useEffect(() => {
    if (initialProfile) {
      const timer = setTimeout(() => {
        onSubmit(buildProfile());
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [gender, hyroxOpenPB, hyroxProPB, oneKmPB, fiveKmPB, tenKmPB, skiErg, sledPush, sledPull, burpeeBroadJump, rowing, farmersCarry, lunges, wallBalls, initialProfile, onSubmit, buildProfile]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(buildProfile());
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

  return (
    <motion.form
      onSubmit={handleSubmit}
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Gender */}
      <motion.div variants={itemVariants} className="space-y-2">
        <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
          <User className="w-3.5 h-3.5 text-primary" />
          {t('form.gender')}
        </Label>
        <Select value={gender} onValueChange={(v) => setGender(v as Gender)}>
          <SelectTrigger className="h-12 bg-secondary/50 border-border/50">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="male">{t('form.gender.male')}</SelectItem>
            <SelectItem value="female">{t('form.gender.female')}</SelectItem>
          </SelectContent>
        </Select>
      </motion.div>

      {/* Hyrox PBs (Collapsible) */}
      <motion.div variants={itemVariants}>
        <Collapsible>
          <CollapsibleTrigger className="flex items-center justify-between w-full p-3 bg-secondary/30 rounded-lg border border-border/50 hover:bg-secondary/50 transition-colors">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
              <Timer className="w-3.5 h-3.5 text-primary" />
              {t('form.hyroxPB')}
            </span>
            <ChevronDown className="w-4 h-4 text-primary" />
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-3 space-y-3">
            <p className="text-xs text-muted-foreground">
              {t('form.hyroxPB.help')}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label htmlFor="hyroxOpenPB" className="text-xs text-muted-foreground">{t('form.hyroxOpenPB.short')}</Label>
                <Input
                  id="hyroxOpenPB"
                  value={hyroxOpenPB}
                  onChange={(e) => setHyroxOpenPB(e.target.value)}
                  placeholder="75:30"
                  className="h-10 bg-secondary/50 border-border/50 text-sm"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="hyroxProPB" className="text-xs text-muted-foreground">{t('form.hyroxProPB.short')}</Label>
                <Input
                  id="hyroxProPB"
                  value={hyroxProPB}
                  onChange={(e) => setHyroxProPB(e.target.value)}
                  placeholder="65:00"
                  className="h-10 bg-secondary/50 border-border/50 text-sm"
                />
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>
      </motion.div>

      {/* Running PBs (Collapsible) */}
      <motion.div variants={itemVariants}>
        <Collapsible open={showRunningPBs} onOpenChange={setShowRunningPBs}>
          <CollapsibleTrigger className="flex items-center justify-between w-full p-3 bg-secondary/30 rounded-lg border border-border/50 hover:bg-secondary/50 transition-colors">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
              <Timer className="w-3.5 h-3.5 text-primary" />
              {t('form.runningPBs')}
            </span>
            <ChevronDown className={`w-4 h-4 text-primary transition-transform ${showRunningPBs ? 'rotate-180' : ''}`} />
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-3 space-y-3">
            <p className="text-xs text-muted-foreground">
              {t('form.runningPBs.help')}
            </p>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label htmlFor="1km" className="text-xs text-muted-foreground">{t('form.runningPBs.1km')}</Label>
                <Input
                  id="1km"
                  value={oneKmPB}
                  onChange={(e) => setOneKmPB(e.target.value)}
                  placeholder="3:45"
                  className="h-10 bg-secondary/50 border-border/50 text-sm"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="5km" className="text-xs text-muted-foreground">{t('form.runningPBs.5km')}</Label>
                <Input
                  id="5km"
                  value={fiveKmPB}
                  onChange={(e) => setFiveKmPB(e.target.value)}
                  placeholder="22:00"
                  className="h-10 bg-secondary/50 border-border/50 text-sm"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="10km" className="text-xs text-muted-foreground">{t('form.runningPBs.10km')}</Label>
                <Input
                  id="10km"
                  value={tenKmPB}
                  onChange={(e) => setTenKmPB(e.target.value)}
                  placeholder="46:00"
                  className="h-10 bg-secondary/50 border-border/50 text-sm"
                />
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>
      </motion.div>

      {/* Station Times (Collapsible) */}
      <motion.div variants={itemVariants}>
        <Collapsible open={showStationTimes} onOpenChange={setShowStationTimes}>
          <CollapsibleTrigger className="flex items-center justify-between w-full p-3 bg-secondary/30 rounded-lg border border-border/50 hover:bg-secondary/50 transition-colors">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
              <Timer className="w-3.5 h-3.5 text-primary" />
              {t('form.stationTimes')}
            </span>
            <ChevronDown className={`w-4 h-4 text-primary transition-transform ${showStationTimes ? 'rotate-180' : ''}`} />
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-3 space-y-3">
            <p className="text-xs text-muted-foreground">
              {t('form.stationTimes.help')}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">{t('form.station.skiErg')}</Label>
                <Input
                  value={skiErg}
                  onChange={(e) => setSkiErg(e.target.value)}
                  placeholder="4:30"
                  className="h-10 bg-secondary/50 border-border/50 text-sm"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">{t('form.station.sledPush')}</Label>
                <Input
                  value={sledPush}
                  onChange={(e) => setSledPush(e.target.value)}
                  placeholder="2:00"
                  className="h-10 bg-secondary/50 border-border/50 text-sm"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">{t('form.station.sledPull')}</Label>
                <Input
                  value={sledPull}
                  onChange={(e) => setSledPull(e.target.value)}
                  placeholder="2:15"
                  className="h-10 bg-secondary/50 border-border/50 text-sm"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">{t('form.station.burpeeBroadJump')}</Label>
                <Input
                  value={burpeeBroadJump}
                  onChange={(e) => setBurpeeBroadJump(e.target.value)}
                  placeholder="5:00"
                  className="h-10 bg-secondary/50 border-border/50 text-sm"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">{t('form.station.rowing')}</Label>
                <Input
                  value={rowing}
                  onChange={(e) => setRowing(e.target.value)}
                  placeholder="4:00"
                  className="h-10 bg-secondary/50 border-border/50 text-sm"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">{t('form.station.farmersCarry')}</Label>
                <Input
                  value={farmersCarry}
                  onChange={(e) => setFarmersCarry(e.target.value)}
                  placeholder="2:30"
                  className="h-10 bg-secondary/50 border-border/50 text-sm"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">{t('form.station.lunges')}</Label>
                <Input
                  value={lunges}
                  onChange={(e) => setLunges(e.target.value)}
                  placeholder="6:00"
                  className="h-10 bg-secondary/50 border-border/50 text-sm"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">{t('form.station.wallBalls')}</Label>
                <Input
                  value={wallBalls}
                  onChange={(e) => setWallBalls(e.target.value)}
                  placeholder="4:00"
                  className="h-10 bg-secondary/50 border-border/50 text-sm"
                />
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>
      </motion.div>

      {!initialProfile && (
        <motion.div variants={itemVariants}>
          <Button type="submit" variant="hero" size="lg" className="w-full h-12 text-base font-heading">
            {t('form.continue')}
          </Button>
        </motion.div>
      )}
    </motion.form>
  );
}
