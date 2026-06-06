const TAIWAN_FLAG_URL = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 480'%3E%3Cpath fill='%23fe0000' d='M0 0h640v480H0z'/%3E%3Cpath fill='%23000095' d='M0 0h320v240H0z'/%3E%3Cg transform='translate(160 120)'%3E%3Cpath fill='%23fff' d='M0-91.4 20.6-34.8 79.2-48.5 40.2 0l39 48.5-58.6-13.7L0 91.4l-20.6-56.6-58.6 13.7L-40.2 0l-39-48.5 58.6 13.7z'/%3E%3Ccircle r='34.3' fill='%23000095'/%3E%3Ccircle r='25.7' fill='%23fff'/%3E%3C/g%3E%3C/svg%3E";

const COUNTRY_CODE_ALIASES: Record<string, string> = {
  tpe: 'tw',
  twn: 'tw',
  taiwan: 'tw',
  'chinese taipei': 'tw',
};

const NATIONALITY_ALIASES: Record<string, string> = {
  TPE: 'Taiwan',
  TWN: 'Taiwan',
  TAIWAN: 'Taiwan',
  'CHINESE TAIPEI': 'Taiwan',
};

export function normalizeHyresultCountryCode(value: string | undefined, allowRaw = true): string {
  const rawValue = `${value ?? ''}`.trim();
  if (!rawValue) return '';

  const parsedFlagCode = rawValue.match(/\/flags\/([^/?"']+)\.svg/i)?.[1]
    ?? rawValue.match(/^([a-z]{2,3})\.svg$/i)?.[1];
  const code = (parsedFlagCode ?? rawValue).trim().toLowerCase();
  const aliasedCode = COUNTRY_CODE_ALIASES[code];

  if (aliasedCode) return aliasedCode;
  if (/^[a-z]{2}$/.test(code)) return code;
  return allowRaw ? code : '';
}

export function getHyresultFlagUrl(countryCode?: string, countryName?: string): string | null {
  const code = normalizeHyresultCountryCode(countryCode) || normalizeHyresultCountryCode(countryName, false);
  if (!code) return null;
  if (code === 'tw') return TAIWAN_FLAG_URL;
  return `https://cdn.hyresult.com/flags/${code}.svg`;
}

export function formatHyresultNationality(value: string | undefined): string | undefined {
  const text = `${value ?? ''}`.trim();
  if (!text) return undefined;

  return NATIONALITY_ALIASES[text.toUpperCase()] ?? text;
}
