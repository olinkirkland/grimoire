import { clampIndex } from '@/utils/array';
import {
    addListItem as addDraftListItem,
    itemPlaceAfterMove,
    itemPlaceAfterRemove,
    moveListItem as moveDraftListItem,
    rawListItemId,
    rawListItems,
    removeListItem as removeDraftListItem,
    setListItemField,
    setListItemId as setDraftListItemId,
    type ListItemField
} from '@/utils/designer/list-items';
import type { WorldDocument } from '@/utils/world/world-library';
import type { Ref, ShallowRef } from 'vue';
import type { DesignerSelection } from './designer-types';

/** What the list item actions need from the designer store. */
export interface ListItemContext {
    draft: ShallowRef<WorldDocument | null>;
    update: (next: WorldDocument) => void;
    selection: Ref<DesignerSelection>;
}

/**
 * The designer store's actions on a list's items: select one (its row on the Data canvas, its fields in the
 * drawer), add, move, edit and remove them. A selected item follows its row when rows move, and is let go (the
 * drawer shows the list again) when its row is removed.
 */
export function listItemActions(context: ListItemContext) {
    const { draft, update, selection } = context;

    /** The place of the selected item of list `id`, if one is selected. */
    function selectedItem(id: string): number | undefined {
        const current = selection.value;
        return current?.kind === 'list' && current.id === id ? current.item : undefined;
    }

    /** Selects the item at `index` of list `id` (undefined: the list itself). */
    function selectListItem(id: string, index?: number) {
        selection.value = index === undefined ? { kind: 'list', id } : { kind: 'list', id, item: index };
    }

    /** Appends a new item to list `id` and selects it. */
    function addListItem(id: string) {
        if (!draft.value) return;
        const next = addDraftListItem(draft.value, id);
        if (next === draft.value) return;
        update(next);
        selectListItem(id, rawListItems(next, id).length - 1);
    }

    /** Sets an item's label, description or payload (`undefined` removes a description or payload). */
    function setListItem(id: string, index: number, field: ListItemField, value: unknown) {
        if (draft.value) update(setListItemField(draft.value, id, index, field, value));
    }

    /** Gives an item a new id; returns false, changing nothing, when the id can't be used. */
    function setListItemId(id: string, index: number, to: string): boolean {
        if (!draft.value) return false;
        const next = setDraftListItemId(draft.value, id, index, to);
        // Unchanged: fine when the item already has that id, refused otherwise.
        if (next === draft.value) return rawId(next, id, index) === to;
        update(next);
        return true;
    }

    function moveListItem(id: string, from: number, to: number) {
        if (!draft.value) return;
        const next = moveDraftListItem(draft.value, id, from, to);
        if (next === draft.value) return;
        update(next);
        const selected = selectedItem(id);
        if (selected !== undefined) selectListItem(id, itemPlaceAfterMove(selected, from, rawIndex(next, id, to)));
    }

    function removeListItem(id: string, index: number) {
        if (!draft.value) return;
        const next = removeDraftListItem(draft.value, id, index);
        if (next === draft.value) return;
        update(next);
        const selected = selectedItem(id);
        if (selected !== undefined) selectListItem(id, itemPlaceAfterRemove(selected, index));
    }

    return { selectListItem, addListItem, setListItem, setListItemId, moveListItem, removeListItem };
}

/** The id of item `index` of list `id`. */
function rawId(document: WorldDocument, id: string, index: number): string {
    return rawListItemId(rawListItems(document, id)[index]);
}

/** `to` clamped to the places of list `id`'s items, as `moveListItem` clamps it. */
function rawIndex(document: WorldDocument, id: string, to: number): number {
    return clampIndex(to, rawListItems(document, id).length);
}
