import type { BlockTypeName } from '@/blocks/registry';
import type { FieldValue } from '@/schema';
import { defaultBlock } from '@/utils/block-defaults';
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
    type WorldSettingKey
} from '@/utils/designer-draft';
import { loadDocument, type LoadedWorld, type WorldDocument } from '@/utils/world-library';
import { defineStore } from 'pinia';
import { computed, ref, shallowRef } from 'vue';
import { DEFAULT_WORLD_ID, useWorldStore } from './world-store';

/** Edit shows outlines and Edit badges; Test runs the draft like the player flow. */
export type DesignerMode = 'edit' | 'test';

/** What the properties drawer shows: World Settings, one block of the current step, or nothing. */
export type DesignerSelection = { kind: 'settings' } | { kind: 'block'; index: number } | null;

/** Why a world can't be opened in the designer. */
export type DesignerOpenResult = 'ok' | 'read-only' | 'missing';

/**
 * The World Designer's working state: a draft of one library world (a deep copy of its document, kept
 * apart from the library until Save), whether it has unsaved changes, the selected step and block, the
 * mode, and the answers given in Test mode (in memory only).
 */
export const useDesignerStore = defineStore('designer', () => {
    const worldStore = useWorldStore();

    const worldId = ref<string | null>(null);
    /** The draft document. Replaced on every change, never changed in place. */
    const draft = shallowRef<WorldDocument | null>(null);
    /** The draft as text when it was opened or last saved. */
    const savedText = ref('');
    const mode = ref<DesignerMode>('edit');
    /** The step shown on the canvas: its place in the draft's stored `steps`, or -1 when there is none. */
    const stepIndex = ref(-1);
    const selection = ref<DesignerSelection>(null);
    const testFields = ref<Record<string, FieldValue>>({});

    const dirty = computed(() => draft.value !== null && documentText(draft.value) !== savedText.value);
    /** The draft loaded leniently, with every problem the strict check finds. */
    const loaded = computed((): LoadedWorld | null =>
        draft.value ? loadDocument(draft.value, worldId.value ?? 'draft') : null
    );
    const steps = computed((): unknown[] => (draft.value ? rawSteps(draft.value) : []));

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
        stepIndex.value = -1;
        selection.value = null;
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

    function selectStep(index: number) {
        if (index < 0 || index >= steps.value.length) return;
        stepIndex.value = index;
        if (selection.value?.kind === 'block') selection.value = null;
    }

    function selectSettings() {
        selection.value = { kind: 'settings' };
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

    /** Adds a "New step" at the end and shows it. */
    function addStep() {
        if (!draft.value) return;
        const added = addDraftStep(draft.value);
        update(added.document);
        selectStep(added.index);
    }

    function renameStep(index: number, label: string) {
        if (draft.value) update(renameDraftStep(draft.value, index, label));
    }

    /** Moves a step up (-1) or down (+1); the canvas keeps showing the step it showed. */
    function moveStep(index: number, delta: number) {
        if (!draft.value) return;
        const next = moveDraftStep(draft.value, index, delta);
        if (next === draft.value) return;
        update(next);
        const shown = stepIndex.value;
        if (shown === index) stepIndex.value = index + delta;
        else if (shown === index + delta) stepIndex.value = index;
    }

    /** Removes a step; the canvas moves to the step before it (or the next one) when it showed that step. */
    function removeStep(index: number) {
        if (!draft.value || index < 0 || index >= steps.value.length) return;
        update(removeDraftStep(draft.value, index));
        const count = steps.value.length;
        if (stepIndex.value > index || stepIndex.value >= count) stepIndex.value--;
        if (stepIndex.value === -1 && count) stepIndex.value = 0;
        if (selection.value?.kind === 'block') selection.value = null;
    }

    /** Replaces a block of the step on the canvas with what its designer form emitted. */
    function updateBlock(blockIndex: number, block: unknown) {
        if (draft.value && stepIndex.value !== -1)
            update(replaceBlock(draft.value, stepIndex.value, blockIndex, block));
    }

    /**
     * Adds the default block of `type` to the step on the canvas, after the selected block (or at the end), and
     * selects it.
     */
    function addBlock(type: BlockTypeName) {
        if (!draft.value || stepIndex.value === -1) return;
        const after = selection.value?.kind === 'block' ? selection.value.index : null;
        const added = insertBlock(draft.value, stepIndex.value, defaultBlock(type, draftRefs(draft.value)), after);
        if (added.index === -1) return;
        update(added.document);
        selectBlock(added.index);
    }

    /** Moves a block of the step on the canvas up (-1) or down (+1); the selection follows a selected block. */
    function moveBlock(blockIndex: number, delta: number) {
        if (!draft.value || stepIndex.value === -1) return;
        const next = moveDraftBlock(draft.value, stepIndex.value, blockIndex, delta);
        if (next === draft.value) return;
        update(next);
        const selected = selection.value?.kind === 'block' ? selection.value.index : null;
        if (selected === blockIndex) selectBlock(blockIndex + delta);
        else if (selected === blockIndex + delta) selectBlock(blockIndex);
    }

    /** Removes a block of the step on the canvas. A selected block is unselected; a later one keeps its selection. */
    function removeBlock(blockIndex: number) {
        if (!draft.value || stepIndex.value === -1) return;
        const next = removeDraftBlock(draft.value, stepIndex.value, blockIndex);
        if (next === draft.value) return;
        update(next);
        const selected = selection.value?.kind === 'block' ? selection.value.index : null;
        if (selected === blockIndex) clearSelection();
        else if (selected !== null && selected > blockIndex) selectBlock(selected - 1);
    }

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
        stepIndex,
        selection,
        testFields,
        open,
        close,
        save,
        setMode,
        selectStep,
        selectSettings,
        selectBlock,
        clearSelection,
        addStep,
        renameStep,
        moveStep,
        removeStep,
        updateBlock,
        addBlock,
        moveBlock,
        removeBlock,
        setSetting,
        writeTestField
    };
});
