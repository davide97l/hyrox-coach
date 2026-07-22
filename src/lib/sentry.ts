import * as Sentry from '@sentry/capacitor';
import * as SentryReact from '@sentry/react';

type RevenueCatStage =
  | 'init'
  | 'refresh'
  | 'paywall'
  | 'paywall_if_needed'
  | 'paywall_ready_check'
  | 'customer_info_listener'
  | 'onboarding_init_error'
  | 'onboarding_timeout';

type RevenueCatIssueContext = {
  stage: RevenueCatStage;
  userId?: string | null;
  supported?: boolean;
  configured?: boolean;
  loading?: boolean;
  hasOfferings?: boolean;
  hasCustomerInfo?: boolean;
  initError?: string | null;
  paywallResult?: string | null;
  wasPresented?: boolean;
};

let sentryInitialized = false;

function sentryDsn(): string | undefined {
  return (import.meta.env.VITE_SENTRY_DSN as string | undefined)?.trim() || undefined;
}

function replaySessionSampleRate(): number {
  return import.meta.env.DEV ? 1.0 : 0.1;
}

export function initSentry() {
  if (sentryInitialized) return;

  const dsn = sentryDsn();
  if (!dsn) return;

  Sentry.init(
    {
      dsn,
      environment: import.meta.env.MODE,
      enabled: true,
      attachStacktrace: true,
      sendDefaultPii: false,
      integrations: [
        Sentry.replayIntegration({
          maskAllText: true,
          blockAllMedia: true,
        }),
      ],
      replaysSessionSampleRate: replaySessionSampleRate(),
      replaysOnErrorSampleRate: 1.0,
    },
    SentryReact.init,
  );

  sentryInitialized = true;
}

export function captureRevenueCatIssue(
  message: string,
  error: unknown,
  context: RevenueCatIssueContext,
) {
  if (!sentryDsn()) return;

  Sentry.withScope((scope) => {
    scope.setLevel('error');
    scope.setTag('integration', 'revenuecat');
    scope.setTag('revenuecat.stage', context.stage);
    if (context.userId) {
      scope.setUser({ id: context.userId });
      scope.setTag('revenuecat.user_id', context.userId);
    }
    scope.setContext('revenuecat', {
      ...context,
    });

    if (error instanceof Error) {
      scope.setFingerprint(['revenuecat', context.stage, error.name, error.message]);
      Sentry.captureException(error);
      return;
    }

    if (typeof error === 'string' && error) {
      scope.setExtra('error', error);
    } else if (error !== undefined) {
      scope.setExtra('error', error);
    }

    scope.setFingerprint(['revenuecat', context.stage, typeof error]);
    Sentry.captureException(error);
  });
}

export function captureRevenueCatInteraction(
  message: string,
  context: RevenueCatIssueContext,
) {
  if (!sentryDsn()) return;

  Sentry.addBreadcrumb({
    category: 'revenuecat',
    level: 'info',
    message,
    data: context,
  });

  Sentry.withScope((scope) => {
    scope.setLevel('info');
    scope.setTag('integration', 'revenuecat');
    scope.setTag('revenuecat.stage', context.stage);
    if (context.userId) {
      scope.setUser({ id: context.userId });
      scope.setTag('revenuecat.user_id', context.userId);
    }
    scope.setContext('revenuecat', {
      ...context,
    });
    Sentry.captureMessage(message);
  });
}