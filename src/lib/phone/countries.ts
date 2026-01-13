export type PhoneCountry = {
  iso2: string;
  nameEn: string;
  nameZh: string;
  dialCode: string; // E.164 calling code, e.g. "+86"
  exampleNational: string; // national number example (no country code)
  nationalLengths?: number[]; // if present, must match
  nationalMinLength?: number;
  nationalMaxLength?: number;
};

export const PHONE_COUNTRIES: PhoneCountry[] = [
  {
    iso2: 'CN',
    nameEn: 'China',
    nameZh: '中国',
    dialCode: '+86',
    exampleNational: '13800138000',
    nationalLengths: [11],
  },
  {
    iso2: 'HK',
    nameEn: 'Hong Kong',
    nameZh: '香港',
    dialCode: '+852',
    exampleNational: '51234567',
    nationalLengths: [8],
  },
  {
    iso2: 'TW',
    nameEn: 'Taiwan',
    nameZh: '台湾',
    dialCode: '+886',
    exampleNational: '912345678',
    nationalLengths: [9],
  },
  {
    iso2: 'SG',
    nameEn: 'Singapore',
    nameZh: '新加坡',
    dialCode: '+65',
    exampleNational: '81234567',
    nationalLengths: [8],
  },
  {
    iso2: 'US',
    nameEn: 'United States',
    nameZh: '美国',
    dialCode: '+1',
    exampleNational: '4155552671',
    nationalLengths: [10],
  },
  {
    iso2: 'CA',
    nameEn: 'Canada',
    nameZh: '加拿大',
    dialCode: '+1',
    exampleNational: '4165550123',
    nationalLengths: [10],
  },
  {
    iso2: 'GB',
    nameEn: 'United Kingdom',
    nameZh: '英国',
    dialCode: '+44',
    exampleNational: '7400123456',
    nationalMinLength: 9,
    nationalMaxLength: 10,
  },
  {
    iso2: 'AU',
    nameEn: 'Australia',
    nameZh: '澳大利亚',
    dialCode: '+61',
    exampleNational: '412345678',
    nationalLengths: [9],
  },
  {
    iso2: 'NZ',
    nameEn: 'New Zealand',
    nameZh: '新西兰',
    dialCode: '+64',
    exampleNational: '211234567',
    nationalMinLength: 8,
    nationalMaxLength: 10,
  },
  {
    iso2: 'DE',
    nameEn: 'Germany',
    nameZh: '德国',
    dialCode: '+49',
    exampleNational: '15123456789',
    nationalMinLength: 10,
    nationalMaxLength: 11,
  },
  {
    iso2: 'FR',
    nameEn: 'France',
    nameZh: '法国',
    dialCode: '+33',
    exampleNational: '612345678',
    nationalLengths: [9],
  },
  {
    iso2: 'ES',
    nameEn: 'Spain',
    nameZh: '西班牙',
    dialCode: '+34',
    exampleNational: '612345678',
    nationalLengths: [9],
  },
  {
    iso2: 'IT',
    nameEn: 'Italy',
    nameZh: '意大利',
    dialCode: '+39',
    exampleNational: '3123456789',
    nationalMinLength: 9,
    nationalMaxLength: 10,
  },
  {
    iso2: 'NL',
    nameEn: 'Netherlands',
    nameZh: '荷兰',
    dialCode: '+31',
    exampleNational: '612345678',
    nationalLengths: [9],
  },
  {
    iso2: 'SE',
    nameEn: 'Sweden',
    nameZh: '瑞典',
    dialCode: '+46',
    exampleNational: '701234567',
    nationalMinLength: 7,
    nationalMaxLength: 9,
  },
  {
    iso2: 'AE',
    nameEn: 'United Arab Emirates',
    nameZh: '阿联酋',
    dialCode: '+971',
    exampleNational: '501234567',
    nationalLengths: [9],
  },
  {
    iso2: 'SA',
    nameEn: 'Saudi Arabia',
    nameZh: '沙特阿拉伯',
    dialCode: '+966',
    exampleNational: '512345678',
    nationalLengths: [9],
  },
  {
    iso2: 'JP',
    nameEn: 'Japan',
    nameZh: '日本',
    dialCode: '+81',
    exampleNational: '9012345678',
    nationalLengths: [10],
  },
  {
    iso2: 'KR',
    nameEn: 'South Korea',
    nameZh: '韩国',
    dialCode: '+82',
    exampleNational: '1012345678',
    nationalLengths: [10],
  },
  {
    iso2: 'IN',
    nameEn: 'India',
    nameZh: '印度',
    dialCode: '+91',
    exampleNational: '9876543210',
    nationalLengths: [10],
  },
];

export function normalizeDialCode(input: string): string {
  const digits = input.replace(/\D+/g, '');
  return digits.length ? `+${digits}` : '';
}

export function normalizeNationalNumber(input: string): string {
  return input.replace(/\D+/g, '');
}

export function getPhoneCountryByIso2(iso2: string): PhoneCountry | undefined {
  return PHONE_COUNTRIES.find((c) => c.iso2 === iso2);
}

export function getDefaultPhoneCountryIso2(systemLocale: string | null | undefined): string {
  const locale = (systemLocale || '').toLowerCase();

  if (locale.startsWith('zh-hk')) return 'HK';
  if (locale.startsWith('zh-tw')) return 'TW';
  if (locale.startsWith('zh')) return 'CN';

  if (locale.startsWith('en-gb')) return 'GB';
  if (locale.startsWith('en-au')) return 'AU';
  if (locale.startsWith('en-nz')) return 'NZ';
  if (locale.startsWith('en-ca')) return 'CA';
  if (locale.startsWith('en-us')) return 'US';

  const regionMatch = locale.match(/-([a-z]{2})$/i);
  if (regionMatch) {
    const region = regionMatch[1].toUpperCase();
    if (getPhoneCountryByIso2(region)) return region;
  }

  return 'US';
}

export type PhoneValidationError = {
  key:
    | 'auth.phoneError.required'
    | 'auth.phoneError.digits'
    | 'auth.phoneError.lengthExact'
    | 'auth.phoneError.lengthRange'
    | 'auth.phoneError.tooLong';
  params?: Record<string, string | number>;
};

export function validateNationalNumber(country: PhoneCountry, nationalDigits: string): PhoneValidationError | null {
  if (!nationalDigits) return { key: 'auth.phoneError.required' };
  if (!/^\d+$/.test(nationalDigits)) return { key: 'auth.phoneError.digits' };

  const length = nationalDigits.length;

  if (country.nationalLengths && country.nationalLengths.length > 0) {
    if (!country.nationalLengths.includes(length)) {
      if (country.nationalLengths.length === 1) {
        return { key: 'auth.phoneError.lengthExact', params: { n: country.nationalLengths[0] } };
      }
      return {
        key: 'auth.phoneError.lengthRange',
        params: {
          min: Math.min(...country.nationalLengths),
          max: Math.max(...country.nationalLengths),
        },
      };
    }
  } else {
    const min = country.nationalMinLength ?? 6;
    const max = country.nationalMaxLength ?? 14;
    if (length < min || length > max) {
      return { key: 'auth.phoneError.lengthRange', params: { min, max } };
    }
  }

  // E.164 max is 15 digits excluding the leading '+'.
  const fullDigits = country.dialCode.replace(/\D+/g, '').length + length;
  if (fullDigits > 15) {
    return { key: 'auth.phoneError.tooLong' };
  }

  return null;
}
