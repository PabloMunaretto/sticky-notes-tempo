import { defineConfig } from '@playwright/test';

const viewport = { width: 1024, height: 768 };
const server = (command: string, port: number) => ({
  command: `${command} --host 127.0.0.1 --port ${String(port)} --strictPort`,
  url: `http://127.0.0.1:${String(port)}`,
  reuseExistingServer: false,
  timeout: 120_000,
});

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: true,
  reporter: 'list',
  use: { viewport },
  webServer: [
    server('pnpm build && pnpm preview', 4173),
    server('pnpm build:perf && pnpm exec vite preview --outDir dist-perf', 4174),
  ],
  projects: [
    {
      name: 'chrome',
      testIgnore: /perf\.spec/,
      use: { channel: 'chrome', baseURL: 'http://127.0.0.1:4173' },
    },
    {
      name: 'msedge',
      testIgnore: /perf\.spec/,
      use: { channel: 'msedge', baseURL: 'http://127.0.0.1:4173' },
    },
    {
      name: 'firefox',
      testIgnore: /perf\.spec/,
      use: { browserName: 'firefox', baseURL: 'http://127.0.0.1:4173' },
    },
    {
      name: 'perf',
      testMatch: /perf\.spec/,
      use: { channel: 'chrome', baseURL: 'http://127.0.0.1:4174' },
    },
  ],
});
