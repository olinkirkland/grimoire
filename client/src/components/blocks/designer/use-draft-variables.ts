import { useDesignerStore } from '@/store/designer-store';
import { draftVariables } from '@/utils/block-fields';
import { computed, type ComputedRef } from 'vue';

/** The variables the draft's texts can show, for the Variable button of a markdown field. */
export function useDraftVariables(): ComputedRef<string[]> {
    const designer = useDesignerStore();
    return computed(() => draftVariables(designer.draft));
}
