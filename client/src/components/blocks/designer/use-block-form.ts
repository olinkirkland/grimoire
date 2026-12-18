import { PATHS_SOURCE, TABLE_PREFIX } from '@/schema/primitives';
import { useDesignerStore } from '@/store/designer-store';
import { blockRecord, draftRefs, setField } from '@/utils/block-fields';
import { computed } from 'vue';
import type { DesignerFormProps } from './index';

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

/**
 * What the draft world offers to a form's reference fields: its tables as `tables.<id>`, the binds of its other
 * blocks (the block's own bind left out), and option sources (`paths`, the tables and the binds).
 */
export function useDraftRefs(props: DesignerFormProps) {
    const designer = useDesignerStore();
    const refs = computed(() => draftRefs(designer.draft));
    const binds = computed(() => refs.value.binds.filter((bind) => bind !== blockRecord(props.block).bind));
    const tables = computed(() => refs.value.tables.map((id) => `${TABLE_PREFIX}${id}`));
    const sources = computed(() => [PATHS_SOURCE, ...tables.value, ...binds.value]);
    return { binds, tables, sources };
}
