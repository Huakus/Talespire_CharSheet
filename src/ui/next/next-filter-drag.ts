import { moveListCriterion, updateListFilters, type ListFilters } from './next-list-filters';

interface FilterDragSource { scope: string; id: string; element: HTMLElement; pointerId: number | undefined; x: number; y: number; moved: boolean; }
interface FilterDropTarget { id: string; after: boolean; element: HTMLElement; }

/** Mouse drag/drop, touch/pen dragging and keyboard reordering share one local move. */
export class ListFilterDrag {
  private source: FilterDragSource | null = null;
  private destination: FilterDropTarget | null = null;
  private suppressClickUntil = 0;
  private suppressScope = '';
  private suppressId = '';
  constructor(private root: HTMLElement, private read: (scope: string) => ListFilters | undefined, private changed: (scope: string, id: string) => void) {
    root.addEventListener('dragstart', this.dragStart);
    root.addEventListener('dragover', this.dragOver);
    root.addEventListener('drop', this.drop);
    root.addEventListener('dragend', this.cancel);
    root.addEventListener('pointerdown', this.pointerDown);
    root.addEventListener('pointermove', this.pointerMove);
    root.addEventListener('pointerup', this.pointerUp);
    root.addEventListener('pointercancel', this.cancel);
    root.addEventListener('keydown', this.keyDown);
    root.ownerDocument.addEventListener('click', this.click, true);
  }
  stop(): void {
    this.cancel();
    this.root.removeEventListener('dragstart', this.dragStart);
    this.root.removeEventListener('dragover', this.dragOver);
    this.root.removeEventListener('drop', this.drop);
    this.root.removeEventListener('dragend', this.cancel);
    this.root.removeEventListener('pointerdown', this.pointerDown);
    this.root.removeEventListener('pointermove', this.pointerMove);
    this.root.removeEventListener('pointerup', this.pointerUp);
    this.root.removeEventListener('pointercancel', this.cancel);
    this.root.removeEventListener('keydown', this.keyDown);
    this.root.ownerDocument.removeEventListener('click', this.click, true);
  }
  private chip(target: EventTarget | null): HTMLElement | null {
    const chip = (target as Element | null)?.closest?.<HTMLElement>('button.nf-chip') ?? null;
    return chip && this.root.contains(chip) && !chip.closest('[hidden]') ? chip : null;
  }
  private begin(chip: HTMLElement, x: number, y: number, pointerId?: number): void {
    this.cancel();
    this.source = {scope: chip.dataset.nextList!, id: chip.dataset.filterId!, element: chip, x, y, pointerId, moved: false};
  }
  private point(chip: HTMLElement | null, x: number): void {
    this.destination?.element.removeAttribute('data-filter-drop');
    this.destination = null;
    const source = this.source;
    if (!source?.element.isConnected || !chip || chip.dataset.nextList !== source.scope || chip.dataset.filterId === source.id) return;
    const bounds = chip.getBoundingClientRect(), after = x >= bounds.left + bounds.width / 2;
    this.destination = {id: chip.dataset.filterId!, after, element: chip};
    chip.setAttribute('data-filter-drop', after ? 'after' : 'before');
  }
  private atPoint(x:number,y:number):Element|null {
    const surface=this.root.getRootNode() as Document|ShadowRoot;
    return surface.elementFromPoint?.(x,y)??this.root.ownerDocument.elementFromPoint(x,y);
  }
  private commit(): void {
    const source = this.source, target = this.destination;
    const filters = source && this.read(source.scope);
    const moved = !!source?.element.isConnected && !!target?.element.isConnected && !!filters && moveListCriterion(filters, source!.id, target!.id, target!.after);
    this.cancel();
    if (!moved || !source) return;
    if (source.pointerId !== undefined) {
      this.suppressScope = source.scope; this.suppressId = source.id;
      this.suppressClickUntil = Date.now() + 400;
    }
    this.changed(source.scope, source.id);
  }
  private cancel = (): void => {
    const source = this.source;
    this.source = null;
    this.destination?.element.removeAttribute('data-filter-drop');
    this.destination = null;
    source?.element.classList.remove('nf-dragging');
    if (source?.pointerId !== undefined && source.element.hasPointerCapture?.(source.pointerId)) source.element.releasePointerCapture(source.pointerId);
  };
  private dragStart = (event: DragEvent): void => {
    const chip = this.chip(event.target);
    if (!chip) return;
    // Touch uses Pointer Events, avoiding a second native gesture for the same chip.
    if (this.source?.pointerId !== undefined) { event.preventDefault(); return; }
    this.begin(chip, event.clientX, event.clientY);
    chip.classList.add('nf-dragging');
    if (event.dataTransfer) { event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', chip.dataset.filterId!); }
  };
  private dragOver = (event: DragEvent): void => {
    if (!this.source || this.source.pointerId !== undefined) return;
    this.point(this.chip(event.target), event.clientX);
    if (this.destination) { event.preventDefault(); if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'; }
  };
  private drop = (event: DragEvent): void => {
    if (!this.source || this.source.pointerId !== undefined) return;
    this.point(this.chip(event.target), event.clientX);
    if (this.destination) event.preventDefault();
    this.commit();
  };
  private pointerDown = (event: PointerEvent): void => {
    if (!['touch', 'pen'].includes(event.pointerType) || event.button !== 0 || event.isPrimary === false) return;
    const chip = this.chip(event.target);
    if (!chip) return;
    this.begin(chip, event.clientX, event.clientY, event.pointerId);
    chip.setPointerCapture?.(event.pointerId);
  };
  private pointerMove = (event: PointerEvent): void => {
    const source = this.source;
    if (!source || source.pointerId !== event.pointerId || !source.element.isConnected) return;
    if (!source.moved && Math.hypot(event.clientX - source.x, event.clientY - source.y) < 8) return;
    source.moved = true;
    source.element.classList.add('nf-dragging');
    event.preventDefault();
    this.point(this.chip(this.atPoint(event.clientX, event.clientY)), event.clientX);
  };
  private pointerUp = (event: PointerEvent): void => {
    if (!this.source || this.source.pointerId !== event.pointerId) return;
    if (this.source.moved) {
      event.preventDefault();
      this.suppressScope = this.source.scope;
      this.suppressId = this.source.id;
      this.suppressClickUntil = Date.now() + 400;
      this.point(this.chip(this.atPoint(event.clientX, event.clientY)), event.clientX);
      this.commit();
    } else this.cancel();
  };
  private keyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && this.source) { event.preventDefault(); event.stopImmediatePropagation(); this.cancel(); return; }
    const chip = this.chip(event.target);
    if (!chip || !event.altKey || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const scope = chip.dataset.nextList!, id = chip.dataset.filterId!, filters = this.read(scope);
    if (filters && updateListFilters(filters, ['ArrowLeft', 'ArrowUp'].includes(event.key) ? 'up' : 'down', id)) {
      filters.editing = null;
      filters.notice = `Prioridad actualizada: posición ${filters.criteria.findIndex(row => row.id === id) + 1}.`;
      this.changed(scope, id);
    }
  };
  private click = (event: MouseEvent): void => {
    const target = event.composedPath()[0] ?? event.target;
    const chip = this.chip(target);
    if (chip?.dataset.nextList === this.suppressScope && chip.dataset.filterId === this.suppressId && Date.now() < this.suppressClickUntil) {
      this.suppressClickUntil = 0; event.preventDefault(); event.stopImmediatePropagation(); return;
    }
    // Dismiss in place so the original click can still reach game/navigation controls.
    for (const panel of this.root.querySelectorAll<HTMLElement>('.nf-panel:not([hidden])')) {
      const scope = panel.id.replace('filters-', ''), filters = this.read(scope);
      if (!filters?.editing || (target as Element | null)?.closest?.('.nf-editor')?.parentElement === panel || chip?.dataset.nextList === scope) continue;
      filters.editing = null;
      for (const editor of panel.querySelectorAll<HTMLElement>('.nf-editor')) editor.hidden = true;
      for (const button of panel.querySelectorAll<HTMLElement>('.nf-chip')) button.setAttribute('aria-expanded', 'false');
    }
  };
}
