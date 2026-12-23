import { useDesignerStore } from '@/store/designer-store';
import { blockRecord, draftRefs, setField } from '@/utils/block-fields';
import { computed } from 'vue';
import type { DesignerFormProps } from './form-props';

/**
 * What every block form needs: the stored block as an object (`{}` when it isn't one) and `set`, which emits the
 * whole block with one field changed (`undefined` removes the key).
 */
export function useBlockForm(props: DesignerFormProps, emit: (event: 'update', block: unknown) => void) {
    const fields = computed(() => blockRecord(props.block));
    function set(key: string, value: unknown) {
        emit('update', setField(props.block, key, value));
    }
    return { fields, set };
}

/** What the draft world offers to a form's reference fields: the binds of its other blocks (its own bind left out). */
export function useDraftRefs(props: DesignerFormProps) {
    const designer = useDesignerStore();
    const refs = computed(() => draftRefs(designer.draft));
    const binds = computed(() => refs.value.binds.filter((bind) => bind !== blockRecord(props.block).bind));
    return { binds };
}
