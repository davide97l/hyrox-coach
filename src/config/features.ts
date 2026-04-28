/**
 * Feature access configuration for subscription tiers
 * 
 * This file defines which features are available to subscribed vs. non-subscribed users.
 * Update this configuration to easily manage feature access across the app.
 */

import { isOnline } from '@/lib/network';

const debugModeRawValue = import.meta.env.VITE_DEBUG_MODE;

export const isDebugMode = (): boolean => {
  if (typeof debugModeRawValue === 'boolean') {
    return debugModeRawValue;
  }

  if (typeof debugModeRawValue === 'string') {
    return ['true', '1', 'yes'].includes(debugModeRawValue.toLowerCase());
  }

  return false;
};

export const FEATURES = {
  /**
   * Features that require an active subscription
   */
  PREMIUM: {
    // Generate additional workout plans (after the initial onboarding plan)
    GENERATE_ADDITIONAL_PLANS: 'generate_additional_plans',
    
    // View detailed workout information and instructions
    VIEW_WORKOUT_DETAILS: 'view_workout_details',
    
    // Start and use the real-time workout player
    START_WORKOUT_PLAYER: 'start_workout_player',
  },

  /**
   * Features available to all users (free tier)
   */
  FREE: {
    // View the calendar page with workout schedule
    VIEW_CALENDAR: 'view_calendar',
    
    // View the workouts page with workout list
    VIEW_WORKOUTS: 'view_workouts',
    
    // View the plans page with training plans
    VIEW_PLANS: 'view_plans',
    
    // Generate the first workout plan during onboarding
    GENERATE_INITIAL_PLAN: 'generate_initial_plan',
  },
} as const;

/**
 * Helper function to check if a feature requires a subscription
 * @param feature - The feature identifier to check
 * @returns true if the feature requires a subscription
 */
export const isPremiumFeature = (feature: string): boolean => {
  return (Object.values(FEATURES.PREMIUM) as string[]).includes(feature);
};

/**
 * Helper function to check if a user has access to a feature
 * @param feature - The feature identifier to check
 * @param isSubscribed - Whether the user has an active subscription
 * @returns true if the user has access to the feature
 */
export const hasFeatureAccess = (feature: string, isSubscribed: boolean): boolean => {
  if (isDebugMode()) {
    return true;
  }

  // Free features are always accessible
  if ((Object.values(FEATURES.FREE) as string[]).includes(feature)) {
    return true;
  }
  
  // Premium features require subscription
  if ((Object.values(FEATURES.PREMIUM) as string[]).includes(feature)) {
    return isSubscribed;
  }
  
  // Unknown features default to requiring subscription
  return isSubscribed;
};

/**
 * Generic handler for premium feature access with offline detection
 * 
 * Handles the common flow for accessing premium features:
 * 1. Check if user has access to the feature
 * 2. If not, check network connectivity
 * 3. Show offline dialog or paywall accordingly
 * 4. Execute success callback if access is granted
 * 
 * @param feature - The feature identifier to check against FEATURES.PREMIUM
 * @param isPro - Whether the user has an active subscription
 * @param onOffline - Callback executed when user is offline and needs subscription
 * @param onPaywall - Callback to show RevenueCat paywall
 * @param onSuccess - Callback executed when user has feature access
 */
export const handlePremiumFeatureAccess = async (
  feature: string,
  isPro: boolean,
  onOffline: () => void,
  onPaywall: () => Promise<{ purchasedOrRestored: boolean }>,
  onSuccess: () => void,
  onError?: (error: unknown) => void,
) => {
  if (isDebugMode()) {
    onSuccess();
    return;
  }

  const canAccess = hasFeatureAccess(feature, isPro);
  
  if (!canAccess) {
    // Check if user is offline
    if (!isOnline()) {
      onOffline();
      return;
    }
    
    // Show RevenueCat paywall directly
    try {
      const { purchasedOrRestored } = await onPaywall();
      if (purchasedOrRestored) {
        onSuccess();
      }
    } catch (error: unknown) {
      onError?.(error);
    }
    return;
  }
  
  onSuccess();
};

/**
 * Handler for training plan creation with subscription and offline checks
 * 
 * The first plan is always free for onboarding purposes.
 * Additional plans require a Pro subscription.
 * 
 * @param isFirstPlan - Whether this is the user's first training plan (always allowed)
 * @param isPro - Whether the user has an active Pro subscription
 * @param onOffline - Callback when offline and subscription is required
 * @param onPaywall - Callback to present subscription paywall
 * @param onSuccess - Callback when plan creation is allowed
 */
export const handlePlanCreation = async (
  isFirstPlan: boolean,
  isPro: boolean,
  onOffline: () => void,
  onPaywall: () => Promise<{ purchasedOrRestored: boolean }>,
  onSuccess: () => void
) => {
  // First plan is always free
  if (isFirstPlan) {
    onSuccess();
    return;
  }
  
  await handlePremiumFeatureAccess(
    FEATURES.PREMIUM.GENERATE_ADDITIONAL_PLANS,
    isPro,
    onOffline,
    onPaywall,
    onSuccess
  );
};

/**
 * Handler for workout detail view access
 */
export const handleWorkoutDetailAccess = async (
  isPro: boolean,
  onOffline: () => void,
  onPaywall: () => Promise<{ purchasedOrRestored: boolean }>,
  onSuccess: () => void
) => {
  await handlePremiumFeatureAccess(
    FEATURES.PREMIUM.VIEW_WORKOUT_DETAILS,
    isPro,
    onOffline,
    onPaywall,
    onSuccess
  );
};

/**
 * Handler for workout player access
 */
export const handleWorkoutPlayerAccess = async (
  isPro: boolean,
  onOffline: () => void,
  onPaywall: () => Promise<{ purchasedOrRestored: boolean }>,
  onSuccess: () => void
) => {
  await handlePremiumFeatureAccess(
    FEATURES.PREMIUM.START_WORKOUT_PLAYER,
    isPro,
    onOffline,
    onPaywall,
    onSuccess
  );
};

/**
 * Handler for subscription upgrade attempts with offline and error handling
 * 
 * Manages the subscription flow:
 * 1. Skip if user is already Pro
 * 2. Check network connectivity
 * 3. Present paywall with error handling
 * 
 * @param isPro - Whether the user already has Pro subscription
 * @param onOffline - Callback when user is offline
 * @param onPaywall - Callback to present RevenueCat paywall
 * @param onError - Optional callback for handling paywall errors
 */
export const handleSubscription = async (
  isPro: boolean,
  onOffline: () => void,
  onPaywall: () => Promise<{ purchasedOrRestored: boolean }>,
  onError?: (error: unknown) => void
) => {
  if (isDebugMode()) {
    return;
  }

  // If already Pro, nothing to do
  if (isPro) return;

  // Check if user is offline
  if (!isOnline()) {
    onOffline();
    return;
  }

  try {
    await onPaywall();
  } catch (error: unknown) {
    onError?.(error);
  }
};
