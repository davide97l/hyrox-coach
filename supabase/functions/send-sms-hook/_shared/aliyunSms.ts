/**
 * Send SMS via Aliyun's dysmsapi REST API using direct fetch + HMAC-SHA1 signing.
 * Avoids the heavy @alicloud/dysmsapi20170525 npm package that causes cold-start timeouts.
 *
 * Signing spec: Aliyun RPC-style, HMAC-SHA1
 * https://help.aliyun.com/document_detail/101343.html
 */

/** RFC-3986 percent-encode (encode more chars than encodeURIComponent) */
function pctEncode(s: string): string {
  return encodeURIComponent(s)
    .replace(/!/g, '%21')
    .replace(/'/g, '%27')
    .replace(/\(/g, '%28')
    .replace(/\)/g, '%29')
    .replace(/\*/g, '%2A');
}

/** HMAC-SHA1 via Web Crypto (available in Deno) */
async function hmacSha1Base64(key: string, data: string): Promise<string> {
  const keyBytes = new TextEncoder().encode(key);
  const dataBytes = new TextEncoder().encode(data);
  const cryptoKey = await crypto.subtle.importKey(
    'raw', keyBytes,
    { name: 'HMAC', hash: 'SHA-1' },
    false, ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', cryptoKey, dataBytes);
  return btoa(String.fromCharCode(...new Uint8Array(sig)));
}

/**
 * Aliyun SendSms accepts digits-only numbers.
 * Domestic CN numbers may be sent with or without the 86 prefix, while
 * international/HK/TW numbers should be sent as country-code + national number.
 */
function normalizeAliyunPhone(phone: string): string {
  return phone.replace(/^00/, '').replace(/\D+/g, '');
}

export async function sendOtpByAliyun(input: {
  phone: string;
  code: string;
}): Promise<{
  code: string | undefined;
  message: string | undefined;
  bizId: string | undefined;
}> {
  const accessKeyId = Deno.env.get('ALIBABA_CLOUD_ACCESS_KEY_ID') ?? '';
  const accessKeySecret = Deno.env.get('ALIBABA_CLOUD_ACCESS_KEY_SECRET') ?? '';
  const signName = Deno.env.get('ALIYUN_SMS_SIGN_NAME') ?? '';
  const templateCode = Deno.env.get('ALIYUN_SMS_TEMPLATE_CODE') ?? '';

  const params: Record<string, string> = {
    Action: 'SendSms',
    AccessKeyId: accessKeyId,
    Format: 'JSON',
    PhoneNumbers: normalizeAliyunPhone(input.phone),
    RegionId: 'cn-hangzhou',
    SignName: signName,
    SignatureMethod: 'HMAC-SHA1',
    SignatureNonce: crypto.randomUUID().replace(/-/g, ''),
    SignatureVersion: '1.0',
    TemplateCode: templateCode,
    TemplateParam: JSON.stringify({ code: input.code }),
    Timestamp: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
    Version: '2017-05-25',
  };

  // Sort keys alphabetically, build canonical query string
  const sortedKeys = Object.keys(params).sort();
  const canonicalQs = sortedKeys.map((k) => `${pctEncode(k)}=${pctEncode(params[k])}`).join('&');

  // String to sign: METHOD + "&" + pctEncode("/") + "&" + pctEncode(canonicalQs)
  const stringToSign = `GET&${pctEncode('/')}&${pctEncode(canonicalQs)}`;

  // Sign with accessKeySecret + "&"
  const signature = await hmacSha1Base64(`${accessKeySecret}&`, stringToSign);
  params['Signature'] = signature;

  // Build final URL
  const finalQs = Object.keys(params)
    .sort()
    .map((k) => `${pctEncode(k)}=${pctEncode(params[k])}`)
    .join('&');
  const url = `https://dysmsapi.aliyuncs.com/?${finalQs}`;

  const res = await fetch(url, { method: 'GET' });
  const json = await res.json() as { Code?: string; Message?: string; BizId?: string };

  return {
    code: json.Code,
    message: json.Message,
    bizId: json.BizId,
  };
}

