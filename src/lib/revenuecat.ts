import { Capacitor } from '@capacitor/core';
import {
  LOG_LEVEL,
  Purchases,
  type CustomerInfo,
} from '@revenuecat/purchases-capacitor';
import {
  PAYWALL_RESULT,
  RevenueCatUI,
  type PaywallResult,
} from '@revenuecat/purchases-capacitor-ui';
import {
  REVENUECAT_API_KEY,
  REVENUECAT_ENTITLEMENT_PRO,
  REVENUECAT_OFFERING_IDENTIFIER,
} from '@/config/appConfig';

export function getErrorMessage(err: unknown, fallback = 'Something went wrong'): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === 'string' && err) return err;
  try {
    return JSON.stringify(err);
  } catch {
    return fallback;
  }
}

export type RevenueCatState = {
  configured: boolean;
  isNative: boolean;
  customerInfo: CustomerInfo | null;
  isPro: boolean;
};

export function isRevenueCatSupported(): boolean {
  // RevenueCat purchases + UI are only supported on device builds.
  return Capacitor.isNativePlatform();
}

export function isProFromCustomerInfo(
  customerInfo: CustomerInfo | null,
  entitlementId: string = REVENUECAT_ENTITLEMENT_PRO,
): boolean {
  if (!customerInfo) return false;
  // entitlements.active is a map of entitlementIdentifier -> EntitlementInfo
  // In JS, it's typically an object keyed by identifier.
  const active = (customerInfo.entitlements?.active ?? null) as unknown as
    | Record<string, unknown>
    | null;
  return Boolean(active?.[entitlementId]);
}

export async function configureRevenueCat(options?: { appUserId?: string | null }) {
  if (!isRevenueCatSupported()) {
    return;
  }

  const level = import.meta.env.DEV ? LOG_LEVEL.DEBUG : LOG_LEVEL.INFO;
  await Purchases.setLogLevel({ level });

  await Purchases.configure({
    apiKey: REVENUECAT_API_KEY,
    appUserID: options?.appUserId ?? null,
  });
}

export async function getCustomerInfoSafe(): Promise<CustomerInfo | null> {
  if (!isRevenueCatSupported()) return null;
  // Use fetch policy to force latest data when available in the SDK; fall back to default.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const result = await (Purchases.getCustomerInfo as any)({ fetchPolicy: 'fetchCurrent' }).catch(
    () => Purchases.getCustomerInfo(),
  );
  return result.customerInfo ?? null;
}

export async function restorePurchasesSafe(): Promise<CustomerInfo | null> {
  if (!isRevenueCatSupported()) return null;
  // restorePurchases is available on native; typings may not surface it directly
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const result = await (Purchases as any).restorePurchases();
  const info = (result as { customerInfo?: CustomerInfo | null } | null)?.customerInfo ?? null;
  return info;
}

export async function addCustomerInfoListener(
  onUpdate: (info: CustomerInfo) => void,
): Promise<() => Promise<void>> {
  if (!isRevenueCatSupported()) {
    return async () => {};
  }

  const listenerId = await Purchases.addCustomerInfoUpdateListener((result) => {
    // The listener receives { customerInfo: CustomerInfo }
    const info = (result as unknown as { customerInfo?: CustomerInfo })?.customerInfo ?? result;
    onUpdate(info as CustomerInfo);
  });
  return async () => {
    try {
      await Purchases.removeCustomerInfoUpdateListener({ listenerToRemove: listenerId });
    } catch {
      // ignore
    }
  };
}

export async function getOfferingsSafe(): Promise<unknown | null> {
  if (!isRevenueCatSupported()) return null;
  const offerings = await Purchases.getOfferings();
  return offerings;
}

type OfferingLike = {
  identifier?: string | null;
};

type OfferingsLike = {
  current?: OfferingLike | null;
  all?: Record<string, OfferingLike> | null;
};

type PresentPaywallOptions = Parameters<typeof RevenueCatUI.presentPaywall>[0];
type PresentPaywallIfNeededOptions = Parameters<typeof RevenueCatUI.presentPaywallIfNeeded>[0];

function pickOfferingFromOfferings(
  offerings: unknown,
  preferredIdentifier: string,
): OfferingLike | null {
  if (!offerings) return null;

  const all = (offerings as OfferingsLike | null)?.all;
  if (all && preferredIdentifier && all[preferredIdentifier]) {
    return all[preferredIdentifier];
  }

  const current = (offerings as OfferingsLike | null)?.current ?? null;
  if ((current as OfferingLike | null)?.identifier === preferredIdentifier) return current;

  return (current as OfferingLike | null) ?? null;
}

async function resolveOffering(options?: {
  offering?: unknown;
  offerings?: unknown;
}): Promise<OfferingLike | null> {
  if (options?.offering) return options.offering as OfferingLike;

  const offerings = options?.offerings ?? (await getOfferingsSafe());
  return pickOfferingFromOfferings(offerings, REVENUECAT_OFFERING_IDENTIFIER);
}

export async function presentPaywallSafe(options?: {
  offering?: unknown;
  offerings?: unknown;
}): Promise<PaywallResult | null> {
  if (!isRevenueCatSupported()) return null;

  const offering = await resolveOffering(options);

  const opts: PresentPaywallOptions | undefined = offering
    ? ({ offering } as unknown as PresentPaywallOptions)
    : undefined;

  return RevenueCatUI.presentPaywall(opts);
}

export async function presentPaywallIfNeededSafe(options: {
  requiredEntitlementIdentifier?: string;
  offering?: unknown;
  offerings?: unknown;
}): Promise<PaywallResult | null> {
  if (!isRevenueCatSupported()) return null;

  const requiredEntitlementIdentifier =
    options.requiredEntitlementIdentifier ?? REVENUECAT_ENTITLEMENT_PRO;

  const offering = await resolveOffering(options);

  const opts: PresentPaywallIfNeededOptions = {
    requiredEntitlementIdentifier,
  };

  if (offering) {
    opts.offering = offering as unknown as PresentPaywallIfNeededOptions['offering'];
  }

  return RevenueCatUI.presentPaywallIfNeeded(opts);
}

export function isPaywallSuccess(result: PaywallResult | null): boolean {
  if (!result) return false;
  return result.result === PAYWALL_RESULT.PURCHASED || result.result === PAYWALL_RESULT.RESTORED;
}
