import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

// Builds the browser code in client/ into public/assets, plus the manifest the server
// reads to link the hashed files (src/common/vite-assets.ts). Tests use vitest.config.ts.
export default defineConfig({
  base: '/assets/',
  // public/ is served by Nest; without this, Vite would copy it into its own output.
  publicDir: false,
  plugins: [tailwindcss()],
  build: {
    outDir: 'public/assets',
    // Files go straight into outDir, so URLs are /assets/<file> rather than /assets/assets/<file>.
    assetsDir: '',
    emptyOutDir: true,
    manifest: true,
    rolldownOptions: { input: 'client/main.ts' },
  },
});
