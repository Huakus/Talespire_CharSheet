import {readFile, writeFile} from 'node:fs/promises';
import {transformWithOxc} from 'vite';

// Only the presentation helper is shared. Synthetic fixture facets and game flows stay in the HTML.
const target = new URL('../docs/v2/ui-redesign/compact-icon-sheet.html', import.meta.url);
let html = await readFile(target, 'utf8');
const source = (await Promise.all(['next-list-filters.ts','next-filter-drag.ts','next-filter-preferences.ts'].map(name=>readFile(new URL('../src/ui/next/'+name, import.meta.url), 'utf8')))).join('\n')
  .replace(/^import .*;\r?\n/gm, '').replace(/\bexport /g, '')
  .replace(/\bnextIcon\b/g, 'icon').replace(/\bescapeNext\b/g, 'esc').replace(/data-next-tip/g, 'data-tooltip').replaceAll('ns-sr-only','ic-sr-only');
const js = (await transformWithOxc(source, 'next-list-filters.ts', {target:'es2022'})).code;
const css = (await readFile(new URL('../src/ui/next/next-list-filters.css', import.meta.url), 'utf8'))
  .split('/* BEGIN LIST FILTER STYLES */')[1].split('/* END LIST FILTER STYLES */')[0]
  .replaceAll(':is(.next-interface,.ngm-monsters,.ngt-content)', '#ts-compact-icon-review .ic-sheet.ic-sheet')
  .replaceAll(':is(.next-interface,.ngm-monsters)', '#ts-compact-icon-review .ic-sheet.ic-sheet')
  .replaceAll('--ui-bg-surface','--ic-surface').replaceAll('--ui-text-muted', '--ic-muted').replaceAll('--ui-text','--ic-ink').replaceAll('--ui-border', '--ic-line').replaceAll('--ui-accent', '--ic-accent');
const cards=(await readFile(new URL('../src/ui/next/next-list-cards.css',import.meta.url),'utf8'))
  .replaceAll(':is(.next-interface,.ngm-monsters,.ngt-content,.ngc-combat)','#ts-compact-icon-review .ic-sheet.ic-sheet')
  .replaceAll(':is(.ngm-monsters,.ngt-content,.ngc-combat)','#ts-compact-icon-review .ic-sheet.ic-sheet')
  .replaceAll('--ui-bg-surface','--ic-surface').replaceAll('--ui-text-secondary','--ic-muted').replaceAll('--ui-border-subtle','--ic-line').replaceAll('--ui-text','--ic-ink').replaceAll('--ui-border','--ic-line').replaceAll('--ui-accent','--ic-accent');
function replace(start, end, content, anchor) {
  if (!html.includes(start)) { const at = html.lastIndexOf(anchor); if (at < 0) throw new Error('Missing filter anchor'); html = html.slice(0,at) + `${start}\n${end}\n` + html.slice(at); }
  const a = html.indexOf(start) + start.length, b = html.indexOf(end, a);
  if (b < 0) throw new Error('Missing filter marker');
  html = html.slice(0, a) + '\n' + content + '\n' + html.slice(b);
}
replace('/* BEGIN LOCAL LIST FILTERS */', '/* END LOCAL LIST FILTERS */', js, '      function actionsPage()');
replace('/* BEGIN LOCAL FILTER STYLES */', '/* END LOCAL FILTER STYLES */', css, '</style>');
replace('/* BEGIN LOCAL CARD STYLES */','/* END LOCAL CARD STYLES */',cards,'</style>');
await writeFile(target, html, 'utf8');
console.log('Updated self-contained prototype filters.');
