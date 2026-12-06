import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const BUDGET_KB = { js: 250, jsGzip: 78, css: 8 };

const dir = 'dist/assets';
const read = (extension) =>
  readdirSync(dir)
    .filter((name) => name.endsWith(extension))
    .map((name) => readFileSync(`${dir}/${name}`));

const js = Buffer.concat(read('.js'));
const css = Buffer.concat(read('.css'));
const sizes = {
  js: js.length / 1024,
  jsGzip: gzipSync(js).length / 1024,
  css: css.length / 1024,
};

let failed = false;
for (const [key, budget] of Object.entries(BUDGET_KB)) {
  const ok = sizes[key] <= budget;
  failed ||= !ok;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${key}: ${sizes[key].toFixed(1)} KB (budget ${budget} KB)`);
}
process.exit(failed ? 1 : 0);
