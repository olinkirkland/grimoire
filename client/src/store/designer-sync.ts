import { rawItems } from '@/utils/designer/designer-catalog';
import { rawLists } from '@/utils/designer/designer-data';
import { documentText, ownerBlocks, rawSteps, type BlockOwner } from '@/utils/designer/designer-draft';
import { rawListItems } from '@/utils/designer/list-items';
import { rawPageBoxes, rawSheetPages } from '@/utils/sheet/sheet-draft';
import { record } from '@/utils/record';
import type { WorldDocument } from '@/utils/world/world-library';
import { watch, type Ref } from 'vue';
import type { DesignerPanel, DesignerSelection, DesignerView } from './designer-types';
import { useWorldStore } from './world-store';

interface SyncContext {
    worldId: Ref<string | null>;
    draft: Ref<WorldDocument | null>;
    savedText: Ref<string>;
    dirty: Readonly<Ref<boolean>>;
    panel: Ref<DesignerPanel>;
    view: Ref<DesignerView>;
    stepIndex: Ref<number>;
    /** The sheet page shown, its place in the stored `sheet.pages`; -1 when there is none. */
    pageIndex: Ref<number>;
    talentIndex: Ref<number>;
    selection: Ref<DesignerSelection>;
    selectCatalog: () => void;
    /** Forgets the undo history, which belongs to the draft that was replaced. */
    clearHistory: () => void;
}

/** Whether the block at `place` (its index in the owner's blocks, then in each frame down to it) is in the draft. */
function blockExists(document: WorldDocument, owner: BlockOwner, place: readonly number[]): boolean {
    let blocks: unknown = ownerBlocks(document, owner);
    for (const [depth, index] of place.entries()) {
        if (!Array.isArray(blocks) || !Number.isInteger(index) || index < 0 || index >= blocks.length) return false;
        if (depth === place.length - 1) return true;
        const frame = record(blocks[index]);
        blocks = frame?.type === 'frame' ? (Array.isArray(frame.blocks) ? frame.blocks : []) : null;
    }
    return false;
}

/** Whether what the selection points at is still in the draft. */
function selectionExists(
    document: WorldDocument,
    selection: DesignerSelection,
    owner: BlockOwner | null,
    page: number
): boolean {
    if (!selection) return false;
    if (selection.kind === 'block') return owner !== null && blockExists(document, owner, selection.path);
    if (selection.kind === 'box')
        return (
            selection.page === page &&
            selection.page >= 0 &&
            selection.box >= 0 &&
            selection.box < rawPageBoxes(document, selection.page).length
        );
    if (selection.kind === 'path') return selection.index >= 0 && selection.index < rawItems(document, 'paths').length;
    if (selection.kind === 'talent')
        return selection.index >= 0 && selection.index < rawItems(document, 'talents').length;
    if (!Object.prototype.hasOwnProperty.call(rawLists(document), selection.id)) return false;
    return selection.item === undefined || selection.item < rawListItems(document, selection.id).length;
}

/**
 * Shows something that exists after the draft was replaced: what was shown may have moved or gone. The step, talent
 * page and selection stay when they are still there (`keepSelection`), else they move to the nearest one left.
 */
export function repairPlace(context: SyncContext, document: WorldDocument, keepSelection: boolean) {
    const { panel, view, stepIndex, pageIndex, talentIndex, selection } = context;
    stepIndex.value = Math.min(Math.max(stepIndex.value, 0), rawSteps(document).length - 1);
    const talents = Array.isArray(document.talents) ? document.talents.length : 0;
    if (talentIndex.value >= talents) {
        talentIndex.value = -1;
        if (view.value === 'talent') view.value = 'step';
    }
    let owner: BlockOwner | null = null;
    if (view.value === 'talent' && talentIndex.value !== -1) owner = { kind: 'talent', index: talentIndex.value };
    else if (view.value === 'step' && stepIndex.value !== -1) owner = { kind: 'step', index: stepIndex.value };
    const pages = rawSheetPages(document).length;
    pageIndex.value = pages ? Math.min(Math.max(pageIndex.value, 0), pages - 1) : -1;
    const shown = view.value === 'sheet' ? pageIndex.value : -1;
    if (!keepSelection || !selectionExists(document, selection.value, owner, shown)) selection.value = null;
    if (panel.value === 'data') context.selectCatalog();
}

/**
 * Shows the open world as another tab saved it, as long as the draft has no unsaved changes. A draft with changes is
 * never touched: saving it replaces what the other tab saved.
 */
export function followLibrary(context: SyncContext) {
    const { worldId, draft, savedText, dirty } = context;
    const worldStore = useWorldStore();
    watch(
        () => (worldId.value === null ? null : worldStore.rawOf(worldId.value)),
        () => {
            if (worldId.value === null || !draft.value || dirty.value) return;
            const document = worldStore.editableDocument(worldId.value);
            if (!document || documentText(document) === savedText.value) return;
            draft.value = document;
            savedText.value = documentText(document);
            context.clearHistory();
            repairPlace(context, document, false);
        }
    );
}
