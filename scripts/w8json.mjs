// Turns the web app's widget 8 data (var W8DATA = {...};) into public/w8data.json, fetched when device 8 opens.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const src = new URL('../data/38_w8data.js', import.meta.url);
const out = new URL('../public/w8data.json', import.meta.url);
if (!existsSync(out)) {
  const t = readFileSync(src, 'utf8');
  const json = t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1);
  JSON.parse(json);
  writeFileSync(out, json);
  console.log('w8data.json written', json.length);
}
