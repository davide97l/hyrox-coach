import { Component, ReactNode } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { RevenueCatProvider } from "@/contexts/RevenueCatContext";
import { AuthProvider } from "@/contexts/AuthContext";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import WorkoutTimerSettings from "./pages/WorkoutTimerSettings";
import HyresultAthleteDetailPage from "./pages/HyresultAthleteDetailPage";
import HyresultAthletePage from "./pages/HyresultAthletePage";
import HyresultEventsPage from "./pages/HyresultEventsPage";
import HyresultRankingsPage from "./pages/HyresultRankingsPage";

const queryClient = new QueryClient();

type HyresultRouteErrorState = {
  hasError: boolean;
  message?: string;
  stack?: string;
};

class HyresultRouteErrorBoundary extends Component<{ children: ReactNode }, HyresultRouteErrorState> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: unknown): HyresultRouteErrorState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    };
  }

  componentDidCatch(error: unknown) {
    console.error("HYRESULT page render failed", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] px-4 pb-24 pt-6">
          <div className="mx-auto max-w-3xl rounded-3xl border border-destructive/30 bg-destructive/5 p-6 text-foreground shadow-card">
            <h1 className="font-heading text-2xl">HYRESULT page failed to render</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              The page hit a runtime error while loading. Go back and reopen it, or refresh the athlete data from Profile.
            </p>
            {this.state.message && (
              <div className="mt-4 rounded-2xl border border-border/50 bg-background/50 p-4">
                <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Error</div>
                <div className="mt-2 break-words font-mono text-sm text-foreground">{this.state.message}</div>
                {this.state.stack && (
                  <pre className="mt-3 overflow-x-auto whitespace-pre-wrap break-words text-xs text-muted-foreground">
                    {this.state.stack.split('\n').slice(0, 4).join('\n')}
                  </pre>
                )}
              </div>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <LanguageProvider>
      <AuthProvider>
        <RevenueCatProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/settings/workout-timer" element={<WorkoutTimerSettings />} />
                <Route
                  path="/profile/hyresult"
                  element={(
                    <HyresultRouteErrorBoundary>
                      <HyresultAthletePage />
                    </HyresultRouteErrorBoundary>
                  )}
                />
                <Route
                  path="/profile/hyresult/rankings"
                  element={(
                    <HyresultRouteErrorBoundary>
                      <HyresultRankingsPage />
                    </HyresultRouteErrorBoundary>
                  )}
                />
                <Route
                  path="/profile/hyresult/rankings/:rankingSlug"
                  element={(
                    <HyresultRouteErrorBoundary>
                      <HyresultRankingsPage />
                    </HyresultRouteErrorBoundary>
                  )}
                />
                <Route
                  path="/profile/hyresult/events"
                  element={(
                    <HyresultRouteErrorBoundary>
                      <HyresultEventsPage />
                    </HyresultRouteErrorBoundary>
                  )}
                />
                <Route
                  path="/profile/hyresult/events/:eventSlug"
                  element={(
                    <HyresultRouteErrorBoundary>
                      <HyresultEventsPage />
                    </HyresultRouteErrorBoundary>
                  )}
                />
                <Route
                  path="/profile/hyresult/events/:eventSlug/:tableKind/:divisionKey"
                  element={(
                    <HyresultRouteErrorBoundary>
                      <HyresultEventsPage />
                    </HyresultRouteErrorBoundary>
                  )}
                />
                <Route
                  path="/profile/hyresult/athlete/:athleteSlug"
                  element={(
                    <HyresultRouteErrorBoundary>
                      <HyresultAthleteDetailPage />
                    </HyresultRouteErrorBoundary>
                  )}
                />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </BrowserRouter>
          </TooltipProvider>
        </RevenueCatProvider>
      </AuthProvider>
    </LanguageProvider>
  </QueryClientProvider>
);

export default App;
