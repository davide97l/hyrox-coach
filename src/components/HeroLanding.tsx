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

      <main className="relative z-10 min-h-[100dvh] px-4 py-10">
        <div className="mx-auto w-full max-w-sm min-h-[calc(100dvh-5rem)] flex flex-col">
          <div className="flex flex-col items-center pt-2">
            <img
              src="/hyxpert_logo.jpeg"
              alt={t('app.name')}
              className="h-28 w-28 rounded-3xl shadow-card object-cover"
              decoding="async"
            />
            <div className="mt-4 text-2xl font-heading tracking-wide text-foreground uppercase">
              {t('app.name')}
            </div>
          </div>

          <div className="flex-1 flex items-center">
            <div className="w-full">
              <HeroSection />
            </div>
          </div>

          <div className="pt-8">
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
