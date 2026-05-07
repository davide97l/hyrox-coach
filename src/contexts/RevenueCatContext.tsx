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
import { hasAdminAccountsConfigured } from '@/config/adminAccounts';
import { isDebugMode } from '@/config/features';
import { useAuth } from '@/contexts/AuthContext';
import { captureRevenueCatInteraction, captureRevenueCatIssue } from '../lib/sentry';

type RevenueCatContextValue = {
  supported: boolean;
  configured: boolean;
  loading: boolean;
  initError: string | null;
  customerInfo: CustomerInfo | null;
  offerings: unknown | null;
  isPro: boolean;
  hasFullAccessOverride: boolean;
  refresh: () => Promise<void>;
  presentPaywall: () => Promise<{ purchasedOrRestored: boolean }>;
  presentPaywallIfNeeded: () => Promise<{ purchasedOrRestored: boolean; wasPresented: boolean }>;
};

const RevenueCatContext = createContext<RevenueCatContextValue | null>(null);

export function RevenueCatProvider({ children }: { children: ReactNode }) {
  const { userId, authReady, isAdmin } = useAuth();
  const supported = isRevenueCatSupported();
  const [configured, setConfigured] = useState(false);
  const [loading, setLoading] = useState(false);
  const [customerInfo, setCustomerInfo] = useState<CustomerInfo | null>(null);
  const [offerings, setOfferings] = useState<unknown | null>(null);
  const [initError, setInitError] = useState<string | null>(null);
  const initializedRef = useRef(false);
  const configuredRef = useRef(configured);
  const loadingRef = useRef(loading);
  const offeringsRef = useRef<unknown | null>(offerings);
  const customerInfoRef = useRef<CustomerInfo | null>(customerInfo);
  const initErrorRef = useRef<string | null>(initError);
  const authReadyRef = useRef(authReady);
  const hasFullAccessOverride = isDebugMode() || isAdmin;
  const hasFullAccessOverrideRef = useRef(hasFullAccessOverride);

  useEffect(() => {
    configuredRef.current = configured;
  }, [configured]);

  useEffect(() => {
    loadingRef.current = loading;
  }, [loading]);

  useEffect(() => {
    offeringsRef.current = offerings;
  }, [offerings]);

  useEffect(() => {
    customerInfoRef.current = customerInfo;
  }, [customerInfo]);

  useEffect(() => {
    initErrorRef.current = initError;
  }, [initError]);

  useEffect(() => {
    authReadyRef.current = authReady;
  }, [authReady]);

  useEffect(() => {
    hasFullAccessOverrideRef.current = hasFullAccessOverride;
  }, [hasFullAccessOverride]);

  const isPro = useMemo(
    () => isProFromCustomerInfo(customerInfo, REVENUECAT_ENTITLEMENT_PRO) || hasFullAccessOverride,
    [customerInfo, hasFullAccessOverride],
  );

  const refresh = async () => {
    if (!supported) {
      captureRevenueCatInteraction('RevenueCat refresh skipped: unsupported platform', {
        stage: 'refresh',
        userId,
        supported,
      });
      return;
    }

    captureRevenueCatInteraction('RevenueCat refresh started', {
      stage: 'refresh',
      userId,
      supported,
      configured,
      loading,
      hasOfferings: Boolean(offerings),
      hasCustomerInfo: Boolean(customerInfo),
      initError,
    });

    setLoading(true);
    try {
      const [info, offs] = await Promise.all([getCustomerInfoSafe(), getOfferingsSafe()]);
      setCustomerInfo(info);
      setOfferings(offs);
      captureRevenueCatInteraction('RevenueCat refresh succeeded', {
        stage: 'refresh',
        userId,
        supported,
        configured,
        loading: false,
        hasOfferings: Boolean(offs),
        hasCustomerInfo: Boolean(info),
        initError,
      });
    } catch (e: unknown) {
      captureRevenueCatIssue('RevenueCat refresh failed', e, {
        stage: 'refresh',
        userId,
        supported,
        configured,
        loading: true,
        hasOfferings: Boolean(offerings),
        hasCustomerInfo: Boolean(customerInfo),
        initError,
      });
      throw e;
    } finally {
      setLoading(false);
    }
  };

  const waitForLoadingToFinish = async (timeoutMs = 5000) => {
    const startedAt = Date.now();

    while (loadingRef.current && Date.now() - startedAt < timeoutMs) {
      await new Promise((resolve) => window.setTimeout(resolve, 100));
    }

    return !loadingRef.current;
  };

  const waitForAuthReady = async (timeoutMs = 2500) => {
    if (authReadyRef.current || !hasAdminAccountsConfigured()) {
      return;
    }

    const startedAt = Date.now();

    while (!authReadyRef.current && Date.now() - startedAt < timeoutMs) {
      await new Promise((resolve) => window.setTimeout(resolve, 50));
    }
  };

  const shouldSkipPaywallForFullAccess = async (
    stage: 'paywall' | 'paywall_if_needed',
  ): Promise<boolean> => {
    if (!hasFullAccessOverrideRef.current) {
      await waitForAuthReady();
    }

    if (!hasFullAccessOverrideRef.current) {
      return false;
    }

    captureRevenueCatInteraction('RevenueCat paywall skipped: full-access account', {
      stage,
      userId,
      supported,
      configured: configuredRef.current,
      loading: loadingRef.current,
      hasOfferings: Boolean(offeringsRef.current),
      hasCustomerInfo: Boolean(customerInfoRef.current),
      initError: initErrorRef.current,
    });
    return true;
  };

  const ensurePaywallReady = async () => {
    if (!supported) {
      captureRevenueCatInteraction('RevenueCat paywall skipped: unsupported platform', {
        stage: 'paywall_ready_check',
        userId,
        supported,
      });
      return false;
    }

    if (loadingRef.current) {
      await waitForLoadingToFinish();
    }

    if (initErrorRef.current) {
      captureRevenueCatInteraction('RevenueCat paywall skipped: init error present', {
        stage: 'paywall_ready_check',
        userId,
        supported,
        configured: configuredRef.current,
        loading: loadingRef.current,
        hasOfferings: Boolean(offeringsRef.current),
        hasCustomerInfo: Boolean(customerInfoRef.current),
        initError: initErrorRef.current,
      });
      return false;
    }

    if (configuredRef.current) {
      return true;
    }

    setLoading(true);
    try {
      await configureRevenueCat();
      setConfigured(true);
      configuredRef.current = true;
      setInitError(null);
      initErrorRef.current = null;

      const [info, offs] = await Promise.all([getCustomerInfoSafe(), getOfferingsSafe()]);
      setCustomerInfo(info);
      customerInfoRef.current = info;
      setOfferings(offs);
      offeringsRef.current = offs;

      captureRevenueCatInteraction('RevenueCat paywall readiness recovered configuration', {
        stage: 'paywall_ready_check',
        userId,
        supported,
        configured: true,
        loading: false,
        hasOfferings: Boolean(offs),
        hasCustomerInfo: Boolean(info),
        initError: null,
      });
      return true;
    } catch (e: unknown) {
      const message = getErrorMessage(e, 'Failed to initialize purchases');
      setConfigured(false);
      configuredRef.current = false;
      setInitError(message);
      initErrorRef.current = message;
      captureRevenueCatIssue('RevenueCat paywall readiness failed', e, {
        stage: 'paywall_ready_check',
        userId,
        supported,
        configured: false,
        loading: true,
        hasOfferings: Boolean(offeringsRef.current),
        hasCustomerInfo: Boolean(customerInfoRef.current),
        initError: message,
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!supported) {
      captureRevenueCatInteraction('RevenueCat init skipped: unsupported platform', {
        stage: 'init',
        userId,
        supported,
      });
      return;
    }
    if (initializedRef.current) return;
    initializedRef.current = true;

    captureRevenueCatInteraction('RevenueCat init started', {
      stage: 'init',
      userId,
      supported,
      configured: false,
      loading,
      hasOfferings: Boolean(offerings),
      hasCustomerInfo: Boolean(customerInfo),
      initError,
    });

    let removeListener: (() => Promise<void>) | null = null;

    (async () => {
      setLoading(true);
      try {
        setInitError(null);
        await configureRevenueCat();
        setConfigured(true);
        captureRevenueCatInteraction('RevenueCat configured', {
          stage: 'init',
          userId,
          supported,
          configured: true,
          loading: true,
          hasOfferings: Boolean(offerings),
          hasCustomerInfo: Boolean(customerInfo),
        });

        removeListener = await addCustomerInfoListener((info) => {
          setCustomerInfo(info);
          captureRevenueCatInteraction('RevenueCat customer info listener updated', {
            stage: 'customer_info_listener',
            userId,
            supported,
            configured: true,
            loading: false,
            hasOfferings: Boolean(offerings),
            hasCustomerInfo: Boolean(info),
            initError,
          });
        });
        captureRevenueCatInteraction('RevenueCat customer info listener registered', {
          stage: 'customer_info_listener',
          userId,
          supported,
          configured: true,
          loading: true,
          hasOfferings: Boolean(offerings),
          hasCustomerInfo: Boolean(customerInfo),
        });

        await refresh();
        captureRevenueCatInteraction('RevenueCat init completed', {
          stage: 'init',
          userId,
          supported,
          configured: true,
          loading: false,
          hasOfferings: Boolean(offerings),
          hasCustomerInfo: Boolean(customerInfo),
        });
      } catch (e: unknown) {
        setConfigured(false);
        setInitError(getErrorMessage(e, 'Failed to initialize purchases'));
        captureRevenueCatIssue('RevenueCat init failed', e, {
          stage: 'init',
          userId,
          supported,
          configured: false,
          loading: true,
          hasOfferings: Boolean(offerings),
          hasCustomerInfo: Boolean(customerInfo),
        });
        // Keep this visible in native logs for debugging.
        console.error('[RevenueCat] init failed', e);
      } finally {
        setLoading(false);
      }
    })();

    return () => {
      if (removeListener) {
        captureRevenueCatInteraction('RevenueCat customer info listener removed', {
          stage: 'customer_info_listener',
          userId,
          supported,
          configured,
          loading,
          hasOfferings: Boolean(offerings),
          hasCustomerInfo: Boolean(customerInfo),
          initError,
        });
        removeListener();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supported, userId]);

  const presentPaywall = async () => {
    // Admin/test accounts and debug builds are treated as Pro and never see purchases UI.
    if (await shouldSkipPaywallForFullAccess('paywall')) {
      return { purchasedOrRestored: true };
    }

    try {
      const ready = await ensurePaywallReady();
      if (!ready) {
        return { purchasedOrRestored: false };
      }

      captureRevenueCatInteraction('RevenueCat paywall presentation started', {
        stage: 'paywall',
        userId,
        supported,
        configured: configuredRef.current,
        loading: loadingRef.current,
        hasOfferings: Boolean(offeringsRef.current),
        hasCustomerInfo: Boolean(customerInfoRef.current),
        initError: initErrorRef.current,
      });

      const result = await presentPaywallSafe({ offerings: offeringsRef.current });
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
      captureRevenueCatInteraction('RevenueCat paywall presentation completed', {
        stage: 'paywall',
        userId,
        supported,
        configured: configuredRef.current,
        loading: false,
        hasOfferings: Boolean(offeringsRef.current),
        hasCustomerInfo: Boolean(resultCustomerInfo ?? customerInfoRef.current),
        initError: initErrorRef.current,
        paywallResult: result?.result ?? null,
      });
      return { purchasedOrRestored };
    } catch (e: unknown) {
      captureRevenueCatIssue('RevenueCat paywall failed', e, {
        stage: 'paywall',
        userId,
        supported,
        configured: configuredRef.current,
        loading: loadingRef.current,
        hasOfferings: Boolean(offeringsRef.current),
        hasCustomerInfo: Boolean(customerInfoRef.current),
        initError: initErrorRef.current,
      });
      throw e;
    }
  };

  const presentPaywallIfNeeded = async () => {
    // Admin/test accounts and debug builds are already Pro — never auto-show paywall for them.
    if (await shouldSkipPaywallForFullAccess('paywall_if_needed')) {
      return { purchasedOrRestored: true, wasPresented: false };
    }

    if (isPro) {
      captureRevenueCatInteraction('RevenueCat conditional paywall skipped: user is already pro', {
        stage: 'paywall_if_needed',
        userId,
        supported,
      });
      return { purchasedOrRestored: false, wasPresented: false };
    }

    try {
      captureRevenueCatInteraction('RevenueCat conditional paywall started', {
        stage: 'paywall_if_needed',
        userId,
        supported,
        configured,
        loading,
        hasOfferings: Boolean(offerings),
        hasCustomerInfo: Boolean(customerInfo),
        initError,
      });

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

      captureRevenueCatInteraction('RevenueCat conditional paywall completed', {
        stage: 'paywall_if_needed',
        userId,
        supported,
        configured,
        loading: false,
        hasOfferings: Boolean(offerings),
        hasCustomerInfo: Boolean(resultCustomerInfo ?? customerInfo),
        initError,
        paywallResult: result?.result ?? null,
        wasPresented,
      });

      return { purchasedOrRestored, wasPresented };
    } catch (e: unknown) {
      captureRevenueCatIssue('RevenueCat conditional paywall failed', e, {
        stage: 'paywall_if_needed',
        userId,
        supported,
        configured,
        loading,
        hasOfferings: Boolean(offerings),
        hasCustomerInfo: Boolean(customerInfo),
        initError,
      });
      throw e;
    }
  };

  const value: RevenueCatContextValue = {
    supported,
    configured,
    loading,
    initError,
    customerInfo,
    offerings,
    isPro,
    hasFullAccessOverride,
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
