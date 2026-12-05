import { readFileSync } from 'node:fs';

const allowed = ['react', 'react-dom'];
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const extra = Object.keys(pkg.dependencies ?? {}).filter((name) => !allowed.includes(name));

if (extra.length > 0) {
  console.error(`Unexpected runtime dependencies: ${extra.join(', ')}`);
  process.exit(1);
}
