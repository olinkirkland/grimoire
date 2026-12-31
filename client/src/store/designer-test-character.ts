import type { FieldValue, World } from '@/schema';
import { isEmptyValue, validFields } from '@/utils/character/character-fields';
import { readItem, TEST_CHARACTERS_KEY, writeItem } from '@/utils/storage/storage-util';
import { isRecord } from '@/utils/record';
import { ref, type Ref } from 'vue';
import { useWorldStore } from './world-store';

type Fields = Record<string, FieldValue>;

interface TestCharacterContext {
    worldId: Ref<string | null>;
    /** The draft, loaded leniently; null when none is open. */
    world: () => World | null;
}

/**
 * The answers given in Test mode: one test character per world, saved apart from the player's characters. It is part
 * of the designer store. The answers are in `testFields` only while Test mode is on, so Edit mode shows empty blocks.
 */
export function testCharacter({ worldId, world }: TestCharacterContext) {
    const worldStore = useWorldStore();

    const testFields = ref<Fields>({});
    /** Counts resets, so the canvas starts its blocks over. */
    const testRun = ref(0);
    /** The last change couldn't be saved. */
    const testSaveFailed = ref(false);

    /** Saves the answers. Not those of a world deleted in another tab, which would bring them back. */
    async function save() {
        const id = worldId.value;
        if (id === null || !worldStore.has(id)) return;
        const ok = await writeItem(TEST_CHARACTERS_KEY, id, testFields.value);
        if (worldId.value === id) testSaveFailed.value = !ok && worldStore.has(id);
    }

    /** Reads the saved answers. Those that don't fit the draft (it changed, or they are malformed) are deleted. */
    function enterTest() {
        const current = world();
        if (worldId.value === null || !current) return;
        const stored = readItem(TEST_CHARACTERS_KEY, worldId.value);
        if (!stored) return;
        // `validFields` checks every value against its block, so the values needn't be checked before.
        const fields = isRecord(stored.value) ? (stored.value as Fields) : {};
        testFields.value = validFields(fields, current);
        if (!isRecord(stored.value) || Object.keys(testFields.value).length !== Object.keys(fields).length) void save();
    }

    /** Lets go of the answers; they stay saved. */
    function leaveTest() {
        testFields.value = {};
        testSaveFailed.value = false;
    }

    /** Writes an answer, or removes it when empty. */
    function writeTestField(bind: string, value: FieldValue | undefined) {
        const next = { ...testFields.value };
        if (isEmptyValue(value)) delete next[bind];
        else next[bind] = value;
        testFields.value = next;
        void save();
    }

    /** Clears the test character: the only way it goes, other than with its world. */
    function resetTest() {
        testFields.value = {};
        testRun.value++;
        void save();
    }

    return { testFields, testRun, testSaveFailed, enterTest, leaveTest, writeTestField, resetTest };
}
