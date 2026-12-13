import {createServer} from 'vite';
import {readFile,writeFile} from 'node:fs/promises';

// Run the authoritative recipe at build time instead of in TaleSpire's WebView.
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true},appType:'custom',optimizeDeps:{noDiscovery:true}});
try {
  const {PHB_SPELLS,XANATHAR_SPELL_KEYS}=await server.ssrLoadModule('/src/domain/character/phb-spells-source.ts');
  const {SpellDefinitionSchema}=await server.ssrLoadModule('/src/domain/character/character-spell-model.ts');
  const source=new URL('../src/domain/character/',import.meta.url);
  const srd=JSON.parse(await readFile(new URL('phb-srd-spells.json',source),'utf8'));
  const translations=JSON.parse(await readFile(new URL('spells-es-2014.json',source),'utf8'));
  const englishKeys=Object.fromEntries(srd.map(spell=>[spell.name.toLowerCase(),spell.key]));
  for(const [key,translation] of Object.entries(translations))englishKeys[translation.englishName.toLowerCase()]=key;
  for(const spell of Object.values(PHB_SPELLS))SpellDefinitionSchema.parse(spell);
  const names=Object.fromEntries(Object.entries(translations).map(([key,{name,englishName}])=>[key,{name,englishName}]));
  const text=JSON.stringify({spells:PHB_SPELLS,xanatharKeys:[...XANATHAR_SPELL_KEYS],englishKeys,translations:names})+'\n';
  const target=new URL('phb-spells-runtime.json',source);
  let previous='';try{previous=await readFile(target,'utf8');}catch(error){if(error.code!=='ENOENT')throw error;}
  if(previous!==text)await writeFile(target,text,'utf8');
  console.log(`Runtime spell catalog: ${Object.keys(PHB_SPELLS).length} validated spells (${Buffer.byteLength(text)} bytes).`);
} finally {await server.close();}
