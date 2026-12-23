import { PageName } from '@/router/page-name';
import { useCharacterStore } from '@/store/character-store';
import { useRouter } from 'vue-router';

/**
 * Opening a saved character. One whose world is in the library opens in the editor, in that world; one whose
 * world is gone opens on its character page, read from the copy of the world it carries.
 */
export function useOpenCharacter() {
    const characterStore = useCharacterStore();
    const router = useRouter();

    function open(id: string) {
        if (!characterStore.characters.some((entry) => entry.id === id)) return;
        if (characterStore.select(id)) void router.push({ name: PageName.CREATE });
        else void router.push({ name: PageName.SHEET, params: { characterId: id } });
    }

    return { open };
}
