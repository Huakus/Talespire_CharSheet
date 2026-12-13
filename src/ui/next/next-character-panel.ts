import { focusedResourceContent, focusedPreparationContent, preparationContent } from './next-resource-controls';
import type { CharacterPanelPresentation } from '../browser-app';
import { DAMAGE_TYPES } from '../../domain/equipment/equipment-constants';
import { uiAccentStyle } from '../design-system/theme';
import { escapeNext } from './next-sheet';
import { nextIcon } from './next-icons';
import {NextMerchants} from './next-merchants';

/** Nueva owns the panel shell. The shared controller supplies bound forms and commands. */
export const nextCharacterPanel: CharacterPanelPresentation = {
  createMerchants:(preferences,refresh)=>new NextMerchants(preferences,refresh),
  render({character,tab,mode,purpose,entityId,tabs,content,controls,management,message,section}) {
    const focused = section || ['rest','hp','currency','resource','prepare','interactions'].includes(purpose) || !!entityId;
    if (character && purpose === 'prepare' && !entityId) content = preparationContent(character, content);
    if (character && entityId) {
      if (purpose === 'resource') content = focusedResourceContent(character, entityId, content);
      else if (purpose === 'prepare') content = focusedPreparationContent(character, entityId, content);
      else {
        const template = document.createElement('template'); template.innerHTML = content;
        const card = [...template.content.querySelectorAll<HTMLElement>('[data-combat-execution-key],[data-inventory-id],[data-spell-id],[data-trait-id],[data-note-id]')]
          .find(node => node.dataset.inventoryId === entityId || node.dataset.spellId === entityId || node.dataset.traitId === entityId || node.dataset.noteId === entityId || node.dataset.combatExecutionKey?.endsWith(':' + entityId));
        if (card) { if (card instanceof HTMLDetailsElement) card.open = true; content = card.outerHTML; }
      }
    }
    const zero=!!character&&character.combat.hitPoints.current<=0;
    const theme=document.documentElement.dataset.v2Theme==='light'?'light':'dark';
    const editable=!['progression','interactions','lore','spells','actions','inventory'].includes(tab);
    const panelTabs=tabs.filter(entry=>!['spells','actions','inventory','traits','progression','pets'].includes(entry.id)||entry.id===tab);
    return `<section class="next-character-panel" data-next-character-panel data-sheet-mode="${mode}" style="${character?uiAccentStyle(character.color,theme):''}">
      ${section&&character&&!/<h2[\s>]/.test(content)?`<h2>${escapeNext(purpose==='edit'?'Editar ficha':purpose==='edit-notes'?'Notas del personaje':tabs.find(entry=>entry.id===tab)?.label??'Personaje')}</h2>`:''}
      ${character&&!focused?`<header class="np-toolbar"><label><span class="np-sr-only">Sección del personaje</span><select data-character-panel-tab aria-label="Sección del personaje" ${zero?'disabled':''}>${panelTabs.map(entry=>`<option value="${entry.id}" ${entry.id===tab?'selected':''}>${escapeNext(entry.label)}</option>`).join('')}</select></label>${editable?`<div class="np-modes" role="group" aria-label="Modo del panel"><button type="button" data-sheet-mode-choice="play" aria-pressed="${mode==='play'}" ${zero?'disabled':''}>${nextIcon('play')}Jugar</button><button type="button" data-sheet-mode-choice="edit" aria-pressed="${mode==='edit'}" ${zero?'disabled':''}>${nextIcon('pencil')}Editar</button></div>`:''}</header>`:character?'':'<h2>Crear personaje</h2>'}
      ${section&&character&&['extras','notes'].includes(tab)?`<div class="np-modes" role="group" aria-label="Modo de la sección"><button type="button" data-sheet-mode-choice="play" aria-pressed="${mode==='play'}" ${zero?'disabled':''}>${nextIcon('play')}Jugar</button><button type="button" data-sheet-mode-choice="edit" aria-pressed="${mode==='edit'}" ${zero?'disabled':''}>${nextIcon('pencil')}Editar</button></div>`:''}
      ${message?`<p class="np-message ${message.kind}" role="${message.kind==='error'?'alert':'status'}">${escapeNext(message.text)}</p>`:''}
      ${character&&!['rest','hp','currency','resource','prepare'].includes(purpose)&&mode==='play'&&['summary','actions','spells'].includes(tab)?`<div class="np-roll-controls">${controls}</div>`:''}
      <div class="np-content" data-active-sheet-tab="${tab}" data-panel-purpose="${escapeNext(purpose)}">${content}</div>
      ${character&&!focused?`<details class="np-management"><summary>${nextIcon('users')}Personajes y ajustes</summary>${management}<label>Tema<select id="theme"><option value="dark" ${theme==='dark'?'selected':''}>Oscuro</option><option value="light" ${theme==='light'?'selected':''}>Claro</option></select></label></details>`:''}
    </section>`;
  },
  resources(character, purpose) {
    if (purpose === 'resource') return '';
    const {hitPoints:hp,deathSaves,exhaustion}=character.combat;
    const damageLabels=['Ácido','Contundente','Frío','Fuego','Fuerza','Relámpago','Necrótico','Perforante','Veneno','Psíquico','Radiante','Cortante','Trueno'];
    const content = `<section class="np-resources" aria-label="PG, descansos y recursos">
      <div class="np-health"><span>${nextIcon('heart-pulse')}PG <strong>${hp.current} / ${hp.maximum}</strong>${hp.temporary?`<small>+${hp.temporary} temporales</small>`:''}</span><progress max="${Math.max(1,hp.maximum)}" value="${hp.current}" aria-label="Puntos de golpe"></progress></div>
      <div class="np-health-actions"><label>Cantidad<input id="resource-amount" data-hit-point-amount type="number" min="1" step="1" value="1" aria-label="Cantidad de puntos de golpe"></label><button type="button" data-hit-point-button data-resource-action="damage">${nextIcon('swords')}Daño</button><button type="button" data-hit-point-button data-resource-action="heal">${nextIcon('heart-pulse')}Curar</button><button type="button" data-hit-point-button data-resource-action="temporary">PG temp.</button></div>
      <details><summary>Defensas frente al daño</summary><label>Tipo de daño<select data-incoming-damage-type><option value="">Daño ya calculado</option>${DAMAGE_TYPES.map((type,i)=>`<option value="${type}">${damageLabels[i]}</option>`).join('')}</select></label><label class="checkbox"><input type="checkbox" data-incoming-magical>Daño mágico</label><small>Elegí el tipo para aplicar las defensas de objetos. Si ya ajustaste resistencias o vulnerabilidades, usá Daño ya calculado.</small></details>
      ${hp.current<=0?`<section class="np-death" aria-label="Salvaciones de muerte"><strong>${deathSaves.successes} éxitos · ${deathSaves.failures} fallos</strong><div class="card-buttons"><button type="button" data-add-death-save="success" ${deathSaves.successes>=3||deathSaves.failures>=3?'disabled':''}>${nextIcon('heart-pulse')}Éxito</button><button type="button" data-add-death-save="failure" ${deathSaves.successes>=3||deathSaves.failures>=3?'disabled':''}>${nextIcon('skull')}Fallo</button><button type="button" data-reset-death-saves>Reiniciar</button></div></section>`:''}
      <label>Agotamiento<input id="exhaustion-level" type="number" min="0" max="6" step="1" value="${exhaustion}"></label><button type="button" data-resource-action="exhaustion">Guardar agotamiento</button>
    </section>`;
    if (purpose === 'rest') {
      return '<p>Usá Descansar en la ficha para preparar un descanso.</p>';
    }
    if (purpose === 'hp') {
      const template = document.createElement('template'); template.innerHTML = content;
      template.content.querySelector('.np-rest')?.remove();
      return template.innerHTML;
    }
    return content;
  },
};
