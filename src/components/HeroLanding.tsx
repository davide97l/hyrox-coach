import { HeroSection } from '@/components/HeroSection';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/LanguageContext';

export function HeroLanding({ onStart }: { onStart: () => void }) {
  const { t } = useLanguage();

  return (
    <div className="min-h-[100dvh] bg-background">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-primary/5 blur-[120px] rounded-full" />
      </div>

      <main className="relative z-10 min-h-[100dvh] flex flex-col px-4 py-6 text-center">
        <div className="mx-auto w-full max-w-sm flex-1 flex flex-col">
          <div className="flex-1 flex flex-col justify-center gap-6">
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

            <div className="w-full">
              <HeroSection />
            </div>
          </div>

          <div className="pt-6 pb-2">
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
