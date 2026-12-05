import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Logger } from '@nestjs/common';

/** Must match `base` in vite.config.ts. */
const ASSETS_BASE = '/assets/';

interface ManifestChunk {
  file: string;
  css?: string[];
}

type Manifest = Record<string, ManifestChunk>;

/**
 * Resolves a Vite entry such as "client/main.ts" to its <link> and <script> tags,
 * using the manifest Vite writes to public/assets/.vite/manifest.json.
 */
export class ViteAssets {
  private readonly logger = new Logger(ViteAssets.name);
  private readonly manifestPath: string;
  private cachedManifest?: Manifest;
  private warnedMissing = false;

  constructor(
    outDir: string,
    private readonly options: { cache: boolean; required: boolean },
  ) {
    this.manifestPath = join(outDir, '.vite', 'manifest.json');
    if (options.required && !existsSync(this.manifestPath)) {
      throw new Error(
        `Client build not found at ${this.manifestPath}. Run "npm run build" first.`,
      );
    }
  }

  tags(entry: string): string {
    const manifest = this.readManifest();
    if (!manifest) return '';
    const chunk = manifest[entry];
    if (!chunk) throw new Error(`Vite manifest has no entry "${entry}"`);
    const styles = (chunk.css ?? []).map(
      (file) => `<link rel="stylesheet" href="${ASSETS_BASE}${file}">`,
    );
    return [
      ...styles,
      `<script type="module" src="${ASSETS_BASE}${chunk.file}"></script>`,
    ].join('\n');
  }

  private readManifest(): Manifest | undefined {
    if (this.cachedManifest) return this.cachedManifest;
    if (!existsSync(this.manifestPath)) {
      this.warnOnce(
        `No client build at ${this.manifestPath}: pages render without CSS and JavaScript until "npm run dev" or "npm run build" creates it.`,
      );
      return undefined;
    }
    try {
      const manifest = JSON.parse(
        readFileSync(this.manifestPath, 'utf8'),
      ) as Manifest;
      if (this.options.cache) this.cachedManifest = manifest;
      return manifest;
    } catch (error) {
      // Vite in watch mode may be rewriting the file; the next request reads it again.
      this.logger.warn(
        `Could not read ${this.manifestPath}: ${error instanceof Error ? error.message : String(error)}`,
      );
      return undefined;
    }
  }

  private warnOnce(message: string): void {
    if (this.warnedMissing) return;
    this.warnedMissing = true;
    this.logger.warn(message);
  }
}
