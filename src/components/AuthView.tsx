import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  getDefaultPhoneCountryIso2,
  getPhoneCountryByIso2,
  normalizeNationalNumber,
  PHONE_COUNTRIES,
  validateNationalNumber,
} from '@/lib/phone/countries';
import { OfflineAlertDialog } from '@/components/ui/offline-alert-dialog';
import { isOnline } from '@/lib/network';

export function AuthView() {
  const { toast } = useToast();
  const { loginWithPhone, isLoading } = useAuth();
  const { language, t } = useLanguage();

  const [countryIso2, setCountryIso2] = useState<string>('CN');
  const [phone, setPhone] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [offlineDialogOpen, setOfflineDialogOpen] = useState(false);

  useEffect(() => {
    // Default country based on device/browser locale. This is a one-time best-effort.
    const iso2 = getDefaultPhoneCountryIso2(typeof navigator !== 'undefined' ? navigator.language : null);
    setCountryIso2(iso2);
  }, []);

  const selectedCountry = useMemo(() => {
    return getPhoneCountryByIso2(countryIso2) ?? PHONE_COUNTRIES[0];
  }, [countryIso2]);

  const nationalDigits = useMemo(() => normalizeNationalNumber(phone), [phone]);

  const validationError = useMemo(() => {
    return validateNationalNumber(selectedCountry, nationalDigits);
  }, [selectedCountry, nationalDigits]);

  const validationErrorText = useMemo(() => {
    if (!validationError) return null;
    // don't show the "required" hint up-front — the empty phone field is obvious
    if (validationError.key === 'auth.phoneError.required') return null;
    return t(validationError.key, validationError.params);
  }, [t, validationError]);

  const canSubmit = useMemo(() => {
    return !validationError && !submitting && !isLoading;
  }, [validationError, submitting, isLoading]);

  const onLogin = async () => {
    if (!isOnline()) {
      setOfflineDialogOpen(true);
      return;
    }

    try {
      setSubmitting(true);
      await loginWithPhone({ phone: nationalDigits, phoneCountryCode: selectedCountry.dialCode });
      toast({ title: t('auth.toastSuccessTitle'), description: t('auth.toastSuccessDesc') });
    } catch (e: unknown) {
      toast({
        title: t('auth.toastErrorTitle'),
        description: t('auth.toastErrorDesc'),
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const countryLabel = (iso2: string): string => {
    const c = getPhoneCountryByIso2(iso2);
    if (!c) return iso2;
    const name = language === 'zh' ? c.nameZh : c.nameEn;
    return `${name} (${c.dialCode})`;
  };

  return (
    <div className="fixed inset-0 bg-background overflow-hidden overscroll-none touch-none">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-primary/5 blur-[120px] rounded-full" />
      </div>

      <main className="relative z-10 container mx-auto px-4 py-6 max-w-md h-full flex items-center justify-center">
        <div className="gradient-card rounded-2xl border border-border/50 p-6 shadow-card w-full space-y-6 max-h-[calc(100dvh-6rem)] overflow-auto">
          <div className="text-center space-y-2">
            <h1 className="font-heading text-3xl tracking-tight uppercase">
              <span className="text-foreground">{t('auth.title')}</span>
            </h1>
            <p className="text-sm text-muted-foreground">{t('auth.subtitle')}</p>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="country">{t('auth.country')}</Label>
              <Select value={countryIso2} onValueChange={setCountryIso2}>
                <SelectTrigger id="country">
                  <SelectValue placeholder={t('auth.countryPlaceholder')} />
                </SelectTrigger>
                <SelectContent>
                  {PHONE_COUNTRIES.map((c) => (
                    <SelectItem key={c.iso2} value={c.iso2}>
                      {countryLabel(c.iso2)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">{t('auth.phone')}</Label>
              <div className="flex gap-2">
                <div className="shrink-0 inline-flex items-center justify-center h-10 px-3 rounded-md border border-border/50 bg-secondary/40 text-sm font-semibold text-muted-foreground">
                  {selectedCountry?.dialCode}
                </div>
                <Input
                  id="phone"
                  inputMode="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={selectedCountry?.exampleNational ?? t('auth.phonePlaceholder')}
                />
              </div>
              {validationErrorText ? <div className="text-sm text-destructive">{validationErrorText}</div> : null}
            </div>

            <Button type="button" variant="hero" className="w-full h-12 font-heading" onClick={onLogin} disabled={!canSubmit}>
              {submitting ? t('auth.signingIn') : t('auth.continue')}
            </Button>
          </div>
        </div>
      </main>

      <OfflineAlertDialog open={offlineDialogOpen} onOpenChange={setOfflineDialogOpen} type="auth" />
    </div>
  );
}
