<template>
    <main class="home w-full min-h-full flex flex-col items-center">
        <HomeHeader @manage-worlds="manageOpen = true" @settings="settingsOpen = true" />
        <div class="home__body w-full px-8 py-10 flex flex-col gap-10 grow max-md:px-6 max-md:py-8">
            <div v-if="notices.length" class="flex flex-col gap-3">
                <div v-for="notice in notices" :key="notice.key" v-bind="{ [notice.attr]: '' }">
                    <Notice :message="notice.message" :dismiss-label="t('Notice.dismiss')" @dismiss="notice.dismiss" />
                </div>
            </div>
            <QuickActionPanel
                :last="last"
                :edited="lastEdited"
                @continue="opener.open"
                @new="starter.start"
                @import-character="characterInput?.click()"
            />
            <CharacterGrid
                v-if="sorted.length"
                :summaries="sorted"
                :sort="settingsStore.homeSort"
                :now="now"
                @open="opener.open"
                @delete="askDelete"
                @sort="settingsStore.setHomeSort"
            />
        </div>
        <footer class="home__footer w-full px-8 py-6 flex justify-center">
            <p>{{ t('Home.footer') }}</p>
        </footer>
        <input
            ref="characterInput"
            class="hidden"
            type="file"
            accept=".json,application/json"
            data-import-input
            @change="onImportCharacter"
        />
        <Modal
            :open="pendingDelete !== null"
            :title="t('HomeDeck.confirm-title')"
            data-modal="delete-character"
            @close="pendingDelete = null"
        >
            <p>{{ t('HomeDeck.confirm', { name: pendingDelete?.name ?? '' }) }}</p>
            <template #actions>
                <Button data-action="cancel-delete" @click="pendingDelete = null">
                    <span>{{ t('Settings.cancel') }}</span>
                </Button>
                <Button danger data-action="confirm-delete" @click="onDelete">
                    <i class="fas fa-trash-alt"></i>
                    <span>{{ t('Settings.confirm-delete') }}</span>
                </Button>
            </template>
        </Modal>
        <SettingsModal :open="settingsOpen" @close="settingsOpen = false" />
        <ManageWorldsModal :open="manageOpen" @close="manageOpen = false" />
        <PickWorldModal :open="starter.picking.value" @close="starter.cancel" @pick="starter.pick" />
    </main>
</template>

<script setup lang="ts">
// Home: the header, the quick action panel (continue the last character, or start one) and every saved character.
// It always shows Grimwild Light; only a world's own pages carry its theme.
import ManageWorldsModal from '@/components/modals/ManageWorldsModal.vue';
import PickWorldModal from '@/components/modals/PickWorldModal.vue';
import SettingsModal from '@/components/modals/SettingsModal.vue';
import Button from '@/components/ui/Button.vue';
import Modal from '@/components/ui/Modal.vue';
import Notice from '@/components/ui/Notice.vue';
import { useOpenCharacter } from '@/controllers/open-character';
import { useStartCharacter } from '@/controllers/start-character';
import { PageName } from '@/router';
import { useCharacterStore } from '@/store/character-store';
import { useSettingsStore } from '@/store/settings-store';
import { useWorldStore } from '@/store/world-store';
import { readCharacterText } from '@/utils/character-io';
import { sortCharacters } from '@/utils/character-sort';
import { characterSummary, type CharacterSummary } from '@/utils/character-summary';
import { readFileText } from '@/utils/file-util';
import { relativeTime } from '@/utils/relative-time';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import CharacterGrid from './home/CharacterGrid.vue';
import HomeHeader from './home/HomeHeader.vue';
import QuickActionPanel from './home/QuickActionPanel.vue';

const { t, locale } = useI18n();
const router = useRouter();
const characterStore = useCharacterStore();
const worldStore = useWorldStore();
const settingsStore = useSettingsStore();
const settingsOpen = ref(false);
const manageOpen = ref(false);
const now = new Date();

const opener = useOpenCharacter();
const starter = useStartCharacter();

// Every character, each read with its own world (or the copy of it the character carries).
const summaries = computed(() =>
    characterStore.characters.flatMap((character) => {
        const world = characterStore.worldOf(character);
        return world ? [characterSummary(character, world, t('HomeDeck.unnamed'))] : [];
    })
);
const sorted = computed(() => sortCharacters(summaries.value, settingsStore.homeSort));

// The character to continue: the one edited last, whatever the grid's sort.
const last = computed(() => sortCharacters(summaries.value, 'edited')[0] ?? null);
const lastEdited = computed(() => {
    const time = relativeTime(last.value?.editedAt, now, locale.value);
    return time ? t('Home.last-edited', { time }) : null;
});

const pendingDelete = ref<CharacterSummary | null>(null);

function askDelete(id: string) {
    pendingDelete.value = summaries.value.find((summary) => summary.id === id) ?? null;
}

function onDelete() {
    if (pendingDelete.value) characterStore.remove(pendingDelete.value.id);
    pendingDelete.value = null;
}

const characterInput = ref<HTMLInputElement | null>(null);
const importError = ref<string | null>(null);

interface ShownNotice {
    key: string;
    attr: string;
    message: string;
    dismiss: () => void;
}

const notices = computed((): ShownNotice[] => {
    const list: ShownNotice[] = [];
    if (characterStore.notice)
        list.push({
            key: 'character',
            attr: 'data-character-notice',
            message: t(`Notice.${characterStore.notice}`),
            dismiss: () => characterStore.dismissNotice()
        });
    if (worldStore.notice)
        list.push({
            key: 'world',
            attr: 'data-world-notice',
            message: t(`Worlds.Notice.${worldStore.notice}`),
            dismiss: () => worldStore.dismissNotice()
        });
    if (importError.value)
        list.push({
            key: 'import',
            attr: 'data-import-error',
            message: importError.value,
            dismiss: () => (importError.value = null)
        });
    return list;
});

async function onImportCharacter(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const text = await readFileText(file);
    const read = text === null ? null : readCharacterText(text, worldStore.worldById);
    if (!read?.ok) {
        importError.value = t(read ? `CharacterIO.${read.error}` : 'CharacterIO.unreadable');
        return;
    }
    // The saved list only keeps characters of library worlds; one whose world is missing isn't saved.
    if (read.fromSnapshot) {
        importError.value = t('CharacterIO.other-world-import', { world: read.world.name });
        return;
    }
    importError.value = null;
    void router.push({ name: PageName.SHEET, params: { characterId: characterStore.add(read.character) } });
}
</script>

<style scoped lang="scss">
.home__body {
    max-width: 120rem;
}

.home__footer {
    font-size: 1.3rem;
    color: var(--surface-dark);
    border-top: 1px solid var(--surface-border);
}
</style>
