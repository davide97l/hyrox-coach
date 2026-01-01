// Central place for global constants so limits stay easy to adjust.
export const APP_NAME = 'HyroXpert';
export const APP_NAME_PRO = `${APP_NAME} Pro`;
export const MAX_ACTIVE_PLANS = 3;

// RevenueCat
// Prefer setting this via `VITE_REVENUECAT_API_KEY` in `.env` for production builds.
export const REVENUECAT_API_KEY =
	import.meta.env.VITE_REVENUECAT_API_KEY || 'appl_BFnKZkwSbODVQnWRnwGqkbdTkUV';

// Must match the Entitlement identifier configured in the RevenueCat dashboard.
export const REVENUECAT_ENTITLEMENT_PRO = 'HyroXpert Pro';

// Offering configured in RevenueCat.
export const REVENUECAT_OFFERING_IDENTIFIER = 'monthly_subscription';
