import { useState, useCallback, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { UserProfile, Gender, RunningPBs, HyroxStationTimes, HyresultAthleteProfile, HyroxEquipment, ALL_HYROX_EQUIPMENT } from '@/types';
import { User, Timer, ChevronDown, Calendar as CalendarIcon, Ruler, Weight, Dumbbell } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { TimePicker } from './TimePicker';
import { NumberPicker } from './NumberPicker';
import { BirthDatePicker } from './BirthDatePicker';
import { formatTime } from '@/lib/formatters';
import { getPrioritizedHyresultStationTimes } from '@/lib/hyresultStationImport';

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
  const roundedSeconds = Math.round(seconds);
  const mins = Math.floor(roundedSeconds / 60);
  const secs = roundedSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function calculateAge(birthDate: Date): number {
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
}

function getHyroxAgeGroup(birthDate: Date): string {
  const age = calculateAge(birthDate);
  if (age < 16) return 'U16';
  if (age <= 24) return '16-24';
  if (age <= 29) return '25-29';
  if (age <= 34) return '30-34';
  if (age <= 39) return '35-39';
  if (age <= 44) return '40-44';
  if (age <= 49) return '45-49';
  if (age <= 54) return '50-54';
  if (age <= 59) return '55-59';
  if (age <= 64) return '60-64';
  if (age <= 69) return '65-69';
  if (age <= 74) return '70-74';
  if (age <= 79) return '75-79';
  if (age <= 84) return '80-84';
  return '85+';
}

export function OnboardingForm({ onSubmit, initialProfile }: OnboardingFormProps) {
  const { t } = useLanguage();
  
  const [name, setName] = useState(initialProfile?.name || '');
  const [gender, setGender] = useState<Gender>(initialProfile?.gender || 'male');
  const [height, setHeight] = useState<number | undefined>(initialProfile?.height);
  const [weight, setWeight] = useState<number | undefined>(initialProfile?.weight);
  const [birthDate, setBirthDate] = useState<Date | undefined>(
    initialProfile?.birthDate ? new Date(initialProfile.birthDate) : undefined
  );
  const [hyresultProfile, setHyresultProfile] = useState<HyresultAthleteProfile | undefined>(initialProfile?.hyresultProfile);
  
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
  
  // Available equipment (default: all equipment available)
  const [availableEquipment, setAvailableEquipment] = useState<HyroxEquipment[]>(
    initialProfile?.availableEquipment ?? ALL_HYROX_EQUIPMENT
  );

  const toggleEquipment = (item: HyroxEquipment) => {
    setAvailableEquipment((prev) =>
      prev.includes(item) ? prev.filter((e) => e !== item) : [...prev, item]
    );
  };

  const [showRunningPBs, setShowRunningPBs] = useState(false);
  const [showStationTimes, setShowStationTimes] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const setError = (key: string, msg?: string) => {
    setErrors((s) => {
      const next = { ...s };
      if (msg) next[key] = msg;
      else delete next[key];
      return next;
    });
  };

  const formatSecondsLabel = (value: number) => formatTime(value, t) ?? `${Math.floor(value / 60)}:${(value % 60).toString().padStart(2, '0')}`;

  const validateTimeRange = (key: string, seconds?: number, min?: number, max?: number) => {
    if (seconds === undefined || seconds === null) {
      setError(key, undefined);
      return true;
    }
    if (typeof min === 'number' && seconds < min) {
      setError(key, `Too fast — minimum ${formatSecondsLabel(min)}`);
      return false;
    }
    if (typeof max === 'number' && seconds > max) {
      setError(key, `Too slow — maximum ${formatSecondsLabel(max)}`);
      return false;
    }
    setError(key, undefined);
    return true;
  };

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
      ...initialProfile,
      name: name.trim() || undefined,
      gender,
      height,
      weight,
      birthDate,
      hyroxOpenPB: parseTimeInput(hyroxOpenPB),
      hyroxProPB: parseTimeInput(hyroxProPB),
      runningPBs: Object.keys(runningPBs).length > 0 ? runningPBs : undefined,
      stationTimes: Object.keys(stationTimes).length > 0 ? stationTimes : undefined,
      availableEquipment,
      hyresultProfile,
    };
  }, [initialProfile, name, gender, height, weight, birthDate, hyroxOpenPB, hyroxProPB, oneKmPB, fiveKmPB, tenKmPB, skiErg, sledPush, sledPull, burpeeBroadJump, rowing, farmersCarry, lunges, wallBalls, availableEquipment, hyresultProfile]);

  const handleImportHyresultProfile = (profile: HyresultAthleteProfile) => {
    if (profile.bestOpenPbSeconds) {
      setHyroxOpenPB(formatTimeValue(profile.bestOpenPbSeconds));
    }

    if (profile.bestProPbSeconds) {
      setHyroxProPB(formatTimeValue(profile.bestProPbSeconds));
    }

    const splits = getPrioritizedHyresultStationTimes(profile);
    setSkiErg(formatTimeValue(splits?.skiErg));
    setSledPush(formatTimeValue(splits?.sledPush));
    setSledPull(formatTimeValue(splits?.sledPull));
    setBurpeeBroadJump(formatTimeValue(splits?.burpeeBroadJump));
    setRowing(formatTimeValue(splits?.rowing));
    setFarmersCarry(formatTimeValue(splits?.farmersCarry));
    setLunges(formatTimeValue(splits?.lunges));
    setWallBalls(formatTimeValue(splits?.wallBalls));

    setShowStationTimes(true);
  };

  // Validation ranges (seconds)
  const RANGES = {
    hyroxPBMin: 50 * 60, // 50min
    hyroxPBMax: 180 * 60, // 180min
    oneKmMin: 2 * 60,
    oneKmMax: 10 * 60,
    fiveKmMin: 12 * 60,
    fiveKmMax: 60 * 60,
    tenKmMin: 26 * 60,
    tenKmMax: 180 * 60,
    stationMax: 20 * 60,
  };

  const validateAll = useCallback(() => {
    let ok = true;
    const hOpen = parseTimeInput(hyroxOpenPB);
    const hPro = parseTimeInput(hyroxProPB);
    ok = validateTimeRange('hyroxOpenPB', hOpen, RANGES.hyroxPBMin, RANGES.hyroxPBMax) && ok;
    ok = validateTimeRange('hyroxProPB', hPro, RANGES.hyroxPBMin, RANGES.hyroxPBMax) && ok;

    const one = parseTimeInput(oneKmPB);
    const five = parseTimeInput(fiveKmPB);
    const ten = parseTimeInput(tenKmPB);
    ok = validateTimeRange('oneKmPB', one, RANGES.oneKmMin, RANGES.oneKmMax) && ok;
    ok = validateTimeRange('fiveKmPB', five, RANGES.fiveKmMin, RANGES.fiveKmMax) && ok;
    ok = validateTimeRange('tenKmPB', ten, RANGES.tenKmMin, RANGES.tenKmMax) && ok;

    const stations = [skiErg, sledPush, sledPull, burpeeBroadJump, rowing, farmersCarry, lunges, wallBalls];
    stations.forEach((s, idx) => {
      const key = `station_${idx}`;
      const val = parseTimeInput(s);
      if (val !== undefined && val !== null) {
        ok = validateTimeRange(key, val, undefined, RANGES.stationMax) && ok;
      } else {
        setError(key, undefined);
      }
    });

    return ok;
  }, [hyroxOpenPB, hyroxProPB, oneKmPB, fiveKmPB, tenKmPB, skiErg, sledPush, sledPull, burpeeBroadJump, rowing, farmersCarry, lunges, wallBalls]);

  // Auto-save for existing profiles
  useEffect(() => {
    if (initialProfile) {
      const timer = setTimeout(() => {
        if (validateAll()) onSubmit(buildProfile());
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [name, gender, height, weight, birthDate, hyroxOpenPB, hyroxProPB, oneKmPB, fiveKmPB, tenKmPB, skiErg, sledPush, sledPull, burpeeBroadJump, rowing, farmersCarry, lunges, wallBalls, availableEquipment, initialProfile, onSubmit, buildProfile, validateAll]);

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
      <motion.div variants={itemVariants}>
        <div className="space-y-2">
          <Label htmlFor="name" className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <User className="w-3.5 h-3.5 text-primary" />
            {t('form.name')}
          </Label>
          <Input
            id="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="name"
            placeholder={t('form.namePlaceholder')}
            className="h-12 border-border/50 bg-secondary/50"
          />
        </div>
      </motion.div>

      {/* Gender */}
      <motion.div variants={itemVariants} className="space-y-2">
        <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
          <User className="w-3.5 h-3.5 text-primary" />
          {t('form.gender')}
        </Label>
        <Select value={gender} onValueChange={(v) => setGender(v as Gender)}>
            <SelectTrigger className="h-12 bg-secondary/50 border-border/50 text-primary">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
              <SelectItem value="male" className="text-foreground data-[state=checked]:text-foreground">{t('form.gender.male')}</SelectItem>
              <SelectItem value="female" className="text-foreground data-[state=checked]:text-foreground">{t('form.gender.female')}</SelectItem>
          </SelectContent>
        </Select>
      </motion.div>

      {/* Height & Weight */}
      <motion.div variants={itemVariants} className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <Ruler className="w-3.5 h-3.5 text-primary" />
            {t('form.height')}
          </Label>
          <NumberPicker
            value={height}
            onChange={setHeight}
            min={120}
            max={220}
            unit={t('form.cm')}
            label={t('form.selectHeight')}
            placeholder={t('form.cm')}
          />
        </div>
        <div className="space-y-2">
          <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <Weight className="w-3.5 h-3.5 text-primary" />
            {t('form.weight')}
          </Label>
          <NumberPicker
            value={weight}
            onChange={setWeight}
            min={40}
            max={160}
            unit={t('form.kg')}
            label={t('form.selectWeight')}
            placeholder={t('form.kg')}
          />
        </div>
      </motion.div>

      {/* Birth Date */}
      <motion.div variants={itemVariants} className="space-y-2">
        <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
          <CalendarIcon className="w-3.5 h-3.5 text-primary" />
          {t('form.birthDate')}
          {birthDate && (
            <span className="ml-auto text-primary normal-case tracking-normal">
              {t('form.ageGroup')}: {getHyroxAgeGroup(birthDate)}
            </span>
          )}
        </Label>
        <BirthDatePicker
          value={birthDate}
          onChange={setBirthDate}
          minAge={14}
          label={t('form.birthDate')}
          placeholder={t('form.pickDate')}
        />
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
                <TimePicker
                  id="hyroxOpenPB"
                  value={hyroxOpenPB}
                  onChange={setHyroxOpenPB}
                  placeholder="75:30"
                  label={t('form.hyroxOpenPB.short')}
                  minMinutes={50}
                  maxMinutes={180}
                />
                {errors.hyroxOpenPB && <p className="text-xs text-destructive">{errors.hyroxOpenPB}</p>}
              </div>
              <div className="space-y-1">
                <Label htmlFor="hyroxProPB" className="text-xs text-muted-foreground">{t('form.hyroxProPB.short')}</Label>
                <TimePicker
                  id="hyroxProPB"
                  value={hyroxProPB}
                  onChange={setHyroxProPB}
                  placeholder="65:00"
                  label={t('form.hyroxProPB.short')}
                  minMinutes={50}
                  maxMinutes={180}
                />
                {errors.hyroxProPB && <p className="text-xs text-destructive">{errors.hyroxProPB}</p>}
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
                <TimePicker
                  id="1km"
                  value={oneKmPB}
                  onChange={setOneKmPB}
                  placeholder="3:45"
                  label={t('form.runningPBs.1km')}
                  minMinutes={2}
                  maxMinutes={10}
                />
                {errors.oneKmPB && <p className="text-xs text-destructive">{errors.oneKmPB}</p>}
              </div>
              <div className="space-y-1">
                <Label htmlFor="5km" className="text-xs text-muted-foreground">{t('form.runningPBs.5km')}</Label>
                <TimePicker
                  id="5km"
                  value={fiveKmPB}
                  onChange={setFiveKmPB}
                  placeholder="22:00"
                  label={t('form.runningPBs.5km')}
                  minMinutes={12}
                  maxMinutes={60}
                />
                {errors.fiveKmPB && <p className="text-xs text-destructive">{errors.fiveKmPB}</p>}
              </div>
              <div className="space-y-1">
                <Label htmlFor="10km" className="text-xs text-muted-foreground">{t('form.runningPBs.10km')}</Label>
                <TimePicker
                  id="10km"
                  value={tenKmPB}
                  onChange={setTenKmPB}
                  placeholder="46:00"
                  label={t('form.runningPBs.10km')}
                  minMinutes={26}
                  maxMinutes={180}
                />
                {errors.tenKmPB && <p className="text-xs text-destructive">{errors.tenKmPB}</p>}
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
                <TimePicker
                  value={skiErg}
                  onChange={setSkiErg}
                  placeholder="4:30"
                  label={t('form.station.skiErg')}
                  maxMinutes={20}
                />
                {errors.station_0 && <p className="text-xs text-destructive">{errors.station_0}</p>}
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">{t('form.station.sledPush')}</Label>
                <TimePicker
                  value={sledPush}
                  onChange={setSledPush}
                  placeholder="2:00"
                  label={t('form.station.sledPush')}
                  maxMinutes={20}
                />
                {errors.station_1 && <p className="text-xs text-destructive">{errors.station_1}</p>}
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">{t('form.station.sledPull')}</Label>
                <TimePicker
                  value={sledPull}
                  onChange={setSledPull}
                  placeholder="2:15"
                  label={t('form.station.sledPull')}
                  maxMinutes={20}
                />
                {errors.station_2 && <p className="text-xs text-destructive">{errors.station_2}</p>}
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">{t('form.station.burpeeBroadJump')}</Label>
                <TimePicker
                  value={burpeeBroadJump}
                  onChange={setBurpeeBroadJump}
                  placeholder="5:00"
                  label={t('form.station.burpeeBroadJump')}
                  maxMinutes={20}
                />
                {errors.station_3 && <p className="text-xs text-destructive">{errors.station_3}</p>}
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">{t('form.station.rowing')}</Label>
                <TimePicker
                  value={rowing}
                  onChange={setRowing}
                  placeholder="4:00"
                  label={t('form.station.rowing')}
                  maxMinutes={20}
                />
                {errors.station_4 && <p className="text-xs text-destructive">{errors.station_4}</p>}
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">{t('form.station.farmersCarry')}</Label>
                <TimePicker
                  value={farmersCarry}
                  onChange={setFarmersCarry}
                  placeholder="2:30"
                  label={t('form.station.farmersCarry')}
                  maxMinutes={20}
                />
                {errors.station_5 && <p className="text-xs text-destructive">{errors.station_5}</p>}
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">{t('form.station.lunges')}</Label>
                <TimePicker
                  value={lunges}
                  onChange={setLunges}
                  placeholder="6:00"
                  label={t('form.station.lunges')}
                  maxMinutes={20}
                />
                {errors.station_6 && <p className="text-xs text-destructive">{errors.station_6}</p>}
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">{t('form.station.wallBalls')}</Label>
                <TimePicker
                  value={wallBalls}
                  onChange={setWallBalls}
                  placeholder="4:00"
                  label={t('form.station.wallBalls')}
                  maxMinutes={20}
                />
                {errors.station_7 && <p className="text-xs text-destructive">{errors.station_7}</p>}
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>
      </motion.div>

      {/* Equipment Availability */}
      <motion.div variants={itemVariants}>
        <div className="space-y-2">
          <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <Dumbbell className="w-3.5 h-3.5 text-primary" />
            {t('form.equipment')}
          </Label>
          <p className="text-xs text-muted-foreground">{t('form.equipment.help')}</p>
          <div className="grid grid-cols-1 gap-2 pt-1">
            {(
              [
                { key: 'ski-erg' as HyroxEquipment, label: t('form.equipment.skiErg') },
                { key: 'sled' as HyroxEquipment, label: t('form.equipment.sled') },
                { key: 'rowing-machine' as HyroxEquipment, label: t('form.equipment.rowingMachine') },
                { key: 'med-ball' as HyroxEquipment, label: t('form.equipment.medBall') },
                { key: 'kettlebell' as HyroxEquipment, label: t('form.equipment.kettlebell') },
                { key: 'sandbag' as HyroxEquipment, label: t('form.equipment.sandbag') },
              ] as { key: HyroxEquipment; label: string }[]
            ).map(({ key, label }) => {
              const has = availableEquipment.includes(key);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleEquipment(key)}
                  className={`flex items-center justify-between w-full px-4 py-3 rounded-lg border text-sm font-medium transition-colors ${
                    has
                      ? 'bg-primary/10 border-primary text-primary'
                      : 'bg-secondary/30 border-border/50 text-muted-foreground'
                  }`}
                >
                  <span>{label}</span>
                  <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${has ? 'border-primary bg-primary' : 'border-muted-foreground'}`}>
                    {has && (
                      <svg className="w-3 h-3 text-primary-foreground" viewBox="0 0 12 12" fill="none">
                        <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </motion.div>

      {!initialProfile && (
        <motion.div variants={itemVariants}>
          <Button type="submit" variant="hero" size="lg" className="w-full h-12 text-base font-heading" disabled={Object.keys(errors).length > 0}>
            {t('form.continue')}
          </Button>
          {Object.keys(errors).length > 0 && <p className="text-xs text-destructive mt-2">Please fix highlighted times before continuing.</p>}
        </motion.div>
      )}
    </motion.form>
  );
}
