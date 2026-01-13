import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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

export function AuthView() {
  const { toast } = useToast();
  const { loginWithPhone, isLoading } = useAuth();
  const { language } = useLanguage();

  const [countryIso2, setCountryIso2] = useState<string>('CN');
  const [phone, setPhone] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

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

  const canSubmit = useMemo(() => {
    return !validationError && !submitting && !isLoading;
  }, [validationError, submitting, isLoading]);

  const onLogin = async () => {
    try {
      setSubmitting(true);
      await loginWithPhone({ phone: nationalDigits, phoneCountryCode: selectedCountry.dialCode });
      toast({ title: 'Signed in', description: 'Welcome!' });
    } catch (e: unknown) {
      toast({
        title: 'Sign-in failed',
        description: e instanceof Error ? e.message : 'Please try again.',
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
    <div className="min-h-[100dvh] bg-background">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-primary/5 blur-[120px] rounded-full" />
      </div>

      <main className="relative z-10 container mx-auto px-4 py-10 max-w-md">
        <Card>
          <CardHeader>
            <CardTitle>Sign in</CardTitle>
            <CardDescription>Login or sign up with your mobile phone.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="country">Country</Label>
              <Select value={countryIso2} onValueChange={setCountryIso2}>
                <SelectTrigger id="country">
                  <SelectValue placeholder="Select country" />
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
              <Label htmlFor="phone">Phone number</Label>
              <Input
                id="phone"
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={selectedCountry?.exampleNational ?? 'Phone number'}
              />
              <div className="text-sm text-muted-foreground">
                {selectedCountry ? `We will sign in as ${selectedCountry.dialCode}${nationalDigits ? nationalDigits : ''}` : null}
              </div>
              {validationError ? <div className="text-sm text-destructive">{validationError}</div> : null}
            </div>

            <Button type="button" className="w-full" onClick={onLogin} disabled={!canSubmit}>
              {submitting ? 'Signing in…' : 'Continue'}
            </Button>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
