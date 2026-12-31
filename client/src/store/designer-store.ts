import type { FieldValue } from '@/schema';
import { indexAfterReorder } from '@/utils/designer/catalog-groups';
import { isEmptyValue } from '@/utils/character/character-fields';
import {
    addStep as addDraftStep,
    documentText,
    moveStep as moveDraftStep,
    rawStepLabel,
    rawSteps,
    removeStep as removeDraftStep,
    renameStep as renameDraftStep,
    setWorldSetting,
    worldSetting,
    type BlockOwner,
    type WorldSettingKey
} from '@/utils/designer/designer-draft';
import type { DataKind } from '@/utils/designer/designer-data';
import { loadDocument, type LoadedWorld, type WorldDocument } from '@/utils/world/world-library';
import { uniqueName } from '@/utils/unique-name';
import { withDocumentTheme, type ThemeId } from '@/utils/ui/theme';
import { defineStore } from 'pinia';
import { computed, ref, shallowRef } from 'vue';
import { blockActions } from './designer-block-actions';
import { catalogActions } from './designer-catalog-actions';
import { listItemActions } from './designer-list-actions';
import { sheetActions } from './designer-sheet-actions';
import { createDesignerHistory } from './designer-history';
import { followLibrary, repairPlace } from './designer-sync';
import type {
    DesignerMode,
    DesignerOpenResult,
    DesignerPanel,
    DesignerSelection,
    DesignerView
} from './designer-types';
import { DEFAULT_WORLD_ID, useWorldStore } from './world-store';

/**
 * The World Designer's working state: a draft of one library world (a deep copy of its document, kept
 * apart from the library until Save), whether it has unsaved changes, what the left panel lists (Steps or Data),
 * what the canvas shows (a step, a data item or a talent page), the selection, the mode, and the answers given in Test mode (in memory only).
 */
export const useDesignerStore = defineStore('designer', () => {
    const worldStore = useWorldStore();

    const worldId = ref<string | null>(null);
    /** The draft document. Replaced on every change, never changed in place. */
    const draft = shallowRef<WorldDocument | null>(null);
    /** The draft as text when it was opened or last saved. */
    const savedText = ref('');
    const mode = ref<DesignerMode>('edit');
    const panel = ref<DesignerPanel>('steps');
    /** The step shown on the canvas: its place in the draft's stored `steps`, or -1 when there is none. */
    const stepIndex = ref(-1);
    const view = ref<DesignerView>('step');
    /** The sheet page shown (in the `sheet` view): its place in the draft's stored `sheet.pages`, or -1. */
    const pageIndex = ref(-1);
    /** The talent whose page the canvas shows (in the `talent` view): its place in the draft's `talents`. */
    const talentIndex = ref(-1);
    const selection = ref<DesignerSelection>(null);
    /** The Data category the left panel lists. */
    const dataFilter = ref<DataKind>('path');
    const testFields = ref<Record<string, FieldValue>>({});
    /** Counts resets of the test character, so the canvas starts its blocks over. */
    const testRun = ref(0);
    const history = createDesignerHistory(draft);

    const dirty = computed(() => draft.value !== null && documentText(draft.value) !== savedText.value);
    /** The draft loaded leniently, with every problem the strict check finds. */
    const loaded = computed((): LoadedWorld | null =>
        draft.value ? loadDocument(draft.value, worldId.value ?? 'draft') : null
    );
    const steps = computed((): unknown[] => (draft.value ? rawSteps(draft.value) : []));
    /** The step or talent page on the canvas, whose blocks the block actions change; null in the overview. */
    const blockOwner = computed((): BlockOwner | null => {
        if (view.value === 'talent')
            return talentIndex.value === -1 ? null : { kind: 'talent', index: talentIndex.value };
        if (view.value === 'step') return stepIndex.value === -1 ? null : { kind: 'step', index: stepIndex.value };
        return null;
    });

    /** Opens a library world as a fresh draft. The default world is read-only and is never opened. */
    function open(id: string): DesignerOpenResult {
        close();
        if (id === DEFAULT_WORLD_ID) return 'read-only';
        const document = worldStore.editableDocument(id);
        if (!document) return 'missing';
        worldId.value = id;
        draft.value = document;
        savedText.value = documentText(document);
        stepIndex.value = rawSteps(document).length ? 0 : -1;
        return 'ok';
    }

    function close() {
        history.clear();
        worldId.value = null;
        draft.value = null;
        savedText.value = '';
        mode.value = 'edit';
        panel.value = 'steps';
        stepIndex.value = -1;
        pageIndex.value = -1;
        view.value = 'step';
        talentIndex.value = -1;
        selection.value = null;
        dataFilter.value = 'path';
        testFields.value = {};
    }

    /** Counts saves, so a slower, older one never marks the draft saved over a newer one. */
    let saveCount = 0;
    let appliedSave = 0;

    /**
     * Stores the draft in the library. Resolves false when the library refuses or the write fails. The draft counts as
     * saved only once the write succeeds, and only as it was when Save was pressed: edits made meanwhile stay unsaved.
     */
    async function save(): Promise<boolean> {
        if (!draft.value || !worldId.value) return false;
        const id = worldId.value;
        const text = documentText(draft.value);
        const count = ++saveCount;
        // A copy, so later edits to the draft don't reach the library before they are saved.
        const ok = await worldStore.saveWorld(id, JSON.parse(text) as Record<string, unknown>);
        if (ok && worldId.value === id && count > appliedSave) {
            appliedSave = count;
            savedText.value = text;
        }
        return ok;
    }

    /** Whether there is something to test: not in Data, which has no player view. */
    const canTest = computed(() => panel.value !== 'data');

    /** Switches mode. Leaving Test mode forgets its answers. */
    function setMode(next: DesignerMode) {
        if (next === mode.value || (next === 'test' && !canTest.value)) return;
        if (mode.value === 'test') testFields.value = {};
        if (selection.value?.kind === 'box') selection.value = null;
        mode.value = next;
    }

    /**
     * Switches the left panel. Steps shows the step it showed last (with its properties); Data shows the selected
     * path, talent or list (the first of the category when none is), or nothing when the category is empty.
     */
    function setPanel(next: DesignerPanel) {
        if (next === panel.value) return;
        if (next === 'data') selectCatalog();
        else if (next === 'sheet') sheet.showSheet();
        else {
            panel.value = 'steps';
            view.value = 'step';
            selection.value = null;
            if (stepIndex.value === -1 && steps.value.length) stepIndex.value = 0;
        }
    }

    /** Shows a step, with its properties in the drawer. */
    function selectStep(index: number) {
        if (index < 0 || index >= steps.value.length) return;
        stepIndex.value = index;
        view.value = 'step';
        panel.value = 'steps';
        selection.value = null;
    }

    /** Shows the Data view: the selected path, talent or list. Data has no Test mode, so it switches to Edit. */
    function selectCatalog() {
        view.value = 'catalog';
        panel.value = 'data';
        setMode('edit');
        if (selection.value?.kind === 'block' || selection.value?.kind === 'box') selection.value = null;
        catalog.ensureDataSelection();
    }

    /** Shows the page of the talent at `index` (a row of the Steps list), with nothing selected. */
    function selectTalentPage(index: number) {
        talentIndex.value = index;
        view.value = 'talent';
        panel.value = 'steps';
        selection.value = null;
    }

    function clearSelection() {
        selection.value = null;
    }

    /** The one way the draft changes: every change is recorded for undo here. */
    function update(next: WorldDocument) {
        const previous = draft.value;
        draft.value = next;
        if (previous) history.record(previous, next);
    }

    /** Only the draft is undone: in Test mode only answers change. */
    const canUndo = computed(() => mode.value === 'edit' && history.undoCount.value > 0);
    const canRedo = computed(() => mode.value === 'edit' && history.redoCount.value > 0);

    const places = {
        worldId,
        draft,
        savedText,
        dirty,
        panel,
        view,
        stepIndex,
        pageIndex,
        talentIndex,
        selection,
        selectCatalog,
        clearHistory: history.clear
    };

    /** Steps back one change, then shows something that still exists. */
    function undo() {
        if (canUndo.value && history.undo() && draft.value) repairPlace(places, draft.value, true);
    }

    function redo() {
        if (canRedo.value && history.redo() && draft.value) repairPlace(places, draft.value, true);
    }

    /** The names of the draft's steps, leaving out the one at `except`. */
    function stepNames(except?: number): string[] {
        return steps.value.filter((_, index) => index !== except).map(rawStepLabel);
    }

    /** Adds a step called `name` (numbered when another step uses that name) at the end and shows it. */
    function addStep(name: string) {
        if (!draft.value) return;
        const added = addDraftStep(draft.value, uniqueName(name, stepNames()));
        update(added.document);
        selectStep(added.index);
    }

    function renameStep(index: number, label: string) {
        if (draft.value) update(renameDraftStep(draft.value, index, label));
    }

    /** Makes a step's name unique among the steps, once typing is done. */
    function settleStepName(index: number) {
        const name = rawStepLabel(steps.value[index]);
        if (!name.trim()) return;
        const unique = uniqueName(name, stepNames(index));
        if (unique !== name) renameStep(index, unique);
    }

    /** Moves a step by `delta` places; the canvas keeps showing the step it showed. */
    function moveStep(index: number, delta: number) {
        if (!draft.value) return;
        const next = moveDraftStep(draft.value, index, delta);
        if (next === draft.value) return;
        update(next);
        stepIndex.value = indexAfterReorder(stepIndex.value, index, index + delta);
    }

    /** Moves the step at `from` to `to` (a drag on the Steps list). */
    function reorderStep(from: number, to: number) {
        moveStep(from, to - from);
    }

    /** Removes a step; the canvas moves to the step before it (or the next one) when it showed that step. */
    function removeStep(index: number) {
        if (!draft.value || index < 0 || index >= steps.value.length) return;
        update(removeDraftStep(draft.value, index));
        const count = steps.value.length;
        if (stepIndex.value > index || stepIndex.value >= count) stepIndex.value--;
        if (stepIndex.value === -1 && count) stepIndex.value = 0;
        if (view.value === 'step' && selection.value?.kind === 'block') selection.value = null;
    }

    const blocks = blockActions({ draft, update, blockOwner, selection });

    const catalog = catalogActions({
        draft,
        update,
        view,
        dataFilter,
        talentIndex,
        selection,
        selectCatalog,
        selectTalentPage
    });

    const listItems = listItemActions({ draft, update, selection });

    const sheet = sheetActions({
        draft,
        update,
        mode,
        panel,
        view,
        pageIndex,
        selection,
        world: () => loaded.value?.world ?? null
    });

    followLibrary(places);

    function setSetting(key: WorldSettingKey, value: string) {
        if (draft.value) update(setWorldSetting(draft.value, key, value));
    }

    /** Makes the draft's own name unique in the library, once typing is done. */
    function settleWorldName() {
        if (!draft.value || !worldId.value) return;
        const name = worldSetting(draft.value, 'name');
        if (!name.trim()) return;
        const unique = uniqueName(name, worldStore.worldNames(worldId.value));
        if (unique !== name) setSetting('name', unique);
    }

    /** Sets the world's Default Theme (its `theme`). */
    function setTheme(id: ThemeId) {
        if (draft.value) update(withDocumentTheme(draft.value, id));
    }

    /** Writes a Test mode answer, or removes it when empty. */
    function writeTestField(bind: string, value: FieldValue | undefined) {
        const next = { ...testFields.value };
        if (isEmptyValue(value)) delete next[bind];
        else next[bind] = value;
        testFields.value = next;
    }

    /** Clears the test character. */
    function resetTest() {
        testFields.value = {};
        testRun.value++;
    }

    return {
        worldId,
        draft,
        dirty,
        loaded,
        steps,
        mode,
        panel,
        stepIndex,
        pageIndex,
        view,
        talentIndex,
        blockOwner,
        selection,
        dataFilter,
        testFields,
        testRun,
        canUndo,
        canRedo,
        undo,
        redo,
        /** Start and end one undo step spanning several changes (typing in a field, a drag). */
        beginGroup: history.begin,
        endGroup: history.end,
        group: history.group,
        open,
        close,
        save,
        canTest,
        setMode,
        setPanel,
        selectStep,
        selectCatalog,
        selectTalentPage,
        clearSelection,
        addStep,
        renameStep,
        settleStepName,
        moveStep,
        reorderStep,
        removeStep,
        setSetting,
        settleWorldName,
        setTheme,
        writeTestField,
        resetTest,
        ...blocks,
        ...catalog,
        ...listItems,
        ...sheet
    };
});
