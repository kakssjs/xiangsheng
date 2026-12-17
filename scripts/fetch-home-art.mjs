import { hash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const release =
  'https://github.com/kakssjs/xiangsheng/releases/download/teahouse-art-v1/';
const artwork = {
  'tianjin-duo.webp':
    '09683be14aab7bd856551ced51b49a63a88db3e77c1e9ba1e6b3a8e1f0d6d8e6',
  'course-arts.webp':
    '3603bda251f535b16d7c3fa024c992d10a1a8600146597f4aebf653ced60c174',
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
