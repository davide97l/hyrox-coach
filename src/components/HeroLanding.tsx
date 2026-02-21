import { HeroSection } from '@/components/HeroSection';
import { LanguageToggle } from '@/components/LanguageToggle';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/LanguageContext';

export function HeroLanding({ onStart }: { onStart: () => void }) {
  const { t } = useLanguage();

  return (
    <div className="fixed inset-0 bg-background overflow-hidden overscroll-none touch-none">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-primary/5 blur-[120px] rounded-full" />
      </div>

      {/* Language toggle — top-right corner, below iOS status bar */}
      <div className="absolute right-4 z-20" style={{ top: 'calc(env(safe-area-inset-top, 0px) + 12px)' }}>
        <LanguageToggle compact />
      </div>

      <main className="relative z-10 flex flex-col h-full px-4 py-6 text-center items-center justify-center">
        <div className="w-full max-w-sm flex flex-col items-center gap-6">
          <div className="flex flex-col items-center gap-3">
              <img
                src="/hyxpert_logo.jpeg"
                alt={t('app.name')}
                className="h-32 w-32 rounded-[32px] shadow-card object-cover"
                decoding="async"
              />
              <div className="text-xl font-heading tracking-[0.3em] text-foreground uppercase">
                {t('app.name')}
              </div>
            </div>

          <div className="w-full max-h-[calc(100dvh-12rem)] overflow-auto">
            <HeroSection />
          </div>

          <div className="pt-2 pb-2 w-full">
            <Button
              variant="hero"
              size="lg"
              className="w-full h-14 font-heading"
              onClick={onStart}
            >
              {t('onboarding.startTraining')}
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
