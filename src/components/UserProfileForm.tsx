import { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { UserProfile, FitnessLevel, HyroxGoal, WeeklyAvailability, Gender, HyroxCategory, RunningPBs, HyroxStationTimes } from '@/types/training';
import { Dumbbell, Target, Calendar, Zap, User, Trophy, Timer, ChevronDown } from 'lucide-react';

interface UserProfileFormProps {
  onSubmit: (profile: UserProfile) => void;
}

function formatTimeInput(seconds: number | undefined): string {
  if (!seconds) return '';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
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
  const [name, setName] = useState('');
  const [gender, setGender] = useState<Gender>('male');
  const [category, setCategory] = useState<HyroxCategory>('open');
  const [fitnessLevel, setFitnessLevel] = useState<FitnessLevel>('intermediate');
  const [hyroxExperience, setHyroxExperience] = useState(0);
  const [weeklyAvailability, setWeeklyAvailability] = useState<WeeklyAvailability>(4);
  const [goal, setGoal] = useState<HyroxGoal>('compete');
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
      name,
      gender,
      category,
      fitnessLevel,
      hyroxExperience,
      weeklyAvailability,
      goal,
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
      {/* Name */}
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

      {/* Gender & Category */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-3">
          <Label className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <User className="w-4 h-4 text-primary" />
            Gender
          </Label>
          <Select value={gender} onValueChange={(v) => setGender(v as Gender)}>
            <SelectTrigger className="h-14 bg-secondary/50 border-border/50">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="male">Male</SelectItem>
              <SelectItem value="female">Female</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-3">
          <Label className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <Trophy className="w-4 h-4 text-primary" />
            Category
          </Label>
          <Select value={category} onValueChange={(v) => setCategory(v as HyroxCategory)}>
            <SelectTrigger className="h-14 bg-secondary/50 border-border/50">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="open">Open</SelectItem>
              <SelectItem value="pro">Pro / Elite</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </motion.div>

      {/* Fitness Level & Hyrox Experience */}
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

      {/* Training Days & Goal */}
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
              <SelectItem value="7">7 days</SelectItem>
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

      {/* Weeks Until Race */}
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

      {/* Hyrox PB (Optional) */}
      <motion.div variants={itemVariants} className="space-y-3">
        <Label htmlFor="hyroxPB" className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
          <Timer className="w-4 h-4 text-primary" />
          Hyrox PB (Optional)
        </Label>
        <Input
          id="hyroxPB"
          value={hyroxPB}
          onChange={(e) => setHyroxPB(e.target.value)}
          placeholder="e.g. 75:30 (mm:ss)"
          className="h-14 bg-secondary/50 border-border/50 text-lg placeholder:text-muted-foreground/50"
        />
        <p className="text-xs text-muted-foreground">Your best Hyrox race time helps personalize workout intensity</p>
      </motion.div>

      {/* Running PBs (Collapsible) */}
      <motion.div variants={itemVariants}>
        <Collapsible open={showRunningPBs} onOpenChange={setShowRunningPBs}>
          <CollapsibleTrigger className="flex items-center justify-between w-full p-4 bg-secondary/30 rounded-lg border border-border/50 hover:bg-secondary/50 transition-colors">
            <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
              Running PBs (Optional)
            </span>
            <ChevronDown className={`w-5 h-5 text-primary transition-transform ${showRunningPBs ? 'rotate-180' : ''}`} />
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-4 space-y-4">
            <p className="text-xs text-muted-foreground mb-4">
              Add your running PBs to get personalized pace targets. If not provided, workouts will show intensity levels instead.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="1km" className="text-sm text-muted-foreground">1km PB</Label>
                <Input
                  id="1km"
                  value={oneKmPB}
                  onChange={(e) => setOneKmPB(e.target.value)}
                  placeholder="e.g. 3:45"
                  className="h-12 bg-secondary/50 border-border/50"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="5km" className="text-sm text-muted-foreground">5km PB</Label>
                <Input
                  id="5km"
                  value={fiveKmPB}
                  onChange={(e) => setFiveKmPB(e.target.value)}
                  placeholder="e.g. 22:00"
                  className="h-12 bg-secondary/50 border-border/50"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="10km" className="text-sm text-muted-foreground">10km PB</Label>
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
              Hyrox Station Times (Optional)
            </span>
            <ChevronDown className={`w-5 h-5 text-primary transition-transform ${showStationTimes ? 'rotate-180' : ''}`} />
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-4 space-y-4">
            <p className="text-xs text-muted-foreground mb-4">
              Add your best station times to get targeted workout intensities for each exercise.
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">Ski Erg</Label>
                <Input
                  value={skiErg}
                  onChange={(e) => setSkiErg(e.target.value)}
                  placeholder="e.g. 4:30"
                  className="h-12 bg-secondary/50 border-border/50"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">Sled Push</Label>
                <Input
                  value={sledPush}
                  onChange={(e) => setSledPush(e.target.value)}
                  placeholder="e.g. 2:00"
                  className="h-12 bg-secondary/50 border-border/50"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">Sled Pull</Label>
                <Input
                  value={sledPull}
                  onChange={(e) => setSledPull(e.target.value)}
                  placeholder="e.g. 2:15"
                  className="h-12 bg-secondary/50 border-border/50"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">Burpee Broad Jump</Label>
                <Input
                  value={burpeeBroadJump}
                  onChange={(e) => setBurpeeBroadJump(e.target.value)}
                  placeholder="e.g. 5:00"
                  className="h-12 bg-secondary/50 border-border/50"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">Rowing</Label>
                <Input
                  value={rowing}
                  onChange={(e) => setRowing(e.target.value)}
                  placeholder="e.g. 4:00"
                  className="h-12 bg-secondary/50 border-border/50"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">Farmers Carry</Label>
                <Input
                  value={farmersCarry}
                  onChange={(e) => setFarmersCarry(e.target.value)}
                  placeholder="e.g. 2:30"
                  className="h-12 bg-secondary/50 border-border/50"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">Lunges</Label>
                <Input
                  value={lunges}
                  onChange={(e) => setLunges(e.target.value)}
                  placeholder="e.g. 6:00"
                  className="h-12 bg-secondary/50 border-border/50"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">Wall Balls</Label>
                <Input
                  value={wallBalls}
                  onChange={(e) => setWallBalls(e.target.value)}
                  placeholder="e.g. 5:30"
                  className="h-12 bg-secondary/50 border-border/50"
                />
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>
      </motion.div>

      <motion.div variants={itemVariants} className="pt-4">
        <Button type="submit" variant="hero" size="lg" className="w-full">
          Generate My Training Plan
        </Button>
      </motion.div>
    </motion.form>
  );
}
