import { readFile, writeFile } from 'node:fs/promises';

// Embed the production palette and color rules so the canonical review stays offline.
const target = new URL('../docs/v2/ui-redesign/compact-icon-sheet.html', import.meta.url);
const tokens = await readFile(new URL('../src/ui/design-system/tokens.css', import.meta.url), 'utf8');
const [dark, light] = tokens.split(':root[data-v2-theme="light"]');
const palette = source => Object.fromEntries([...source.matchAll(/(--ui-damage-[a-z]+):\s*(#[0-9a-f]{6});/g)].map(match => [match[1], match[2]]));
const darkColors = palette(dark), lightColors = palette(light);
const scope = '#ts-compact-icon-review .ic-sheet.ic-sheet';
const declarations = Object.entries(darkColors).map(([key, value]) => {
  if (!lightColors[key]) throw new Error('Missing light damage color: ' + key);
  return `  ${key}: light-dark(${lightColors[key]}, ${value});`;
}).join('\n');
const rules = (await readFile(new URL('../src/ui/design-system/damage-types.css', import.meta.url), 'utf8'))
  .replace(/^([.\[])/gm, scope + ' $1').replaceAll('--ui-text-secondary', '--ic-muted');
const css = `${scope} {\n${declarations}\n}\n${rules}`;
let html = await readFile(target, 'utf8');
const start = '/* BEGIN LOCAL DAMAGE COLORS */', end = '/* END LOCAL DAMAGE COLORS */';
if (!html.includes(start)) html = html.replace('</style>', `${start}\n${end}\n</style>`);
const from = html.indexOf(start) + start.length, to = html.indexOf(end, from);
if (to < 0) throw new Error('Missing damage color marker');
html = html.slice(0, from) + '\n' + css + '\n' + html.slice(to);
await writeFile(target, html, 'utf8');
