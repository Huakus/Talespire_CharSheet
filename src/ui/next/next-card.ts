import {escapeNext as esc} from './next-sheet';
import {nextIcon,type NextIcon} from './next-icons';

/** Shared card vocabulary used by the player sheet and GM catalogs. */
export function nextCardIdentity(name:string,subtitle:string,icon:NextIcon):string {
  return `<span class="na-glyph">${nextIcon(icon)}</span><span class="na-name"><strong>${esc(name)}</strong>${subtitle?`<small>${esc(subtitle)}</small>`:''}</span>${nextIcon('chevron-down')}`;
}
export function nextCardFact(icon:NextIcon,value:string|number,help:string):string {
  return `<span class="na-fact" tabindex="0" aria-label="${esc(help)}" data-next-tip="${esc(help)}">${nextIcon(icon)}<span>${esc(value)}</span></span>`;
}
