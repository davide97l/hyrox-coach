import { motion } from 'framer-motion';
import * as React from 'react';
import { OnboardingForm } from '@/components/OnboardingForm';
import { UserProfile } from '@/types';
import { useLanguage } from '@/contexts/LanguageContext';
import { LanguageToggle } from '@/components/LanguageToggle';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useRevenueCat } from '@/contexts/RevenueCatContext';
import { FullScreenSheet } from '@/components/ui/fullscreen-sheet';
import { useToast } from '@/hooks/use-toast';
import { getErrorMessage } from '@/lib/revenuecat';
import { handleSubscription } from '@/config/features';
import { OfflineAlertDialog } from '@/components/ui/offline-alert-dialog';
import { Crown, Mail, MessageCircle, Trash2, Upload } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { saveUserState, type UserStateBlob } from '@/lib/cloud/userState';
import { normalizeProfileContact } from '@/lib/socialContacts';

interface ProfileViewProps {
  profile: UserProfile;
  onUpdate: (profile: UserProfile) => void;
  onResetOnboarding?: () => void;
}

export function ProfileView({ profile, onUpdate, onResetOnboarding }: ProfileViewProps) {
  const { t } = useLanguage();
  const { toast } = useToast();
  // toast removed: notifications suppressed per user request
  const rc = useRevenueCat();
  const { logout, supabaseJwt, phone, deleteAccount } = useAuth();
  const [offlineDialogOpen, setOfflineDialogOpen] = React.useState(false);
  const [optionsOpen, setOptionsOpen] = React.useState(false);
  const [socialOpen, setSocialOpen] = React.useState(false);
  const [faqOpen, setFaqOpen] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [contactEmail, setContactEmail] = React.useState(profile.contactEmail ?? '');
  const [contactWechat, setContactWechat] = React.useState(profile.contactWechat ?? '');
  const [contactXiaohongshu, setContactXiaohongshu] = React.useState(profile.contactXiaohongshu ?? '');
  const [contactDouyin, setContactDouyin] = React.useState(profile.contactDouyin ?? '');

  const handleOpenSocial = () => {
    setContactEmail(profile.contactEmail ?? '');
    setContactWechat(profile.contactWechat ?? '');
    setContactXiaohongshu(profile.contactXiaohongshu ?? '');
    setContactDouyin(profile.contactDouyin ?? '');
    setSocialOpen(true);
  };

  // Provide English fallbacks in case a translation key is missing so the FAQ never shows raw keys.
  const tr = (key: string, fallback: string) => {
    const val = t(key);
    return val === key ? fallback : val;
  };

  const optionalText = (value: string) => {
    const trimmed = value.trim();
    return trimmed || undefined;
  };

  const buildSocialProfile = (): UserProfile => {
    const nextContactXiaohongshu = contactXiaohongshu.trim()
      ? normalizeProfileContact('xiaohongshu', contactXiaohongshu) ?? profile.contactXiaohongshu
      : undefined;
    const nextContactDouyin = contactDouyin.trim()
      ? normalizeProfileContact('douyin', contactDouyin) ?? profile.contactDouyin
      : undefined;

    return {
      ...profile,
      contactEmail: optionalText(contactEmail),
      contactWechat: optionalText(contactWechat),
      contactXiaohongshu: nextContactXiaohongshu,
      contactDouyin: nextContactDouyin,
    };
  };

  const handleSaveSocial = () => {
    const nextProfile = buildSocialProfile();
    onUpdate(nextProfile);
    localStorage.setItem('hyrox-profile', JSON.stringify(nextProfile));

    if (supabaseJwt) {
      try {
        const savedPlansRaw = localStorage.getItem('hyrox-plans');
        const generatedRaw = localStorage.getItem('generated_workouts');
        const activePlan = localStorage.getItem('hyrox-active-plan');
        const blob: UserStateBlob = {
          profile: nextProfile,
          savedPlans: savedPlansRaw ? JSON.parse(savedPlansRaw) : [],
          activePlanId: activePlan,
          generatedWorkouts: generatedRaw ? JSON.parse(generatedRaw) : null,
        };
        saveUserState(phone || '', blob).catch((e) => console.error('[sync] social upload failed:', e));
      } catch (e) {
        console.error('[sync] social upload failed:', e);
      }
    }

    setSocialOpen(false);
  };

  const faqItems = [
    { id: 'personalization', q: tr('faq.q.personalization', 'How is the training personalized to myself?'), a: tr('faq.a.personalization', 'TODO') },
    { id: 'includedTraining', q: tr('faq.q.includedTraining', 'What kind of training are included?'), a: tr('faq.a.includedTraining', 'TODO') },
    { id: 'results', q: tr('faq.q.results', 'What results I can expect?'), a: tr('faq.a.results', 'TODO') },
    { id: 'periodization', q: tr('faq.q.periodization', 'How is training periodized?'), a: tr('faq.a.periodization', 'TODO') },
    { id: 'missSession', q: tr('faq.q.missSession', 'What if I miss training session'), a: tr('faq.a.missSession', "Life happens! If you miss a session, don't try to 'catch up' by doubling up. Simply skip it and continue with the next scheduled session. Prioritize quality days (threshold intervals and station work) over easy runs if you must choose. The program builds in enough volume that missing 1-2 sessions won't derail your progress.") },
    { id: 'adjustSchedule', q: tr('faq.q.adjustSchedule', 'Can I adjust the program to fit my schedule?'), a: tr('faq.a.adjustSchedule', "Yes, within reason. You can swap training days within the same week (e.g., move Monday's session to Tuesday), but maintain the easy/hard balance. Don't do two quality sessions back-to-back. Keep at least one easy day or rest day between threshold runs and heavy station work.") },
    { id: 'equipment', q: tr('faq.q.equipment', 'Do I need gym access? What equipment is required?'), a: tr('faq.a.equipment', "Yes, you'll need access to HYROX-specific equipment: sleds (push & pull), SkiErg, rowing machine, farmers carry handles/kettlebells, space for lunges, and wall balls. Most CrossFit boxes, functional fitness gyms, and dedicated HYROX facilities have all of this. If your gym is missing equipment (e.g., no SkiErg), you can substitute with assault bike or extra rowing.") },
    { id: 'injury', q: tr('faq.q.injury', 'What if I get injured during the program?'), a: tr('faq.a.injury', "First, consult a medical professional - we can't provide medical advice. Generally, if you have a minor injury, you can modify around it (e.g., upper body injury? Focus on running and sled work). For more serious issues, take time off to recover properly. The program structure will still work even if you have to pause for 1-2 weeks.") },
    { id: 'tooEasyHard', q: tr('faq.q.tooEasyHard', 'What if the program is too easy or too hard?'), a: tr('faq.a.tooEasyHard', "The program uses YOUR current fitness data (1k pace, station capacities) to set appropriate targets. If sessions feel too easy in Week 1-2, that's intentional - we're building your base. Intensity ramps up in the Build and Race Prep phases. If Week 1 already feels too hard, you may have overestimated your current fitness levels in the quiz.") },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-2xl text-foreground">
          {t('profile.title')}
        </h2>
        <LanguageToggle />
      </div>
      
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="gradient-card rounded-2xl border border-border/50 p-6 md:p-8 shadow-card"
      >
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            {rc.isPro && <Crown className="h-5 w-5 text-primary" />}
            <h3 className="font-heading text-xl text-foreground">{t('subscription.title')}</h3>
          </div>
          <p className="text-sm text-muted-foreground">
            {rc.isPro ? t('subscription.subscribedMessage') : t('subscription.subtitle')}
          </p>
        </div>

        <div className="mt-5 grid gap-3">
          {!rc.isPro && rc.supported && (
            <Button
              variant="hero"
              className="h-12 w-full font-heading"
              disabled={rc.loading || rc.isPro}
              onClick={() => handleSubscription(
                rc.isPro,
                () => setOfflineDialogOpen(true),
                rc.presentPaywall,
                (error) => {
                  // toast suppressed: log error instead
                  // previously showed a destructive toast with the error message
                  // toast({ title: t('subscription.toastErrorTitle'), description: getErrorMessage(error, t('subscription.toastErrorDesc')), variant: 'destructive' });
                  // For debugging only:
                  console.error('Subscription error:', getErrorMessage(error, t('subscription.toastErrorDesc')));
                }
              )}
            >
              {t('subscription.upgrade')}
            </Button>
          )}

          {!rc.supported && (
            <p className="text-xs text-muted-foreground">{t('subscription.nativeOnly')}</p>
          )}
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="gradient-card rounded-2xl border border-border/50 p-6 md:p-8 shadow-card"
      >
        <OnboardingForm onSubmit={onUpdate} initialProfile={profile} />
      </motion.div>

      <div className="flex flex-col gap-3">
        <Button variant="hero" size="lg" className="h-12 w-full font-heading" onClick={handleOpenSocial}>
          {tr('profile.social', 'Social')}
        </Button>

        <Button variant="hero" size="lg" className="h-12 w-full font-heading" onClick={() => setOptionsOpen(true)}>
          {tr('profile.options', 'Options')}
        </Button>

        {/* Workout timer moved into Options sheet (per user request) */}

        <Button variant="hero" size="lg" className="h-12 w-full font-heading" onClick={() => setFaqOpen(true)}>
          {tr('profile.faq', 'FAQ')}
        </Button>
      </div>

      <FullScreenSheet
        open={optionsOpen}
        onClose={() => setOptionsOpen(false)}
        title={tr('options.title', 'Options')}
      >
        <div className="space-y-4">
          <Button
            variant="hero"
            size="lg"
            className="h-12 w-full font-heading"
            disabled={uploading || !supabaseJwt}
            onClick={async () => {
              if (!supabaseJwt) return;
              setUploading(true);
              try {
                const savedPlansRaw = localStorage.getItem('hyrox-plans');
                const generatedRaw = localStorage.getItem('generated_workouts');
                const activePlan = localStorage.getItem('hyrox-active-plan');
                const blob: UserStateBlob = {
                  profile,
                  savedPlans: savedPlansRaw ? JSON.parse(savedPlansRaw) : [],
                  activePlanId: activePlan,
                  generatedWorkouts: generatedRaw ? JSON.parse(generatedRaw) : null,
                };
                await saveUserState(phone || '', blob);
                toast({ title: tr('options.uploadSuccess', 'Data uploaded successfully') });
              } catch {
                toast({ title: tr('options.uploadFail', 'Upload failed, please try again'), variant: 'destructive' });
              } finally {
                setUploading(false);
              }
            }}
          >
            <Upload className="mr-2 h-4 w-4" />
            {uploading ? tr('options.uploading', 'Uploading...') : tr('options.uploadData', 'Upload Data to Cloud')}
          </Button>

          <Button
            variant="hero"
            size="lg"
            className="h-12 w-full font-heading"
            onClick={() => {
              setOptionsOpen(false);
              navigate('/settings/workout-timer');
            }}
          >
            {tr('options.workoutTimer', 'Workout Timer')}
          </Button>

          <Button
            variant="hero"
            size="lg"
            className="h-12 w-full font-heading"
            onClick={async () => {
              setOptionsOpen(false);
              // Upload data to cloud before logout so it's available on next login
              if (supabaseJwt) {
                try {
                  const savedPlansRaw = localStorage.getItem('hyrox-plans');
                  const generatedRaw = localStorage.getItem('generated_workouts');
                  const activePlan = localStorage.getItem('hyrox-active-plan');
                  const blob: UserStateBlob = {
                    profile,
                    savedPlans: savedPlansRaw ? JSON.parse(savedPlansRaw) : [],
                    activePlanId: activePlan,
                    generatedWorkouts: generatedRaw ? JSON.parse(generatedRaw) : null,
                  };
                  await saveUserState(phone || '', blob);
                } catch (e) {
                  console.error('[sync] pre-logout upload failed:', e);
                }
              }
              onResetOnboarding?.(); // clear local React + localStorage state
              logout();              // sign out of Supabase
            }}
          >
            {tr('options.logout', 'Log out')}
          </Button>

          {/* Delete Account */}
          <Button
            variant="destructive"
            size="lg"
            className="h-12 w-full font-heading"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            {tr('options.deleteAccount', 'Delete Account')}
          </Button>

          <AlertDialog open={deleteOpen} onOpenChange={(open) => { if (!open && !deleting) setDeleteOpen(false); }}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle className="font-heading uppercase tracking-tight">
                  {tr('options.deleteConfirmTitle', 'Delete Your Account?')}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {tr('options.deleteConfirmDescription', 'This will permanently delete your account, profile, all training plans, and settings from our servers. This action cannot be undone.')}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={deleting} onClick={() => setDeleteOpen(false)}>
                  {tr('options.deleteConfirmCancel', 'Cancel')}
                </AlertDialogCancel>
                <AlertDialogAction
                  disabled={deleting}
                  onClick={async (e) => {
                    e.preventDefault();
                    setDeleting(true);
                    try {
                      await deleteAccount();
                      onResetOnboarding?.();
                      toast({ title: tr('options.deleteSuccess', 'Account deleted successfully') });
                    } catch {
                      setDeleting(false);
                      setDeleteOpen(false);
                      toast({ title: tr('options.deleteFail', 'Failed to delete account, please try again'), variant: 'destructive' });
                    }
                  }}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  {deleting ? tr('options.deleting', 'Deleting...') : tr('options.deleteConfirmFinal', 'Delete permanently')}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </FullScreenSheet>

      <FullScreenSheet
        open={socialOpen}
        onClose={handleSaveSocial}
        title={tr('profile.social', 'Social')}
      >
        <div className="space-y-5">
          <p className="text-sm text-muted-foreground">
            {tr('profile.socialDescription', 'Save contact methods here so partner posts can prefill them automatically.')}
          </p>

          <div className="space-y-4 rounded-2xl border border-border/40 bg-background/55 p-4">
            <div className="space-y-2">
              <Label htmlFor="profile-contact-email" className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {tr('profile.social.email', 'Email')}
              </Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="profile-contact-email"
                  type="email"
                  value={contactEmail}
                  onChange={(event) => setContactEmail(event.target.value)}
                  placeholder={tr('profile.social.emailPlaceholder', 'your@email.com')}
                  className="h-11 rounded-xl border-border/50 bg-background/80 pl-9 text-base"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="profile-contact-wechat" className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {tr('profile.social.wechat', 'WeChat ID')}
              </Label>
              <div className="relative">
                <MessageCircle className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="profile-contact-wechat"
                  value={contactWechat}
                  onChange={(event) => setContactWechat(event.target.value)}
                  placeholder={tr('profile.social.wechatPlaceholder', 'WeChat ID')}
                  className="h-11 rounded-xl border-border/50 bg-background/80 pl-9 text-base"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="profile-contact-xiaohongshu" className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {tr('profile.social.xiaohongshu', 'Xiaohongshu ID')}
              </Label>
              <div className="relative">
                <MessageCircle className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="profile-contact-xiaohongshu"
                  value={contactXiaohongshu}
                  onChange={(event) => setContactXiaohongshu(event.target.value)}
                  placeholder={tr('profile.social.xiaohongshuPlaceholder', 'Xiaohongshu ID')}
                  className="h-11 rounded-xl border-border/50 bg-background/80 pl-9 text-base"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="profile-contact-douyin" className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {tr('profile.social.douyin', 'Douyin ID')}
              </Label>
              <div className="relative">
                <MessageCircle className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="profile-contact-douyin"
                  value={contactDouyin}
                  onChange={(event) => setContactDouyin(event.target.value)}
                  placeholder={tr('profile.social.douyinPlaceholder', 'Douyin ID')}
                  className="h-11 rounded-xl border-border/50 bg-background/80 pl-9 text-base"
                />
              </div>
            </div>
          </div>

          <Button variant="hero" size="lg" className="h-12 w-full font-heading" onClick={handleSaveSocial}>
            {tr('profile.social.save', 'Save Social')}
          </Button>
        </div>
      </FullScreenSheet>

      <FullScreenSheet
        open={faqOpen}
        onClose={() => setFaqOpen(false)}
        title={tr('faq.title', 'FAQ')}
      >
        <ScrollArea className="h-full pr-1">
          <Accordion type="single" collapsible className="w-full">
            {faqItems.map((item) => (
              <AccordionItem key={item.id} value={item.id}>
                <AccordionTrigger className="text-left font-heading uppercase tracking-tight">
                  {item.q}
                </AccordionTrigger>
                <AccordionContent>
                  <p className="text-sm text-muted-foreground whitespace-pre-line">{item.a}</p>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </ScrollArea>
      </FullScreenSheet>
      
      <OfflineAlertDialog 
        open={offlineDialogOpen} 
        onOpenChange={setOfflineDialogOpen}
        type="subscribe"
      />
    </div>
  );
}
