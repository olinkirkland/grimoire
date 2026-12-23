import type { BlockTypeName } from '@/blocks/registry';
import { draftRefs } from '@/utils/block-fields';
import { defaultBlock } from '@/utils/designer/block-defaults';
import type { BlockOwner } from '@/utils/designer/designer-draft';
import {
    insertInList,
    placeAfterRemove,
    placeAfterTransfer,
    removeBlockAt,
    replaceBlockAt,
    transferBlock as transferDraftBlock,
    type BlockPlace,
    type ListSpot
} from '@/utils/designer/frame-draft';
import type { WorldDocument } from '@/utils/world/world-library';
import type { ComputedRef, Ref, ShallowRef } from 'vue';
import type { DesignerSelection } from './designer-types';

/** What the block actions need from the designer store. */
export interface BlockContext {
    draft: ShallowRef<WorldDocument | null>;
    update: (next: WorldDocument) => void;
    blockOwner: ComputedRef<BlockOwner | null>;
    selection: Ref<DesignerSelection>;
}

/**
 * The designer store's block actions on the step or talent page on the canvas: select, edit, add, move (also into
 * and out of frames, which may hold frames) and remove blocks. A selected block follows the block it points at.
 */
export function blockActions(context: BlockContext) {
    const { draft, update, blockOwner, selection } = context;

    function selectedPlace(): BlockPlace | null {
        const current = selection.value;
        return current?.kind === 'block' ? [...current.path] : null;
    }

    /** Selects the block at `path` (see `BlockPlace`): `[2]` is the page's third block, `[2, 0]` the first inside it. */
    function selectBlock(path: BlockPlace) {
        selection.value = path.length ? { kind: 'block', path: [...path] } : null;
    }

    function selectPlace(place: BlockPlace | null) {
        if (place) selectBlock(place);
        else selection.value = null;
    }

    /** Replaces the block at `path` with what its designer form emitted. */
    function updateBlock(path: BlockPlace, block: unknown) {
        if (draft.value && blockOwner.value) update(replaceBlockAt(draft.value, blockOwner.value, path, block));
    }

    /**
     * Adds the default block of `type` after the selected block, in its list (the page's or a frame's), or at the end
     * of the page, and selects it. A frame that can't nest that deep goes after the outermost frame instead.
     */
    function addBlock(type: BlockTypeName) {
        if (!draft.value || !blockOwner.value) return;
        const owner = blockOwner.value;
        const block = defaultBlock(type, draftRefs(draft.value));
        const after = selectedPlace();
        const added =
            (after && insertInList(draft.value, owner, after.slice(0, -1), block, after[after.length - 1])) ??
            insertInList(draft.value, owner, [], block, after?.[0] ?? null);
        if (!added) return;
        update(added.document);
        selectPlace(added.place);
    }

    /**
     * Adds the default block of `type` at a list spot (a palette tile dropped on the canvas: into the page or a
     * frame), and selects it. A frame that would nest too deep, or a spot out of range, adds nothing.
     */
    function dropBlock(type: BlockTypeName, to: ListSpot) {
        if (!draft.value || !blockOwner.value || to.index < 0) return;
        const owner = blockOwner.value;
        const block = defaultBlock(type, draftRefs(draft.value));
        // Added at the end of the target list, then moved to its spot.
        let added = insertInList(draft.value, owner, to.list, block, null);
        if (!added) return;
        const end = added.place[added.place.length - 1];
        if (to.index > end) return;
        if (to.index < end) {
            added = transferDraftBlock(added.document, owner, { list: to.list, index: end }, to);
            if (!added) return;
        }
        update(added.document);
        selectPlace(added.place);
    }

    /**
     * Moves a block from one list spot to another (a drag on the canvas: within the page or a frame, into a frame or
     * out of one). The selection follows.
     */
    function transferBlock(from: ListSpot, to: ListSpot) {
        if (!draft.value || !blockOwner.value) return;
        const moved = transferDraftBlock(draft.value, blockOwner.value, from, to);
        if (!moved) return;
        update(moved.document);
        const selected = selectedPlace();
        if (selected) selectPlace(placeAfterTransfer(selected, from, to));
    }

    /** Moves a block of the page by `delta` places. */
    function moveBlock(blockIndex: number, delta: number) {
        transferBlock({ list: [], index: blockIndex }, { list: [], index: blockIndex + delta });
    }

    /** Moves the page's block at `from` to `to` (a drag on the canvas). */
    function reorderBlock(from: number, to: number) {
        moveBlock(from, to - from);
    }

    /** Removes the block at `path` (a frame with everything inside it). A selected block inside it is unselected. */
    function removeBlock(path: BlockPlace) {
        if (!draft.value || !blockOwner.value) return;
        const next = removeBlockAt(draft.value, blockOwner.value, path);
        if (next === draft.value) return;
        update(next);
        const selected = selectedPlace();
        if (selected) selectPlace(placeAfterRemove(selected, path));
    }

    return { selectBlock, updateBlock, addBlock, dropBlock, transferBlock, moveBlock, reorderBlock, removeBlock };
}
