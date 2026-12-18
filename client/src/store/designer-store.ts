import type { BlockTypeName } from '@/blocks/registry';
import type { FieldValue } from '@/schema';
import { defaultBlock } from '@/utils/block-defaults';
import { indexAfterReorder } from '@/utils/catalog-groups';
import { draftRefs } from '@/utils/block-fields';
import { isEmptyValue } from '@/utils/character-fields';
import {
    addStep as addDraftStep,
    documentText,
    insertBlock,
    moveBlock as moveDraftBlock,
    moveStep as moveDraftStep,
    rawSteps,
    removeBlock as removeDraftBlock,
    removeStep as removeDraftStep,
    renameStep as renameDraftStep,
    replaceBlock,
    setWorldSetting,
    type BlockOwner,
    type WorldSettingKey
} from '@/utils/designer-draft';
import type { DataKind } from '@/utils/designer-data';
import { loadDocument, type LoadedWorld, type WorldDocument } from '@/utils/world-library';
import { defineStore } from 'pinia';
import { computed, ref, shallowRef } from 'vue';
import { catalogActions } from './designer-catalog-actions';
import { DEFAULT_WORLD_ID, useWorldStore } from './world-store';

/** Edit shows outlines and Edit badges; Test runs the draft like the player flow. */
export type DesignerMode = 'edit' | 'test';

/** What the left panel lists: the steps (with talent pages), or the world's data (paths, talents, tables). */
export type DesignerPanel = 'steps' | 'data';

/** What the canvas shows: a step, the selected data item (`catalog`, in Data mode), or a talent's page. */
export type DesignerView = 'step' | 'catalog' | 'talent';

/**
 * What the properties drawer shows: one block of the step or talent page on the canvas, a path or a talent (by its
 * place in the draft's `paths` or `talents`), a table (by its id), or nothing (the step's properties). World
 * Settings open in a dialog from the top bar.
 */
export type DesignerSelection =
    | { kind: 'block'; index: number }
    | { kind: 'path'; index: number }
    | { kind: 'talent'; index: number }
    | { kind: 'table'; id: string }
    | null;

/** Why a world can't be opened in the designer. */
export type DesignerOpenResult = 'ok' | 'read-only' | 'missing';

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
    /** The talent whose page the canvas shows (in the `talent` view): its place in the draft's `talents`. */
    const talentIndex = ref(-1);
    const selection = ref<DesignerSelection>(null);
    /** The Data category the left panel lists. */
    const dataFilter = ref<DataKind>('path');
    const testFields = ref<Record<string, FieldValue>>({});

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
        worldId.value = null;
        draft.value = null;
        savedText.value = '';
        mode.value = 'edit';
        panel.value = 'steps';
        stepIndex.value = -1;
        view.value = 'step';
        talentIndex.value = -1;
        selection.value = null;
        dataFilter.value = 'path';
        testFields.value = {};
    }

    /** Stores the draft in the library. Returns false when the library refuses or storage fails. */
    function save(): boolean {
        if (!draft.value || !worldId.value) return false;
        if (!worldStore.saveWorld(worldId.value, draft.value)) return false;
        savedText.value = documentText(draft.value);
        return true;
    }

    /** Switches mode. Leaving Test mode forgets its answers. */
    function setMode(next: DesignerMode) {
        if (next === mode.value) return;
        if (mode.value === 'test') testFields.value = {};
        mode.value = next;
    }

    /**
     * Switches the left panel. Steps shows the step it showed last (with its properties); Data shows the selected
     * path, talent or table (the first of the category when none is), or nothing when the category is empty.
     */
    function setPanel(next: DesignerPanel) {
        if (next === panel.value) return;
        if (next === 'data') selectCatalog();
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

    /** Shows the Data view: the selected path, talent or table. */
    function selectCatalog() {
        view.value = 'catalog';
        panel.value = 'data';
        if (selection.value?.kind === 'block') selection.value = null;
        catalog.ensureDataSelection();
    }

    /** Shows the page of the talent at `index` (a row of the Steps list). */
    function selectTalentPage(index: number) {
        talentIndex.value = index;
        view.value = 'talent';
        panel.value = 'steps';
        if (selection.value?.kind === 'block') selection.value = null;
    }

    function selectBlock(index: number) {
        selection.value = { kind: 'block', index };
    }

    function clearSelection() {
        selection.value = null;
    }

    function update(next: WorldDocument) {
        draft.value = next;
    }

    /** Adds a step called `name` at the end and shows it. */
    function addStep(name: string) {
        if (!draft.value) return;
        const added = addDraftStep(draft.value, name);
        update(added.document);
        selectStep(added.index);
    }

    function renameStep(index: number, label: string) {
        if (draft.value) update(renameDraftStep(draft.value, index, label));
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

    /** Replaces a block of the step or talent page on the canvas with what its designer form emitted. */
    function updateBlock(blockIndex: number, block: unknown) {
        if (draft.value && blockOwner.value) update(replaceBlock(draft.value, blockOwner.value, blockIndex, block));
    }

    /**
     * Adds the default block of `type` to the step or talent page on the canvas, after the selected block (or at
     * the end), and selects it.
     */
    function addBlock(type: BlockTypeName) {
        if (!draft.value || !blockOwner.value) return;
        const after = selection.value?.kind === 'block' ? selection.value.index : null;
        const added = insertBlock(draft.value, blockOwner.value, defaultBlock(type, draftRefs(draft.value)), after);
        if (added.index === -1) return;
        update(added.document);
        selectBlock(added.index);
    }

    /** Moves a block on the canvas by `delta` places; the selection follows a selected block. */
    function moveBlock(blockIndex: number, delta: number) {
        if (!draft.value || !blockOwner.value) return;
        const next = moveDraftBlock(draft.value, blockOwner.value, blockIndex, delta);
        if (next === draft.value) return;
        update(next);
        if (selection.value?.kind === 'block')
            selectBlock(indexAfterReorder(selection.value.index, blockIndex, blockIndex + delta));
    }

    /** Moves the block at `from` to `to` (a drag on the canvas). */
    function reorderBlock(from: number, to: number) {
        moveBlock(from, to - from);
    }

    /** Removes a block on the canvas. A selected block is unselected; a later one keeps its selection. */
    function removeBlock(blockIndex: number) {
        if (!draft.value || !blockOwner.value) return;
        const next = removeDraftBlock(draft.value, blockOwner.value, blockIndex);
        if (next === draft.value) return;
        update(next);
        const selected = selection.value?.kind === 'block' ? selection.value.index : null;
        if (selected === blockIndex) clearSelection();
        else if (selected !== null && selected > blockIndex) selectBlock(selected - 1);
    }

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

    function setSetting(key: WorldSettingKey, value: string) {
        if (draft.value) update(setWorldSetting(draft.value, key, value));
    }

    /** Writes a Test mode answer, or removes it when empty. */
    function writeTestField(bind: string, value: FieldValue | undefined) {
        const next = { ...testFields.value };
        if (isEmptyValue(value)) delete next[bind];
        else next[bind] = value;
        testFields.value = next;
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
        view,
        talentIndex,
        blockOwner,
        selection,
        dataFilter,
        testFields,
        open,
        close,
        save,
        setMode,
        setPanel,
        selectStep,
        selectCatalog,
        selectTalentPage,
        selectBlock,
        clearSelection,
        addStep,
        renameStep,
        moveStep,
        reorderStep,
        removeStep,
        updateBlock,
        addBlock,
        moveBlock,
        reorderBlock,
        removeBlock,
        setSetting,
        writeTestField,
        ...catalog
    };
});
