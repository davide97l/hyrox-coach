import * as React from "react";
import { AlertDialog, AlertDialogAction, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useLanguage } from "@/contexts/LanguageContext";

/**
 * Types of offline dialog messages
 */
type OfflineDialogType = 'feature' | 'subscribe';

/**
 * Props for the OfflineAlertDialog component
 */
interface OfflineAlertDialogProps {
  /** Whether the dialog is open */
  open: boolean;
  /** Callback when the dialog open state changes */
  onOpenChange: (open: boolean) => void;
  /** Type of message to display - 'feature' for subscription required, 'subscribe' for offline subscription attempts */
  type: OfflineDialogType;
}

/**
 * Reusable offline alert dialog component
 * 
 * Shows different messages based on the context:
 * - 'feature': Subscription required for premium features
 * - 'subscribe': Network error during subscription attempts
 */
export function OfflineAlertDialog({ open, onOpenChange, type }: OfflineAlertDialogProps) {
  const { t } = useLanguage();
  
  // Select appropriate title and description based on dialog type
  const isSubscriptionAttempt = type === 'subscribe';
  const title = isSubscriptionAttempt
    ? t('subscription.offlineTitle')
    : t('subscription.requiredTitle');
    
  const description = isSubscriptionAttempt
    ? t('subscription.offlineSubscribeDesc')
    : t('subscription.requiredDesc');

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