import {readFile,writeFile} from 'node:fs/promises';
const target=new URL('../docs/v2/ui-redesign/compact-icon-sheet.html',import.meta.url);
let html=await readFile(target,'utf8');
const tokens={'--ui-text-secondary':'--ic-muted','--ui-text':'--ic-ink','--ui-bg-surface':'--ic-surface','--ui-border-subtle':'--ic-line','--ui-border':'--ic-line','--ui-accent':'--ic-accent','--ui-danger':'--ic-danger','--ui-focus-ring':'--ic-accent'};
function colors(css){css=css.replaceAll('var(--ui-accent-surface)','color-mix(in srgb,var(--ic-accent) 12%,transparent)');for(const [from,to]of Object.entries(tokens))css=css.replaceAll(`var(${from})`,`var(${to})`);return css;}
function replace(label,css){const start=`/* BEGIN ${label} PREVIEW */`,end=`/* END ${label} PREVIEW */`,a=html.indexOf(start),b=html.indexOf(end,a);if(a<0||b<0)throw new Error('Missing canonical action markers');html=html.slice(0,a)+start+'\n'+css+'\n'+html.slice(b);}
const source=await readFile(new URL('../src/ui/next/next-action-editor.css',import.meta.url),'utf8');
const editor=colors(source.replace(/^@import.*;\r?\n/,'')).replace(/([^{}]+)\{/g,(whole,selectors)=>selectors.trim().startsWith('@')?whole:selectors.split(',').map(selector=>'#ts-compact-icon-review .ic-dialog .se-editor '+selector.trim()).join(',')+'{');
replace('ACTION EDITOR',editor);
const all=await readFile(new URL('../src/ui/next/next.css',import.meta.url),'utf8');
const flow=colors(all.split('/* BEGIN ACTION RESOLUTION STYLES */')[1].split('/* END ACTION RESOLUTION STYLES */')[0]).replaceAll('.next-interface','#ts-compact-icon-review .ic-sheet.ic-sheet')
  .replaceAll('.na-resolve-attack','[data-action^="demo-action-attack:"]').replaceAll('.na-resolve-damage','[data-action^="demo-action-damage:"]').replaceAll('.na-resolve-cancel','[data-action^="demo-action-cancel:"]')
  .replaceAll('.na-resolve','[data-action^="demo-action-"]');
replace('ACTION FLOW',flow);
await writeFile(target,html,'utf8');console.log('Updated canonical action editor and flow styles.');
