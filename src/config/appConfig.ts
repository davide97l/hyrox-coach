// Central place for global constants so limits stay easy to adjust.
export const APP_NAME = 'HyXpert';
export const APP_NAME_PRO = `${APP_NAME} Pro`;
export const MAX_ACTIVE_PLANS = 3;

// When true: hide the country selector on the mobile sign-in screen and default
// the selected country to China (ISO2 `CN`). This is useful for markets where
// nearly all users are in one country and simplifies the sign-in flow.
export const HIDE_PHONE_COUNTRY_SELECTION = false;
export const DEFAULT_PHONE_COUNTRY_ISO2 = 'CN';

// When true: hide the email sign-in option in the Auth screen.
// Controlled via VITE_DISABLE_EMAIL_LOGIN env var (set to 'true' to disable).
export const HIDE_EMAIL_LOGIN = import.meta.env.VITE_DISABLE_EMAIL_LOGIN === 'true';

// RevenueCat
// RevenueCat API key must be provided via `VITE_REVENUECAT_API_KEY` in `.env`
// Do NOT hardcode production keys here. In dev, `VITE_DEBUG_MODE=true` allows
// running without the key (features disabled) and prints a warning.
export const REVENUECAT_API_KEY = import.meta.env.VITE_REVENUECAT_API_KEY as string | undefined;

if (!REVENUECAT_API_KEY) {
	const debug = import.meta.env.VITE_DEBUG_MODE === 'true';
	if (debug) {
		// eslint-disable-next-line no-console
		console.warn('VITE_REVENUECAT_API_KEY not set — RevenueCat features disabled in debug mode.');
	} else {
		throw new Error('Missing required environment variable VITE_REVENUECAT_API_KEY');
	}
}

// Must match the Entitlement identifier configured in the RevenueCat dashboard.
export const REVENUECAT_ENTITLEMENT_PRO = 'HyXpert PRO';

// Offering configured in RevenueCat.
export const REVENUECAT_OFFERING_IDENTIFIER = 'monthly_subscription';
