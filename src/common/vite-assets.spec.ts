import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ViteAssets } from './vite-assets.js';

describe('ViteAssets', () => {
  let outDir: string;

  beforeEach(async () => {
    outDir = await mkdtemp(join(tmpdir(), 'vite-assets-'));
  });

  afterEach(async () => {
    await rm(outDir, { recursive: true, force: true });
  });

  it('turns an entry into stylesheet and module script tags', async () => {
    await mkdir(join(outDir, '.vite'));
    await writeFile(
      join(outDir, '.vite', 'manifest.json'),
      JSON.stringify({
        'client/main.ts': { file: 'main-abc.js', css: ['main-def.css'] },
      }),
    );
    const assets = new ViteAssets(outDir, { cache: false, required: true });
    expect(assets.tags('client/main.ts')).toBe(
      '<link rel="stylesheet" href="/assets/main-def.css">\n' +
        '<script type="module" src="/assets/main-abc.js"></script>',
    );
  });

  it('renders no tags before the first client build, outside production', () => {
    const assets = new ViteAssets(outDir, { cache: false, required: false });
    expect(assets.tags('client/main.ts')).toBe('');
  });

  it('refuses to start in production without a client build', () => {
    expect(
      () => new ViteAssets(outDir, { cache: true, required: true }),
    ).toThrow(/npm run build/);
  });
});
