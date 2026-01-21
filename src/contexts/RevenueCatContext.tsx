import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { CustomerInfo } from '@revenuecat/purchases-capacitor';
import {
  addCustomerInfoListener,
  configureRevenueCat,
  getErrorMessage,
  getCustomerInfoSafe,
  getOfferingsSafe,
  isPaywallSuccess,
  isProFromCustomerInfo,
  isRevenueCatSupported,
  presentPaywallIfNeededSafe,
  presentPaywallSafe,
  restorePurchasesSafe,
} from '@/lib/revenuecat';
import { PAYWALL_RESULT } from '@revenuecat/purchases-capacitor-ui';
import { REVENUECAT_ENTITLEMENT_PRO } from '@/config/appConfig';
import { isAdminAccount } from '@/config/adminAccounts';
import { useAuth } from '@/contexts/AuthContext';

type RevenueCatContextValue = {
  supported: boolean;
  configured: boolean;
  loading: boolean;
  initError: string | null;
  customerInfo: CustomerInfo | null;
  offerings: unknown | null;
  isPro: boolean;
  refresh: () => Promise<void>;
  presentPaywall: () => Promise<{ purchasedOrRestored: boolean }>;
  presentPaywallIfNeeded: () => Promise<{ purchasedOrRestored: boolean; wasPresented: boolean }>;
};

const RevenueCatContext = createContext<RevenueCatContextValue | null>(null);

export function RevenueCatProvider({ children }: { children: ReactNode }) {
  const { email, phone } = useAuth();
  const supported = isRevenueCatSupported();
  const [configured, setConfigured] = useState(false);
  const [loading, setLoading] = useState(false);
  const [customerInfo, setCustomerInfo] = useState<CustomerInfo | null>(null);
  const [offerings, setOfferings] = useState<unknown | null>(null);
  const [initError, setInitError] = useState<string | null>(null);
  const initializedRef = useRef(false);

  const isPro = useMemo(
    () => isProFromCustomerInfo(customerInfo, REVENUECAT_ENTITLEMENT_PRO) || isAdminAccount({ email, phone }),
    [customerInfo, email, phone],
  );

  const refresh = async () => {
    if (!supported) return;
    setLoading(true);
    try {
      const [info, offs] = await Promise.all([getCustomerInfoSafe(), getOfferingsSafe()]);
      setCustomerInfo(info);
      setOfferings(offs);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!supported) return;
    if (initializedRef.current) return;
    initializedRef.current = true;

    let removeListener: (() => Promise<void>) | null = null;

    (async () => {
      setLoading(true);
      try {
        setInitError(null);
        await configureRevenueCat();
        setConfigured(true);

        removeListener = await addCustomerInfoListener((info) => {
          setCustomerInfo(info);
        });

        await refresh();
      } catch (e: unknown) {
        setConfigured(false);
        setInitError(getErrorMessage(e, 'Failed to initialize purchases'));
        // Keep this visible in native logs for debugging.
        console.error('[RevenueCat] init failed', e);
      } finally {
        setLoading(false);
      }
    })();

    return () => {
      if (removeListener) {
        removeListener();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supported]);

  const presentPaywall = async () => {
    const result = await presentPaywallSafe({ offerings });
    const resultCustomerInfo = (result as { customerInfo?: CustomerInfo | null } | null)?.customerInfo ?? null;
    const purchasedOrRestored = isPaywallSuccess(result);

    if (resultCustomerInfo) {
      setCustomerInfo(resultCustomerInfo);
    }

    if (result?.result === PAYWALL_RESULT.RESTORED && !resultCustomerInfo) {
      const restoredInfo = await restorePurchasesSafe();
      if (restoredInfo) {
        setCustomerInfo(restoredInfo);
      }
    }

    // Always refresh after paywall closes to ensure UI is in sync
    await refresh();
    return { purchasedOrRestored };
  };

  const presentPaywallIfNeeded = async () => {
    const result = await presentPaywallIfNeededSafe({
      requiredEntitlementIdentifier: REVENUECAT_ENTITLEMENT_PRO,
      offerings,
    });

    const resultCustomerInfo = (result as { customerInfo?: CustomerInfo | null } | null)?.customerInfo ?? null;
    const purchasedOrRestored = isPaywallSuccess(result);
    const wasPresented = Boolean(result);

    if (resultCustomerInfo) {
      setCustomerInfo(resultCustomerInfo);
    }

    if (result?.result === PAYWALL_RESULT.RESTORED && !resultCustomerInfo) {
      const restoredInfo = await restorePurchasesSafe();
      if (restoredInfo) {
        setCustomerInfo(restoredInfo);
      }
    }

    // Always refresh after paywall interaction to ensure UI is in sync
    if (wasPresented) {
      await refresh();
    }

    return { purchasedOrRestored, wasPresented };
  };

  const value: RevenueCatContextValue = {
    supported,
    configured,
    loading,
    initError,
    customerInfo,
    offerings,
    isPro,
    refresh,
    presentPaywall,
    presentPaywallIfNeeded,
  };

  return <RevenueCatContext.Provider value={value}>{children}</RevenueCatContext.Provider>;
}

export function useRevenueCat() {
  const ctx = useContext(RevenueCatContext);
  if (!ctx) {
    throw new Error('useRevenueCat must be used within RevenueCatProvider');
  }
  return ctx;
}
