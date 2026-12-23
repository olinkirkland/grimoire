import { PageName } from '@/router/page-name';
import { useCharacterStore } from '@/store/character-store';
import { DEFAULT_WORLD_ID, useWorldStore } from '@/store/world-store';
import { ref } from 'vue';
import { useRouter } from 'vue-router';

/**
 * Starting a new character. With only the default world in the library it starts there at once; otherwise
 * the world picker opens (`picking`) and the character starts in the world picked.
 */
export function useStartCharacter() {
    const characterStore = useCharacterStore();
    const worldStore = useWorldStore();
    const router = useRouter();
    const picking = ref(false);

    function startIn(worldId: string) {
        picking.value = false;
        characterStore.startNew(worldId);
        void router.push({ name: PageName.CREATE });
    }

    function start() {
        const onlyDefault = worldStore.entries.every((entry) => entry.id === DEFAULT_WORLD_ID);
        if (onlyDefault) startIn(DEFAULT_WORLD_ID);
        else picking.value = true;
    }

    /** Starts in a picked world, if it can be used: a world with problems can't be picked. */
    function pick(worldId: string) {
        const entry = worldStore.entries.find((candidate) => candidate.id === worldId);
        if (entry && entry.problems === 0) startIn(worldId);
    }

    function cancel() {
        picking.value = false;
    }

    return { picking, start, pick, cancel };
}
