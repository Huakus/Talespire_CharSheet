import type {MonsterDefinition,MonsterFeature} from '../../domain/monsters/monster-catalog';
import {monsterSavingThrow,monsterPassiveChecks,parseMonsterChecks} from '../../domain/monsters/monster-checks';
import {SAVE_DEFINITIONS,SKILL_DEFINITIONS,type SaveKey,type SkillKey} from '../../domain/character/character-checks';
import {monsterDiceExpressions} from '../../domain/monsters/monster-audit';
import {resolveMonsterSpell} from '../../domain/monsters/monster-spells';
import type {SpellDefinition} from '../../domain/character/character-spell-model';
import {renderMonsterSpellRolls} from '../monster-spells';
import {renderSaveDifficulty} from '../save-difficulty';
import {renderDamageTypes} from '../damage-types';
import {nextIcon,type NextIcon} from './next-icons';
import {abilityIcons,skillIcons,escapeNext as esc} from './next-sheet';

const signed=(n:number)=>`${n>=0?'+':''}${n}`;
const tip=(text:string)=>`aria-label="${esc(text)}" title="${esc(text)}" data-next-tip="${esc(text)}"`;
const group=(title:string,body:string)=>`<section class="np-pet-group"><h3>${title}</h3>${body}</section>`;
const abilities=Object.keys(SAVE_DEFINITIONS) as SaveKey[];
const statKeys=['Str','Dex','Con','Int','Wis','Cha'];

/** Uses the same glyphs, order and modifiers as the character sheet; full scores live in the tooltip. */
export function petChecks(d:MonsterDefinition):string{
  const check=(expression:string,name:string,icon:NextIcon,value:number,ability:SaveKey,help:string,save=false)=>`<button type="button" class="gm-roll ns-check ${save?'gm-save-roll ns-save':'ns-ability'}" data-ability="${ability}" data-roll-name="${esc(d.name+' · '+name)}" data-roll-expression="${expression}" ${tip(help)}>${nextIcon(icon)}<strong>${signed(value)}</strong></button>`;
  const pairs=abilities.map((ability,i)=>{const score=d.abilities[statKeys[i]!]??10,modifier=Math.floor((score-10)/2),save=monsterSavingThrow(d,ability),label=SAVE_DEFINITIONS[ability].label;return `<div class="np-pet-attribute-pair">${check(`1d20${signed(modifier)}`,label,abilityIcons[ability],modifier,ability,`${label} · puntuación ${score}\nModificador: ${signed(modifier)}`)}${check(`1d20${signed(save)}`,'Salvación de '+label,'shield-check',save,ability,`Salvación de ${label}: ${signed(save)}`,true)}</div>`;}).join('');
  const skills=parseMonsterChecks(d.skills,'skills'),saves=parseMonsterChecks(d.saves,'saves');
  const cells=abilities.flatMap(ability=>(Object.keys(SKILL_DEFINITIONS)as SkillKey[]).filter(key=>SKILL_DEFINITIONS[key].ability===ability&&skills.bonuses[key]!==undefined).sort((a,b)=>SKILL_DEFINITIONS[a].label.localeCompare(SKILL_DEFINITIONS[b].label,'es')).map(key=>check(`1d20${signed(skills.bonuses[key]!)}`,SKILL_DEFINITIONS[key].label,skillIcons[key],skills.bonuses[key]!,ability,`${SKILL_DEFINITIONS[key].label}: ${signed(skills.bonuses[key]!)}`))).join('');
  const passives=monsterPassiveChecks(d),unknown=[...saves.unparsed,...skills.unparsed];
  return group('Características y salvaciones',`<div class="np-pet-attributes">${pairs}</div>`)+(cells?group('Habilidades',`<div class="np-pet-skills">${cells}</div>`):'')+group('Pasivas',`<div class="np-pet-passives">${(['perception','investigation','insight']as const).map(key=>`<span tabindex="0" ${tip(SKILL_DEFINITIONS[key].label+' pasiva: '+(passives[key]??'sin dato'))}>${nextIcon(skillIcons[key])}<strong>${passives[key]??'—'}</strong></span>`).join('')}</div>`)+`<details data-pet-detail="senses"><summary>${nextIcon('eye')}Sentidos e idiomas${nextIcon('chevron-down')}</summary><div class="np-pet-detail-body"><p>${esc(d.senses.join(' · ')||'Sin sentidos registrados.')}</p><p>${esc(d.languages.join(' · ')||'Sin idiomas registrados.')}</p>${unknown.length?`<p>${esc(unknown.join(' · '))}</p>`:''}</div></details>`;
}

/** Display only explicit saves and damage types; the complete source rule stays available. */
function featureFacts(feature:MonsterFeature):string{
  const names='fuerza|destreza|constituci[oó]n|inteligencia|sabidur[ií]a|carisma|strength|dexterity|constitution|intelligence|wisdom|charisma|FUE|DES|CON|INT|SAB|CAR|STR|DEX|WIS|CHA';
  const after=new RegExp(`\\b(?:CD|DC)\\s*(\\d+)\\s*(?:de\\s+)?(${names})\\b`,'i').exec(feature.content);
  const before=new RegExp(`(?:salvaci[oó]n\\s+(?:de\\s+)?|saving throw\\s+(?:of\\s+)?)(${names})[^.;\\n]{0,25}?\\b(?:CD|DC)\\s*(\\d+)`,'i').exec(feature.content);
  const save=after?renderSaveDifficulty(after[2]!,Number(after[1])):before?renderSaveDifficulty(before[1]!,Number(before[2])):'';
  const damage=[...feature.content.matchAll(/\b\d+d\d+(?:\s*[+-]\s*\d+)?\s*(?:puntos?\s+de\s+|de\s+)?(?:daño\s+)?(ácido|acido|contundente|frío|frio|fuego|fuerza|relámpago|rayo|necrótico|necrotico|perforante|veneno|psíquico|psiquico|radiante|cortante|trueno|acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder)\b/gi)].map(m=>m[1]!);
  return save+(damage.length?`<span class="np-pet-damage-types">${renderDamageTypes([...new Set(damage)].join('/'))}</span>`:'');
}
export function petFeatures(d:MonsterDefinition,section:'traits'|'actions'|'reactions'|'legendaryActions',title:string):string{
  if(!d[section].length)return '';
  const icon:NextIcon=section==='traits'?'bookmark':section==='reactions'?'undo-2':section==='legendaryActions'?'star':'swords';
  return group(title,`<div class="np-pet-cards">${d[section].map((feature,index)=>{
    const rolls=monsterDiceExpressions(feature.content),facts=featureFacts(feature);
    return `<article class="np-pet-card"><details data-pet-detail="${section}:${index}"><summary class="np-pet-card-title"><span class="np-pet-glyph">${nextIcon(icon)}</span><span><strong>${esc(feature.name)}</strong>${feature.usage?`<small>${esc(feature.usage)}</small>`:''}</span>${nextIcon('chevron-down')}</summary><div class="np-pet-detail-body"><p class="next-description">${esc(feature.content||'Sin descripción.')}</p></div></details>${rolls.length||facts?`<div class="np-pet-card-facts">${facts}${rolls.map(expression=>{const attack=/^1d20/i.test(expression),label=attack?'Ataque':'Daño / efecto',value=attack?expression.replace(/^1d20\+?/i,''):'',display=attack?signed(Number(value||0)):expression;return `<button type="button" class="gm-roll np-pet-roll" data-roll-name="${esc(d.name+' · '+feature.name)}" data-roll-expression="${esc(expression)}" ${tip(`${label}: ${expression} · ${feature.name}`)}>${nextIcon(attack?'target':'swords')}<strong>${esc(display)}</strong></button>`;}).join('')}</div>`:''}</article>`;
  }).join('')}</div>`);
}

/** The common creature spell engine still owns formulas, warnings, save DC and upcasting. */
export function petSpellRolls(d:MonsterDefinition,spell:SpellDefinition,key:string|null,level:number):string{
  const template=document.createElement('template');template.innerHTML=renderMonsterSpellRolls(d,spell,key,level,d.name);
  for(const button of template.content.querySelectorAll<HTMLButtonElement>('button.gm-roll')){
    const expression=button.dataset.rollExpression!,attack=/^1d20/i.test(expression),label=button.textContent?.replace(expression,'').trim()||'Tirada',healing=/curaci/i.test(label);
    button.classList.add('np-pet-roll');button.setAttribute('aria-label',`${spell.name} · ${label}: ${expression}`);button.title=`${label}: ${expression}`;button.dataset.nextTip=button.title;
    button.innerHTML=nextIcon(attack?'target':healing?'heart-pulse':'swords')+`<strong>${esc(attack?signed(Number(expression.slice(4)||0)):expression)}</strong>`;
  }
  return template.innerHTML;
}
export function petSpells(d:MonsterDefinition,catalog:readonly SpellDefinition[],getLevel:(name:string)=>number|undefined):string{
  return group('Magia',`<div class="np-pet-cards">${d.spells.map((name,index)=>{
    const found=resolveMonsterSpell(name,catalog);if(!found)return `<article class="np-pet-card"><strong>${esc(name)}</strong><p>No se encontró este conjuro en el catálogo.</p><button type="button" data-pet-action="edit">Revisar conjuros</button></article>`;
    const spell=found.definition,level=Math.max(spell.level,Math.min(9,getLevel(name)??spell.level));
    const fact=(glyph:NextIcon,value:string,help:string)=>value?`<span tabindex="0" ${tip(help+': '+value)}>${nextIcon(glyph)}${esc(value)}</span>`:'';
    return `<article class="np-pet-card" data-monster-spell="${esc(name)}"><details data-pet-detail="spell:${index}"><summary class="np-pet-card-title"><span class="np-pet-glyph">${nextIcon('sparkles')}</span><span><strong>${esc(spell.name)}</strong><small>${spell.level?'N'+spell.level:'Truco'}${spell.concentration?' · Concentración':''}${spell.ritual?' · Ritual':''}</small></span>${nextIcon('chevron-down')}</summary><div class="np-pet-detail-body"><p class="next-description">${esc(spell.description)}</p>${spell.higherLevels?`<p>${esc(spell.higherLevels)}</p>`:''}<p>${esc(spell.components)}${spell.material?' · '+esc(spell.material):''}</p></div></details><div class="np-pet-spell-meta">${fact('play',spell.castingTime,'Lanzamiento')}${fact('route',spell.range,'Alcance')}${fact('history',spell.duration,'Duración')}</div>${spell.level>0&&(spell.upcastDamageExpression||spell.higherLevels)?`<label class="np-pet-slot"><span class="np-pet-sr-only">Nivel de lanzamiento de ${esc(spell.name)}</span><select data-monster-spell-level aria-label="Nivel de lanzamiento de ${esc(spell.name)}">${Array.from({length:10-spell.level},(_,i)=>`<option value="${spell.level+i}" ${spell.level+i===level?'selected':''}>N${spell.level+i}</option>`).join('')}</select></label>`:''}<div class="np-pet-card-facts" data-monster-spell-output>${petSpellRolls(d,spell,found.key,level)}</div></article>`;
  }).join('')}</div><details data-pet-detail="casting-costs"><summary>${nextIcon('book-open')}Usos y costes de magia${nextIcon('chevron-down')}</summary><p>Resolvé usos, espacios, objetivos y concentración según las reglas de la criatura; estas tiradas no gastan recursos automáticamente.</p></details>`);
}
