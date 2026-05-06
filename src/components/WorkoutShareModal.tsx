import { useState, useEffect, useMemo, useRef, type ChangeEvent, type TouchEvent } from 'react';
import { Workout } from '@/types';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Share2, Download, ImageUp, Loader2, Check, Plus, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { generateWorkoutShareImage, saveImageToDevice } from '@/lib/shareImage';
import { extractMainWorkoutSteps, formatWorkoutDate } from '@/lib/shareWorkout';
import { dayMap } from '@/lib/translationMaps';

interface WorkoutShareModalProps {
  workout: Workout;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  translateTitle: (title: string) => string;
  translateDay: (day: string) => string;
}

export function WorkoutShareModal({ 
  workout, 
  open, 
  onOpenChange,
  translateTitle,
  translateDay
}: WorkoutShareModalProps) {
  const { t, language } = useLanguage();
  const lastPreviewTouchEndRef = useRef(0);
  
  // Share state
  const [shareImage, setShareImage] = useState<string | null>(null);
  const [backgroundImage, setBackgroundImage] = useState<string | null>(null);
  const [backgroundFileName, setBackgroundFileName] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight'>('topLeft');
  const [textColor, setTextColor] = useState<'white' | 'black'>('white');
  const [fontSize, setFontSize] = useState<'small' | 'medium' | 'large'>('medium');
  const [editableTitle, setEditableTitle] = useState('');
  const [editableDate, setEditableDate] = useState('');
  const [editableSteps, setEditableSteps] = useState<string[]>([]);
  const [tempTitle, setTempTitle] = useState('');
  const [tempDate, setTempDate] = useState('');
  const [tempSteps, setTempSteps] = useState<string[]>([]);
  const [showEditDialog, setShowEditDialog] = useState(false);

  // Memoized share data
  const shareData = useMemo(() => ({
    dateLabel: formatWorkoutDate(workout, translateDay, language),
    title: translateTitle(workout.title),
    steps: extractMainWorkoutSteps(workout, t, language),
  }), [workout, t, translateTitle, translateDay, language]);

  // Initialize editable text when modal opens
  useEffect(() => {
    if (!open) return;
    
    setEditableTitle(shareData.title);
    setEditableDate(shareData.dateLabel);
    setEditableSteps([...shareData.steps]);
  }, [shareData, open]);

  // Handle background image upload
  const handleBackgroundChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      setBackgroundFileName('');
      setBackgroundImage(null);
      return;
    }
    
    setBackgroundFileName(file.name);
    
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setBackgroundImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Open edit dialog and initialize temp values
  const handleOpenEditDialog = () => {
    setTempTitle(editableTitle);
    setTempDate(editableDate);
    setTempSteps([...editableSteps]);
    setShowEditDialog(true);
  };

  const handleStepChange = (index: number, value: string) => {
    setTempSteps((currentSteps) => {
      const nextSteps = [...currentSteps];
      nextSteps[index] = value;
      return nextSteps;
    });
  };

  const handleAddStep = () => {
    setTempSteps((currentSteps) => [...currentSteps, '']);
  };

  const handleRemoveStep = (index: number) => {
    setTempSteps((currentSteps) => {
      if (currentSteps.length <= 1) {
        return [''];
      }

      return currentSteps.filter((_, currentIndex) => currentIndex !== index);
    });
  };

  // Apply changes from temp values and regenerate image
  const handleApplyChanges = () => {
    setEditableTitle(tempTitle);
    setEditableDate(tempDate);
    setEditableSteps(tempSteps);
    setShowEditDialog(false);
  };

  // Handle modal open/close with state reset
  const handleModalChange = (newOpen: boolean) => {
    onOpenChange(newOpen);
    if (!newOpen) {
      // Reset all state when closing
      setShareImage(null);
      setBackgroundImage(null);
      setBackgroundFileName('');
      setIsGenerating(false);
      setSelectedTemplate('topLeft');
      setTextColor('white');
      setFontSize('medium');
      setEditableTitle('');
      setEditableDate('');
      setEditableSteps([]);
      setShowEditDialog(false);
    }
  };

  const handlePreviewTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const now = Date.now();
    const timeSinceLastTouch = now - lastPreviewTouchEndRef.current;

    if (timeSinceLastTouch > 0 && timeSinceLastTouch < 300) {
      event.preventDefault();
    }

    lastPreviewTouchEndRef.current = now;
  };

  // Auto-generate image when modal opens or visual settings change
  // Regenerates after text edits are applied (not during typing)
  useEffect(() => {
    if (!open || editableSteps.length === 0) return;
    
    // Skip regeneration while editing
    if (showEditDialog) return;
    
    handleGenerateImage(true); // silent regeneration
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, backgroundImage, selectedTemplate, textColor, fontSize, editableTitle, editableDate, editableSteps, showEditDialog]);

  // Generate share image with current settings
  const handleGenerateImage = async (silent = false) => {
    // Filter out empty steps
    const validSteps = editableSteps.filter(step => step.trim().length > 0);
    
    if (!silent) {
      setIsGenerating(true);
    }
    
    try {
      const imageDataUrl = await generateWorkoutShareImage({
        width: 1080,
        height: 1440,
        workoutTitle: editableTitle,
        dateLabel: editableDate,
        steps: validSteps,
        backgroundImage,
        logoUrl: '/hyxpert_logo.jpeg',
        template: selectedTemplate,
        textColor: textColor,
        fontSize: fontSize,
      });
      
      setShareImage(imageDataUrl);
    } catch (error) {
      console.error('Failed to generate share image:', error);
    } finally {
      if (!silent) {
        setIsGenerating(false);
      }
    }
  };

  // Save share image to device
  const handleSaveImage = async () => {
    if (!shareImage) return;
    setIsSaving(true);
    setSaveMessage(null);
    try {
      await saveImageToDevice(shareImage, `hyrox-workout-${Date.now()}.jpg`);
      setSaveMessage(t('share.saved'));
    } catch (e) {
      console.error('Failed to save image to device', e);
      setSaveMessage(t('share.saveFailed'));
    } finally {
      setIsSaving(false);
      // Clear the message after 3s
      setTimeout(() => setSaveMessage(null), 3000);
    }
  };

  return (
    <>
      {/* Share Modal */}
      <Dialog open={open} onOpenChange={handleModalChange}>
        <DialogContent
          className="sm:max-w-lg p-0 gap-0 overflow-hidden max-h-[100dvh] h-[100dvh] sm:h-auto sm:max-h-[90vh] flex flex-col safe-area touch-manipulation"
        >
          {/* Header */}
          <DialogHeader className="px-5 pt-4 pb-3">
            <DialogTitle className="text-lg">{t('workout.shareTitle')}</DialogTitle>
          </DialogHeader>

          {/* Main Image Display - Garmin Style */}
          <div
            className="relative bg-black flex-1 overflow-y-auto flex items-center justify-center"
            onTouchEnd={handlePreviewTouchEnd}
          >
            {isGenerating ? (
              <div className="w-full flex items-center justify-center">
                <div className="text-center space-y-3">
                  <Loader2 className="w-8 h-8 mx-auto animate-spin text-primary" />
                  <p className="text-sm text-muted-foreground">{t('workout.shareGenerating')}</p>
                </div>
              </div>
            ) : shareImage ? (
              <>
                <div className="relative w-full h-full flex items-center justify-center">
                  <img 
                    src={shareImage} 
                    alt={t('workout.sharePreviewAlt')} 
                    className="w-full h-full object-contain cursor-pointer" 
                    onClick={handleOpenEditDialog}
                  />
                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 px-3 py-1 bg-black/60 backdrop-blur-sm rounded-full text-xs text-white/80">
                    {t('share.tapToEditText')}
                  </div>
                </div>
                {showEditDialog && (
                  <div className="absolute inset-0 bg-black/80 flex items-center justify-center p-6" onClick={() => setShowEditDialog(false)}>
                    <div className="bg-background rounded-lg p-6 space-y-4 w-full max-w-sm max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                      <h3 className="font-semibold text-lg">{t('share.editTextTitle')}</h3>
                      <div className="space-y-3">
                        <div>
                          <Label className="text-xs text-muted-foreground">{t('share.titleLabel')}</Label>
                          <Input
                            value={tempTitle}
                            onChange={(e) => setTempTitle(e.target.value)}
                            className="mt-1 text-base"
                            placeholder={t('share.titlePlaceholder')}
                          />
                        </div>
                        <div>
                          <Label className="text-xs text-muted-foreground">{t('share.dateLabel')}</Label>
                          <Input
                            value={tempDate}
                            onChange={(e) => setTempDate(e.target.value)}
                            className="mt-1 text-base"
                            placeholder={t('share.datePlaceholder')}
                          />
                        </div>
                        <div>
                          <div className="mb-2 flex items-center justify-between gap-3">
                            <Label className="text-xs text-muted-foreground block">{t('share.workoutSteps')}</Label>
                            <Button type="button" variant="outline" size="sm" className="h-8 gap-1 px-2" onClick={handleAddStep}>
                              <Plus className="h-3.5 w-3.5" />
                              {t('share.addStep')}
                            </Button>
                          </div>
                          <div className="space-y-2 max-h-48 overflow-y-auto">
                            {tempSteps.map((step, index) => (
                              <div key={index} className="flex items-center gap-2">
                                <Input
                                  value={step}
                                  onChange={(e) => handleStepChange(index, e.target.value)}
                                  className="text-base"
                                  placeholder={t('share.stepPlaceholder', { n: index + 1 })}
                                />
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  className="h-10 w-10 shrink-0"
                                  onClick={() => handleRemoveStep(index)}
                                  aria-label={t('share.removeStep')}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div>
                          <Label className="text-xs text-muted-foreground mb-2 block">{t('share.fontSize')}</Label>
                          <div className="flex gap-2">
                            <button
                              onClick={() => setFontSize('small')}
                              className={cn(
                                'flex-1 py-2 rounded-lg border-2 transition-all text-sm font-medium',
                                fontSize === 'small' ? 'border-primary bg-primary/10' : 'border-border hover:border-border/80'
                              )}
                            >
                              {t('share.small')}
                            </button>
                            <button
                              onClick={() => setFontSize('medium')}
                              className={cn(
                                'flex-1 py-2 rounded-lg border-2 transition-all text-sm font-medium',
                                fontSize === 'medium' ? 'border-primary bg-primary/10' : 'border-border hover:border-border/80'
                              )}
                            >
                              {t('share.medium')}
                            </button>
                            <button
                              onClick={() => setFontSize('large')}
                              className={cn(
                                'flex-1 py-2 rounded-lg border-2 transition-all text-sm font-medium',
                                fontSize === 'large' ? 'border-primary bg-primary/10' : 'border-border hover:border-border/80'
                              )}
                            >
                              {t('share.large')}
                            </button>
                          </div>
                        </div>
                      </div>
                      <Button className="w-full" onClick={handleApplyChanges}>
                        {t('share.done')}
                      </Button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="w-full flex items-center justify-center">
                <div className="text-center space-y-3">
                  <Share2 className="w-8 h-8 mx-auto text-muted-foreground/50" />
                  <p className="text-sm text-muted-foreground">{t('workout.shareNoSteps')}</p>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Actions - Compact Layout */}
          <div className="px-4 sm:px-6 py-3 sm:py-4 space-y-2 sm:space-y-3 bg-background flex-shrink-0">
            {/* Row: Left Column (Color + Upload) + Right (Templates) */}
            <div className="flex gap-2 w-full">
              {/* Left Column: Color Toggle + Upload Image */}
              <div className="flex flex-col gap-2 flex-shrink-0" style={{ width: '70px' }}>
                {/* Color Toggle Button - Cycles through white/black */}
                <button
                  onClick={() => setTextColor(prev => prev === 'white' ? 'black' : 'white')}
                  className={cn(
                    'flex-1 rounded-lg border-2 transition-all flex items-center justify-center gap-1.5 py-2',
                    'border-primary bg-primary/10'
                  )}
                >
                  <div className={cn(
                    'w-3 h-3 rounded-full border',
                    textColor === 'white' ? 'bg-white border-gray-300' : 'bg-black border-gray-300'
                  )} />
                  <span className="text-[10px] sm:text-xs font-medium">{textColor === 'white' ? t('share.white') : t('share.black')}</span>
                </button>

                {/* Upload Background Button */}
                <Input
                  id="share-bg-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleBackgroundChange}
                  className="hidden"
                />
                <Label
                  htmlFor="share-bg-upload"
                  className="flex-1 flex flex-col items-center justify-center gap-1 px-2 py-2 border-2 border-border rounded-lg cursor-pointer hover:bg-secondary/50 transition-colors"
                >
                  <ImageUp className="w-4 h-4" />
                  <span className="text-[10px] text-center leading-tight">
                    {backgroundFileName ? t('share.change') : t('share.upload')}
                  </span>
                </Label>
              </div>

              {/* Right: Template Selection - Full-width grid */}
              <div className="flex-1 grid grid-cols-4 gap-1.5 sm:gap-2 min-w-0">
                <button
                  onClick={() => setSelectedTemplate('topLeft')}
                  className={cn(
                    'relative w-full aspect-[3/4] rounded-lg border-2 transition-all overflow-hidden',
                    selectedTemplate === 'topLeft' ? 'border-primary ring-2 ring-primary/20' : 'border-border/50 hover:border-border'
                  )}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-gray-900 to-gray-800 flex flex-col items-start justify-start p-1.5">
                    <div className="text-left w-full">
                      <div className="text-[5px] font-bold text-white leading-tight">{t('share.titleLabel')}</div>
                      <div className="text-[3px] text-white/60 mt-0.5">{t('share.dateLabel')}</div>
                      <div className="mt-1 space-y-0.5">
                        <div className="h-0.5 w-8 bg-white/30 rounded" />
                        <div className="h-0.5 w-6 bg-white/30 rounded" />
                      </div>
                    </div>
                  </div>
                </button>
                <button
                  onClick={() => setSelectedTemplate('topRight')}
                  className={cn(
                    'relative w-full aspect-[3/4] rounded-lg border-2 transition-all overflow-hidden',
                    selectedTemplate === 'topRight' ? 'border-primary ring-2 ring-primary/20' : 'border-border/50 hover:border-border'
                  )}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-gray-900 to-gray-800 flex flex-col items-end justify-start p-1.5">
                    <div className="text-right w-full">
                      <div className="text-[5px] font-bold text-white leading-tight">{t('share.titleLabel')}</div>
                      <div className="text-[3px] text-white/60 mt-0.5">{t('share.dateLabel')}</div>
                      <div className="mt-1 space-y-0.5 flex flex-col items-end">
                        <div className="h-0.5 w-8 bg-white/30 rounded" />
                        <div className="h-0.5 w-6 bg-white/30 rounded" />
                      </div>
                    </div>
                  </div>
                </button>
                <button
                  onClick={() => setSelectedTemplate('bottomLeft')}
                  className={cn(
                    'relative w-full aspect-[3/4] rounded-lg border-2 transition-all overflow-hidden',
                    selectedTemplate === 'bottomLeft' ? 'border-primary ring-2 ring-primary/20' : 'border-border/50 hover:border-border'
                  )}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-gray-900 to-gray-800 flex flex-col items-start justify-end p-1.5">
                    <div className="text-left w-full">
                      <div className="text-[5px] font-bold text-white leading-tight">{t('share.titleLabel')}</div>
                      <div className="text-[3px] text-white/60 mt-0.5">{t('share.dateLabel')}</div>
                      <div className="mt-1 space-y-0.5">
                        <div className="h-0.5 w-8 bg-white/30 rounded" />
                        <div className="h-0.5 w-6 bg-white/30 rounded" />
                      </div>
                    </div>
                  </div>
                </button>
                <button
                  onClick={() => setSelectedTemplate('bottomRight')}
                  className={cn(
                    'relative w-full aspect-[3/4] rounded-lg border-2 transition-all overflow-hidden',
                    selectedTemplate === 'bottomRight' ? 'border-primary ring-2 ring-primary/20' : 'border-border/50 hover:border-border'
                  )}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-gray-900 to-gray-800 flex flex-col items-end justify-end p-1.5">
                    <div className="text-right w-full">
                      <div className="text-[5px] font-bold text-white leading-tight">{t('share.titleLabel')}</div>
                      <div className="text-[3px] text-white/60 mt-0.5">{t('share.dateLabel')}</div>
                      <div className="mt-1 space-y-0.5 flex flex-col items-end">
                        <div className="h-0.5 w-8 bg-white/30 rounded" />
                        <div className="h-0.5 w-6 bg-white/30 rounded" />
                      </div>
                    </div>
                  </div>
                </button>
              </div>
            </div>

            <Button
              className="w-full relative overflow-hidden"
              size="lg"
              onClick={handleSaveImage}
              disabled={!shareImage || isGenerating || isSaving}
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {t('workout.shareGenerating')}
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 mr-2" />
                  {t('workout.shareSave')}
                </>
              )}
            </Button>

            <AnimatePresence>
              {saveMessage && (
                <motion.div 
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="mt-3 flex items-center justify-center"
                >
                  <div className={cn(
                    "px-4 py-2 rounded-full border shadow-sm flex items-center space-x-2",
                    saveMessage.includes('Failed') || saveMessage.includes('失败') 
                      ? "bg-destructive/10 border-destructive/20 text-destructive"
                      : "bg-primary/10 border-primary/20 text-primary"
                  )}>
                    {saveMessage.includes('Failed') || saveMessage.includes('失败') ? (
                      <div className="w-1.5 h-1.5 rounded-full bg-destructive animate-pulse" />
                    ) : (
                      <Check className="w-4 h-4" />
                    )}
                    <span className="text-sm font-medium">{saveMessage}</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
