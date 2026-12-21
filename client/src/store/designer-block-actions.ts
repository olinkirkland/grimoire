import type { BlockTypeName } from '@/blocks/registry';
import { draftRefs } from '@/utils/block-fields';
import { defaultBlock } from '@/utils/block-defaults';
import { insertBlock, type BlockOwner } from '@/utils/designer-draft';
import {
    insertInFrame,
    placeAfterRemove,
    placeAfterTransfer,
    removeBlockAt,
    replaceBlockAt,
    transferBlock as transferDraftBlock,
    type BlockPlace,
    type ListSpot
} from '@/utils/frame-draft';
import type { WorldDocument } from '@/utils/world-library';
import type { ComputedRef, Ref, ShallowRef } from 'vue';
import type { DesignerSelection } from './designer-store';

/** What the block actions need from the designer store. */
export interface BlockContext {
    draft: ShallowRef<WorldDocument | null>;
    update: (next: WorldDocument) => void;
    blockOwner: ComputedRef<BlockOwner | null>;
    selection: Ref<DesignerSelection>;
}

/**
 * The designer store's block actions on the step or talent page on the canvas: select, edit, add, move (also into
 * and out of frames) and remove blocks. A selected block follows the block it points at.
 */
export function blockActions(context: BlockContext) {
    const { draft, update, blockOwner, selection } = context;

    function selectedPlace(): BlockPlace | null {
        const current = selection.value;
        if (current?.kind !== 'block') return null;
        return current.inner === undefined ? { index: current.index } : { index: current.index, inner: current.inner };
    }

    /** Selects the block at `index`, or with `inner` the block at `inner` inside the frame at `index`. */
    function selectBlock(index: number, inner?: number) {
        selection.value = inner === undefined ? { kind: 'block', index } : { kind: 'block', index, inner };
    }

    function selectPlace(place: BlockPlace | null) {
        if (place) selectBlock(place.index, place.inner);
        else selection.value = null;
    }

    /** Replaces a block (with `inner`, one inside the frame at `blockIndex`) with what its designer form emitted. */
    function updateBlock(blockIndex: number, block: unknown, inner?: number) {
        if (draft.value && blockOwner.value)
            update(replaceBlockAt(draft.value, blockOwner.value, { index: blockIndex, inner }, block));
    }

    /**
     * Adds the default block of `type` after the selected block (or at the end), and selects it. With a block inside
     * a frame selected, it goes into that frame (a new frame goes after the frame instead).
     */
    function addBlock(type: BlockTypeName) {
        if (!draft.value || !blockOwner.value) return;
        const block = defaultBlock(type, draftRefs(draft.value));
        const after = selectedPlace();
        if (after?.inner !== undefined && type !== 'frame') {
            const added = insertInFrame(draft.value, blockOwner.value, after.index, block, after.inner);
            if (!added) return;
            update(added.document);
            selectPlace(added.place);
            return;
        }
        const added = insertBlock(draft.value, blockOwner.value, block, after?.index ?? null);
        if (added.index === -1) return;
        update(added.document);
        selectBlock(added.index);
    }

    /**
     * Adds the default block of `type` at a list spot (a palette tile dropped on the canvas: into the page or a
     * frame), and selects it. A frame never goes inside a frame; a spot out of range adds nothing.
     */
    function dropBlock(type: BlockTypeName, to: ListSpot) {
        if (!draft.value || !blockOwner.value || to.index < 0) return;
        const owner = blockOwner.value;
        const block = defaultBlock(type, draftRefs(draft.value));
        // Added at the end of the target list, then moved to its spot.
        let added: { document: WorldDocument; place: BlockPlace } | null;
        if (to.frame === null) {
            const appended = insertBlock(draft.value, owner, block, null);
            added = appended.index === -1 ? null : { document: appended.document, place: { index: appended.index } };
        } else added = insertInFrame(draft.value, owner, to.frame, block, null);
        if (!added) return;
        const end = added.place.inner ?? added.place.index;
        if (to.index > end) return;
        if (to.index < end) {
            added = transferDraftBlock(added.document, owner, { frame: to.frame, index: end }, to);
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
        transferBlock({ frame: null, index: blockIndex }, { frame: null, index: blockIndex + delta });
    }

    /** Moves the block at `from` to `to` (a drag on the canvas). */
    function reorderBlock(from: number, to: number) {
        moveBlock(from, to - from);
    }

    /** Removes a block (with `inner`, one inside the frame at `blockIndex`). A selected block is unselected. */
    function removeBlock(blockIndex: number, inner?: number) {
        if (!draft.value || !blockOwner.value) return;
        const removed: BlockPlace = inner === undefined ? { index: blockIndex } : { index: blockIndex, inner };
        const next = removeBlockAt(draft.value, blockOwner.value, removed);
        if (next === draft.value) return;
        update(next);
        const selected = selectedPlace();
        if (selected) selectPlace(placeAfterRemove(selected, removed));
    }

    return { selectBlock, updateBlock, addBlock, dropBlock, transferBlock, moveBlock, reorderBlock, removeBlock };
}
