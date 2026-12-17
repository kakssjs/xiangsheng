import { hash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const release =
  'https://github.com/kakssjs/xiangsheng/releases/download/teahouse-art-v1/';
const artwork = {
  'tianjin-duo.webp':
    '09683be14aab7bd856551ced51b49a63a88db3e77c1e9ba1e6b3a8e1f0d6d8e6',
  'course-arts.webp':
    '3603bda251f535b16d7c3fa024c992d10a1a8600146597f4aebf653ced60c174',
  'dounixue-duo.svg':
    '40a9079407a51d1d6356e738fab485334c2ba1e9d4dc95b0af005cbc2247686c',
  'dounixue-duo-32.png':
    '1311568f7039771eaf6b6fe905ccd348af173df8b870182a3616e04eb7f74559',
  'dounixue-touch.png':
    'cf0124223a3b8b9bc412e3055aae7075534a78f1d586e2c44e9ddb8b87f17161',
};

async function download(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`HTTP ${response.status} fetching ${url}`);
  return response.bytes();
}

mkdirSync('media/home', { recursive: true });
for (const [name, expected] of Object.entries(artwork)) {
  const path = `media/home/${name}`;
  const cached = existsSync(path);
  const bytes = cached ? readFileSync(path) : await download(release + name);
  if (hash('sha256', bytes) !== expected) {
    throw new Error(
      cached
        ? `SHA-256 mismatch for ${path}. Move it aside before retrying.`
        : `SHA-256 mismatch for ${release + name}. Download discarded.`,
    );
  }
  if (!cached) writeFileSync(path, bytes, { flag: 'wx' });
  process.stdout.write(`Verified ${path}\n`);
}
