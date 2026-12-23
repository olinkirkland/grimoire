import { indexAfterReorder } from '@/utils/designer/catalog-groups';
import {
    addSheetPage,
    moveSheetPage,
    rawSheetPages,
    removeSheetPage,
    setSheetOrientation
} from '@/utils/sheet/sheet-draft';
import type { SheetOrientation } from '@/schema/sheet';
import type { World } from '@/schema/world';
import type { WorldDocument } from '@/utils/world/world-library';
import type { Ref, ShallowRef } from 'vue';
import { sheetBoxActions } from './designer-sheet-box-actions';
import type { DesignerMode, DesignerPanel, DesignerSelection, DesignerView } from './designer-types';

/** What the sheet actions need from the designer store. */
export interface SheetContext {
    draft: ShallowRef<WorldDocument | null>;
    update: (next: WorldDocument) => void;
    mode: Ref<DesignerMode>;
    panel: Ref<DesignerPanel>;
    view: Ref<DesignerView>;
    pageIndex: Ref<number>;
    selection: Ref<DesignerSelection>;
    /** The draft read leniently, for the answers a new box can be bound to. */
    world: () => World | null;
}

/**
 * The designer store's actions on the printed sheet: show, add, reorder and remove its pages, set a page's
 * orientation, select a box; the boxes' own actions are in `designer-sheet-box-actions`. Every change to the draft
 * goes through `update`, so each is one undo step.
 */
export function sheetActions(context: SheetContext) {
    const { draft, update, mode, panel, view, pageIndex, selection } = context;

    const count = () => (draft.value ? rawSheetPages(draft.value).length : 0);

    /** Shows the Sheet tab on `page` (the page shown last, else the first), with nothing selected. */
    function showSheet(page: number = pageIndex.value) {
        panel.value = 'sheet';
        view.value = 'sheet';
        selection.value = null;
        pageIndex.value = count() ? Math.min(Math.max(page, 0), count() - 1) : -1;
    }

    /** Shows a page of the sheet. A page that isn't there leaves everything as it was. */
    function selectSheetPage(index: number) {
        if (index >= 0 && index < count()) showSheet(index);
    }

    /**
     * Shows a page and selects its box at `box` (its place in the stored boxes). Test mode has no selection, so
     * there it only shows the page.
     */
    function selectBox(page: number, box: number) {
        selectSheetPage(page);
        if (mode.value === 'edit' && pageIndex.value === page && box >= 0) selection.value = { kind: 'box', page, box };
    }

    /** Selects a box of the page shown (nothing in Test mode, which has no selection). */
    function selectShownBox(box: number) {
        if (mode.value !== 'edit' || pageIndex.value === -1) selection.value = null;
        else selection.value = { kind: 'box', page: pageIndex.value, box };
    }

    /** Adds an empty portrait page after the last one (making the sheet when there is none) and shows it. */
    function addPage() {
        if (!draft.value) return;
        const added = addSheetPage(draft.value);
        update(added.document);
        showSheet(added.index);
    }

    /** Removes a page; the last one takes the sheet with it. The page shown moves to the one before it. */
    function removePage(index: number) {
        if (!draft.value || index < 0 || index >= count()) return;
        update(removeSheetPage(draft.value, index));
        const left = count();
        if (pageIndex.value > index || pageIndex.value >= left) pageIndex.value--;
        if (pageIndex.value === -1 && left) pageIndex.value = 0;
        selection.value = null;
    }

    /** Moves the page at `from` to `to` (a drag on the list); the canvas keeps showing the page it showed. */
    function movePage(from: number, to: number) {
        if (!draft.value) return;
        const next = moveSheetPage(draft.value, from, to);
        if (next === draft.value) return;
        update(next);
        pageIndex.value = indexAfterReorder(pageIndex.value, from, to);
        selection.value = null;
    }

    function setOrientation(index: number, orientation: SheetOrientation) {
        if (draft.value) update(setSheetOrientation(draft.value, index, orientation));
    }

    return {
        showSheet,
        selectSheetPage,
        selectBox,
        selectShownBox,
        addSheetPage: addPage,
        removeSheetPage: removePage,
        reorderSheetPage: movePage,
        setSheetOrientation: setOrientation,
        ...sheetBoxActions(context)
    };
}
