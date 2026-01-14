import { Loader2 } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

export function LoadingPage() {
  const { t } = useLanguage();

  return (
    <div className="fixed inset-0 bg-background overflow-hidden overscroll-none touch-none">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-primary/5 blur-[120px] rounded-full" />
      </div>

      <main className="relative z-10 flex flex-col h-full px-4 py-6 text-center items-center justify-center">
        <div className="w-full max-w-sm flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <div className="text-sm text-muted-foreground">{t('common.loading')}</div>
        </div>
      </main>
    </div>
  );
}
