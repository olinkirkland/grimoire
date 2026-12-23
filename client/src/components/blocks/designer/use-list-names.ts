import { useDesignerStore } from '@/store/designer-store';
import { rawListName, rawLists } from '@/utils/designer/designer-data';
import { useI18n } from 'vue-i18n';

/** How the block forms show a list they store by id: its name, or the id marked as missing when the draft lacks it. */
export function useListNames() {
    const { t } = useI18n();
    const designer = useDesignerStore();
    function nameOf(id: string): string {
        const lists = designer.draft ? rawLists(designer.draft) : {};
        return Object.prototype.hasOwnProperty.call(lists, id)
            ? rawListName(id, lists[id])
            : t('Designer.PickLists.missing', { id });
    }
    return { nameOf };
}
