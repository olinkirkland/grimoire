import type { SheetContentKind } from '@/schema/sheet';
import type { World } from '@/schema/world';
import {
    appendBox,
    duplicateBox,
    moveBox,
    removeBox,
    replaceBox,
    setRect,
    type Cells
} from '@/utils/sheet/sheet-box-edit';
import { newBox } from '@/utils/sheet/sheet-box-new';
import { rawPageBoxes } from '@/utils/sheet/sheet-draft';
import type { WorldDocument } from '@/utils/world/world-library';
import type { Ref, ShallowRef } from 'vue';
import type { DesignerMode, DesignerSelection } from './designer-types';

/** What the box actions need from the designer store. */
export interface SheetBoxContext {
    draft: ShallowRef<WorldDocument | null>;
    update: (next: WorldDocument) => void;
    mode: Ref<DesignerMode>;
    pageIndex: Ref<number>;
    selection: Ref<DesignerSelection>;
    /** The draft read leniently, for the answers a new box can be bound to. */
    world: () => World | null;
}

/**
 * The designer store's actions on the boxes of a sheet page: add one, replace one, set its position and size, copy,
 * remove and reorder. Every change goes through `update`, so each is one undo step. Indexes are places in the stored
 * `boxes`; `replaceSheetBox` and `setSheetBoxRect` are what dragging and resizing on the canvas use.
 */
export function sheetBoxActions(context: SheetBoxContext) {
    const { draft, update, mode, pageIndex, selection } = context;

    const editing = () => mode.value === 'edit' && !!draft.value;

    const select = (page: number, box: number) => {
        selection.value = { kind: 'box', page, box };
    };

    /** Adds a new box of a kind to the page shown and selects it. Returns its place, or -1 when it can't be added. */
    function addSheetBox(kind: SheetContentKind): number {
        if (!editing() || !draft.value) return -1;
        const page = pageIndex.value;
        const box = newBox(kind, context.world(), rawPageBoxes(draft.value, page));
        if (!box) return -1;
        const added = appendBox(draft.value, page, box);
        if (added.index === -1) return -1;
        update(added.document);
        select(page, added.index);
        return added.index;
    }

    /** Puts a whole new box in place of the one at `index` of `page`; the selection stays. */
    function replaceSheetBox(page: number, index: number, box: unknown) {
        if (editing() && draft.value) update(replaceBox(draft.value, page, index, box));
    }

    /** Sets a box's left, top, width and height in grid cells, held on the page. */
    function setSheetBoxRect(page: number, index: number, rect: Cells) {
        if (editing() && draft.value) update(setRect(draft.value, page, index, rect));
    }

    /** Adds a copy a little down and right, on top, and selects it. */
    function duplicateSheetBox(page: number, index: number) {
        if (!editing() || !draft.value) return;
        const copy = duplicateBox(draft.value, page, index);
        if (copy.index === -1) return;
        update(copy.document);
        select(page, copy.index);
    }

    /** Removes a box; nothing is selected after it. Undo brings it back. */
    function removeSheetBox(page: number, index: number) {
        if (!editing() || !draft.value) return;
        const next = removeBox(draft.value, page, index);
        if (next === draft.value) return;
        update(next);
        selection.value = null;
    }

    /** Moves a box one place in drawing order: +1 brings it forward (on top), -1 sends it back. It stays selected. */
    function moveSheetBox(page: number, index: number, delta: number) {
        if (!editing() || !draft.value) return;
        const next = moveBox(draft.value, page, index, delta);
        if (next === draft.value) return;
        update(next);
        select(page, index + delta);
    }

    return { addSheetBox, replaceSheetBox, setSheetBoxRect, duplicateSheetBox, removeSheetBox, moveSheetBox };
}
