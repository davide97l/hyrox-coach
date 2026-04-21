import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LanguageToggle } from '@/components/LanguageToggle';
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
  getPhoneCountryByIso2,
  normalizeNationalNumber,
  PHONE_COUNTRIES,
  SMS_LOGIN_COUNTRY_ISO2,
  validateNationalNumber,
} from '@/lib/phone/countries';
import { HIDE_EMAIL_LOGIN } from '@/config/appConfig';
import { OfflineAlertDialog } from '@/components/ui/offline-alert-dialog';
import { isOnline } from '@/lib/network';

type AuthStep = 'phone' | 'email' | 'otp';
type LoginMode = 'phone' | 'email';
type AuthErrorStage = 'send' | 'verify' | 'exchange' | 'unknown';

type AuthViewProps = {
  onBack?: () => void;
};

const stripErrorCode = (message: string): string => {
  return message.replace(/\[\d+\]\s*/g, '').replace(/^error:\s*/i, '').trim();
};

/** Format seconds as MM:SS */
const formatCountdown = (s: number): string => {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
};

const LOGIN_PHONE_COUNTRIES = PHONE_COUNTRIES
  .filter((country) => SMS_LOGIN_COUNTRY_ISO2.includes(country.iso2))
  .sort((left, right) => left.nameEn.localeCompare(right.nameEn));

const resolveAuthErrorMessage = (
  error: unknown,
  t: (key: string, params?: Record<string, string | number>) => string,
  context: { mode: LoginMode; stage: AuthErrorStage },
): string => {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  const cleaned = stripErrorCode(raw);
  const lower = cleaned.toLowerCase();

  if (!cleaned) return t('auth.error.generic');

  if (lower.includes('phone number is required') || lower.includes('phone is required')) {
    return t('auth.error.phoneRequired');
  }

  if (lower.includes('country code is required')) {
    return t('auth.error.countryRequired');
  }

  if (lower.includes('email is required')) {
    return t('auth.error.emailRequired');
  }

  if (lower.includes('email not correct') || lower.includes('invalid email') || lower.includes('valid email')) {
    return t('auth.error.emailInvalid');
  }

  if (lower.includes('otp is required') || lower.includes('code is required')) {
    return t('auth.error.otpRequired');
  }

  if (lower.includes('expired')) {
    return t('auth.error.otpExpired');
  }

  if (lower.includes('otp') && (lower.includes('incorrect') || lower.includes('invalid') || lower.includes('not correct'))) {
    return t('auth.error.otpInvalid');
  }

  if (lower.includes('too many') || lower.includes('rate limit') || lower.includes('too frequent')) {
    return t('auth.error.rateLimit');
  }

  if (lower.includes('message')) {
    return context.mode === 'phone' ? t('auth.error.sendPhoneFailed') : t('auth.error.sendEmailFailed');
  }

  if (lower.includes('failed to fetch') || lower.includes('network') || lower.includes('timeout')) {
    return t('auth.error.network');
  }

  if (lower.includes('token exchange failed')) {
    return t('auth.error.exchangeFailed');
  }

  if (context.stage === 'send') {
    return context.mode === 'phone' ? t('auth.error.sendPhoneFailed') : t('auth.error.sendEmailFailed');
  }

  if (context.stage === 'verify') {
    return t('auth.error.verifyFailed');
  }

  return t('auth.error.generic');
};

export function AuthView({ onBack }: AuthViewProps) {
  const { toast } = useToast();
  const { sendPhoneOTP, sendEmailOTP, verifyPhoneOTP, verifyEmailOTP, isLoading } = useAuth();
  const { language, t } = useLanguage();

  const [loginMode, setLoginMode] = useState<LoginMode>('phone');
  const [step, setStep] = useState<AuthStep>('phone');
  const [countryIso2, setCountryIso2] = useState<string>('CN');
  const [phone, setPhone] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [otp, setOtp] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [offlineDialogOpen, setOfflineDialogOpen] = useState(false);
  const [otpCountdown, setOtpCountdown] = useState(0);
  const [phoneCountryCode, setPhoneCountryCode] = useState<string>('');
  const [phoneSendError, setPhoneSendError] = useState<string | null>(null);
  const [emailSendError, setEmailSendError] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);
  const otpInputRef = useRef<HTMLInputElement>(null);

  // If email login is disabled via config, force phone mode.
  useEffect(() => {
    if (HIDE_EMAIL_LOGIN) {
      setLoginMode('phone');
      setStep('phone');
    }
  }, []);

  // OTP countdown timer
  useEffect(() => {
    if (otpCountdown <= 0) return;
    const timer = setTimeout(() => setOtpCountdown(otpCountdown - 1), 1000);
    return () => clearTimeout(timer);
  }, [otpCountdown]);

  // Auto-focus OTP input when entering OTP step
  useEffect(() => {
    if (step === 'otp') {
      setTimeout(() => otpInputRef.current?.focus(), 100);
    }
  }, [step]);

  // Auto-submit when all 6 OTP digits are entered
  useEffect(() => {
    if (step === 'otp' && otp.length === 6 && !submitting) {
      onVerifyOTP();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otp, step]);

  const selectedCountry = useMemo(() => {
    return getPhoneCountryByIso2(countryIso2) ?? LOGIN_PHONE_COUNTRIES[0];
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

  const canSubmitPhone = useMemo(() => {
    return !validationError && !submitting && !isLoading;
  }, [validationError, submitting, isLoading]);

  const canSubmitOtp = useMemo(() => {
    return otp.trim().length === 6 && !submitting;
  }, [otp, submitting]);

  const onSendPhoneOTP = async () => {
    if (!isOnline()) {
      setOfflineDialogOpen(true);
      return;
    }

    try {
      setSubmitting(true);
      setPhoneSendError(null);
      const result = await sendPhoneOTP({
        phone: nationalDigits,
        phoneCountryCode: selectedCountry.dialCode,
      });

      if (result.success) {
        toast({ title: t('auth.otpSent'), description: t('auth.otpSentDesc') });
        setPhoneCountryCode(selectedCountry.dialCode);
        setStep('otp');
        setOtpCountdown(60); // 60 second countdown
        setOtpError(null);
      } else {
        const msg = resolveAuthErrorMessage(result.message || t('auth.sendOtpError'), t, {
          mode: 'phone',
          stage: 'send',
        });
        setPhoneSendError(msg);
        toast({
          title: t('auth.toastErrorTitle'),
          description: msg,
          variant: 'destructive',
        });
        return;
      }
    } catch (e: unknown) {
      const msg = resolveAuthErrorMessage(e, t, { mode: 'phone', stage: 'send' });
      setPhoneSendError(msg);
      toast({
        title: t('auth.toastErrorTitle'),
        description: msg,
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const onSendEmailOTP = async () => {
    if (!isOnline()) {
      setOfflineDialogOpen(true);
      return;
    }

    try {
      setSubmitting(true);
      setEmailSendError(null);
      const result = await sendEmailOTP({
        email: email.trim(),
      });

      if (result.success) {
        toast({ title: t('auth.otpSent'), description: t('auth.otpSentDescEmail') });
        setStep('otp');
        setOtpCountdown(60); // 60 second countdown
        setOtpError(null);
      } else {
        const msg = resolveAuthErrorMessage(result.message || t('auth.sendOtpError'), t, {
          mode: 'email',
          stage: 'send',
        });
        setEmailSendError(msg);
        toast({
          title: t('auth.toastErrorTitle'),
          description: msg,
          variant: 'destructive',
        });
        return;
      }
    } catch (e: unknown) {
      const msg = resolveAuthErrorMessage(e, t, { mode: 'email', stage: 'send' });
      setEmailSendError(msg);
      toast({
        title: t('auth.toastErrorTitle'),
        description: msg,
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const onVerifyOTP = async () => {
    if (!isOnline()) {
      setOfflineDialogOpen(true);
      return;
    }

    try {
      setSubmitting(true);
      setOtpError(null);
      if (loginMode === 'phone') {
        await verifyPhoneOTP({
          phone: nationalDigits,
          otp: otp.trim(),
          phoneCountryCode: phoneCountryCode,
        });
      } else {
        await verifyEmailOTP({
          email: email.trim(),
          otp: otp.trim(),
        });
      }
      toast({ title: t('auth.toastSuccessTitle'), description: t('auth.toastSuccessDesc') });
    } catch (e: unknown) {
      const msg = resolveAuthErrorMessage(e, t, { mode: loginMode, stage: 'verify' });
      setOtpError(msg);
      toast({
        title: t('auth.toastErrorTitle'),
        description: msg,
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const onBackToInput = () => {
    setStep(loginMode === 'phone' ? 'phone' : 'email');
    setOtp('');
    setOtpCountdown(0);
    setOtpError(null);
  };

  const onResendOTP = async () => {
    if (loginMode === 'phone') {
      await onSendPhoneOTP();
    } else {
      await onSendEmailOTP();
    }
  };

  return (
    <div className="fixed inset-0 bg-background overflow-hidden overscroll-none touch-none">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-primary/5 blur-[120px] rounded-full" />
      </div>

      {onBack ? (
        <div className="absolute left-4 z-20" style={{ top: 'calc(env(safe-area-inset-top, 0px) + 12px)' }}>
          <Button type="button" variant="outline" className="h-9 px-3" onClick={onBack}>
            {t('common.back')}
          </Button>
        </div>
      ) : null}

      <div className="absolute right-4 z-20" style={{ top: 'calc(env(safe-area-inset-top, 0px) + 12px)' }}>
        <LanguageToggle compact />
      </div>

      <main className="relative z-10 container mx-auto px-4 py-6 max-w-md h-full flex items-center justify-center">
        <div className="gradient-card rounded-2xl border border-border/50 p-6 shadow-card w-full space-y-6 max-h-[calc(100dvh-6rem)] overflow-auto">
          {step === 'phone' || step === 'email' ? (
            <>
              <div className="text-center space-y-2">
                <h1 className="font-heading text-3xl tracking-tight uppercase">
                  <span className="text-foreground">{t('auth.title')}</span>
                </h1>
                <p className="text-sm text-muted-foreground">{t('auth.subtitle')}</p>
              </div>

              {/* Login Mode Toggle — hidden when email login is disabled */}
              {!HIDE_EMAIL_LOGIN && (
              <div className="flex gap-2 p-1 bg-secondary/40 rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setLoginMode('phone');
                    setStep('phone');
                  }}
                  className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors ${
                    loginMode === 'phone'
                      ? 'bg-background shadow-sm text-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {t('auth.phone')}
                </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLoginMode('email');
                      setStep('email');
                    }}
                    className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors ${
                      loginMode === 'email'
                        ? 'bg-background shadow-sm text-foreground'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {t('auth.email')}
                  </button>
              </div>
              )}

              {loginMode === 'phone' ? (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      {/* Country selector for SMS-enabled countries */}
                      <Select value={countryIso2} onValueChange={setCountryIso2}>
                        <SelectTrigger className="w-auto shrink-0 px-3 gap-1">
                          <span className="text-sm font-semibold">{selectedCountry?.dialCode}</span>
                        </SelectTrigger>
                        <SelectContent>
                          {LOGIN_PHONE_COUNTRIES.map((c) => (
                            <SelectItem key={c.iso2} value={c.iso2}>
                              {countryLabel(c.iso2, language)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Input
                        id="phone"
                        aria-label={t('auth.phone')}
                        inputMode="tel"
                        autoComplete="tel"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          setPhoneSendError(null);
                        }}
                        onKeyDown={(e) => { if (e.key === 'Enter' && canSubmitPhone) onSendPhoneOTP(); }}
                      />
                    </div>
                    {validationErrorText ? <div className="text-sm text-destructive">{validationErrorText}</div> : null}
                    {phoneSendError ? <div className="text-sm text-destructive">{phoneSendError}</div> : null}
                  </div>

                  <Button
                    type="button"
                    variant="hero"
                    className="w-full h-12 font-heading"
                    onClick={onSendPhoneOTP}
                    disabled={!canSubmitPhone}
                  >
                    {submitting ? t('auth.sending') : t('auth.continue')}
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                    <div className="space-y-2">
                      <Input
                        id="email"
                        aria-label={t('auth.email')}
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          setEmailSendError(null);
                        }}
                        onKeyDown={(e) => { if (e.key === 'Enter' && email.includes('@') && !submitting) onSendEmailOTP(); }}
                        placeholder={t('auth.emailPlaceholder')}
                      />
                    </div>
                    {emailSendError ? <div className="text-sm text-destructive">{emailSendError}</div> : null}

                  <Button
                    type="button"
                    variant="hero"
                    className="w-full h-12 font-heading"
                    onClick={onSendEmailOTP}
                    disabled={!email.includes('@') || submitting}
                  >
                    {submitting ? t('auth.sending') : t('auth.continue')}
                  </Button>
                </div>
              )}
            </>
          ) : step === 'otp' ? (
            <>
              <div className="text-center space-y-2">
                <h1 className="font-heading text-3xl tracking-tight uppercase">
                  <span className="text-foreground">{t('auth.otpTitle')}</span>
                </h1>
                <p className="text-sm text-muted-foreground">
                  {loginMode === 'phone'
                    ? t('auth.otpSubtitle', { phone: `${selectedCountry?.dialCode}${nationalDigits}` })
                    : t('auth.otpSubtitleEmail', { email })
                  }
                </p>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Input
                    id="otp"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '');
                      setOtp(val);
                      setOtpError(null);
                    }}
                    placeholder={t('auth.otpPlaceholder')}
                    className="text-center text-2xl tracking-widest font-mono"
                    ref={otpInputRef}
                  />
                  {otpError ? <div className="text-sm text-destructive text-center">{otpError}</div> : null}
                  {otpCountdown > 0 && (
                    <p className="text-xs text-muted-foreground text-center">
                      {t('auth.resendIn', { time: formatCountdown(otpCountdown) })}
                    </p>
                  )}
                </div>

                <Button
                  type="button"
                  variant="hero"
                  className="w-full h-12 font-heading"
                  onClick={onVerifyOTP}
                  disabled={!canSubmitOtp}
                >
                  {submitting ? t('auth.verifying') : t('auth.verifyOtp')}
                </Button>

                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1 h-10"
                    onClick={onBackToInput}
                    disabled={submitting}
                  >
                    {t('auth.back')}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1 h-10"
                    onClick={onResendOTP}
                    disabled={submitting || otpCountdown > 0}
                  >
                    {otpCountdown > 0
                      ? t('auth.resendIn', { time: formatCountdown(otpCountdown) })
                      : t('auth.resend')}
                  </Button>
                </div>
              </div>
            </>
          ) : null}
        </div>
      </main>

      <OfflineAlertDialog open={offlineDialogOpen} onOpenChange={setOfflineDialogOpen} type="auth" />
    </div>
  );
}

const countryLabel = (iso2: string, language?: 'en' | 'zh'): string => {
  const c = getPhoneCountryByIso2(iso2);
  if (!c) return iso2;
  const name = language === 'zh' ? c.nameZh : c.nameEn;
  return `${name} (${c.dialCode})`;
};
