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
    iso2: 'MY',
    nameEn: 'Malaysia',
    nameZh: '马来西亚',
    dialCode: '+60',
    exampleNational: '123456789',
    nationalMinLength: 8,
    nationalMaxLength: 10,
  },
  {
    iso2: 'TH',
    nameEn: 'Thailand',
    nameZh: '泰国',
    dialCode: '+66',
    exampleNational: '812345678',
    nationalLengths: [9],
  },
  {
    iso2: 'ID',
    nameEn: 'Indonesia',
    nameZh: '印度尼西亚',
    dialCode: '+62',
    exampleNational: '81234567890',
    nationalMinLength: 9,
    nationalMaxLength: 12,
  },
  {
    iso2: 'PH',
    nameEn: 'Philippines',
    nameZh: '菲律宾',
    dialCode: '+63',
    exampleNational: '9171234567',
    nationalLengths: [10],
  },
  {
    iso2: 'VN',
    nameEn: 'Vietnam',
    nameZh: '越南',
    dialCode: '+84',
    exampleNational: '912345678',
    nationalLengths: [9],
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
    iso2: 'CH',
    nameEn: 'Switzerland',
    nameZh: '瑞士',
    dialCode: '+41',
    exampleNational: '781234567',
    nationalLengths: [9],
  },
  {
    iso2: 'AT',
    nameEn: 'Austria',
    nameZh: '奥地利',
    dialCode: '+43',
    exampleNational: '6641234567',
    nationalMinLength: 10,
    nationalMaxLength: 11,
  },
  {
    iso2: 'BE',
    nameEn: 'Belgium',
    nameZh: '比利时',
    dialCode: '+32',
    exampleNational: '470123456',
    nationalLengths: [9],
  },
  {
    iso2: 'IE',
    nameEn: 'Ireland',
    nameZh: '爱尔兰',
    dialCode: '+353',
    exampleNational: '851234567',
    nationalLengths: [9],
  },
  {
    iso2: 'DK',
    nameEn: 'Denmark',
    nameZh: '丹麦',
    dialCode: '+45',
    exampleNational: '20123456',
    nationalLengths: [8],
  },
  {
    iso2: 'NO',
    nameEn: 'Norway',
    nameZh: '挪威',
    dialCode: '+47',
    exampleNational: '40612345',
    nationalLengths: [8],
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
    iso2: 'FI',
    nameEn: 'Finland',
    nameZh: '芬兰',
    dialCode: '+358',
    exampleNational: '401234567',
    nationalMinLength: 8,
    nationalMaxLength: 10,
  },
  {
    iso2: 'PT',
    nameEn: 'Portugal',
    nameZh: '葡萄牙',
    dialCode: '+351',
    exampleNational: '912345678',
    nationalLengths: [9],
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
  {
    iso2: 'MX',
    nameEn: 'Mexico',
    nameZh: '墨西哥',
    dialCode: '+52',
    exampleNational: '5512345678',
    nationalLengths: [10],
  },
  {
    iso2: 'BR',
    nameEn: 'Brazil',
    nameZh: '巴西',
    dialCode: '+55',
    exampleNational: '11987654321',
    nationalMinLength: 10,
    nationalMaxLength: 11,
  },
  {
    iso2: 'ZA',
    nameEn: 'South Africa',
    nameZh: '南非',
    dialCode: '+27',
    exampleNational: '821234567',
    nationalLengths: [9],
  },
];

export const SMS_LOGIN_COUNTRY_ISO2 = PHONE_COUNTRIES.map((country) => country.iso2);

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
