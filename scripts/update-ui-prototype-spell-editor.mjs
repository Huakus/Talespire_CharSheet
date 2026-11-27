import {readFile,writeFile} from 'node:fs/promises';
const target=new URL('../docs/v2/ui-redesign/compact-icon-sheet.html',import.meta.url);
let html=await readFile(target,'utf8');
let css=await readFile(new URL('../src/ui/next/next-spell-editor.css',import.meta.url),'utf8');
const tokens={'--ui-text-secondary':'--ic-muted','--ui-text':'--ic-ink','--ui-bg-surface':'--ic-surface','--ui-border-subtle':'--ic-line','--ui-border':'--ic-line','--ui-accent':'--ic-accent','--ui-danger':'--ic-danger','--ui-focus-ring':'--ic-accent'};
css=css.replaceAll('var(--ui-accent-surface)','color-mix(in srgb,var(--ic-accent) 12%,transparent)');
for(const [from,to] of Object.entries(tokens))css=css.replaceAll(`var(${from})`,`var(${to})`);
css=css.replace(/([^{}]+)\{/g,(whole,selectors)=>{
  if(selectors.trim().startsWith('@'))return whole;
  return selectors.split(',').map(value=>{
    const selector=value.trim();
    return '#ts-compact-icon-review .ic-dialog '+(selector===':host'?'.se-editor':selector.startsWith('.se-')||selector.startsWith('[data-se-')?selector:'.se-editor '+selector);
  }).join(',')+'{';
});
const start='/* BEGIN SPELL EDITOR PREVIEW */',end='/* END SPELL EDITOR PREVIEW */';
const a=html.indexOf(start),b=html.indexOf(end,a);
if(a<0||b<0)throw new Error('Missing canonical spell editor markers');
html=html.slice(0,a)+start+'\n'+css+'\n'+html.slice(b);
await writeFile(target,html,'utf8');
console.log('Updated canonical spell editor styles.');
