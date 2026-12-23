import { useWorldStore } from '@/store/world-store';
import { readFileText } from '@/utils/storage/file-util';
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';

/**
 * Importing a world file into the library, shared by Home and Manage Worlds. `importFile` reads and adds it;
 * `error` says why the last one wasn't imported (null after a success or a dismiss).
 */
export function useImportWorld() {
    const { t } = useI18n();
    const worldStore = useWorldStore();
    const error = ref<string | null>(null);

    /** Returns whether the world was imported. */
    async function importFile(file: File): Promise<boolean> {
        const text = await readFileText(file);
        const result = text === null ? null : worldStore.importText(text);
        if (result?.ok) {
            error.value = null;
            return true;
        }
        if (!result) error.value = t('Worlds.Import.unreadable');
        else if (result.error === 'bad-json') error.value = t('Worlds.Import.bad-json');
        else {
            const first = result.errors[0];
            const where = first ? `${first.path || '(root)'}: ${first.message}` : '';
            error.value = t(
                'Worlds.Import.invalid',
                { count: result.errors.length, first: where },
                result.errors.length
            );
        }
        return false;
    }

    /** Imports the file picked in a file input, then clears the input so the same file can be picked again. */
    async function onInputChange(event: Event): Promise<boolean> {
        const input = event.target as HTMLInputElement;
        const file = input.files?.[0];
        input.value = '';
        return file ? importFile(file) : false;
    }

    function dismiss() {
        error.value = null;
    }

    return { error, importFile, onInputChange, dismiss };
}
