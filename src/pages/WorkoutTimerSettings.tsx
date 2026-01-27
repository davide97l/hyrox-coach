import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Timer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { useLanguage } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';
import {
  DEFAULT_WORKOUT_TIMER_SETTINGS,
  loadWorkoutTimerSettings,
  saveWorkoutTimerSettings,
} from '@/lib/workoutTimerSettings';

const WorkoutTimerSettings = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [enabled, setEnabled] = useState(DEFAULT_WORKOUT_TIMER_SETTINGS.enabled);
  const [durationSec, setDurationSec] = useState(DEFAULT_WORKOUT_TIMER_SETTINGS.durationSec);

  useEffect(() => {
    const settings = loadWorkoutTimerSettings();
    setEnabled(settings.enabled);
    setDurationSec(settings.durationSec);
  }, []);

  useEffect(() => {
    saveWorkoutTimerSettings({ enabled, durationSec });
  }, [enabled, durationSec]);

  const durationLabel = useMemo(() => t('timerSettings.seconds', { n: durationSec }), [durationSec, t]);

  return (
    <div className="min-h-[100dvh] px-4 pb-24 pt-6 space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)} aria-label={t('common.back')}>
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <div className="min-w-0">
          <h1 className="font-heading text-2xl text-foreground">{t('timerSettings.title')}</h1>
          <p className="text-sm text-muted-foreground">{t('timerSettings.subtitle')}</p>
        </div>
      </div>

      <div className="gradient-card rounded-2xl border border-border/50 p-5 shadow-card space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="font-heading text-base text-foreground">{t('timerSettings.enable')}</p>
            <p className="text-xs text-muted-foreground">
              {enabled ? t('timerSettings.enabledHint') : t('timerSettings.disabledHint')}
            </p>
          </div>
          <Switch checked={enabled} onCheckedChange={setEnabled} />
        </div>

        <div className={cn('rounded-xl border border-border/50 bg-secondary/40 p-4 space-y-3', !enabled && 'opacity-60')}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Timer className="h-4 w-4 text-primary" />
              <p className="text-sm font-medium text-foreground">{t('timerSettings.duration')}</p>
            </div>
            <span className="text-sm font-semibold text-primary">{durationLabel}</span>
          </div>
          <Slider
            value={[durationSec]}
            min={1}
            max={10}
            step={1}
            disabled={!enabled}
            onValueChange={(value) => setDurationSec(value[0] ?? DEFAULT_WORKOUT_TIMER_SETTINGS.durationSec)}
          />
          <p className="text-xs text-muted-foreground">{t('timerSettings.durationHint')}</p>
        </div>
      </div>
    </div>
  );
};

export default WorkoutTimerSettings;
