import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { parseArgs } from 'node:util';

const DEFAULT_APK_PATH = 'android/app/build/outputs/apk/release/app-release.apk';
const DEFAULT_ICON_PATH = 'resources/logo_1024.png';
const FIR_PUBLISH_URL = 'http://api.appmeta.cn/apps';

const { values } = parseArgs({
  options: {
    apk: { type: 'string' },
    icon: { type: 'string' },
    changelog: { type: 'string' },
    'app-name': { type: 'string' },
    'bundle-id': { type: 'string' },
    version: { type: 'string' },
    build: { type: 'string' },
    'dry-run': { type: 'boolean', default: false },
  },
});

await loadEnvFile('.env');

const metadata = await readProjectMetadata();
const token = process.env.FIR_API_TOKEN?.trim();
const apkPath = await ensureFile(values.apk ?? DEFAULT_APK_PATH, 'APK');
const iconPath = await ensureFile(values.icon ?? DEFAULT_ICON_PATH, 'icon');
const appName = values['app-name'] ?? metadata.appName;
const bundleId = values['bundle-id'] ?? metadata.bundleId;
const version = values.version ?? metadata.versionName;
const build = values.build ?? metadata.versionCode;
const changelog = values.changelog ?? `Automated upload from local build at ${new Date().toISOString()}`;

if (!token) {
  throw new Error('Missing FIR_API_TOKEN. Add it to .env or export it in your shell.');
}

if (values['dry-run']) {
  console.log(JSON.stringify({
    dryRun: true,
    publishUrl: FIR_PUBLISH_URL,
    apkPath,
    iconPath,
    appName,
    bundleId,
    version,
    build,
    changelog,
    hasToken: true,
  }, null, 2));
  process.exit(0);
}

console.log(`Requesting fir.im upload cert for ${bundleId}...`);
const publishResponse = await postJson(FIR_PUBLISH_URL, {
  type: 'android',
  bundle_id: bundleId,
  api_token: token,
});

assertUploadSpec(publishResponse?.cert?.icon, 'icon');
assertUploadSpec(publishResponse?.cert?.binary, 'binary');

console.log(`Uploading icon: ${iconPath}`);
await uploadFile({
  uploadSpec: publishResponse.cert.icon,
  filePath: iconPath,
});

console.log(`Uploading APK: ${apkPath}`);
await uploadFile({
  uploadSpec: publishResponse.cert.binary,
  filePath: apkPath,
  extraFields: {
    'x:name': appName,
    'x:version': version,
    'x:build': build,
    'x:changelog': changelog,
  },
});

console.log('fir.im upload complete.');
if (publishResponse.short) {
  console.log(`short=${publishResponse.short}`);
}
if (publishResponse.id) {
  console.log(`id=${publishResponse.id}`);
}

async function loadEnvFile(filePath) {
  try {
    const source = await readFile(filePath, 'utf8');
    const parsed = parseDotEnv(source);
    for (const [key, value] of Object.entries(parsed)) {
      if (process.env[key] === undefined) {
        process.env[key] = value;
      }
    }
  } catch (error) {
    if (error?.code !== 'ENOENT') {
      throw error;
    }
  }
}

function parseDotEnv(source) {
  const env = {};

  for (const line of source.split(/\r?\n/u)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }

    const separatorIndex = trimmed.indexOf('=');
    if (separatorIndex === -1) {
      continue;
    }

    const key = trimmed.slice(0, separatorIndex).trim();
    let value = trimmed.slice(separatorIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    env[key] = value.replace(/\\n/g, '\n');
  }

  return env;
}

async function readProjectMetadata() {
  const [capacitorConfig, androidBuildGradle] = await Promise.all([
    readFile('capacitor.config.ts', 'utf8'),
    readFile('android/app/build.gradle', 'utf8'),
  ]);

  return {
    appName: extract(capacitorConfig, /appName:\s*['"]([^'"]+)['"]/u, 'appName'),
    bundleId: extract(capacitorConfig, /appId:\s*['"]([^'"]+)['"]/u, 'appId'),
    versionName: extract(androidBuildGradle, /versionName\s+["']([^"']+)["']/u, 'versionName'),
    versionCode: extract(androidBuildGradle, /versionCode\s+(\d+)/u, 'versionCode'),
  };
}

function extract(source, pattern, label) {
  const match = source.match(pattern);
  if (!match) {
    throw new Error(`Unable to determine ${label} from project files.`);
  }
  return match[1];
}

async function ensureFile(filePath, label) {
  try {
    await access(filePath);
  } catch (error) {
    throw new Error(`Missing ${label} file: ${filePath}`);
  }

  return path.resolve(filePath);
}

async function postJson(url, payload) {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const bodyText = await response.text();
  let data;

  try {
    data = JSON.parse(bodyText);
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new Error(`fir.im publish request failed (${response.status}): ${bodyText}`);
  }

  return data;
}

function assertUploadSpec(uploadSpec, label) {
  if (!uploadSpec?.upload_url || !uploadSpec?.key || !uploadSpec?.token) {
    throw new Error(`fir.im did not return a valid ${label} upload spec.`);
  }
}

async function uploadFile({ uploadSpec, filePath, extraFields = {} }) {
  const fileBuffer = await readFile(filePath);
  const file = new File([fileBuffer], path.basename(filePath), {
    type: guessMimeType(filePath),
  });

  const form = new FormData();
  form.set('key', uploadSpec.key);
  form.set('token', uploadSpec.token);
  form.set('file', file);

  for (const [key, value] of Object.entries(extraFields)) {
    form.set(key, value);
  }

  const response = await fetch(uploadSpec.upload_url, {
    method: 'POST',
    body: form,
  });

  const bodyText = await response.text();

  if (!response.ok) {
    throw new Error(`Upload failed (${response.status}): ${bodyText}`);
  }

  if (bodyText) {
    try {
      const parsed = JSON.parse(bodyText);
      if (parsed?.is_completed === false) {
        throw new Error(`Upload did not complete: ${bodyText}`);
      }
    } catch (error) {
      if (error instanceof SyntaxError) {
        return;
      }
      throw error;
    }
  }
}

function guessMimeType(filePath) {
  const lowerCasePath = filePath.toLowerCase();

  if (lowerCasePath.endsWith('.apk')) {
    return 'application/vnd.android.package-archive';
  }
  if (lowerCasePath.endsWith('.png')) {
    return 'image/png';
  }
  if (lowerCasePath.endsWith('.jpg') || lowerCasePath.endsWith('.jpeg')) {
    return 'image/jpeg';
  }
  if (lowerCasePath.endsWith('.webp')) {
    return 'image/webp';
  }

  return 'application/octet-stream';
}
