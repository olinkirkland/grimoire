import { indexAfterMove, indexAfterRemove } from '@/utils/catalog-groups';
import {
    addPath as addDraftPath,
    addTalent as addDraftTalent,
    moveItem,
    removeItem,
    setItemField,
    startTalentPage as startDraftTalentPage,
    type CatalogKey
} from '@/utils/designer-catalog';
import { addTable as addDraftTable, pathForNewTalent, type DataKind } from '@/utils/designer-data';
import type { WorldDocument } from '@/utils/world-library';
import type { Ref, ShallowRef } from 'vue';
import type { DesignerSelection, DesignerView } from './designer-store';

/** What the Paths & Talents actions need from the designer store. */
export interface CatalogContext {
    draft: ShallowRef<WorldDocument | null>;
    update: (next: WorldDocument) => void;
    view: Ref<DesignerView>;
    talentIndex: Ref<number>;
    selection: Ref<DesignerSelection>;
    selectCatalog: () => void;
    selectTalentPage: (index: number) => void;
}

const kindOf = (key: CatalogKey) => (key === 'paths' ? 'path' : 'talent');

/**
 * The designer store's Data actions: add, move, remove and edit paths and talents, add and select tables, and
 * start a talent's page. A selected path or talent, and the talent page on the canvas, follow the item they point at when items move
 * or are removed; a removed talent's page leaves the canvas for the overview.
 */
export function catalogActions(context: CatalogContext) {
    const { draft, update, view, talentIndex, selection } = context;

    function selectedIndex(key: CatalogKey): number | null {
        const current = selection.value;
        return current?.kind === kindOf(key) ? current.index : null;
    }

    function select(key: CatalogKey, index: number | null) {
        selection.value = index === null ? null : key === 'paths' ? { kind: 'path', index } : { kind: 'talent', index };
    }

    function selectPath(index: number) {
        select('paths', index);
    }

    function selectTalent(index: number) {
        select('talents', index);
    }

    function move(key: CatalogKey, index: number, delta: number) {
        if (!draft.value) return;
        const next = moveItem(draft.value, key, index, delta);
        if (next === draft.value) return;
        update(next);
        const selected = selectedIndex(key);
        if (selected !== null) select(key, indexAfterMove(selected, index, delta));
        if (key === 'talents' && talentIndex.value !== -1)
            talentIndex.value = indexAfterMove(talentIndex.value, index, delta);
    }

    function remove(key: CatalogKey, index: number) {
        if (!draft.value) return;
        const next = removeItem(draft.value, key, index);
        if (next === draft.value) return;
        update(next);
        const selected = selectedIndex(key);
        if (selected !== null) select(key, indexAfterRemove(selected, index));
        if (key === 'talents' && talentIndex.value !== -1) {
            const shown = indexAfterRemove(talentIndex.value, index);
            talentIndex.value = shown ?? -1;
            if (shown === null && view.value === 'talent') context.selectCatalog();
        }
    }

    /** Adds a "New path" at the end, shows the overview and selects it. */
    function addPath() {
        if (!draft.value) return;
        const added = addDraftPath(draft.value);
        update(added.document);
        context.selectCatalog();
        selectPath(added.index);
    }

    /** Adds a "New talent" to the path `pathId` (after its last talent) and selects it. */
    function addTalent(pathId: string) {
        if (!draft.value) return;
        const added = addDraftTalent(draft.value, pathId);
        update(added.document);
        // Talents after the new one moved down a place.
        if (talentIndex.value >= added.index) talentIndex.value++;
        selectTalent(added.index);
    }

    function selectTable(id: string) {
        selection.value = { kind: 'table', id };
    }

    /** Adds a "New table" with one entry, shows the Data view and selects it. */
    function addTable() {
        if (!draft.value) return;
        const added = addDraftTable(draft.value);
        update(added.document);
        context.selectCatalog();
        selectTable(added.id);
    }

    /**
     * Add Data in the Data panel: a path, a table, or a talent (on the selected path, the selected talent's path,
     * else the first path), shown and selected.
     */
    function addData(kind: DataKind) {
        if (!draft.value) return;
        if (kind === 'path') return addPath();
        if (kind === 'table') return addTable();
        const current = selection.value;
        const selected = current?.kind === 'path' || current?.kind === 'talent' ? current : null;
        const pathId = pathForNewTalent(draft.value, selected);
        context.selectCatalog();
        addTalent(pathId);
    }

    /** Sets one field of a path or talent (`undefined` removes it). */
    function setField(key: CatalogKey, index: number, field: string, value: unknown) {
        if (draft.value) update(setItemField(draft.value, key, index, field, value));
    }

    /** Gives the talent at `index` an empty page (when it has none) and shows it, with nothing selected. */
    function startTalentPage(index: number) {
        if (!draft.value) return;
        update(startDraftTalentPage(draft.value, index));
        context.selectTalentPage(index);
        selection.value = null;
    }

    return {
        selectPath,
        selectTalent,
        selectTable,
        addPath,
        addTable,
        addData,
        addTalent,
        movePath: (index: number, delta: number) => move('paths', index, delta),
        moveTalent: (index: number, delta: number) => move('talents', index, delta),
        removePath: (index: number) => remove('paths', index),
        removeTalent: (index: number) => remove('talents', index),
        setPathField: (index: number, field: string, value: unknown) => setField('paths', index, field, value),
        setTalentField: (index: number, field: string, value: unknown) => setField('talents', index, field, value),
        startTalentPage
    };
}
