export type ProfileContactKind = 'email' | 'wechat' | 'xiaohongshu' | 'douyin';

const XIAOHONGSHU_PROFILE_PATH_PATTERN = /\/user\/profile\/([0-9a-f]{24})/i;
const DOUYIN_PROFILE_PATH_PATTERN = /\/user\/([^/?#]+)/i;
const URL_LIKE_PATTERN = /^(?:https?:\/\/|www\.|[a-z0-9-]+\.[a-z]{2,}\/)/i;

function cleanSocialId(value: string): string {
  return value.trim().replace(/^@+/, '');
}

function optionalText(value?: string): string | undefined {
  const trimmed = value?.trim();
  return trimmed || undefined;
}

function normalizeXiaohongshuProfileId(value?: string): string | undefined {
  const text = optionalText(value);
  if (!text) return undefined;

  const profileId = text.match(XIAOHONGSHU_PROFILE_PATH_PATTERN)?.[1];
  if (profileId) return profileId;
  if (URL_LIKE_PATTERN.test(text)) return undefined;

  return cleanSocialId(text) || undefined;
}

function normalizeDouyinProfileId(value?: string): string | undefined {
  const text = optionalText(value);
  if (!text) return undefined;

  const profileId = text.match(DOUYIN_PROFILE_PATH_PATTERN)?.[1];
  if (profileId) return decodeURIComponent(profileId);
  if (URL_LIKE_PATTERN.test(text)) return undefined;

  return cleanSocialId(text) || undefined;
}

export function normalizeProfileContact(kind: ProfileContactKind, value?: string): string | undefined {
  if (kind === 'xiaohongshu') return normalizeXiaohongshuProfileId(value);
  if (kind === 'douyin') return normalizeDouyinProfileId(value);
  return optionalText(value);
}
