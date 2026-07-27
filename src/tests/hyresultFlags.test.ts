/**
 * Tests for hyresultFlags.ts — Country code normalization, flag URLs, nationality formatting
 */
import { describe, it, expect } from 'vitest';
import {
  normalizeHyresultCountryCode,
  getHyresultFlagUrl,
  formatHyresultNationality,
} from '@/lib/hyresultFlags';

describe('normalizeHyresultCountryCode', () => {
  it('returns empty string for undefined/null/empty', () => {
    expect(normalizeHyresultCountryCode(undefined)).toBe('');
    expect(normalizeHyresultCountryCode('')).toBe('');
    expect(normalizeHyresultCountryCode('  ')).toBe('');
  });

  it('lowercases valid 2-letter country codes', () => {
    expect(normalizeHyresultCountryCode('US')).toBe('us');
    expect(normalizeHyresultCountryCode('us')).toBe('us');
    expect(normalizeHyresultCountryCode('GB')).toBe('gb');
    expect(normalizeHyresultCountryCode('de')).toBe('de');
  });

  it('treats 3-letter codes as raw values (not aliased)', () => {
    // COUNTRY_CODE_ALIASES only has Taiwan variants; 3-letter codes like
    // USA, DEU, GBR are NOT aliased to 2-letter codes
    expect(normalizeHyresultCountryCode('USA')).toBe('usa');
    expect(normalizeHyresultCountryCode('usa')).toBe('usa');
    expect(normalizeHyresultCountryCode('DEU')).toBe('deu');
    expect(normalizeHyresultCountryCode('GBR')).toBe('gbr');
  });

  it('aliases Taiwan variants to tw', () => {
    expect(normalizeHyresultCountryCode('tpe')).toBe('tw');
    expect(normalizeHyresultCountryCode('twn')).toBe('tw');
    expect(normalizeHyresultCountryCode('taiwan')).toBe('tw');
    expect(normalizeHyresultCountryCode('chinese taipei')).toBe('tw');
  });

  it('handles 3-letter Netherlands codes as raw values', () => {
    // COUNTRY_CODE_ALIASES only has Taiwan variants
    expect(normalizeHyresultCountryCode('NED')).toBe('ned');
    expect(normalizeHyresultCountryCode('NLD')).toBe('nld');
  });

  it('handles 3-letter Switzerland codes as raw values', () => {
    expect(normalizeHyresultCountryCode('CHE')).toBe('che');
    expect(normalizeHyresultCountryCode('SUI')).toBe('sui');
  });

  it('handles 3-letter South Africa codes as raw values', () => {
    expect(normalizeHyresultCountryCode('RSA')).toBe('rsa');
    expect(normalizeHyresultCountryCode('ZAF')).toBe('zaf');
  });

  it('handles 3-letter Portugal codes as raw values', () => {
    expect(normalizeHyresultCountryCode('PRT')).toBe('prt');
    expect(normalizeHyresultCountryCode('POR')).toBe('por');
  });

  it('extracts code from flag URL path', () => {
    expect(normalizeHyresultCountryCode('/flags/us.svg')).toBe('us');
    expect(normalizeHyresultCountryCode('https://cdn.hyresult.com/flags/de.svg')).toBe('de');
    expect(normalizeHyresultCountryCode('/flags/tpe.svg')).toBe('tw');
  });

  it('extracts code from bare .svg filename', () => {
    expect(normalizeHyresultCountryCode('gb.svg')).toBe('gb');
    expect(normalizeHyresultCountryCode('twn.svg')).toBe('tw');
  });

  it('returns raw value for non-standard codes when allowRaw=true', () => {
    expect(normalizeHyresultCountryCode('abc')).toBe('abc');
    expect(normalizeHyresultCountryCode('hello')).toBe('hello');
  });

  it('returns empty for non-standard codes when allowRaw=false', () => {
    expect(normalizeHyresultCountryCode('abc', false)).toBe('');
    expect(normalizeHyresultCountryCode('hello', false)).toBe('');
  });
});

describe('getHyresultFlagUrl', () => {
  it('returns null for empty/missing input', () => {
    expect(getHyresultFlagUrl()).toBeNull();
    expect(getHyresultFlagUrl('')).toBeNull();
    expect(getHyresultFlagUrl('  ')).toBeNull();
  });

  it('generates standard flag URL for valid country code', () => {
    expect(getHyresultFlagUrl('us')).toBe('https://cdn.hyresult.com/flags/us.svg');
    expect(getHyresultFlagUrl('de')).toBe('https://cdn.hyresult.com/flags/de.svg');
    expect(getHyresultFlagUrl('gb')).toBe('https://cdn.hyresult.com/flags/gb.svg');
  });

  it('returns Taiwan SVG data URL for tw', () => {
    const url = getHyresultFlagUrl('tw');
    expect(url).toContain('data:image/svg+xml');
    expect(url).toContain('fe0000');  // red
    expect(url).toContain('000095');  // blue
  });

  it('returns Taiwan SVG for Taiwan aliases', () => {
    const url1 = getHyresultFlagUrl('tpe');
    const url2 = getHyresultFlagUrl('twn');
    const url3 = getHyresultFlagUrl('taiwan');
    const url4 = getHyresultFlagUrl('chinese taipei');
    expect(url1).toContain('data:image/svg+xml');
    expect(url2).toContain('data:image/svg+xml');
    expect(url3).toContain('data:image/svg+xml');
    expect(url4).toContain('data:image/svg+xml');
  });

  it('returns null when countryName does not resolve to a 2-letter code', () => {
    // getHyresultFlagUrl uses normalizeHyresultCountryCode which only
    // recognizes 2-letter codes, Taiwan aliases, and flag URL paths.
    // Country names like "United States" are not resolved to codes.
    expect(getHyresultFlagUrl('', 'United States')).toBeNull();
  });

  it('falls back to Taiwan countryName alias', () => {
    // "taiwan" is aliased to "tw" in COUNTRY_CODE_ALIASES
    expect(getHyresultFlagUrl('', 'taiwan')).toContain('data:image/svg+xml');
  });

  it('returns null when both code and name are empty', () => {
    expect(getHyresultFlagUrl('', '')).toBeNull();
  });

  it('normalizes mixed case input', () => {
    expect(getHyresultFlagUrl('US')).toBe('https://cdn.hyresult.com/flags/us.svg');
    expect(getHyresultFlagUrl('De')).toBe('https://cdn.hyresult.com/flags/de.svg');
  });

  it('returns null for unrecognized country name', () => {
    expect(getHyresultFlagUrl('', 'Atlantis')).toBeNull();
  });
});

describe('formatHyresultNationality', () => {
  it('returns undefined for empty input', () => {
    expect(formatHyresultNationality(undefined)).toBeUndefined();
    expect(formatHyresultNationality('')).toBeUndefined();
    expect(formatHyresultNationality('  ')).toBeUndefined();
  });

  it('returns Taiwan for Taiwan variants', () => {
    expect(formatHyresultNationality('TPE')).toBe('Taiwan');
    expect(formatHyresultNationality('TWN')).toBe('Taiwan');
    expect(formatHyresultNationality('TAIWAN')).toBe('Taiwan');
    expect(formatHyresultNationality('Chinese Taipei')).toBe('Taiwan');
  });

  it('returns original value for other nationalities', () => {
    expect(formatHyresultNationality('USA')).toBe('USA');
    expect(formatHyresultNationality('Germany')).toBe('Germany');
    expect(formatHyresultNationality('France')).toBe('France');
  });

  it('trims whitespace', () => {
    expect(formatHyresultNationality('  USA  ')).toBe('USA');
  });
});