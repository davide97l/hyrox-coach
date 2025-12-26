import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import { PlanCreationForm } from '@/components/PlanCreationForm';
import { SavedTrainingPlan, TrainingPlanConfig, UserProfile, TrainingPlan } from '@/types/training';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { Plus, Calendar, Trash2, Check } from 'lucide-react';

interface PlansViewProps {
  profile: UserProfile;
  savedPlans: SavedTrainingPlan[];
  activePlanId: string | null;
  onCreatePlan: (config: TrainingPlanConfig) => void;
  onSelectPlan: (planId: string) => void;
  onDeletePlan: (planId: string) => void;
}

export function PlansView({ 
  profile, 
  savedPlans, 
  activePlanId,
  onCreatePlan, 
  onSelectPlan,
  onDeletePlan 
}: PlansViewProps) {
  const { t } = useLanguage();
  const [showCreateForm, setShowCreateForm] = useState(savedPlans.length === 0);

  const handleCreatePlan = (config: TrainingPlanConfig) => {
    onCreatePlan(config);
    setShowCreateForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-2xl text-foreground">
          {t('plans.title')}
        </h2>
        {!showCreateForm && savedPlans.length > 0 && (
          <Button onClick={() => setShowCreateForm(true)} variant="outline" size="sm">
            <Plus className="w-4 h-4 mr-2" />
            {t('plans.new')}
          </Button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {showCreateForm ? (
          <motion.div
            key="form"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="gradient-card rounded-2xl border border-border/50 p-6 md:p-8 shadow-card"
          >
            <h3 className="font-heading text-xl text-foreground mb-6">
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
            className="space-y-4"
          >
            {savedPlans.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <p>{t('plans.empty')}</p>
              </div>
            ) : (
              savedPlans.map((plan) => (
                <motion.div
                  key={plan.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`gradient-card rounded-xl border p-4 md:p-6 shadow-card cursor-pointer transition-all ${
                    activePlanId === plan.id 
                      ? 'border-primary ring-2 ring-primary/20' 
                      : 'border-border/50 hover:border-primary/50'
                  }`}
                  onClick={() => onSelectPlan(plan.id)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-heading text-lg text-foreground">{plan.name}</h3>
                        {activePlanId === plan.id && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs">
                            <Check className="w-3 h-3" />
                            {t('plans.active')}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          {format(plan.raceDate, 'PPP')}
                        </span>
                        <span>
                          {plan.weeks.length} {t('plans.weeksLabel')}
                        </span>
                        <span className="capitalize">
                          {plan.config.category}
                        </span>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground hover:text-destructive"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeletePlan(plan.id);
                      }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </motion.div>
              ))
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
