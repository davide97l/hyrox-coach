import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Dumbbell, ArrowLeft, Plus, Minus, Zap, Flame, TrendingUp, Activity } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/LanguageContext';
import { GeneratedWorkoutType, WorkoutIntensity, GeneratedWorkoutParams } from '@/types/generatedWorkout';

interface GenerateWorkoutModalProps {
  open: boolean;
  onClose: () => void;
  onGenerate: (params: GeneratedWorkoutParams) => void;
}

const workoutTypes: { value: GeneratedWorkoutType; labelKey: string; icon: React.ReactNode }[] = [
  { value: 'easy-run', labelKey: 'generate.type.easyRun', icon: <Activity className="w-5 h-5" /> },
  { value: 'long-run', labelKey: 'generate.type.longRun', icon: <Activity className="w-5 h-5" /> },
  { value: 'tempo', labelKey: 'generate.type.tempo', icon: <TrendingUp className="w-5 h-5" /> },
  { value: 'intervals', labelKey: 'generate.type.intervals', icon: <Zap className="w-5 h-5" /> },
  { value: 'hyrox-functional', labelKey: 'generate.type.hyroxFunctional', icon: <Flame className="w-5 h-5" /> },
  { value: 'hyrox-circuit', labelKey: 'generate.type.hyroxCircuit', icon: <Flame className="w-5 h-5" /> },
  { value: 'upper-strength', labelKey: 'generate.type.upperStrength', icon: <Dumbbell className="w-5 h-5" /> },
  { value: 'lower-strength', labelKey: 'generate.type.lowerStrength', icon: <Dumbbell className="w-5 h-5" /> },
];

const intensities: { value: WorkoutIntensity; labelKey: string; color: string }[] = [
  { value: 'low', labelKey: 'generate.intensity.low', color: 'bg-green-500/20 text-green-400 border-green-500/30' },
  { value: 'moderate', labelKey: 'generate.intensity.moderate', color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' },
  { value: 'high', labelKey: 'generate.intensity.high', color: 'bg-orange-500/20 text-orange-400 border-orange-500/30' },
  { value: 'max', labelKey: 'generate.intensity.max', color: 'bg-red-500/20 text-red-400 border-red-500/30' },
];

type Step = 'select' | 'configure';

export function GenerateWorkoutModal({ open, onClose, onGenerate }: GenerateWorkoutModalProps) {
  const { t } = useLanguage();
  const [step, setStep] = useState<Step>('select');
  const [selectedType, setSelectedType] = useState<GeneratedWorkoutType | null>(null);
  const [duration, setDuration] = useState(60);
  const [intensity, setIntensity] = useState<WorkoutIntensity>('moderate');

  const handleClose = () => {
    setStep('select');
    setSelectedType(null);
    setDuration(60);
    setIntensity('moderate');
    onClose();
  };

  const handleSelectWorkout = () => {
    setStep('configure');
  };

  const handleGenerate = () => {
    if (!selectedType) return;
    onGenerate({ type: selectedType, duration, intensity });
    handleClose();
  };

  const adjustDuration = (delta: number) => {
    setDuration(prev => Math.min(300, Math.max(30, prev + delta)));
  };

  if (!open) return null;

  const isConfigure = step === 'configure';

  const backdropClass = isConfigure
    ? 'fixed inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center'
    : 'fixed inset-0 z-50 bg-black/60 flex items-center justify-center';

  const modalClass = isConfigure
    ? 'w-full h-screen sm:h-auto sm:max-h-[90vh] sm:max-w-lg bg-background rounded-t-2xl sm:rounded-2xl p-6 overflow-y-auto'
    : 'w-full max-w-md sm:max-w-lg bg-background rounded-2xl p-6 overflow-y-auto';

  const modalInitial = isConfigure ? { y: '100%', opacity: 0 } : { opacity: 0, scale: 0.97 };
  const modalAnimate = isConfigure ? { y: 0, opacity: 1 } : { opacity: 1, scale: 1 };
  const modalExit = isConfigure ? { y: '100%', opacity: 0 } : { opacity: 0, scale: 0.97 };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className={backdropClass}
        onClick={handleClose}
      >
        <motion.div
          initial={modalInitial}
          animate={modalAnimate}
          exit={modalExit}
          transition={isConfigure ? { type: 'spring', damping: 25, stiffness: 300 } : { type: 'tween', duration: 0.18 }}
          className={modalClass}
          onClick={(e) => e.stopPropagation()}
        >
          {step === 'select' ? (
            <>
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-heading text-xl text-foreground">{t('generate.title')}</h2>
                <Button variant="ghost" size="icon" onClick={handleClose}>
                  <X className="w-5 h-5" />
                </Button>
              </div>

              <p className="text-muted-foreground text-sm mb-6">{t('generate.selectType')}</p>

              <div className="space-y-3">
                <Button
                  variant="outline"
                  className="w-full justify-start gap-3 h-14"
                  onClick={handleSelectWorkout}
                >
                  <Dumbbell className="w-5 h-5 text-primary" />
                  <span className="font-medium">{t('generate.workout')}</span>
                </Button>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-3 mb-6">
                <Button variant="ghost" size="icon" onClick={() => setStep('select')}>
                  <ArrowLeft className="w-5 h-5" />
                </Button>
                <h2 className="font-heading text-xl text-foreground">{t('generate.configureWorkout')}</h2>
              </div>

              {/* Workout Type */}
              <div className="mb-6">
                <label className="text-sm font-medium text-foreground mb-3 block">{t('generate.workoutType')}</label>
                <div className="grid grid-cols-2 gap-2">
                  {workoutTypes.map((wt) => (
                    <button
                      key={wt.value}
                      onClick={() => setSelectedType(wt.value)}
                      className={`flex items-center gap-2 p-3 rounded-lg border transition-all text-left ${
                        selectedType === wt.value
                          ? 'bg-primary/20 border-primary text-primary'
                          : 'bg-secondary/50 border-border hover:border-primary/50'
                      }`}
                    >
                      {wt.icon}
                      <span className="text-sm font-medium">{t(wt.labelKey)}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Duration */}
              <div className="mb-6">
                <label className="text-sm font-medium text-foreground mb-3 block">{t('generate.duration')}</label>
                <div className="flex items-center justify-center gap-4">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => adjustDuration(-15)}
                    disabled={duration <= 30}
                  >
                    <Minus className="w-4 h-4" />
                  </Button>
                  <div className="text-center min-w-[100px]">
                    <span className="text-3xl font-bold text-primary">{duration}</span>
                    <span className="text-muted-foreground ml-1">{t('generate.minutes')}</span>
                  </div>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => adjustDuration(15)}
                    disabled={duration >= 300}
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Intensity */}
              <div className="mb-6">
                <label className="text-sm font-medium text-foreground mb-3 block">{t('generate.intensityLabel')}</label>
                <div className="grid grid-cols-4 gap-2">
                  {intensities.map((int) => (
                    <button
                      key={int.value}
                      onClick={() => setIntensity(int.value)}
                      className={`p-2 rounded-lg border text-center text-sm font-medium transition-all ${
                        intensity === int.value
                          ? int.color + ' border-current'
                          : 'bg-secondary/50 border-border text-muted-foreground hover:border-primary/50'
                      }`}
                    >
                      {t(int.labelKey)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Generate Button */}
              <Button
                className="w-full"
                size="lg"
                onClick={handleGenerate}
                disabled={!selectedType}
              >
                {t('generate.generateButton')}
              </Button>
            </>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
