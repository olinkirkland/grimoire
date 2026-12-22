import { indexAfterMove, indexAfterRemove } from '@/utils/catalog-groups';
import {
    addPath as addDraftPath,
    addTalent as addDraftTalent,
    moveItem,
    rawItems,
    removeItem,
    setItemField,
    startTalentPage as startDraftTalentPage,
    type CatalogKey
} from '@/utils/designer-catalog';
import {
    addList as addDraftList,
    dataItems,
    dataNames,
    isSelectedData,
    removeList as removeDraftList,
    setListLabel,
    setListTags,
    sortedDataItems,
    UNTITLED_DATA,
    type DataKind
} from '@/utils/designer-data';
import { dataIds, renameDataId as renameDraftId } from '@/utils/data-refs';
import { dataIdProblem } from '@/utils/data-id';
import { uniqueName } from '@/utils/unique-name';
import { addListItem as addDraftListItem, moveListItem, removeListItem, setListItemField } from '@/utils/list-items';
import type { WorldDocument } from '@/utils/world-library';
import { ref, type Ref, type ShallowRef } from 'vue';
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

/** A label or text (a string), a payload (any JSON value), or `undefined` to remove text or payload. */
type ListItemValue = unknown;

const kindOf = (key: CatalogKey) => (key === 'paths' ? 'path' : 'talent');

/**
 * The designer store's Data actions: add, move, remove and edit paths and talents, add, select and edit lists, and
 * start a talent's page. A selected path or talent, and the talent page on the canvas, follow the item they point at when items move
 * or are removed; a removed talent's page leaves the canvas for the overview.
 */
export function catalogActions(context: CatalogContext) {
    const { draft, update, view, talentIndex, selection, dataFilter } = context;

    /** The Data search box's text: filters the listed category by name or tag. Clicking a tag chip sets it. */
    const dataQuery = ref('');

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

    function selectList(id: string) {
        selection.value = { kind: 'list', id };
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
        else if (first.kind === 'list') selectList(first.id);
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
        dataFilter.value = 'talent';
        update(added.document);
        context.selectCatalog();
        selectTalent(added.index);
    }

    /** Adds a list labeled `name` with one item, shows the Data view and selects it. */
    function addList(name: string) {
        if (!draft.value) return;
        const added = addDraftList(draft.value, name);
        dataFilter.value = 'list';
        update(added.document);
        context.selectCatalog();
        selectList(added.id);
    }

    /**
     * New Data in the Data panel: a path, a talent or a list called `name` (by default "Untitled Path" and so on),
     * numbered when another item of its kind has that name; shown and selected.
     */
    function addData(kind: DataKind, name: string = UNTITLED_DATA[kind]) {
        if (!draft.value) return;
        const unique = uniqueName(name, dataNames(draft.value, kind)) || UNTITLED_DATA[kind];
        if (kind === 'path') return addPath(unique);
        if (kind === 'list') return addList(unique);
        addTalent(false, unique);
    }

    /**
     * Makes the name of a path or talent (by place) or a list (by id) unique within its kind, once typing is done:
     * a clash is numbered ("Countermagic (2)").
     */
    function settleDataName(kind: DataKind, at: number | string) {
        if (!draft.value) return;
        const own = dataItems(draft.value).find(
            (item) => item.kind === kind && (item.kind === 'list' ? item.id : item.index) === at
        );
        if (!own || !own.name.trim()) return;
        const unique = uniqueName(own.name, dataNames(draft.value, kind, at));
        if (unique === own.name) return;
        if (kind === 'list' && typeof at === 'string') renameList(at, unique);
        else if (kind !== 'list' && typeof at === 'number')
            setField(kind === 'path' ? 'paths' : 'talents', at, 'name', unique);
    }

    /** Relabels a list (its id stays). */
    function renameList(id: string, label: string) {
        if (draft.value) update(setListLabel(draft.value, id, label));
    }

    /** Removes list `id`; when it was selected, the Data view selects the first item left (or nothing). */
    function removeList(id: string) {
        if (!draft.value) return;
        const next = removeDraftList(draft.value, id);
        if (next === draft.value) return;
        update(next);
        if (selection.value?.kind !== 'list' || selection.value.id !== id) return;
        selection.value = null;
        if (view.value === 'catalog') ensureDataSelection();
    }

    /**
     * Gives a path or talent (by place) or a list (by id) a new id and updates every reference to the old one. A
     * selected list stays selected under its new id. Returns false, changing nothing, when the id can't be used.
     */
    function renameDataId(kind: DataKind, at: number | string, to: string): boolean {
        if (!draft.value || dataIdProblem(to, dataIds(draft.value, kind, at))) return false;
        update(renameDraftId(draft.value, kind, at, to));
        if (kind === 'list' && selection.value?.kind === 'list' && selection.value.id === at) selectList(to);
        return true;
    }

    /** Sets a list's tags (an empty list removes them). */
    function setListTagList(id: string, tags: string[]) {
        if (draft.value) update(setListTags(draft.value, id, tags));
    }

    /** Appends a new item to list `id`. */
    function addListItem(id: string) {
        if (draft.value) update(addDraftListItem(draft.value, id));
    }

    /** Sets an item's label, text or payload (`undefined` removes text or payload). */
    function setListItem(id: string, index: number, field: 'label' | 'text' | 'payload', value: ListItemValue) {
        if (draft.value) update(setListItemField(draft.value, id, index, field, value));
    }

    /** Sets one field of a path or talent (`undefined` removes it). */
    function setField(key: CatalogKey, index: number, field: string, value: unknown) {
        if (!draft.value) return;
        update(setItemField(draft.value, key, index, field, value));
    }

    /** Shows the Data view listing talents, with the talent at `index` selected so its form opens there. */
    function openTalentProperties(index: number) {
        if (!draft.value || index < 0 || index >= rawItems(draft.value, 'talents').length) return;
        dataFilter.value = 'talent';
        dataQuery.value = '';
        selectTalent(index);
        context.selectCatalog();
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
        openTalentProperties,
        selectList,
        ensureDataSelection,
        setDataFilter,
        renameList,
        removeList,
        renameDataId,
        dataQuery,
        setDataQuery: (query: string) => {
            dataQuery.value = query;
        },
        setListTags: setListTagList,
        addListItem,
        setListItem,
        moveListItem: (id: string, from: number, to: number) => {
            if (draft.value) update(moveListItem(draft.value, id, from, to));
        },
        removeListItem: (id: string, index: number) => {
            if (draft.value) update(removeListItem(draft.value, id, index));
        },
        addPath,
        addList,
        addData,
        settleDataName,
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
