type HyresultDisplayLanguage = 'en' | 'zh';

type EventLocationParts = {
  location?: string;
  country?: string;
  region?: string;
  flagCode?: string;
};

const countryCodeTranslations: Record<string, string> = {
  ae: '阿联酋',
  ar: '阿根廷',
  at: '奥地利',
  au: '澳大利亚',
  be: '比利时',
  br: '巴西',
  ca: '加拿大',
  ch: '瑞士',
  cn: '中国',
  cz: '捷克',
  de: '德国',
  dk: '丹麦',
  es: '西班牙',
  fi: '芬兰',
  fr: '法国',
  gb: '英国',
  hk: '中国香港',
  id: '印度尼西亚',
  ie: '爱尔兰',
  in: '印度',
  it: '意大利',
  jp: '日本',
  kr: '韩国',
  mx: '墨西哥',
  my: '马来西亚',
  nl: '荷兰',
  no: '挪威',
  nz: '新西兰',
  ph: '菲律宾',
  pl: '波兰',
  pt: '葡萄牙',
  se: '瑞典',
  sg: '新加坡',
  th: '泰国',
  tw: '中国台湾',
  us: '美国',
  vn: '越南',
  za: '南非',
};

const locationTranslations: Record<string, string> = {
  africa: '非洲',
  americas: '美洲',
  asia: '亚洲',
  europe: '欧洲',
  global: '全球',
  'latin america': '拉丁美洲',
  'middle east': '中东',
  'north america': '北美洲',
  oceania: '大洋洲',
  'south america': '南美洲',
  world: '全球',

  argentina: '阿根廷',
  australia: '澳大利亚',
  austria: '奥地利',
  belgium: '比利时',
  brazil: '巴西',
  canada: '加拿大',
  china: '中国',
  'czech republic': '捷克',
  denmark: '丹麦',
  finland: '芬兰',
  france: '法国',
  germany: '德国',
  'hong kong': '中国香港',
  india: '印度',
  indonesia: '印度尼西亚',
  ireland: '爱尔兰',
  italy: '意大利',
  japan: '日本',
  malaysia: '马来西亚',
  mexico: '墨西哥',
  netherlands: '荷兰',
  'new zealand': '新西兰',
  norway: '挪威',
  philippines: '菲律宾',
  poland: '波兰',
  portugal: '葡萄牙',
  singapore: '新加坡',
  'south africa': '南非',
  'south korea': '韩国',
  spain: '西班牙',
  sweden: '瑞典',
  switzerland: '瑞士',
  taiwan: '中国台湾',
  thailand: '泰国',
  'united arab emirates': '阿联酋',
  'united kingdom': '英国',
  'united states': '美国',
  uae: '阿联酋',
  usa: '美国',
  vietnam: '越南',

  'abu dhabi': '阿布扎比',
  amsterdam: '阿姆斯特丹',
  anaheim: '阿纳海姆',
  antwerp: '安特卫普',
  athens: '雅典',
  atlanta: '亚特兰大',
  auckland: '奥克兰',
  austin: '奥斯汀',
  bangkok: '曼谷',
  barcelona: '巴塞罗那',
  berlin: '柏林',
  bilbao: '毕尔巴鄂',
  birmingham: '伯明翰',
  bologna: '博洛尼亚',
  bordeaux: '波尔多',
  boston: '波士顿',
  brisbane: '布里斯班',
  brussels: '布鲁塞尔',
  'cape town': '开普敦',
  cardiff: '加的夫',
  charlotte: '夏洛特',
  chicago: '芝加哥',
  cologne: '科隆',
  copenhagen: '哥本哈根',
  dallas: '达拉斯',
  denver: '丹佛',
  doha: '多哈',
  dubai: '迪拜',
  dublin: '都柏林',
  dusseldorf: '杜塞尔多夫',
  'düsseldorf': '杜塞尔多夫',
  essen: '埃森',
  frankfurt: '法兰克福',
  gdansk: '格但斯克',
  geneva: '日内瓦',
  glasgow: '格拉斯哥',
  gothenburg: '哥德堡',
  guadalajara: '瓜达拉哈拉',
  hamburg: '汉堡',
  hannover: '汉诺威',
  helsinki: '赫尔辛基',
  houston: '休斯敦',
  innsbruck: '因斯布鲁克',
  istanbul: '伊斯坦布尔',
  jakarta: '雅加达',
  jeddah: '吉达',
  johannesburg: '约翰内斯堡',
  katowice: '卡托维兹',
  'kuala lumpur': '吉隆坡',
  'las vegas': '拉斯维加斯',
  leipzig: '莱比锡',
  lisbon: '里斯本',
  london: '伦敦',
  'los angeles': '洛杉矶',
  maastricht: '马斯特里赫特',
  madrid: '马德里',
  malaga: '马拉加',
  manchester: '曼彻斯特',
  marseille: '马赛',
  melbourne: '墨尔本',
  'mexico city': '墨西哥城',
  miami: '迈阿密',
  milan: '米兰',
  montpellier: '蒙彼利埃',
  munich: '慕尼黑',
  'new york': '纽约',
  nice: '尼斯',
  nuremberg: '纽伦堡',
  paris: '巴黎',
  perth: '珀斯',
  phoenix: '凤凰城',
  poznan: '波兹南',
  'poznań': '波兹南',
  prague: '布拉格',
  rimini: '里米尼',
  riyadh: '利雅得',
  rome: '罗马',
  rotterdam: '鹿特丹',
  'sao paulo': '圣保罗',
  'são paulo': '圣保罗',
  seoul: '首尔',
  shanghai: '上海',
  stockholm: '斯德哥尔摩',
  stuttgart: '斯图加特',
  sydney: '悉尼',
  taipei: '台北',
  tokyo: '东京',
  toronto: '多伦多',
  toulouse: '图卢兹',
  valencia: '瓦伦西亚',
  vancouver: '温哥华',
  vienna: '维也纳',
  warsaw: '华沙',
  'washington dc': '华盛顿特区',
  washington: '华盛顿',
  zurich: '苏黎世',
  zürich: '苏黎世',
};

const locationReplacementEntries = Object.entries(locationTranslations)
  .sort((left, right) => right[0].length - left[0].length);

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeLocationKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\./g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function translateHyresultLocationName(value: string | undefined, language: HyresultDisplayLanguage, countryCode?: string): string {
  const text = `${value ?? ''}`.trim();
  if (!text || language !== 'zh') return text;

  const codeTranslation = countryCode ? countryCodeTranslations[countryCode.trim().toLowerCase()] : undefined;
  if (codeTranslation) return codeTranslation;

  return locationTranslations[normalizeLocationKey(text)] ?? text;
}

export function translateHyresultLocationText(value: string | undefined, language: HyresultDisplayLanguage): string {
  const text = `${value ?? ''}`.trim();
  if (!text || language !== 'zh') return text;

  const translatedParts = text
    .split(',')
    .map((part) => translateHyresultLocationName(part, language))
    .filter(Boolean)
    .join('，');

  if (translatedParts !== text) return translatedParts;

  return locationReplacementEntries.reduce((current, [source, replacement]) => {
    const pattern = new RegExp(`(^|[^A-Za-z0-9])${escapeRegExp(source)}(?=$|[^A-Za-z0-9])`, 'gi');
    return current.replace(pattern, `${'$1'}${replacement}`);
  }, text);
}

export function formatHyresultEventLocation(event: EventLocationParts, language: HyresultDisplayLanguage): string {
  const parts = [
    translateHyresultLocationName(event.location, language),
    translateHyresultLocationName(event.country, language, event.flagCode),
    translateHyresultLocationName(event.region, language),
  ].filter(Boolean);

  return parts.join(language === 'zh' ? '，' : ', ');
}
