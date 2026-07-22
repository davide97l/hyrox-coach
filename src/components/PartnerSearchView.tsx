import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { format, differenceInDays, parseISO, isValid } from 'date-fns';
import { zhCN, enUS } from 'date-fns/locale';
import { Users, Plus, Trash2, MapPin, Calendar, Search, Clock, Trophy, Mail, MessageCircle, ChevronRight, User, ArrowLeft, Copy, Check, Pencil, ExternalLink, CheckCircle2 } from 'lucide-react';
import { PartnerSearchPost, UserProfile } from '@/types';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { CreatePartnerPostModal } from '@/components/CreatePartnerPostModal';
import { getHyresultFlagUrl } from '@/lib/hyresultFlags';
import { cn } from '@/lib/utils';

interface PartnerSearchViewProps {
  posts: PartnerSearchPost[];
  onCreatePost: (post: Omit<PartnerSearchPost, 'id' | 'createdAt'>) => PartnerPostSubmitResult | Promise<PartnerPostSubmitResult>;
  onUpdatePost: (postId: string, post: Omit<PartnerSearchPost, 'id' | 'createdAt'>) => PartnerPostSubmitResult | Promise<PartnerPostSubmitResult>;
  onDeletePost: (postId: string) => boolean | Promise<boolean>;
  userProfile?: UserProfile | null;
  userId?: string;
}

interface PartnerPostSubmitResult {
  ok: boolean;
  error?: string;
}

const DIVISION_LABEL_KEYS: Record<string, string> = {
  'doubles-men-open': 'partner.division.doublesMenOpen',
  'doubles-men-pro': 'partner.division.doublesMenPro',
  'doubles-women-open': 'partner.division.doublesWomenOpen',
  'doubles-women-pro': 'partner.division.doublesWomenPro',
  'doubles-mixed': 'partner.division.doublesMixed',
  'relay-men': 'partner.division.relayMen',
  'relay-women': 'partner.division.relayWomen',
  'relay-mixed': 'partner.division.relayMixed',
};

const XIAOHONGSHU_PROFILE_ID_PATTERN = /^[0-9a-f]{24}$/i;
const XIAOHONGSHU_PROFILE_PATH_PATTERN = /\/user\/profile\/([0-9a-f]{24})/i;
const DOUYIN_SEC_UID_PATTERN = /^MS4wLjAB[A-Za-z0-9_-]+$/;
const DOUYIN_PROFILE_PATH_PATTERN = /\/user\/([^/?#]+)/i;
const MONTH_INDEXES: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

const COUNTRY_REGION_CODES: Record<string, string> = {
  australia: 'AU',
  austria: 'AT',
  belgium: 'BE',
  brazil: 'BR',
  canada: 'CA',
  china: 'CN',
  denmark: 'DK',
  finland: 'FI',
  france: 'FR',
  germany: 'DE',
  hongkong: 'HK',
  'hong kong': 'HK',
  indonesia: 'ID',
  ireland: 'IE',
  italy: 'IT',
  japan: 'JP',
  korea: 'KR',
  malaysia: 'MY',
  mexico: 'MX',
  netherlands: 'NL',
  norway: 'NO',
  poland: 'PL',
  portugal: 'PT',
  singapore: 'SG',
  spain: 'ES',
  sweden: 'SE',
  switzerland: 'CH',
  taiwan: 'TW',
  thailand: 'TH',
  'united arab emirates': 'AE',
  'united kingdom': 'GB',
  uk: 'GB',
  'united states': 'US',
  usa: 'US',
  'united states of america': 'US',
};

function normalizeAllowedUrl(value: string, allowedHosts: string[]): string | null {
  const rawValue = value.trim();
  const candidate = /^https?:\/\//i.test(rawValue) ? rawValue : `https://${rawValue}`;

  try {
    const url = new URL(candidate);
    return allowedHosts.includes(url.hostname.toLowerCase()) ? url.toString() : null;
  } catch {
    return null;
  }
}

function cleanSocialId(value: string): string {
  return value.trim().replace(/^@+/, '');
}

function buildXiaohongshuUrl(value: string): string {
  const allowedUrl = normalizeAllowedUrl(value, [
    'xiaohongshu.com',
    'www.xiaohongshu.com',
    'xhslink.com',
    'www.xhslink.com',
    'rednote.com',
    'www.rednote.com',
  ]);
  if (allowedUrl) return allowedUrl;

  const socialId = cleanSocialId(value);
  if (XIAOHONGSHU_PROFILE_ID_PATTERN.test(socialId)) {
    return `https://www.xiaohongshu.com/user/profile/${socialId}`;
  }

  return `https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(socialId)}`;
}

function buildXiaohongshuAppUrl(value: string): string {
  const webUrl = buildXiaohongshuUrl(value);
  const profileId = webUrl.match(XIAOHONGSHU_PROFILE_PATH_PATTERN)?.[1];
  if (profileId) return `xiaohongshu://user/profile?user_id=${profileId}`;

  const allowedUrl = normalizeAllowedUrl(value, [
    'xiaohongshu.com',
    'www.xiaohongshu.com',
    'xhslink.com',
    'www.xhslink.com',
    'rednote.com',
    'www.rednote.com',
  ]);
  if (allowedUrl) return `xhsdiscover://extweb?link=${encodeURIComponent(allowedUrl)}`;

  return `xhsdiscover://search/result?keyword=${encodeURIComponent(cleanSocialId(value))}`;
}

function buildDouyinUrl(value: string): string {
  const allowedUrl = normalizeAllowedUrl(value, [
    'douyin.com',
    'www.douyin.com',
    'v.douyin.com',
  ]);
  if (allowedUrl) return allowedUrl;

  const socialId = cleanSocialId(value);
  if (DOUYIN_SEC_UID_PATTERN.test(socialId)) {
    return `https://www.douyin.com/user/${socialId}`;
  }

  return `https://www.douyin.com/search/${encodeURIComponent(socialId)}?type=user`;
}

function buildDouyinAppUrl(value: string): string {
  const socialId = cleanSocialId(value);
  const allowedUrl = normalizeAllowedUrl(value, [
    'douyin.com',
    'www.douyin.com',
    'v.douyin.com',
  ]);
  const profileId = allowedUrl?.match(DOUYIN_PROFILE_PATH_PATTERN)?.[1];
  if (profileId) return `snssdk1128://user/profile/${profileId}`;
  if (DOUYIN_SEC_UID_PATTERN.test(socialId)) return `snssdk1128://user/profile/${socialId}`;

  return `snssdk1128://search?keyword=${encodeURIComponent(socialId)}`;
}

function openAppUrl(appUrl: string, fallbackUrl: string) {
  const startedAt = Date.now();
  let didHidePage = false;

  const handleVisibilityChange = () => {
    didHidePage = document.hidden;
  };

  document.addEventListener('visibilitychange', handleVisibilityChange, { once: true });
  window.location.href = appUrl;

  window.setTimeout(() => {
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    if (didHidePage || Date.now() - startedAt > 1800) return;
    const fallbackWindow = window.open(fallbackUrl, '_blank', 'noopener,noreferrer');
    if (!fallbackWindow) {
      window.location.href = fallbackUrl;
    }
  }, 1200);
}

function formatCountryName(country: string, language: 'en' | 'zh'): string {
  if (language !== 'zh') return country;

  const trimmed = country.trim();
  const regionCode = /^[A-Z]{2}$/.test(trimmed)
    ? trimmed
    : COUNTRY_REGION_CODES[trimmed.toLowerCase()];
  if (!regionCode) return country;

  try {
    return new Intl.DisplayNames(['zh-CN'], { type: 'region' }).of(regionCode) ?? country;
  } catch {
    return country;
  }
}

function monthIndex(value: string | undefined): number | null {
  const key = `${value ?? ''}`.slice(0, 3).toLowerCase();
  return key in MONTH_INDEXES ? MONTH_INDEXES[key] : null;
}

function getEventYear(post: Pick<PartnerSearchPost, 'eventDateLabel' | 'eventSlug'>): number | null {
  const yearMatch = `${post.eventDateLabel} ${post.eventSlug}`.match(/\b(20\d{2})\b/);
  if (!yearMatch) return null;
  return Number.parseInt(yearMatch[1], 10);
}

function getRaceDateTime(post: Pick<PartnerSearchPost, 'eventDateLabel' | 'eventSlug'>): number | null {
  const label = post.eventDateLabel.replace(/\s+/g, ' ').trim();
  const lower = label.toLowerCase();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (lower === 'today') return today.getTime();
  if (lower === 'tomorrow') return today.getTime() + 24 * 60 * 60 * 1000;

  const inDaysMatch = lower.match(/^in\s+(\d+)\s+days?$/);
  if (inDaysMatch) {
    return today.getTime() + Number.parseInt(inDaysMatch[1], 10) * 24 * 60 * 60 * 1000;
  }

  const parsedIso = parseISO(label);
  if (isValid(parsedIso)) return parsedIso.getTime();

  const year = getEventYear(post);
  if (!year) return null;

  const twoMonthRange = label.match(/\b([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:,\s*\d{4})?\s*[–-]\s*([A-Za-z]{3,9})\.?\s+(\d{1,2})/);
  if (twoMonthRange) {
    const startMonth = monthIndex(twoMonthRange[1]);
    if (startMonth === null) return null;
    return new Date(year, startMonth, Number.parseInt(twoMonthRange[2], 10)).getTime();
  }

  const sameMonthRange = label.match(/\b([A-Za-z]{3,9})\.?\s+(\d{1,2})\s*[–-]\s*(\d{1,2})/);
  if (sameMonthRange) {
    const startMonth = monthIndex(sameMonthRange[1]);
    if (startMonth === null) return null;
    return new Date(year, startMonth, Number.parseInt(sameMonthRange[2], 10)).getTime();
  }

  const singleDate = label.match(/\b([A-Za-z]{3,9})\.?\s+(\d{1,2})/);
  if (singleDate) {
    const startMonth = monthIndex(singleDate[1]);
    if (startMonth === null) return null;
    return new Date(year, startMonth, Number.parseInt(singleDate[2], 10)).getTime();
  }

  return null;
}

function toPartnerPostDraft(post: PartnerSearchPost): Omit<PartnerSearchPost, 'id' | 'createdAt'> {
  return {
    eventSlug: post.eventSlug,
    eventName: post.eventName,
    eventDateLabel: post.eventDateLabel,
    eventLocation: post.eventLocation,
    eventRegion: post.eventRegion,
    eventCountry: post.eventCountry,
    eventFlagCode: post.eventFlagCode,
    divisionKey: post.divisionKey,
    divisionLabel: post.divisionLabel,
    ownerName: post.ownerName,
    contactEmail: post.contactEmail,
    contactWechat: post.contactWechat,
    contactXiaohongshu: post.contactXiaohongshu,
    contactDouyin: post.contactDouyin,
    ownerPbOpenSeconds: post.ownerPbOpenSeconds,
    ownerPbOpenFormatted: post.ownerPbOpenFormatted,
    ownerPbProSeconds: post.ownerPbProSeconds,
    ownerPbProFormatted: post.ownerPbProFormatted,
    showPb: post.showPb,
    isCompleted: post.isCompleted,
    userId: post.userId,
  };
}

// ── Post Detail View (full-screen overlay) ──

function PostDetailView({ post, isOwn, onBack, onEdit, onToggleCompleted, onDelete }: {
  post: PartnerSearchPost;
  isOwn: boolean;
  onBack: () => void;
  onEdit: () => void;
  onToggleCompleted: () => void;
  onDelete: () => void;
}) {
  const { t, language } = useLanguage();
  const dateLocale = language === 'zh' ? zhCN : enUS;
  const [copied, setCopied] = useState<string | null>(null);

  const copyToClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(label);
      setTimeout(() => setCopied(null), 2000);
    }
  };

  const getDaysUntilRace = (dateLabel: string): number | null => {
    const now = new Date(); now.setHours(0, 0, 0, 0);
    const lower = dateLabel.toLowerCase().trim();
    if (lower === 'today') return 0;
    if (lower === 'tomorrow') return 1;
    const m = lower.match(/^in\s+(\d+)\s+days?$/);
    if (m) return parseInt(m[1], 10);
    const p = parseISO(dateLabel);
    if (isValid(p)) return differenceInDays(p, now);
    return null;
  };

  const daysUntil = getDaysUntilRace(post.eventDateLabel);
  const racePassed = daysUntil !== null && daysUntil < 0;
  const hasAnyContact = post.contactEmail || post.contactWechat || post.contactXiaohongshu || post.contactDouyin;
  const divisionLabel = DIVISION_LABEL_KEYS[post.divisionKey] ? t(DIVISION_LABEL_KEYS[post.divisionKey]) : post.divisionLabel;
  const postedDate = post.createdAt ? format(new Date(post.createdAt), 'MMM d', { locale: dateLocale }) : '';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[70] overflow-y-auto bg-background"
    >
      {/* Header */}
      <div className="safe-area-top sticky top-0 z-10 flex items-center gap-3 border-b border-border/30 bg-background/95 px-4 pb-3 pt-3 backdrop-blur-xl">
        <Button variant="ghost" size="icon" onClick={onBack} className="h-9 w-9 shrink-0 rounded-full">
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <h2 className="font-heading text-base text-foreground flex-1 truncate">{post.eventName}</h2>
        {isOwn && (
          <div className="flex shrink-0 items-center gap-1">
            <Button variant="ghost" size="icon" onClick={onEdit}
              className="h-9 w-9 rounded-full text-muted-foreground hover:text-primary"
              aria-label={t('partner.edit')}>
              <Pencil className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={onDelete}
              className="h-9 w-9 rounded-full text-muted-foreground hover:text-red-400">
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        )}
      </div>

      <div className="mx-auto max-w-lg space-y-3 p-4 pb-[calc(env(safe-area-inset-bottom)+2rem)]">
        {/* Event + Athlete card */}
        <div className="gradient-card overflow-hidden rounded-2xl border border-border/50 shadow-card">
          {/* Event header */}
          <div className="p-4 pb-3">
            <div className="flex items-start gap-3">
              {post.eventFlagCode && (
                <img src={getHyresultFlagUrl(post.eventFlagCode)} alt="" className="mt-1 h-5 w-7 shrink-0 rounded object-cover shadow-sm" />
              )}
              <div className="min-w-0 flex-1">
                <h3 className="font-heading text-xl leading-tight text-foreground">{post.eventName}</h3>
                <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1.5">
                  <MapPin className="w-3 h-3 shrink-0" />
                  <span className="truncate">{[post.eventLocation, post.eventRegion, post.eventCountry].filter(Boolean).join(', ')}</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 mt-3 flex-wrap">
              <span className="inline-block px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium border border-primary/20">
                {divisionLabel}
              </span>
              {post.isCompleted && (
                <span className="inline-flex items-center gap-1 rounded-full border border-green-500/25 bg-green-500/10 px-2.5 py-1 text-xs font-semibold text-green-400">
                  <CheckCircle2 className="w-3 h-3" />
                  {t('partner.completed')}
                </span>
              )}
              {daysUntil !== null && (
                <span className={cn(
                  'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border',
                  racePassed
                    ? 'bg-red-500/10 text-red-400 border-red-500/20'
                    : daysUntil === 0
                    ? 'bg-green-500/15 text-green-400 border-green-500/30'
                    : daysUntil === 1
                    ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                    : 'bg-primary/10 text-primary border-primary/20'
                )}>
                  <Clock className="w-3 h-3" />
                  {racePassed ? t('partner.racePassed')
                    : daysUntil === 0 ? t('partner.raceToday')
                    : daysUntil === 1 ? t('partner.raceTomorrow')
                    : t('partner.daysUntilRace', { n: daysUntil })}
                </span>
              )}
              <span className="text-xs text-muted-foreground">{post.eventDateLabel}</span>
            </div>
          </div>

          {/* Divider */}
          <div className="border-t border-border/20" />

          {/* Athlete row */}
          <div className="flex items-center gap-4 p-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                <User className="w-4 h-4 text-primary" />
              </div>
              <span className="truncate text-sm font-semibold text-foreground">{post.ownerName}</span>
            </div>
            {(post.showPb !== false && (post.ownerPbOpenFormatted || post.ownerPbProFormatted)) && (
              <div className="ml-auto flex shrink-0 items-center gap-3">
                <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                <div className="text-right space-y-0.5">
                  {post.ownerPbOpenFormatted && (
                    <p className="text-xs">
                      <span className="text-muted-foreground">{t('partner.pbOpenShort')} </span>
                      <span className="font-semibold text-primary">{post.ownerPbOpenFormatted}</span>
                    </p>
                  )}
                  {post.ownerPbProFormatted && (
                    <p className="text-xs">
                      <span className="text-muted-foreground">{t('partner.pbProShort')} </span>
                      <span className="font-semibold text-amber-400">{post.ownerPbProFormatted}</span>
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {isOwn && (
          <div className="rounded-2xl border border-border/40 bg-card/50 p-4 shadow-card">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">{t('partner.alreadyFound')}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {post.isCompleted ? t('partner.completed') : t('partner.activeSearch')}
                </p>
              </div>
              <Switch
                checked={Boolean(post.isCompleted)}
                onCheckedChange={onToggleCompleted}
                aria-label={t('partner.alreadyFound')}
              />
            </div>
          </div>
        )}

        {/* Contact */}
        {hasAnyContact && (
          <div className="space-y-0.5 rounded-2xl border border-border/40 bg-card/50 p-3 shadow-card">
            <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mb-1">{t('partner.contactTapToCopy')}</p>
            {post.contactEmail && (
              <button onClick={() => copyToClipboard(post.contactEmail!, 'email')}
                className="w-full flex items-center gap-2.5 py-2 px-2 -mx-1 rounded-lg hover:bg-foreground/5 transition-colors text-left group">
                <div className="w-8 h-8 rounded-full bg-blue-500/10 flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4 text-blue-400" />
                </div>
                <span className="min-w-0 flex-1 truncate text-sm text-foreground">{post.contactEmail}</span>
                {copied === 'email' ? <Check className="w-4 h-4 text-green-400 shrink-0" /> : <Copy className="w-3.5 h-3.5 text-muted-foreground/30 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />}
              </button>
            )}
            {post.contactWechat && (
              <button onClick={() => copyToClipboard(post.contactWechat!, 'wechat')}
                className="w-full flex items-center gap-2.5 py-2 px-2 -mx-1 rounded-lg hover:bg-foreground/5 transition-colors text-left group">
                <div className="w-8 h-8 rounded-full bg-green-500/10 flex items-center justify-center shrink-0">
                  <MessageCircle className="w-4 h-4 text-green-400" />
                </div>
                <span className="min-w-0 flex-1 truncate text-sm text-foreground">{t('partner.contact.wechat')}: {post.contactWechat}</span>
                {copied === 'wechat' ? <Check className="w-4 h-4 text-green-400 shrink-0" /> : <Copy className="w-3.5 h-3.5 text-muted-foreground/30 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />}
              </button>
            )}
            {post.contactXiaohongshu && (
              <div className="flex items-center gap-1 py-1 -mx-1 rounded-lg hover:bg-foreground/5 transition-colors group">
                <button
                  onClick={() => openAppUrl(buildXiaohongshuAppUrl(post.contactXiaohongshu!), buildXiaohongshuUrl(post.contactXiaohongshu!))}
                  className="flex min-w-0 flex-1 items-center gap-2.5 py-1 px-2 text-left"
                >
                  <div className="w-8 h-8 rounded-full bg-red-500/10 flex items-center justify-center shrink-0">
                    <MessageCircle className="w-4 h-4 text-red-400" />
                  </div>
                  <span className="min-w-0 flex-1 truncate text-sm text-foreground">{t('partner.contact.xiaohongshu')}: {post.contactXiaohongshu}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0 text-muted-foreground/30 transition-opacity group-hover:text-red-300" />
                </button>
                <button
                  onClick={(event) => {
                    event.stopPropagation();
                    copyToClipboard(post.contactXiaohongshu!, 'xhs');
                  }}
                  className="mr-1 rounded-full p-2 text-muted-foreground/40 transition-colors hover:bg-foreground/10 hover:text-foreground"
                  aria-label={t('partner.copyContact')}
                >
                  {copied === 'xhs' ? <Check className="w-4 h-4 text-green-400 shrink-0" /> : <Copy className="w-3.5 h-3.5 shrink-0" />}
                </button>
              </div>
            )}
            {post.contactDouyin && (
              <div className="flex items-center gap-1 py-1 -mx-1 rounded-lg hover:bg-foreground/5 transition-colors group">
                <button
                  onClick={() => openAppUrl(buildDouyinAppUrl(post.contactDouyin!), buildDouyinUrl(post.contactDouyin!))}
                  className="flex min-w-0 flex-1 items-center gap-2.5 py-1 px-2 text-left"
                >
                  <div className="w-8 h-8 rounded-full bg-foreground/10 flex items-center justify-center shrink-0">
                    <MessageCircle className="w-4 h-4 text-foreground/60" />
                  </div>
                  <span className="min-w-0 flex-1 truncate text-sm text-foreground">{t('partner.contact.douyin')}: {post.contactDouyin}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0 text-muted-foreground/30 transition-opacity group-hover:text-foreground/70" />
                </button>
                <button
                  onClick={(event) => {
                    event.stopPropagation();
                    copyToClipboard(post.contactDouyin!, 'douyin');
                  }}
                  className="mr-1 rounded-full p-2 text-muted-foreground/40 transition-colors hover:bg-foreground/10 hover:text-foreground"
                  aria-label={t('partner.copyContact')}
                >
                  {copied === 'douyin' ? <Check className="w-4 h-4 text-green-400 shrink-0" /> : <Copy className="w-3.5 h-3.5 shrink-0" />}
                </button>
              </div>
            )}
          </div>
        )}

        <p className="text-[10px] text-muted-foreground/60 text-center">
          {postedDate ? t('partner.postedDate', { date: postedDate }) : ''}
        </p>
      </div>
    </motion.div>
  );
}

// ── Main Partner Search View ──

export function PartnerSearchView({ posts, onCreatePost, onUpdatePost, onDeletePost, userProfile, userId }: PartnerSearchViewProps) {
  const { t, language } = useLanguage();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteCandidate, setDeleteCandidate] = useState<string | null>(null);
  const [raceSearch, setRaceSearch] = useState('');
  const [divisionFilter, setDivisionFilter] = useState('all');
  const [countryFilter, setCountryFilter] = useState('all');
  const [showMyPosts, setShowMyPosts] = useState(false);
  const [showCompletedPosts, setShowCompletedPosts] = useState(false);
  const [showFurthestFirst, setShowFurthestFirst] = useState(false);
  const [selectedPost, setSelectedPost] = useState<PartnerSearchPost | null>(null);
  const [editingPost, setEditingPost] = useState<PartnerSearchPost | null>(null);

  // Extract unique divisions from posts
  const divisions = useMemo(() => {
    const divs = new Map<string, string>();
    posts.forEach((p) => {
      if (!divs.has(p.divisionKey)) {
        divs.set(p.divisionKey, DIVISION_LABEL_KEYS[p.divisionKey] ? t(DIVISION_LABEL_KEYS[p.divisionKey]) : p.divisionLabel);
      }
    });
    return Array.from(divs.entries()).map(([key, label]) => ({ key, label }));
  }, [posts, t]);

  const countries = useMemo(() => {
    return Array.from(new Set(posts.map((post) => post.eventCountry).filter((value): value is string => Boolean(value)))).sort();
  }, [posts]);

  const filteredPosts = useMemo(() => {
    return posts
      .filter((post) => {
        if (!showCompletedPosts && post.isCompleted) return false;

        // Race name search
        if (raceSearch.trim()) {
          const q = raceSearch.toLowerCase();
            const matchesEvent =
              (post.eventName ?? '').toLowerCase().includes(q) ||
              (post.eventLocation ?? '').toLowerCase().includes(q) ||
              (post.eventRegion ?? '').toLowerCase().includes(q) ||
              (post.eventCountry ?? '').toLowerCase().includes(q) ||
              (post.eventCountry ? formatCountryName(post.eventCountry, language).toLowerCase().includes(q) : false);
          if (!matchesEvent) return false;
        }
        // Division filter
        if (divisionFilter !== 'all' && post.divisionKey !== divisionFilter) return false;
        // Country filter
        if (countryFilter !== 'all' && post.eventCountry !== countryFilter) return false;
        // My posts only
        if (showMyPosts && userId && post.userId !== userId) return false;
        return true;
      })
      .sort((a, b) => {
        const aTime = getRaceDateTime(a);
        const bTime = getRaceDateTime(b);

        if (aTime !== null && bTime !== null && aTime !== bTime) {
          return showFurthestFirst ? bTime - aTime : aTime - bTime;
        }

        if (aTime !== null && bTime === null) return -1;
        if (aTime === null && bTime !== null) return 1;

        return (b.createdAt ?? '').localeCompare(a.createdAt ?? '');
      });
  }, [posts, raceSearch, divisionFilter, countryFilter, showMyPosts, showCompletedPosts, showFurthestFirst, userId, language]);

  const handleDeleteClick = (post: PartnerSearchPost) => {
    if (!isOwnPost(post)) return;
    setDeleteCandidate(post.id);
    setDeleteDialogOpen(true);
  };

  const handleEditPost = (post: PartnerSearchPost) => {
    if (!isOwnPost(post)) return;
    setEditingPost(post);
  };

  const handleConfirmDelete = async () => {
    if (deleteCandidate) {
      const deleted = await onDeletePost(deleteCandidate);
      if (!deleted) return;
    }
    setDeleteDialogOpen(false);
    setDeleteCandidate(null);
  };

  const handleToggleCompleted = async (post: PartnerSearchPost) => {
    if (!isOwnPost(post)) return;

    const nextCompleted = !post.isCompleted;
    const result = await onUpdatePost(post.id, {
      ...toPartnerPostDraft(post),
      isCompleted: nextCompleted,
    });

    if (result.ok) {
      setSelectedPost((current) => current?.id === post.id ? { ...current, isCompleted: nextCompleted } : current);
    }
  };

  const getDaysUntilRace = (dateLabel: string): number | null => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    // Parse common date label formats
    const lower = dateLabel.toLowerCase().trim();

    if (lower === 'today') return 0;
    if (lower === 'tomorrow') return 1;

    // "in X days"
    const inDaysMatch = lower.match(/^in\s+(\d+)\s+days?$/);
    if (inDaysMatch) return parseInt(inDaysMatch[1], 10);

    // Try parsing as ISO date
    const parsed = parseISO(dateLabel);
    if (isValid(parsed)) {
      return differenceInDays(parsed, now);
    }

    return null;
  };

  const isOwnPost = (post: PartnerSearchPost): boolean => {
    if (!userId) return false;
    return post.userId === userId;
  };

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-8.5rem)] w-full max-w-3xl flex-col gap-4 pb-2">
      {/* Header */}
      <div className="gradient-card rounded-2xl border border-border/50 p-4 shadow-card">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
              <Users className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-heading text-xl text-foreground">{t('partner.title')}</h2>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {filteredPosts.length > 0 ? t('partner.posts', { n: filteredPosts.length }) : t('partner.subtitle')}
              </p>
            </div>
          </div>
          <Button
            onClick={() => setShowCreateModal(true)}
            variant="outline"
            className="h-10 shrink-0 rounded-full border-primary/70 bg-primary/5 px-4 text-xs font-semibold tracking-[0.14em] text-primary shadow-[0_0_0_1px_rgba(249,115,22,0.15)] transition-all hover:border-primary hover:bg-primary/10"
            size="sm"
            aria-label={t('partner.createPost')}
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">{t('partner.createPost')}</span>
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="sticky top-0 z-20 -mx-4 border-y border-border/30 bg-background/95 px-4 py-2.5 backdrop-blur-xl sm:mx-0 sm:rounded-2xl sm:border sm:border-border/40 sm:bg-card/40">
        {/* Race search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder={t('partner.searchRace')}
            value={raceSearch}
            onChange={(e) => setRaceSearch(e.target.value)}
            className="h-9 rounded-xl border-border/50 bg-background/70 pl-9 text-sm shadow-inner shadow-black/10"
          />
        </div>

        <div className="mt-2 flex flex-wrap gap-2">
          <div className="min-w-[10.5rem] flex-1">
            <Select value={divisionFilter} onValueChange={setDivisionFilter}>
              <SelectTrigger className="h-9 rounded-xl border-border/50 bg-background/70 px-2.5 text-xs">
                <SelectValue placeholder={t('partner.allDivisions')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('partner.allDivisions')}</SelectItem>
                {divisions.map((div) => (
                  <SelectItem key={div.key} value={div.key}>
                    {div.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="min-w-[9rem] flex-1">
            <Select value={countryFilter} onValueChange={setCountryFilter}>
              <SelectTrigger className="h-9 rounded-xl border-border/50 bg-background/70 px-2.5 text-xs">
                <SelectValue placeholder={t('partner.allCountries')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('partner.allCountries')}</SelectItem>
                {countries.map((country) => (
                  <SelectItem key={country} value={country}>
                    {formatCountryName(country, language)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {userId && (
            <div className="flex h-9 shrink-0 items-center gap-2 rounded-xl border border-border/50 bg-background/70 px-2.5">
              <span className="whitespace-nowrap text-xs font-semibold text-muted-foreground">{t('partner.myPosts')}</span>
              <Switch checked={showMyPosts} onCheckedChange={setShowMyPosts} />
            </div>
          )}
          <div className="flex h-9 shrink-0 items-center gap-2 rounded-xl border border-border/50 bg-background/70 px-2.5">
            <span className="whitespace-nowrap text-xs font-semibold text-muted-foreground">{t('partner.includeCompleted')}</span>
            <Switch checked={showCompletedPosts} onCheckedChange={setShowCompletedPosts} />
          </div>
          <div className="flex h-9 shrink-0 items-center gap-2 rounded-xl border border-border/50 bg-background/70 px-2.5">
            <span className="whitespace-nowrap text-xs font-semibold text-muted-foreground">{t('partner.furthestFirst')}</span>
            <Switch checked={showFurthestFirst} onCheckedChange={setShowFurthestFirst} />
          </div>
        </div>

        {(divisionFilter !== 'all' || countryFilter !== 'all' || showMyPosts || showCompletedPosts || showFurthestFirst) && (
          <div className="mt-2 flex flex-wrap gap-2">
            {divisionFilter !== 'all' && (
              <button
                onClick={() => setDivisionFilter('all')}
                className="rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary"
              >
                {divisions.find((div) => div.key === divisionFilter)?.label ?? divisionFilter}
              </button>
            )}
            {countryFilter !== 'all' && (
              <button
                onClick={() => setCountryFilter('all')}
                className="rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary"
              >
                {formatCountryName(countryFilter, language)}
              </button>
            )}
            {showMyPosts && (
              <button
                onClick={() => setShowMyPosts(false)}
                className="rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary"
              >
                {t('partner.myPosts')}
              </button>
            )}
            {showCompletedPosts && (
              <button
                onClick={() => setShowCompletedPosts(false)}
                className="rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary"
              >
                {t('partner.includeCompleted')}
              </button>
            )}
            {showFurthestFirst && (
              <button
                onClick={() => setShowFurthestFirst(false)}
                className="rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary"
              >
                {t('partner.furthestFirst')}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Posts list */}
      <AnimatePresence mode="wait">
        {filteredPosts.length === 0 ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="gradient-card flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-border/50 px-6 py-14 text-center shadow-card"
          >
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/15 bg-primary/10">
              <Users className="w-7 h-7 text-primary/80" />
            </div>
            <p className="text-muted-foreground font-medium">{t('partner.noPosts')}</p>
            <p className="text-sm text-muted-foreground/60 mt-1">{t('partner.noPostsHint')}</p>
          </motion.div>
        ) : (
          <motion.div
            key="list"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="grid gap-3 pb-4"
          >
            {filteredPosts.map((post, idx) => {
              const daysUntil = getDaysUntilRace(post.eventDateLabel);
              const racePassed = daysUntil !== null && daysUntil < 0;
              const isMine = isOwnPost(post);
              const locationLabel = [post.eventLocation, post.eventRegion, post.eventCountry].filter(Boolean).join(', ');
              const divisionLabel = DIVISION_LABEL_KEYS[post.divisionKey] ? t(DIVISION_LABEL_KEYS[post.divisionKey]) : post.divisionLabel;

              return (
                <motion.div
                  key={post.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  onClick={() => setSelectedPost(post)}
                  className={cn(
                    'group relative overflow-hidden rounded-2xl border p-4 shadow-card transition-all duration-300 cursor-pointer',
                    post.isCompleted
                      ? 'opacity-75 border-green-500/15 bg-[radial-gradient(circle_at_top_left,_rgba(34,197,94,0.10),_transparent_42%),linear-gradient(180deg,rgba(24,24,27,0.72),rgba(10,10,10,0.82))] hover:border-green-500/30 active:scale-[0.99]'
                    : racePassed
                      ? 'opacity-70 border-red-500/10 bg-card/30'
                      : 'border-border/45 bg-[radial-gradient(circle_at_top_left,_rgba(249,115,22,0.12),_transparent_42%),linear-gradient(180deg,rgba(24,24,27,0.92),rgba(10,10,10,0.92))] hover:border-primary/30 active:scale-[0.99]'
                  )}
                >
                  {/* Top row: date badge + owner + chevron */}
                  <div className="mb-3 flex items-center gap-2">
                    {daysUntil !== null ? (
                      <span className={cn(
                        'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border shrink-0',
                        racePassed
                          ? 'bg-red-500/10 text-red-400 border-red-500/20'
                          : daysUntil === 0
                          ? 'bg-green-500/15 text-green-400 border-green-500/30'
                          : daysUntil === 1
                          ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                          : daysUntil <= 7
                          ? 'bg-primary/15 text-primary border-primary/30'
                          : 'bg-primary/10 text-primary border-primary/20'
                      )}>
                        <Clock className="w-3 h-3" />
                        {racePassed
                          ? t('partner.racePassed')
                          : daysUntil === 0
                          ? t('partner.raceToday')
                          : daysUntil === 1
                          ? t('partner.raceTomorrow')
                          : t('partner.daysUntilRace', { n: daysUntil })}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border bg-card/50 text-muted-foreground border-border/50 shrink-0">
                        <Calendar className="w-3 h-3" />
                        {post.eventDateLabel}
                      </span>
                    )}
                    {isMine && (
                      <span className="text-[10px] text-primary/60 font-medium uppercase tracking-wide">
                        {t('partner.postedByYou')}
                      </span>
                    )}
                    {post.isCompleted && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-green-500/25 bg-green-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-green-400">
                        <CheckCircle2 className="w-3 h-3" />
                        {t('partner.completed')}
                      </span>
                    )}
                    <div className="flex-1" />
                    {isMine ? (
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEditPost(post);
                          }}
                          className="rounded-full p-1.5 text-muted-foreground/55 transition-colors hover:bg-primary/10 hover:text-primary"
                          aria-label={t('partner.edit')}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleDeleteClick(post); }}
                          className="rounded-full p-1.5 text-muted-foreground/55 transition-colors hover:bg-red-500/10 hover:text-red-400"
                          aria-label={t('partner.delete')}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <ChevronRight className="w-4 h-4 text-muted-foreground/30 shrink-0" />
                    )}
                  </div>

                  {/* Event name + flag + location */}
                  <div className="mb-4 flex items-start gap-3">
                    {post.eventFlagCode && (
                      <img src={getHyresultFlagUrl(post.eventFlagCode)} alt="" className="mt-1 h-4 w-6 shrink-0 rounded object-cover shadow-sm" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-base font-heading leading-tight text-foreground">{post.eventName}</p>
                      <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span className="truncate">{locationLabel || post.eventDateLabel}</span>
                      </p>
                    </div>
                  </div>

                  {/* Division + PB badges inline */}
                  <div className="flex items-end justify-between gap-3 border-t border-white/10 pt-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10">
                        <User className="h-3.5 w-3.5 text-primary" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">{post.ownerName}</p>
                        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{divisionLabel}</p>
                      </div>
                    </div>
                    {post.showPb !== false && (post.ownerPbOpenFormatted || post.ownerPbProFormatted) && (
                      <div className="flex shrink-0 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5">
                        <Trophy className="h-3.5 w-3.5 text-primary" />
                        <div className="space-y-0.5 text-right leading-none">
                          {post.ownerPbOpenFormatted && (
                            <p className="text-[11px] font-medium text-primary">{t('partner.pbOpenShort')} {post.ownerPbOpenFormatted}</p>
                          )}
                          {post.ownerPbProFormatted && (
                            <p className="text-[11px] font-medium text-amber-400">{t('partner.pbProShort')} {post.ownerPbProFormatted}</p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                </motion.div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Detail View — shown when a post is tapped */}
      {selectedPost && (
        <PostDetailView
          post={selectedPost}
          isOwn={isOwnPost(selectedPost)}
          onBack={() => setSelectedPost(null)}
          onEdit={() => {
            handleEditPost(selectedPost);
            setSelectedPost(null);
          }}
          onToggleCompleted={() => handleToggleCompleted(selectedPost)}
          onDelete={() => {
            handleDeleteClick(selectedPost);
            setSelectedPost(null);
          }}
        />
      )}

      {/* Create Post Modal */}
      <CreatePartnerPostModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSubmit={onCreatePost}
        userProfile={userProfile}
        userId={userId}
      />

      <CreatePartnerPostModal
        open={Boolean(editingPost)}
        onClose={() => setEditingPost(null)}
        onSubmit={async (post) => {
          if (!editingPost) return { ok: false };
          if (!isOwnPost(editingPost)) return { ok: false };

          const result = await onUpdatePost(editingPost.id, post);
          if (result.ok) {
            setEditingPost(null);
          }
          return result;
        }}
        userProfile={userProfile}
        userId={userId}
        initialPost={editingPost}
      />

      {/* Delete confirmation dialog - no X, only Cancel button */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="sm:max-w-md" hideClose>
          <DialogHeader>
            <DialogTitle>{t('partner.deleteConfirmTitle')}</DialogTitle>
            <DialogDescription>
              {t('partner.deleteConfirmDescription')}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              {t('partner.cancel')}
            </Button>
            <Button variant="destructive" onClick={handleConfirmDelete}>
              {t('partner.delete')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
