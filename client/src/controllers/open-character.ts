import { PageName } from '@/router';
import { useCharacterStore } from '@/store/character-store';
import { useWorldStore } from '@/store/world-store';
import { ref } from 'vue';
import { useRouter } from 'vue-router';

/** A character of another library world, waiting for the player to agree to switch to that world. */
export interface PendingSwitch {
    characterId: string;
    worldId: string;
    worldName: string;
}

/**
 * Opening a saved character in the editor. One of the active world opens at once; one of another world in
 * the library asks to switch worlds first (`pending`); one whose world is gone opens on its character page.
 */
export function useOpenCharacter() {
    const characterStore = useCharacterStore();
    const worldStore = useWorldStore();
    const router = useRouter();
    const pending = ref<PendingSwitch | null>(null);

    function edit(id: string) {
        if (characterStore.select(id)) void router.push({ name: PageName.CREATE });
    }

    function open(id: string) {
        const character = characterStore.characters.find((entry) => entry.id === id);
        if (!character) return;
        if (character.worldId === worldStore.world.id) return edit(id);
        const world = worldStore.worldById(character.worldId);
        if (world) pending.value = { characterId: id, worldId: character.worldId, worldName: world.name };
        else void router.push({ name: PageName.SHEET, params: { characterId: id } });
    }

    /** Switches to the pending character's world, then opens it in the editor. */
    function confirm() {
        const switching = pending.value;
        pending.value = null;
        if (switching && worldStore.setActive(switching.worldId)) edit(switching.characterId);
    }

    function cancel() {
        pending.value = null;
    }

    return { pending, open, confirm, cancel };
}
