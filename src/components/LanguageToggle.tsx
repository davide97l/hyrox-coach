import { useLanguage, Language } from '@/contexts/LanguageContext';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Globe } from 'lucide-react';

interface LanguageToggleProps {
  /** Renders a compact EN / 中 pill instead of the full Select */
  compact?: boolean;
}

export function LanguageToggle({ compact = false }: LanguageToggleProps) {
  const { language, setLanguage, t } = useLanguage();

  if (compact) {
    return (
      <div className="flex items-center rounded-full border border-border/50 bg-background/60 backdrop-blur-sm overflow-hidden">
        {(['en', 'zh'] as Language[]).map((lang, i) => (
          <button
            key={lang}
            onClick={() => setLanguage(lang)}
            className={[
              'px-3 py-1 text-sm font-medium transition-colors',
              i === 0 ? '' : 'border-l border-border/50',
              language === lang
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground',
            ].join(' ')}
          >
            {lang === 'en' ? 'EN' : '中'}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Globe className="w-4 h-4 text-muted-foreground" />
      <Select value={language} onValueChange={(v) => setLanguage(v as Language)}>
        <SelectTrigger className="w-[100px] h-9 bg-secondary/50 border-border/50">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="en">{t('language.en')}</SelectItem>
          <SelectItem value="zh">{t('language.zh')}</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
