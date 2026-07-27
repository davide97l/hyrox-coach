/**
 * Tests for hyresultLocations.ts — Location name translation and formatting
 */
import { describe, it, expect } from 'vitest';
import {
  translateHyresultLocationName,
  translateHyresultLocationText,
  formatHyresultEventLocation,
} from '@/lib/hyresultLocations';

describe('translateHyresultLocationName', () => {
  it('returns original value for en language', () => {
    expect(translateHyresultLocationName('Chicago', 'en')).toBe('Chicago');
    expect(translateHyresultLocationName('United States', 'en')).toBe('United States');
    expect(translateHyresultLocationName('Paris', 'en')).toBe('Paris');
  });

  it('returns Chinese translation for known countries', () => {
    expect(translateHyresultLocationName('United States', 'zh')).toBe('美国');
    expect(translateHyresultLocationName('USA', 'zh')).toBe('美国');
    expect(translateHyresultLocationName('Germany', 'zh')).toBe('德国');
    expect(translateHyresultLocationName('China', 'zh')).toBe('中国');
    expect(translateHyresultLocationName('Japan', 'zh')).toBe('日本');
    expect(translateHyresultLocationName('United Kingdom', 'zh')).toBe('英国');
    expect(translateHyresultLocationName('France', 'zh')).toBe('法国');
    expect(translateHyresultLocationName('Italy', 'zh')).toBe('意大利');
    expect(translateHyresultLocationName('Spain', 'zh')).toBe('西班牙');
    expect(translateHyresultLocationName('Australia', 'zh')).toBe('澳大利亚');
    expect(translateHyresultLocationName('Canada', 'zh')).toBe('加拿大');
    expect(translateHyresultLocationName('Netherlands', 'zh')).toBe('荷兰');
    expect(translateHyresultLocationName('Switzerland', 'zh')).toBe('瑞士');
    expect(translateHyresultLocationName('South Korea', 'zh')).toBe('韩国');
    expect(translateHyresultLocationName('New Zealand', 'zh')).toBe('新西兰');
    expect(translateHyresultLocationName('Indonesia', 'zh')).toBe('印度尼西亚');
    expect(translateHyresultLocationName('Malaysia', 'zh')).toBe('马来西亚');
    expect(translateHyresultLocationName('Hong Kong', 'zh')).toBe('中国香港');
    expect(translateHyresultLocationName('Singapore', 'zh')).toBe('新加坡');
    expect(translateHyresultLocationName('Sweden', 'zh')).toBe('瑞典');
    expect(translateHyresultLocationName('Norway', 'zh')).toBe('挪威');
    expect(translateHyresultLocationName('Denmark', 'zh')).toBe('丹麦');
    expect(translateHyresultLocationName('Finland', 'zh')).toBe('芬兰');
    expect(translateHyresultLocationName('Poland', 'zh')).toBe('波兰');
    expect(translateHyresultLocationName('Czech Republic', 'zh')).toBe('捷克');
    expect(translateHyresultLocationName('Austria', 'zh')).toBe('奥地利');
    expect(translateHyresultLocationName('Belgium', 'zh')).toBe('比利时');
    expect(translateHyresultLocationName('Ireland', 'zh')).toBe('爱尔兰');
    expect(translateHyresultLocationName('Portugal', 'zh')).toBe('葡萄牙');
    expect(translateHyresultLocationName('Brazil', 'zh')).toBe('巴西');
    expect(translateHyresultLocationName('Mexico', 'zh')).toBe('墨西哥');
    expect(translateHyresultLocationName('India', 'zh')).toBe('印度');
    expect(translateHyresultLocationName('Philippines', 'zh')).toBe('菲律宾');
    expect(translateHyresultLocationName('Thailand', 'zh')).toBe('泰国');
    expect(translateHyresultLocationName('Vietnam', 'zh')).toBe('越南');
    expect(translateHyresultLocationName('South Africa', 'zh')).toBe('南非');
    expect(translateHyresultLocationName('UAE', 'zh')).toBe('阿联酋');
    expect(translateHyresultLocationName('United Arab Emirates', 'zh')).toBe('阿联酋');
    expect(translateHyresultLocationName('Taiwan', 'zh')).toBe('中国台湾');
  });

  it('returns Chinese translation for known cities', () => {
    // Only cities that exist in the locationTranslations map
    expect(translateHyresultLocationName('Chicago', 'zh')).toBe('芝加哥');
    expect(translateHyresultLocationName('New York', 'zh')).toBe('纽约');
    expect(translateHyresultLocationName('London', 'zh')).toBe('伦敦');
    expect(translateHyresultLocationName('Paris', 'zh')).toBe('巴黎');
    expect(translateHyresultLocationName('Berlin', 'zh')).toBe('柏林');
    expect(translateHyresultLocationName('Tokyo', 'zh')).toBe('东京');
    expect(translateHyresultLocationName('Sydney', 'zh')).toBe('悉尼');
    expect(translateHyresultLocationName('Toronto', 'zh')).toBe('多伦多');
    expect(translateHyresultLocationName('Milan', 'zh')).toBe('米兰');
    expect(translateHyresultLocationName('Barcelona', 'zh')).toBe('巴塞罗那');
    expect(translateHyresultLocationName('Amsterdam', 'zh')).toBe('阿姆斯特丹');
    expect(translateHyresultLocationName('Vienna', 'zh')).toBe('维也纳');
    expect(translateHyresultLocationName('Dublin', 'zh')).toBe('都柏林');
    expect(translateHyresultLocationName('Stockholm', 'zh')).toBe('斯德哥尔摩');
    expect(translateHyresultLocationName('Copenhagen', 'zh')).toBe('哥本哈根');
    expect(translateHyresultLocationName('Brussels', 'zh')).toBe('布鲁塞尔');
    expect(translateHyresultLocationName('Madrid', 'zh')).toBe('马德里');
    expect(translateHyresultLocationName('Rome', 'zh')).toBe('罗马');
    expect(translateHyresultLocationName('Lisbon', 'zh')).toBe('里斯本');
    expect(translateHyresultLocationName('Athens', 'zh')).toBe('雅典');
    expect(translateHyresultLocationName('Warsaw', 'zh')).toBe('华沙');
    expect(translateHyresultLocationName('Prague', 'zh')).toBe('布拉格');
    expect(translateHyresultLocationName('Shanghai', 'zh')).toBe('上海');
    expect(translateHyresultLocationName('Seoul', 'zh')).toBe('首尔');
    expect(translateHyresultLocationName('Hong Kong', 'zh')).toBe('中国香港');
    expect(translateHyresultLocationName('Singapore', 'zh')).toBe('新加坡');
    expect(translateHyresultLocationName('Dubai', 'zh')).toBe('迪拜');
    expect(translateHyresultLocationName('Abu Dhabi', 'zh')).toBe('阿布扎比');
    expect(translateHyresultLocationName('Doha', 'zh')).toBe('多哈');
    expect(translateHyresultLocationName('Istanbul', 'zh')).toBe('伊斯坦布尔');
    expect(translateHyresultLocationName('Bangkok', 'zh')).toBe('曼谷');
    expect(translateHyresultLocationName('Kuala Lumpur', 'zh')).toBe('吉隆坡');
    expect(translateHyresultLocationName('Jakarta', 'zh')).toBe('雅加达');
    expect(translateHyresultLocationName('Taipei', 'zh')).toBe('台北');
    expect(translateHyresultLocationName('Johannesburg', 'zh')).toBe('约翰内斯堡');
    expect(translateHyresultLocationName('Cape Town', 'zh')).toBe('开普敦');
    expect(translateHyresultLocationName('Mexico City', 'zh')).toBe('墨西哥城');
    expect(translateHyresultLocationName('Sao Paulo', 'zh')).toBe('圣保罗');
    expect(translateHyresultLocationName('São Paulo', 'zh')).toBe('圣保罗');
    expect(translateHyresultLocationName('Miami', 'zh')).toBe('迈阿密');
    expect(translateHyresultLocationName('Los Angeles', 'zh')).toBe('洛杉矶');
    expect(translateHyresultLocationName('Las Vegas', 'zh')).toBe('拉斯维加斯');
    expect(translateHyresultLocationName('Houston', 'zh')).toBe('休斯敦');
    expect(translateHyresultLocationName('Dallas', 'zh')).toBe('达拉斯');
    expect(translateHyresultLocationName('Atlanta', 'zh')).toBe('亚特兰大');
    expect(translateHyresultLocationName('Boston', 'zh')).toBe('波士顿');
    expect(translateHyresultLocationName('Washington DC', 'zh')).toBe('华盛顿特区');
    expect(translateHyresultLocationName('Washington', 'zh')).toBe('华盛顿');
    expect(translateHyresultLocationName('Denver', 'zh')).toBe('丹佛');
    expect(translateHyresultLocationName('Phoenix', 'zh')).toBe('凤凰城');
    expect(translateHyresultLocationName('Austin', 'zh')).toBe('奥斯汀');
    expect(translateHyresultLocationName('Charlotte', 'zh')).toBe('夏洛特');
    expect(translateHyresultLocationName('Anaheim', 'zh')).toBe('阿纳海姆');
    expect(translateHyresultLocationName('Vancouver', 'zh')).toBe('温哥华');
    expect(translateHyresultLocationName('Melbourne', 'zh')).toBe('墨尔本');
    expect(translateHyresultLocationName('Brisbane', 'zh')).toBe('布里斯班');
    expect(translateHyresultLocationName('Perth', 'zh')).toBe('珀斯');
    expect(translateHyresultLocationName('Auckland', 'zh')).toBe('奥克兰');
    expect(translateHyresultLocationName('Manchester', 'zh')).toBe('曼彻斯特');
    expect(translateHyresultLocationName('Birmingham', 'zh')).toBe('伯明翰');
    expect(translateHyresultLocationName('Glasgow', 'zh')).toBe('格拉斯哥');
    expect(translateHyresultLocationName('Cardiff', 'zh')).toBe('加的夫');
    expect(translateHyresultLocationName('Munich', 'zh')).toBe('慕尼黑');
    expect(translateHyresultLocationName('Hamburg', 'zh')).toBe('汉堡');
    expect(translateHyresultLocationName('Frankfurt', 'zh')).toBe('法兰克福');
    expect(translateHyresultLocationName('Cologne', 'zh')).toBe('科隆');
    expect(translateHyresultLocationName('Stuttgart', 'zh')).toBe('斯图加特');
    expect(translateHyresultLocationName('Düsseldorf', 'zh')).toBe('杜塞尔多夫');
    expect(translateHyresultLocationName('Dusseldorf', 'zh')).toBe('杜塞尔多夫');
    expect(translateHyresultLocationName('Hannover', 'zh')).toBe('汉诺威');
    expect(translateHyresultLocationName('Leipzig', 'zh')).toBe('莱比锡');
    expect(translateHyresultLocationName('Nuremberg', 'zh')).toBe('纽伦堡');
    expect(translateHyresultLocationName('Essen', 'zh')).toBe('埃森');
    expect(translateHyresultLocationName('Marseille', 'zh')).toBe('马赛');
    expect(translateHyresultLocationName('Nice', 'zh')).toBe('尼斯');
    expect(translateHyresultLocationName('Bordeaux', 'zh')).toBe('波尔多');
    expect(translateHyresultLocationName('Toulouse', 'zh')).toBe('图卢兹');
    expect(translateHyresultLocationName('Montpellier', 'zh')).toBe('蒙彼利埃');
    expect(translateHyresultLocationName('Valencia', 'zh')).toBe('瓦伦西亚');
    expect(translateHyresultLocationName('Bilbao', 'zh')).toBe('毕尔巴鄂');
    expect(translateHyresultLocationName('Malaga', 'zh')).toBe('马拉加');
    expect(translateHyresultLocationName('Antwerp', 'zh')).toBe('安特卫普');
    expect(translateHyresultLocationName('Rotterdam', 'zh')).toBe('鹿特丹');
    expect(translateHyresultLocationName('Maastricht', 'zh')).toBe('马斯特里赫特');
    expect(translateHyresultLocationName('Zurich', 'zh')).toBe('苏黎世');
    expect(translateHyresultLocationName('Geneva', 'zh')).toBe('日内瓦');
    expect(translateHyresultLocationName('Gothenburg', 'zh')).toBe('哥德堡');
    expect(translateHyresultLocationName('Helsinki', 'zh')).toBe('赫尔辛基');
    expect(translateHyresultLocationName('Bologna', 'zh')).toBe('博洛尼亚');
    expect(translateHyresultLocationName('Rimini', 'zh')).toBe('里米尼');
    expect(translateHyresultLocationName('Gdansk', 'zh')).toBe('格但斯克');
    expect(translateHyresultLocationName('Poznan', 'zh')).toBe('波兹南');
    expect(translateHyresultLocationName('Poznań', 'zh')).toBe('波兹南');
    expect(translateHyresultLocationName('Katowice', 'zh')).toBe('卡托维兹');
    expect(translateHyresultLocationName('Riyadh', 'zh')).toBe('利雅得');
    expect(translateHyresultLocationName('Jeddah', 'zh')).toBe('吉达');
    expect(translateHyresultLocationName('Guadalajara', 'zh')).toBe('瓜达拉哈拉');
    expect(translateHyresultLocationName('Innsbruck', 'zh')).toBe('因斯布鲁克');
  });

  it('returns Chinese translation for regions', () => {
    expect(translateHyresultLocationName('Europe', 'zh')).toBe('欧洲');
    expect(translateHyresultLocationName('Asia', 'zh')).toBe('亚洲');
    expect(translateHyresultLocationName('North America', 'zh')).toBe('北美洲');
    expect(translateHyresultLocationName('South America', 'zh')).toBe('南美洲');
    expect(translateHyresultLocationName('Oceania', 'zh')).toBe('大洋洲');
    expect(translateHyresultLocationName('Africa', 'zh')).toBe('非洲');
    expect(translateHyresultLocationName('Latin America', 'zh')).toBe('拉丁美洲');
    expect(translateHyresultLocationName('Middle East', 'zh')).toBe('中东');
    expect(translateHyresultLocationName('World', 'zh')).toBe('全球');
    expect(translateHyresultLocationName('Global', 'zh')).toBe('全球');
    expect(translateHyresultLocationName('Americas', 'zh')).toBe('美洲');
  });

  it('returns original value for unknown locations', () => {
    expect(translateHyresultLocationName('Atlantis', 'zh')).toBe('Atlantis');
    expect(translateHyresultLocationName('Unknown City', 'zh')).toBe('Unknown City');
  });

  it('handles case-insensitive matching', () => {
    expect(translateHyresultLocationName('chicago', 'zh')).toBe('芝加哥');
    expect(translateHyresultLocationName('UNITED STATES', 'zh')).toBe('美国');
    expect(translateHyresultLocationName('Hong Kong', 'zh')).toBe('中国香港');
    expect(translateHyresultLocationName('hong kong', 'zh')).toBe('中国香港');
  });
});

describe('translateHyresultLocationText', () => {
  it('translates "City, Country" format (Chinese comma separator)', () => {
    expect(translateHyresultLocationText('Chicago, United States', 'zh')).toBe('芝加哥，美国');
    expect(translateHyresultLocationText('Paris, France', 'zh')).toBe('巴黎，法国');
    expect(translateHyresultLocationText('Tokyo, Japan', 'zh')).toBe('东京，日本');
  });

  it('translates "City, Country" format with USA (Chinese comma)', () => {
    expect(translateHyresultLocationText('New York, USA', 'zh')).toBe('纽约，美国');
    expect(translateHyresultLocationText('Los Angeles, USA', 'zh')).toBe('洛杉矶，美国');
  });

  it('translates "City, Country" format with UK (Chinese comma)', () => {
    expect(translateHyresultLocationText('London, United Kingdom', 'zh')).toBe('伦敦，英国');
    expect(translateHyresultLocationText('Birmingham, United Kingdom', 'zh')).toBe('伯明翰，英国');
  });

  it('translates "City, Country" format with UAE (Chinese comma)', () => {
    expect(translateHyresultLocationText('Dubai, United Arab Emirates', 'zh')).toBe('迪拜，阿联酋');
    expect(translateHyresultLocationText('Abu Dhabi, UAE', 'zh')).toBe('阿布扎比，阿联酋');
  });

  it('handles "City, Region, Country" format (Chinese comma)', () => {
    expect(translateHyresultLocationText('Zurich, Canton Zurich, Switzerland', 'zh')).toBe('苏黎世，Canton Zurich，瑞士');
  });

  it('returns original text for en language', () => {
    expect(translateHyresultLocationText('Chicago, United States', 'en')).toBe('Chicago, United States');
  });

  it('returns original for unknown format', () => {
    expect(translateHyresultLocationText('Unknown Location', 'zh')).toBe('Unknown Location');
  });

  it('handles empty input', () => {
    expect(translateHyresultLocationText('', 'zh')).toBe('');
    expect(translateHyresultLocationText('', 'en')).toBe('');
  });
});

describe('formatHyresultEventLocation', () => {
  it('formats location with city and country (no flag in text)', () => {
    // formatHyresultEventLocation returns text like "Chicago, United States" —
    // flag URLs are handled separately by the caller
    const result = formatHyresultEventLocation({
      location: 'Chicago',
      country: 'United States',
      flagCode: 'us',
    }, 'en');
    expect(result).toContain('Chicago');
    expect(result).toContain('United States');
  });

  it('formats location with city and country', () => {
    const result = formatHyresultEventLocation({
      location: 'Shanghai',
      country: 'China',
      flagCode: 'cn',
    }, 'en');
    expect(result).toContain('Shanghai');
    expect(result).toContain('China');
  });

  it('formats Chinese translation (Chinese comma separator)', () => {
    const result = formatHyresultEventLocation({
      location: 'Chicago',
      country: 'United States',
      flagCode: 'us',
    }, 'zh');
    expect(result).toContain('芝加哥');
    expect(result).toContain('美国');
  });

  it('handles missing location', () => {
    const result = formatHyresultEventLocation({
      country: 'United States',
      flagCode: 'us',
    }, 'en');
    expect(result).toContain('United States');
  });

  it('handles missing country', () => {
    const result = formatHyresultEventLocation({
      location: 'Chicago',
      flagCode: 'us',
    }, 'en');
    expect(result).toContain('Chicago');
  });

  it('handles missing flag', () => {
    const result = formatHyresultEventLocation({
      location: 'Chicago',
      country: 'United States',
    }, 'en');
    expect(result).toContain('Chicago');
    expect(result).toContain('United States');
  });

  it('handles empty object', () => {
    const result = formatHyresultEventLocation({}, 'en');
    expect(result).toBe('');
  });
});