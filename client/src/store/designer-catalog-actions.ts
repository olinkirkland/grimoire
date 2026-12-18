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
import {
    addTable as addDraftTable,
    dataItems,
    isSelectedData,
    setTableLabel,
    sortedDataItems,
    type DataKind
} from '@/utils/designer-data';
import type { WorldDocument } from '@/utils/world-library';
import type { Ref, ShallowRef } from 'vue';
import type { DesignerSelection, DesignerView } from './designer-store';

/** What the Paths & Talents actions need from the designer store. */
export interface CatalogContext {
    draft: ShallowRef<WorldDocument | null>;
    update: (next: WorldDocument) => void;
    view: Ref<DesignerView>;
    /** The Data category the left panel lists. */
    dataFilter: Ref<DataKind>;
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
    const { draft, update, view, talentIndex, selection, dataFilter } = context;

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

    function selectTable(id: string) {
        selection.value = { kind: 'table', id };
    }

    /**
     * Keeps something selected in Data mode: when the selection isn't an item of the listed category (or nothing is
     * selected), the first item by name is selected; with no items, nothing is.
     */
    function ensureDataSelection() {
        if (!draft.value) return;
        const list = sortedDataItems(dataItems(draft.value), dataFilter.value);
        if (list.some((item) => isSelectedData(item, selection.value))) return;
        const first = list[0];
        if (!first) selection.value = null;
        else if (first.kind === 'table') selectTable(first.id);
        else if (first.kind === 'path') selectPath(first.index);
        else selectTalent(first.index);
    }

    /** Lists another Data category and selects its first item (unless the selection is already in it). */
    function setDataFilter(kind: DataKind) {
        dataFilter.value = kind;
        ensureDataSelection();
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
        if (view.value === 'catalog') ensureDataSelection();
    }

    /** Adds a path called `name` at the end, shows the Data view and selects it. */
    function addPath(name: string) {
        if (!draft.value) return;
        const added = addDraftPath(draft.value, name);
        dataFilter.value = 'path';
        update(added.document);
        context.selectCatalog();
        selectPath(added.index);
    }

    /** Adds a talent called `name` (a core talent when `core`) at the end of the world's talents and selects it. */
    function addTalent(core: boolean, name: string) {
        if (!draft.value) return;
        const added = addDraftTalent(draft.value, core, name);
        dataFilter.value = core ? 'core' : 'talent';
        update(added.document);
        context.selectCatalog();
        selectTalent(added.index);
    }

    /** Adds a table labelled `name` with one entry, shows the Data view and selects it. */
    function addTable(name: string) {
        if (!draft.value) return;
        const added = addDraftTable(draft.value, name);
        dataFilter.value = 'table';
        update(added.document);
        context.selectCatalog();
        selectTable(added.id);
    }

    /** New Data in the Data panel: a path, a core talent, a talent or a table called `name`, shown and selected. */
    function addData(kind: DataKind, name: string) {
        if (kind === 'path') return addPath(name);
        if (kind === 'table') return addTable(name);
        addTalent(kind === 'core', name);
    }

    /** Relabels a table (its id stays). */
    function renameTable(id: string, label: string) {
        if (draft.value) update(setTableLabel(draft.value, id, label));
    }

    /** Sets one field of a path or talent (`undefined` removes it). */
    function setField(key: CatalogKey, index: number, field: string, value: unknown) {
        if (!draft.value) return;
        update(setItemField(draft.value, key, index, field, value));
        // A talent that turns core (or stops being) moves to the other category: keep listing it.
        if (key === 'talents' && field === 'core' && selectedIndex('talents') === index)
            dataFilter.value = value === true ? 'core' : 'talent';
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
        ensureDataSelection,
        setDataFilter,
        renameTable,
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
