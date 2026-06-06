import { useLocation, useParams } from 'react-router-dom';
import HyresultAthletePage from './HyresultAthletePage';

type AthleteRouteState = {
  athleteName?: string;
  athleteUrl?: string;
  nationality?: string;
  returnTo?: string;
};

function buildAthleteUrl(slug?: string): string {
  const value = decodeURIComponent(`${slug ?? ''}`.trim());
  if (!value) return '';
  return `https://www.hyresult.com/athlete/${value}`;
}

function safeReturnPath(value?: string): string {
  if (value?.startsWith('/profile/hyresult')) return value;
  return '/profile/hyresult/events';
}

const HyresultAthleteDetailPage = () => {
  const location = useLocation();
  const { athleteSlug } = useParams<{ athleteSlug?: string }>();
  const routeState = location.state as AthleteRouteState | null;

  return (
    <HyresultAthletePage
      standaloneAthleteUrl={routeState?.athleteUrl || buildAthleteUrl(athleteSlug)}
      standaloneAthleteName={routeState?.athleteName}
      standaloneAthleteNationality={routeState?.nationality}
      standaloneReturnTo={safeReturnPath(routeState?.returnTo)}
    />
  );
};

export default HyresultAthleteDetailPage;
