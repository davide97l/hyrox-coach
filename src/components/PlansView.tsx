import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { format, differenceInDays } from 'date-fns';
import { zhCN, enUS } from 'date-fns/locale';
import { PlanCreationForm } from '@/components/PlanCreationForm';
import { SavedTrainingPlan, TrainingPlanConfig, UserProfile } from '@/types/training';
import { useLanguage } from '@/contexts/LanguageContext';
import { useRevenueCat } from '@/contexts/RevenueCatContext';
import { handlePlanCreation } from '@/config/features';
import { OfflineAlertDialog } from '@/components/ui/offline-alert-dialog';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Plus, Calendar, Trash2, Check, Trophy, ChevronDown, Archive, Play } from 'lucide-react';
import { classifyTrainingPlans } from '@/lib/planStatus';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CalendarView } from '@/components/CalendarView';

interface PlansViewProps {
  profile: UserProfile;
  savedPlans: SavedTrainingPlan[];
  activePlanId: string | null;
  onCreatePlan: (config: TrainingPlanConfig) => void;
  onSelectPlan: (planId: string) => void;
  onDeletePlan: (planId: string) => void;
  maxActivePlans: number;
}

export function PlansView({ 
  profile, 
  savedPlans, 
  activePlanId,
  onCreatePlan, 
  onSelectPlan,
  onDeletePlan,
  maxActivePlans,
}: PlansViewProps) {
  const { t, language } = useLanguage();
  const { isPro, presentPaywall } = useRevenueCat();
  const dateLocale = language === 'zh' ? zhCN : enUS;
  const [showCreateForm, setShowCreateForm] = useState(savedPlans.length === 0);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [limitDialogOpen, setLimitDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteCandidate, setDeleteCandidate] = useState<string | null>(null);
  const [offlineDialogOpen, setOfflineDialogOpen] = useState(false);
  const [expandedPlanId, setExpandedPlanId] = useState<string | null>(null);
  const isFirstPlan = savedPlans.length === 0;

  const { activePlans, archivedPlans } = useMemo(() => classifyTrainingPlans(savedPlans), [savedPlans]);
  const limitReached = activePlans.length >= maxActivePlans;

  useEffect(() => {
    if (limitReached) {
      setShowCreateForm(false);
    }
  }, [limitReached]);

  const handleNewPlanAttempt = async () => {
    if (limitReached) {
      setLimitDialogOpen(true);
      return;
    }
    
    await handlePlanCreation(
      isFirstPlan,
      isPro,
      () => setOfflineDialogOpen(true),
      presentPaywall,
      () => setShowCreateForm(true)
    );
  };

  const handleCreatePlan = (config: TrainingPlanConfig) => {
    onCreatePlan(config);
    setShowCreateForm(false);
  };

  const calculateProgress = (plan: SavedTrainingPlan) => {
    const today = new Date();
    const raceDate = new Date(plan.raceDate);
    const startDate = new Date(plan.createdAt);
    
    const totalDays = differenceInDays(raceDate, startDate);
    const daysElapsed = differenceInDays(today, startDate);
    const daysLeft = differenceInDays(raceDate, today);
    
    if (daysLeft <= 0) {
      return { progress: 100, daysLeft: 0, isCompleted: true, isRaceDay: daysLeft === 0 };
    }
    
    const progress = Math.min(100, Math.max(0, (daysElapsed / totalDays) * 100));
    return { progress, daysLeft, isCompleted: false, isRaceDay: false };
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-xl text-foreground">
          {t('plans.title')}
        </h2>
        {!showCreateForm && savedPlans.length > 0 && (
          <Button
            onClick={handleNewPlanAttempt}
            variant="outline"
            size="sm"
            className="h-8 text-xs"
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            {t('plans.new')}
          </Button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {showCreateForm && !limitReached ? (
          <motion.div
            key="form"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="gradient-card rounded-xl border border-border/50 p-4 shadow-card"
          >
            <h3 className="font-heading text-lg text-foreground mb-4">
              {t('plans.createNew')}
            </h3>
            <PlanCreationForm 
              onSubmit={handleCreatePlan} 
              onCancel={savedPlans.length > 0 ? () => setShowCreateForm(false) : undefined}
            />
          </motion.div>
        ) : (
          <motion.div
            key="list"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-3"
          >
            {activePlans.length === 0 && archivedPlans.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground space-y-4">
                <p className="text-sm">{t('plans.empty')}</p>
                <Button onClick={handleNewPlanAttempt} variant="default" size="sm">
                  <Plus className="w-4 h-4 mr-2" />
                  {t('plans.new')}
                </Button>
              </div>
            ) : (
              <>
                {/* Active Plans */}
                {activePlans.map((plan) => {
                  const { progress, daysLeft, isCompleted, isRaceDay } = calculateProgress(plan);
                  const isExpanded = expandedPlanId === plan.id;
                  
                  return (
                    <motion.div
                      key={plan.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`gradient-card rounded-xl border p-4 shadow-card cursor-pointer transition-all ${
                        activePlanId === plan.id 
                          ? 'border-primary ring-2 ring-primary/20' 
                          : 'border-border/50 hover:border-primary/50'
                      }`}
                      onClick={() => setExpandedPlanId(isExpanded ? null : plan.id)}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-heading text-base text-foreground truncate">{plan.name}</h3>
                            {activePlanId === plan.id && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs">
                                <Check className="w-3 h-3" />
                                {t('plans.active')}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground flex-wrap">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5" />
                              {format(new Date(plan.startDate), 'MMM d', { locale: dateLocale })} - {format(new Date(plan.raceDate), 'MMM d, yyyy', { locale: dateLocale })}
                            </span>
                            <span>
                              {plan.weeks.length} {t('plans.weeksLabel')}
                            </span>
                            <span className="capitalize">
                              {t(`form.category.${plan.config.category}`)}
                            </span>
                          </div>
                          
                          {/* Progress Section */}
                          <div className="mt-3 space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-muted-foreground">{t('plans.progress')}</span>
                              {isRaceDay ? (
                                <span className="flex items-center gap-1 text-primary font-medium">
                                  <Trophy className="w-3 h-3" />
                                  {t('plans.raceDay')}
                                </span>
                              ) : isCompleted ? (
                                <span className="text-green-500 font-medium">{t('plans.completed')}</span>
                              ) : (
                                <span className="text-muted-foreground">
                                  {t('plans.daysLeft', { n: daysLeft })}
                                </span>
                              )}
                            </div>
                            <Progress 
                              value={progress} 
                              className="h-2"
                            />
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          {activePlanId !== plan.id && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-muted-foreground hover:text-primary h-8 w-8 flex-shrink-0"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectPlan(plan.id);
                              }}
                              title={t('plans.selectActive')}
                            >
                              <Play className="w-4 h-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-muted-foreground hover:text-destructive h-8 w-8 flex-shrink-0"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteCandidate(plan.id);
                              setDeleteDialogOpen(true);
                            }}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>

                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="pt-6 border-t border-border/50 mt-4">
                              <CalendarView activePlan={plan} showTitle={false} />
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  );
                })}

                {/* Archive Section */}
                {archivedPlans.length > 0 && (
                  <Collapsible open={archiveOpen} onOpenChange={setArchiveOpen} className="mt-4">
                    <CollapsibleTrigger asChild>
                      <Button 
                        variant="ghost" 
                        className="w-full justify-between text-muted-foreground hover:text-foreground h-10"
                      >
                        <span className="flex items-center gap-2">
                          <Archive className="w-4 h-4" />
                          {t('plans.archive')} ({archivedPlans.length})
                        </span>
                        <ChevronDown className={`w-4 h-4 text-primary transition-transform ${archiveOpen ? 'rotate-180' : ''}`} />
                      </Button>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="space-y-3 mt-2">
                      {archivedPlans.map((plan) => {
                        const isExpanded = expandedPlanId === plan.id;
                        return (
                          <motion.div
                            key={plan.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="gradient-card rounded-xl border border-border/50 p-4 shadow-card opacity-75 cursor-pointer"
                            onClick={() => setExpandedPlanId(isExpanded ? null : plan.id)}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h3 className="font-heading text-base text-foreground truncate">{plan.name}</h3>
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-green-500/10 text-green-500 text-xs">
                                    <Check className="w-3 h-3" />
                                    {t('plans.completed')}
                                  </span>
                                </div>
                                <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground flex-wrap">
                                  <span className="flex items-center gap-1">
                                    <Calendar className="w-3.5 h-3.5" />
                                    {format(new Date(plan.startDate), 'MMM d', { locale: dateLocale })} - {format(new Date(plan.raceDate), 'MMM d, yyyy', { locale: dateLocale })}
                                  </span>
                                  <span>
                                    {plan.weeks.length} {t('plans.weeksLabel')}
                                  </span>
                                  <span className="capitalize">
                                    {t(`form.category.${plan.config.category}`)}
                                  </span>
                                </div>
                              </div>
                              <div className="flex items-center gap-1">
                                {activePlanId !== plan.id && (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="text-muted-foreground hover:text-primary h-8 w-8 flex-shrink-0"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onSelectPlan(plan.id);
                                    }}
                                    title={t('plans.selectActive')}
                                  >
                                    <Play className="w-4 h-4" />
                                  </Button>
                                )}
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="text-muted-foreground hover:text-destructive h-8 w-8 flex-shrink-0"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setDeleteCandidate(plan.id);
                                    setDeleteDialogOpen(true);
                                  }}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            </div>

                            <AnimatePresence>
                              {isExpanded && (
                                <motion.div
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: 'auto', opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  className="overflow-hidden"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <div className="pt-6 border-t border-border/50 mt-4">
                                    <CalendarView activePlan={plan} showTitle={false} />
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </motion.div>
                        );
                      })}
                    </CollapsibleContent>
                  </Collapsible>
                )}
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <Dialog open={limitDialogOpen} onOpenChange={setLimitDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('plans.limitDialogTitle')}</DialogTitle>
            <DialogDescription>
              {t('plans.limitDialogDescription', { n: maxActivePlans })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="default" onClick={() => setLimitDialogOpen(false)}>
              {t('plans.limitDialogClose')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('plans.deleteConfirmTitle')}</DialogTitle>
            <DialogDescription>
              {t('plans.deleteConfirmDescription')}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              {t('plans.deleteConfirmCancel')}
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (deleteCandidate) onDeletePlan(deleteCandidate);
                setDeleteDialogOpen(false);
                setDeleteCandidate(null);
              }}
              className="ml-2"
            >
              {t('plans.deleteConfirmConfirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      <OfflineAlertDialog 
        open={offlineDialogOpen} 
        onOpenChange={setOfflineDialogOpen}
        type="feature"
      />
    </div>
  );
}