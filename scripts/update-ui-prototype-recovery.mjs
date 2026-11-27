import { readFile, writeFile } from 'node:fs/promises';

// Share presentation styles only; prototype commands and fixture data stay synthetic.
const target = new URL('../docs/v2/ui-redesign/compact-icon-sheet.html', import.meta.url);
let html = await readFile(target, 'utf8');
let css = await readFile(new URL('../src/ui/next/next-recovery.css', import.meta.url), 'utf8');
css = css.replaceAll(':is(.next-interface,.next-character-panel)', '#ts-compact-icon-review .ic-sheet.ic-sheet')
  .replaceAll('var(--ui-accent-border)', 'color-mix(in srgb,var(--ic-accent) 55%,var(--ic-line))')
  .replaceAll('var(--ui-accent-surface)', 'color-mix(in srgb,var(--ic-accent) 10%,var(--ic-surface))')
  .replaceAll('--ui-border-subtle','--ic-line').replaceAll('--ui-text-secondary','--ic-muted')
  .replaceAll('--ui-bg-surface','--ic-surface').replaceAll('--ui-text','--ic-ink').replaceAll('--ui-accent','--ic-accent');
const start='/* BEGIN LOCAL RECOVERY STYLES */',end='/* END LOCAL RECOVERY STYLES */';
if (!html.includes(start)) { const at=html.lastIndexOf('</style>');html=html.slice(0,at)+start+'\n'+end+'\n'+html.slice(at); }
const from=html.indexOf(start)+start.length,to=html.indexOf(end,from);
if (to<0) throw new Error('Missing recovery style marker');
await writeFile(target,html.slice(0,from)+'\n'+css+'\n'+html.slice(to),'utf8');
