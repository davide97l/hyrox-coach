import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

function parseDotEnv(contents) {
  return Object.fromEntries(
    contents
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('#') && line.includes('='))
      .map((line) => {
        const index = line.indexOf('=');
        const key = line.slice(0, index).trim();
        const value = line.slice(index + 1).trim().replace(/^['"]|['"]$/g, '');
        return [key, value];
      }),
  );
}

async function loadLocalEnv() {
  try {
    return parseDotEnv(await readFile(resolve('.env'), 'utf8'));
  } catch {
    return {};
  }
}

function projectRefFromUrl(url) {
  const match = String(url ?? '').match(/^https:\/\/([^.]+)\.supabase\.co\/?$/);
  return match?.[1];
}

const env = { ...await loadLocalEnv(), ...process.env };
const accessToken = env.SUPABASE_ACCESS_TOKEN;
const projectRef = env.PROJECT_REF || projectRefFromUrl(env.VITE_SUPABASE_URL);
const dryRun = process.argv.includes('--dry-run');

if (!projectRef) {
  throw new Error('Missing PROJECT_REF or VITE_SUPABASE_URL.');
}

if (!accessToken && !dryRun) {
  throw new Error('Missing SUPABASE_ACCESS_TOKEN. Create one in Supabase Dashboard -> Account -> Access Tokens, then rerun this script.');
}

const subject = '{{ if eq (index .Data "locale") "zh" }}{{ .Token }} 是您的 HyXpert 验证码{{ else }}{{ .Token }} is your HyXpert verification code{{ end }}';

const content = String.raw`
{{ if eq (index .Data "locale") "zh" }}
<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:520px;margin:0 auto;padding:32px 20px;color:#171717;">
  <h1 style="font-size:24px;line-height:1.25;margin:0 0 12px;">您的 HyXpert 验证码</h1>
  <p style="font-size:15px;line-height:1.7;margin:0 0 20px;color:#525252;">请在 HyXpert 登录页面输入以下 6 位验证码。验证码将在短时间内失效，且只能使用一次。</p>
  <div style="font-size:32px;letter-spacing:8px;font-weight:700;text-align:center;padding:18px 20px;margin:0 0 20px;border-radius:12px;background:#f5f5f5;color:#171717;">{{ .Token }}</div>
  <p style="font-size:13px;line-height:1.6;margin:0;color:#737373;">如果这不是您本人操作，请忽略此邮件。</p>
</div>
{{ else }}
<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:520px;margin:0 auto;padding:32px 20px;color:#171717;">
  <h1 style="font-size:24px;line-height:1.25;margin:0 0 12px;">Your HyXpert verification code</h1>
  <p style="font-size:15px;line-height:1.7;margin:0 0 20px;color:#525252;">Enter this 6-digit code on the HyXpert sign-in screen. It expires shortly and can only be used once.</p>
  <div style="font-size:32px;letter-spacing:8px;font-weight:700;text-align:center;padding:18px 20px;margin:0 0 20px;border-radius:12px;background:#f5f5f5;color:#171717;">{{ .Token }}</div>
  <p style="font-size:13px;line-height:1.6;margin:0;color:#737373;">If you did not request this code, you can safely ignore this email.</p>
</div>
{{ end }}
`.trim();

const payload = {
  mailer_otp_length: 6,
  mailer_subjects_confirmation: subject,
  mailer_templates_confirmation_content: content,
  mailer_subjects_magic_link: subject,
  mailer_templates_magic_link_content: content,
};

if (dryRun) {
  console.log(JSON.stringify({ projectRef, payload }, null, 2));
} else {
  const response = await fetch(`https://api.supabase.com/v1/projects/${projectRef}/config/auth`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Failed to update Supabase auth email templates (${response.status}): ${text}`);
  }

  console.log(`Updated Supabase auth email OTP templates for ${projectRef}.`);
}
