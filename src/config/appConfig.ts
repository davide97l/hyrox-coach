// Central place for global constants so limits stay easy to adjust.
export const APP_NAME = 'HyXpert';
export const APP_NAME_PRO = `${APP_NAME} Pro`;
export const MAX_ACTIVE_PLANS = 3;

// When true: hide the country selector on the mobile sign-in screen and default
// the selected country to China (ISO2 `CN`). This is useful for markets where
// nearly all users are in one country and simplifies the sign-in flow.
export const HIDE_PHONE_COUNTRY_SELECTION = true;
export const DEFAULT_PHONE_COUNTRY_ISO2 = 'CN';

// When true: hide the email sign-in option in the Auth screen.
// Useful for markets or builds that only support phone-based auth.
export const HIDE_EMAIL_LOGIN = false;

// RevenueCat
// Prefer setting this via `VITE_REVENUECAT_API_KEY` in `.env` for production builds.
export const REVENUECAT_API_KEY =
	import.meta.env.VITE_REVENUECAT_API_KEY || 'appl_BFnKZkwSbODVQnWRnwGqkbdTkUV';

// Must match the Entitlement identifier configured in the RevenueCat dashboard.
export const REVENUECAT_ENTITLEMENT_PRO = 'HyXpert PRO';

// Offering configured in RevenueCat.
export const REVENUECAT_OFFERING_IDENTIFIER = 'monthly_subscription';
