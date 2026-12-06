import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  // The perf build is optimized like production but keeps the dev-only seed and probe.
  define: mode === 'perf' ? { 'import.meta.env.DEV': 'true' } : {},
  build: { outDir: mode === 'perf' ? 'dist-perf' : 'dist' },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
}));
