import { documentText, rawSteps } from '@/utils/designer-draft';
import type { WorldDocument } from '@/utils/world-library';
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
    talentIndex: Ref<number>;
    selection: Ref<DesignerSelection>;
    selectCatalog: () => void;
}

/**
 * Shows the open world as another tab saved it, as long as the draft has no unsaved changes. A draft with changes is
 * never touched: saving it replaces what the other tab saved.
 */
export function followLibrary(context: SyncContext) {
    const { worldId, draft, savedText, dirty, panel, view, stepIndex, talentIndex, selection } = context;
    const worldStore = useWorldStore();
    watch(
        () => (worldId.value === null ? null : worldStore.rawOf(worldId.value)),
        () => {
            if (worldId.value === null || !draft.value || dirty.value) return;
            const document = worldStore.editableDocument(worldId.value);
            if (!document || documentText(document) === savedText.value) return;
            draft.value = document;
            savedText.value = documentText(document);
            // What was shown may have moved or gone.
            selection.value = null;
            stepIndex.value = Math.min(Math.max(stepIndex.value, 0), rawSteps(document).length - 1);
            const talents = Array.isArray(document.talents) ? document.talents.length : 0;
            if (talentIndex.value >= talents) {
                talentIndex.value = -1;
                if (view.value === 'talent') view.value = 'step';
            }
            if (panel.value === 'data') context.selectCatalog();
        }
    );
}
