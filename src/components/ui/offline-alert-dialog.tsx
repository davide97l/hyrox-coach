import * as React from "react";
import { AlertDialog, AlertDialogAction, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useLanguage } from "@/contexts/LanguageContext";

/**
 * Types of offline dialog messages
 */
type OfflineDialogType = 'feature' | 'subscribe' | 'auth';

/**
 * Props for the OfflineAlertDialog component
 */
interface OfflineAlertDialogProps {
  /** Whether the dialog is open */
  open: boolean;
  /** Callback when the dialog open state changes */
  onOpenChange: (open: boolean) => void;
  /** Type of message to display */
  type: OfflineDialogType;
}

/**
 * Reusable offline alert dialog component
 * 
 * Shows different messages based on the context:
 * - 'feature': Subscription required for premium features
 * - 'subscribe': Network error during subscription attempts
 * - 'auth': Network error during sign-in attempts
 */
export function OfflineAlertDialog({ open, onOpenChange, type }: OfflineAlertDialogProps) {
  const { t } = useLanguage();

  const title = type === 'feature' ? t('subscription.requiredTitle') : t('subscription.offlineTitle');

  const description = (() => {
    if (type === 'feature') return t('subscription.requiredDesc');
    if (type === 'subscribe') return t('subscription.offlineSubscribeDesc');
    return t('auth.offlineDesc');
  })();

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>
            {description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="sm:justify-center">
          <AlertDialogAction onClick={() => onOpenChange(false)}>
            OK
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}