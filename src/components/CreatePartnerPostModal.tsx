import { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Loader2, MapPin, Calendar, ChevronRight, ArrowLeft, RefreshCw, Mail, MessageCircle, User, Trophy } from 'lucide-react';
import { HyresultEventSummary, PartnerSearchPost, UserProfile } from '@/types';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { fetchUpcomingHyresultEvents } from '@/lib/hyresult';
import { getHyresultFlagUrl } from '@/lib/hyresultFlags';
import { TimePicker } from '@/components/TimePicker';

interface CreatePartnerPostModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (post: Omit<PartnerSearchPost, 'id' | 'createdAt'>) => PartnerPostSubmitResult | Promise<PartnerPostSubmitResult>;
  userProfile?: UserProfile | null;
  userId?: string;
  initialPost?: PartnerSearchPost | null;
}

interface PartnerPostSubmitResult {
  ok: boolean;
  error?: string;
}

interface StaticDivision {
  key: string;
  labelKey: string;
}

const STANDARD_DIVISIONS: StaticDivision[] = [
  { key: 'doubles-men-open', labelKey: 'partner.division.doublesMenOpen' },
  { key: 'doubles-men-pro', labelKey: 'partner.division.doublesMenPro' },
  { key: 'doubles-women-open', labelKey: 'partner.division.doublesWomenOpen' },
  { key: 'doubles-women-pro', labelKey: 'partner.division.doublesWomenPro' },
  { key: 'doubles-mixed', labelKey: 'partner.division.doublesMixed' },
  { key: 'relay-men', labelKey: 'partner.division.relayMen' },
  { key: 'relay-women', labelKey: 'partner.division.relayWomen' },
  { key: 'relay-mixed', labelKey: 'partner.division.relayMixed' },
];

type Step = 'selectRace' | 'selectDivision';

function parseTimeInput(value: string): number | undefined {
  if (!value) return undefined;
  const parts = value.split(':');
  if (parts.length === 2) {
    const mins = parseInt(parts[0], 10);
    const secs = parseInt(parts[1], 10);
    if (!isNaN(mins) && !isNaN(secs)) return mins * 60 + secs;
  }
  return undefined;
}

function formatTimeValue(seconds?: number): string {
  if (!seconds) return '';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function CreatePartnerPostModal({ open, onClose, onSubmit, userProfile, userId, initialPost }: CreatePartnerPostModalProps) {
  const { t } = useLanguage();
  const wasOpenRef = useRef(false);
  const [step, setStep] = useState<Step>('selectRace');
  const [events, setEvents] = useState<HyresultEventSummary[]>([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [raceSearch, setRaceSearch] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<HyresultEventSummary | null>(null);
  const [selectedDivision, setSelectedDivision] = useState<StaticDivision | null>(null);
  const [openPb, setOpenPb] = useState('');
  const [proPb, setProPb] = useState('');
  const [showPb, setShowPb] = useState(true);
  const [ownerName, setOwnerName] = useState('');
  // Contact fields
  const [contactEmail, setContactEmail] = useState('');
  const [contactWechat, setContactWechat] = useState('');
  const [contactXiaohongshu, setContactXiaohongshu] = useState('');
  const [contactDouyin, setContactDouyin] = useState('');
  const [contactError, setContactError] = useState('');
  const [nameError, setNameError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Pre-fill edit data, or default create data from profile.
  useEffect(() => {
    const openedNow = open && !wasOpenRef.current;
    wasOpenRef.current = open;
    if (!openedNow) return;

    setContactError('');
    setNameError('');
    setSubmitError('');
    setSubmitting(false);

    if (initialPost) {
      setStep('selectDivision');
      setRaceSearch('');
      setSelectedEvent({
        slug: initialPost.eventSlug,
        name: initialPost.eventName,
        url: '',
        dateLabel: initialPost.eventDateLabel,
        country: initialPost.eventCountry,
        region: initialPost.eventRegion,
        location: initialPost.eventLocation,
        flagCode: initialPost.eventFlagCode,
      });
      setSelectedDivision({
        key: initialPost.divisionKey,
        labelKey: STANDARD_DIVISIONS.find((division) => division.key === initialPost.divisionKey)?.labelKey ?? initialPost.divisionLabel,
      });
      setOpenPb(initialPost.ownerPbOpenFormatted ?? formatTimeValue(initialPost.ownerPbOpenSeconds));
      setProPb(initialPost.ownerPbProFormatted ?? formatTimeValue(initialPost.ownerPbProSeconds));
      setShowPb(initialPost.showPb ?? true);
      setOwnerName(initialPost.ownerName ?? '');
      setContactEmail(initialPost.contactEmail ?? '');
      setContactWechat(initialPost.contactWechat ?? '');
      setContactXiaohongshu(initialPost.contactXiaohongshu ?? '');
      setContactDouyin(initialPost.contactDouyin ?? '');
      return;
    }

    const initialOpenPb = formatTimeValue(userProfile?.hyroxOpenPB);
    const initialProPb = formatTimeValue(userProfile?.hyroxProPB);
    const hasName = !!userProfile?.name;
    const hasPb = !!(initialOpenPb || initialProPb);

    setStep('selectRace');
    setRaceSearch('');
    setSelectedEvent(null);
    setSelectedDivision(null);
    setOwnerName(userProfile?.name ?? '');
    setOpenPb(initialOpenPb);
    setProPb(initialProPb);
    setShowPb(true);
    setContactEmail(userProfile?.contactEmail ?? '');
    setContactWechat(userProfile?.contactWechat ?? '');
    setContactXiaohongshu(userProfile?.contactXiaohongshu ?? '');
    setContactDouyin(userProfile?.contactDouyin ?? '');

    if (!hasName && !hasPb) {
      setShowPb(false);
    }
  }, [open, initialPost, userProfile]);

  useEffect(() => {
    if (!open) return;
    if (events.length > 0) return;
    loadEvents();
  }, [open, events.length]);

  const loadEvents = () => {
    setEventsLoading(true);
    fetchUpcomingHyresultEvents()
      .then(setEvents)
      .catch(() => setEvents([]))
      .finally(() => setEventsLoading(false));
  };

  const filteredEvents = useMemo(() => {
    if (!raceSearch.trim()) return events;
    const q = raceSearch.toLowerCase();
    return events.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        (e.location ?? '').toLowerCase().includes(q) ||
        (e.country ?? '').toLowerCase().includes(q)
    );
  }, [events, raceSearch]);

  const hasAnyContact = contactEmail.trim() || contactWechat.trim() || contactXiaohongshu.trim() || contactDouyin.trim();
  const isFilteringRaces = raceSearch.trim().length > 0;

  const handleClose = () => {
    if (submitting) return;
    setStep('selectRace');
    setRaceSearch('');
    setSelectedEvent(null);
    setSelectedDivision(null);
    setOpenPb('');
    setProPb('');
    setShowPb(true);
    setOwnerName('');
    setContactEmail('');
    setContactWechat('');
    setContactXiaohongshu('');
    setContactDouyin('');
    setContactError('');
    setNameError('');
    setSubmitError('');
    onClose();
  };

  const handleSelectEvent = (event: HyresultEventSummary) => {
    setSelectedEvent(event);
    setStep('selectDivision');
  };

  const handleChangeRace = () => {
    setStep('selectRace');
    setSelectedDivision(null);
  };

  const handleSubmit = async () => {
    if (!selectedEvent || !selectedDivision || submitting) return;

    setSubmitError('');

    let hasError = false;
    if (!ownerName.trim()) {
      setNameError(t('partner.nameRequired'));
      hasError = true;
    }

    if (!hasAnyContact) {
      setContactError(t('partner.contactRequired'));
      hasError = true;
    }

    if (hasError) {
      return;
    }

    const openPbSeconds = parseTimeInput(openPb);
    const proPbSeconds = parseTimeInput(proPb);

    setSubmitting(true);
    let result: PartnerPostSubmitResult = { ok: false };
    try {
      result = await onSubmit({
        eventSlug: selectedEvent.slug,
        eventName: selectedEvent.name,
        eventDateLabel: selectedEvent.dateLabel ?? '',
        eventLocation: selectedEvent.location ?? '',
        eventRegion: selectedEvent.region,
        eventCountry: selectedEvent.country,
        eventFlagCode: selectedEvent.flagCode,
        divisionKey: selectedDivision.key,
        divisionLabel: t(selectedDivision.labelKey),
        ownerName: ownerName.trim(),
        contactEmail: contactEmail.trim() || undefined,
        contactWechat: contactWechat.trim() || undefined,
        contactXiaohongshu: contactXiaohongshu.trim() || undefined,
        contactDouyin: contactDouyin.trim() || undefined,
        ownerPbOpenSeconds: showPb ? openPbSeconds : undefined,
        ownerPbOpenFormatted: showPb && openPbSeconds ? formatTimeValue(openPbSeconds) : undefined,
        ownerPbProSeconds: showPb ? proPbSeconds : undefined,
        ownerPbProFormatted: showPb && proPbSeconds ? formatTimeValue(proPbSeconds) : undefined,
        showPb,
        userId: userId,
      });
    } finally {
      setSubmitting(false);
    }

    if (result.ok) {
      handleClose();
      return;
    }

    setSubmitError(result.error ?? t('partner.submitFailed'));
  };

  if (!open) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[70] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center"
        onClick={handleClose}
      >
        <motion.div
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '100%', opacity: 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="gradient-card flex max-h-[calc(100dvh-1rem)] w-full flex-col overflow-hidden rounded-t-2xl border border-border/50 bg-background shadow-card sm:max-h-[90vh] sm:max-w-xl sm:rounded-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="safe-area-top flex shrink-0 items-center gap-3 border-b border-border/30 bg-background/80 px-5 pb-3 pt-3 backdrop-blur-xl">
            {step === 'selectDivision' ? (
              <Button variant="ghost" size="icon" onClick={handleChangeRace} className="h-8 w-8 rounded-full">
                <ArrowLeft className="w-4 h-4" />
              </Button>
            ) : (
              <Button variant="ghost" size="icon" onClick={handleClose} className="h-8 w-8 rounded-full">
                <ArrowLeft className="w-4 h-4" />
              </Button>
            )}
            <h2 className="font-heading flex-1 truncate text-xl text-foreground">
              {step === 'selectRace' ? t('partner.selectRace') : initialPost ? t('partner.editPost') : t('partner.createTitle')}
            </h2>
            {step === 'selectRace' && (
              <Button
                variant="ghost"
                size="icon"
                onClick={loadEvents}
                disabled={eventsLoading}
                className="h-8 w-8 rounded-full"
              >
                <RefreshCw className={cn('w-4 h-4', eventsLoading && 'animate-spin')} />
              </Button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">
            {/* Step 1: Select Race */}
            {step === 'selectRace' && (
              <div className={cn('space-y-4', isFilteringRaces && 'space-y-2')}>
                <div className={cn(
                  'rounded-2xl border border-border/40 bg-background/55 p-4 shadow-sm transition-all',
                  isFilteringRaces && 'border-transparent bg-transparent p-0 shadow-none'
                )}>
                  {!isFilteringRaces && (
                    <>
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary/90">
                        <Calendar className="h-3.5 w-3.5" />
                        {t('partner.selectRace')}
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">{t('partner.subtitle')}</p>
                    </>
                  )}
                  <div className={cn('relative', !isFilteringRaces && 'mt-4')}>
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      placeholder={t('partner.searchRace')}
                      value={raceSearch}
                      onChange={(e) => setRaceSearch(e.target.value)}
                      className="h-11 rounded-xl border-border/50 bg-background/80 pl-9 text-base shadow-inner shadow-black/10"
                      autoFocus
                    />
                  </div>
                </div>

                {eventsLoading ? (
                  <div className="flex items-center justify-center gap-2 rounded-2xl border border-border/30 bg-background/45 py-16">
                    <Loader2 className="h-5 w-5 animate-spin text-primary" />
                    <span className="text-sm text-muted-foreground">{t('partner.loadingRaces')}</span>
                  </div>
                ) : filteredEvents.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/40 bg-background/45 px-5 py-16 text-center">
                    <Calendar className="mb-3 h-10 w-10 text-muted-foreground/30" />
                    <p className="text-sm text-muted-foreground">{t('partner.noRaces')}</p>
                    <p className="text-xs text-muted-foreground/60 mt-1">{t('partner.noRacesHint')}</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {filteredEvents.map((event) => (
                      <button
                        key={event.slug}
                        onClick={() => handleSelectEvent(event)}
                        className={cn(
                          'group w-full rounded-2xl border p-4 text-left shadow-sm transition-all active:scale-[0.99]',
                          selectedEvent?.slug === event.slug
                            ? 'bg-primary/10 border-primary/30'
                            : 'bg-[radial-gradient(circle_at_top_left,_rgba(249,115,22,0.10),_transparent_38%),linear-gradient(180deg,rgba(24,24,27,0.74),rgba(10,10,10,0.78))] border-border/40 hover:border-primary/30'
                        )}
                      >
                        <div className="flex items-start gap-3">
                          {event.flagCode ? (
                            <img
                              src={getHyresultFlagUrl(event.flagCode) ?? ''}
                              alt=""
                              className="mt-1 h-4 w-6 shrink-0 rounded object-cover shadow-sm"
                            />
                          ) : (
                            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-primary/15 bg-primary/10">
                              <Calendar className="h-3.5 w-3.5 text-primary" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="line-clamp-2 font-heading text-base leading-tight text-foreground">{event.name}</p>
                            <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                              <MapPin className="h-3 w-3 shrink-0" />
                              <span className="truncate">{[event.location, event.country].filter(Boolean).join(', ') || '—'}</span>
                            </p>
                            <div className="mt-3 flex items-center gap-2">
                              <span className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
                                <Calendar className="h-3 w-3" />
                                {event.dateLabel}
                              </span>
                              {event.isLive && (
                                <span className="rounded-full border border-red-500/25 bg-red-500/10 px-2.5 py-1 text-[10px] font-semibold text-red-400">{t('results.events.live')}</span>
                              )}
                            </div>
                          </div>
                          <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground/40 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Step 2: Select Division + Details */}
            {step === 'selectDivision' && selectedEvent && (
              <div className="space-y-5">
                {/* Event summary */}
                <div className="rounded-2xl border border-primary/20 bg-[radial-gradient(circle_at_top_left,_rgba(249,115,22,0.16),_transparent_50%),rgba(249,115,22,0.06)] p-4">
                  <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary/90">
                    <Calendar className="h-3.5 w-3.5" />
                    {t('partner.selectRace')}
                  </div>
                  <div className="flex items-center gap-2">
                    {selectedEvent.flagCode && (
                      <img
                        src={getHyresultFlagUrl(selectedEvent.flagCode) ?? ''}
                        alt=""
                        className="w-5 h-3.5 rounded object-cover"
                      />
                    )}
                    <p className="min-w-0 flex-1 truncate font-heading text-base leading-tight text-foreground">{selectedEvent.name}</p>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {[selectedEvent.location, selectedEvent.country].filter(Boolean).join(', ') || '—'}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {selectedEvent.dateLabel}
                      </span>
                    </div>
                    <button
                      onClick={handleChangeRace}
                      className="ml-2 flex shrink-0 items-center gap-1 rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/15"
                    >
                      <RefreshCw className="w-3 h-3" />
                      {t('partner.changeRace')}
                    </button>
                  </div>
                </div>

                {/* Division selector — 2 columns */}
                <div className="space-y-2">
                  <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    {t('partner.selectDivision')}
                  </Label>
                  <div className="grid grid-cols-2 gap-2">
                    {STANDARD_DIVISIONS.map((div) => (
                      <button
                        key={div.key}
                        onClick={() => setSelectedDivision(div)}
                        className={cn(
                          'min-h-[4.25rem] rounded-xl border p-3 text-center transition-all active:scale-[0.99]',
                          selectedDivision?.key === div.key
                            ? 'bg-primary/10 border-primary/30 ring-1 ring-primary/30'
                            : 'bg-background/60 border-border/40 hover:border-primary/20 hover:bg-card'
                        )}
                      >
                        <span className="text-xs font-semibold leading-tight text-foreground">
                          {t(div.labelKey)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Name (compulsory, from profile) */}
                <div className="space-y-3 rounded-2xl border border-border/40 bg-background/55 p-4">
                  <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                    <User className="w-3.5 h-3.5 text-primary" />
                    {t('form.name')} *
                  </Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      placeholder={t('form.namePlaceholder')}
                      value={ownerName}
                      onChange={(e) => { setOwnerName(e.target.value); setNameError(''); }}
                      className={cn('h-11 rounded-xl bg-background/80 border-border/50 pl-9 text-base', nameError && 'border-red-500')}
                    />
                  </div>
                  {nameError && (
                    <p className="text-xs text-red-400">{nameError}</p>
                  )}
                </div>

                {/* Hyrox PB — always visible, with show/hide toggle */}
                <div className="space-y-3 rounded-2xl border border-border/40 bg-background/55 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                      <Trophy className="w-3.5 h-3.5 text-primary" />
                      {t('partner.pb')}
                    </span>
                    <div className="flex items-center gap-2">
                      <Label htmlFor="showPb" className="text-xs text-muted-foreground">{t('partner.showOnPost')}</Label>
                      <Switch id="showPb" checked={showPb} onCheckedChange={setShowPb} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label className="text-[10px] text-muted-foreground">{t('partner.pbOpen')}</Label>
                      <TimePicker
                        value={openPb}
                        onChange={setOpenPb}
                        placeholder="75:30"
                        label={t('partner.pbOpen')}
                        minMinutes={40}
                        maxMinutes={180}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10px] text-muted-foreground">{t('partner.pbPro')}</Label>
                      <TimePicker
                        value={proPb}
                        onChange={setProPb}
                        placeholder="65:00"
                        label={t('partner.pbPro')}
                        minMinutes={40}
                        maxMinutes={180}
                      />
                    </div>
                  </div>
                </div>

                {/* Contact Info — multiple fields */}
                <div className="space-y-3 rounded-2xl border border-border/40 bg-background/55 p-4">
                  <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    {t('partner.contactInfo')}
                  </Label>
                  <div className="space-y-2">
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                      <Input
                        type="email"
                        placeholder={t('partner.contact.email')}
                        value={contactEmail}
                        onChange={(e) => { setContactEmail(e.target.value); setContactError(''); }}
                        className="h-11 rounded-xl bg-background/70 pl-9 text-base border-border/50"
                      />
                    </div>
                    <div className="relative">
                      <MessageCircle className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                      <Input
                        placeholder={t('partner.contact.wechat')}
                        value={contactWechat}
                        onChange={(e) => { setContactWechat(e.target.value); setContactError(''); }}
                        className="h-11 rounded-xl bg-background/70 pl-9 text-base border-border/50"
                      />
                    </div>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                      <Input
                        placeholder={t('partner.contact.xiaohongshu')}
                        value={contactXiaohongshu}
                        onChange={(e) => { setContactXiaohongshu(e.target.value); setContactError(''); }}
                        className="h-11 rounded-xl bg-background/70 pl-9 text-base border-border/50"
                      />
                    </div>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                      <Input
                        placeholder={t('partner.contact.douyin')}
                        value={contactDouyin}
                        onChange={(e) => { setContactDouyin(e.target.value); setContactError(''); }}
                        className="h-11 rounded-xl bg-background/70 pl-9 text-base border-border/50"
                      />
                    </div>
                  </div>
                  {contactError && (
                    <p className="text-xs text-red-400">{contactError}</p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Footer with safe-area bottom padding */}
          <div className="shrink-0 border-t border-border/30 bg-background/85 px-5 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-3 backdrop-blur-xl">
            {step === 'selectDivision' ? (
              <div className="space-y-3">
                {submitError && (
                  <p className="rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                    {submitError}
                  </p>
                )}
                <Button
                  onClick={handleSubmit}
                  disabled={!selectedDivision || submitting}
                  size="lg"
                  className="w-full rounded-xl font-semibold"
                >
                  {submitting ? t('partner.posting') : initialPost ? t('partner.saveChanges') : t('partner.post')}
                </Button>
                <Button variant="ghost" onClick={handleClose} className="w-full rounded-xl text-muted-foreground">
                  {t('partner.cancel')}
                </Button>
              </div>
            ) : (
              <Button variant="ghost" onClick={handleClose} className="w-full rounded-xl text-muted-foreground">
                {t('partner.cancel')}
              </Button>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
