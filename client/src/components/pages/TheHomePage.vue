<template>
    <main class="home w-full min-h-full px-8 py-12 flex flex-col items-center gap-10 max-md:px-6 max-md:py-8">
        <header class="flex flex-col items-center gap-2">
            <h1 class="logo">{{ t('Brand.name') }}</h1>
            <p class="muted">{{ t('Brand.tagline') }}</p>
        </header>
        <div v-if="characterStore.notice" class="w-full max-w-xl">
            <Notice
                :message="t(`Notice.${characterStore.notice}`)"
                :dismiss-label="t('Notice.dismiss')"
                @dismiss="characterStore.dismissNotice()"
            />
        </div>
        <div v-if="worldStore.notice" class="w-full max-w-xl" data-world-notice>
            <Notice
                :message="t(`Worlds.Notice.${worldStore.notice}`)"
                :dismiss-label="t('Notice.dismiss')"
                @dismiss="worldStore.dismissNotice()"
            />
        </div>
        <div v-if="settingsStore.notice" class="w-full max-w-xl" data-settings-home-notice>
            <Notice
                :message="t(`AppSettings.Notice.${settingsStore.notice}`)"
                :dismiss-label="t('Notice.dismiss')"
                @dismiss="settingsStore.dismissNotice()"
            />
        </div>
        <div v-if="importError" class="w-full max-w-xl" data-import-error>
            <Notice :message="importError" :dismiss-label="t('Notice.dismiss')" @dismiss="importError = null" />
        </div>
        <Button v-if="!summaries.length" class="my-auto" primary xl data-action="new-character" @click="onCreate">
            <span>{{ t('HomeDeck.new') }}</span>
        </Button>
        <CardDeck v-else class="deck" :summaries="summaries" @open="opener.open" />
        <div class="flex flex-wrap items-center justify-center gap-4">
            <Button v-if="summaries.length" primary data-action="new-character" @click="onCreate">
                <i class="fas fa-plus-circle"></i>
                <span>{{ t('HomeDeck.new') }}</span>
            </Button>
            <Button data-action="load" @click="fileInput?.click()">
                <i class="fas fa-folder-open"></i>
                <span>{{ t('HomeDeck.load') }}</span>
            </Button>
            <Button data-action="open-settings" @click="settingsOpen = true">
                <i class="fas fa-cog"></i>
                <span>{{ t('AppSettings.open') }}</span>
            </Button>
        </div>
        <input
            ref="fileInput"
            class="hidden"
            type="file"
            accept=".json,application/json"
            data-import-input
            @change="onImportFile"
        />
        <WorldPanel class="mt-auto" />
        <SettingsModal :open="settingsOpen" @close="settingsOpen = false" />
        <SwitchWorldModal :pending="opener.pending.value" @confirm="opener.confirm" @cancel="opener.cancel" />
    </main>
</template>

<script setup lang="ts">
import SettingsModal from '@/components/modals/SettingsModal.vue';
import SwitchWorldModal from '@/components/modals/SwitchWorldModal.vue';
import Button from '@/components/ui/Button.vue';
import CardDeck from '@/components/ui/CardDeck.vue';
import Notice from '@/components/ui/Notice.vue';
import { useOpenCharacter } from '@/controllers/open-character';
import { PageName } from '@/router';
import { useCharacterStore } from '@/store/character-store';
import { useSettingsStore } from '@/store/settings-store';
import { useWorldStore } from '@/store/world-store';
import { characterSummary } from '@/utils/character-summary';
import { readCharacterText } from '@/utils/character-io';
import { readFileText } from '@/utils/file-util';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import WorldPanel from './home/WorldPanel.vue';

const { t } = useI18n();
const router = useRouter();
const characterStore = useCharacterStore();
const worldStore = useWorldStore();
const settingsStore = useSettingsStore();
const settingsOpen = ref(false);

const opener = useOpenCharacter();

// Every character, each read with its own world (or the copy of it the character carries).
const summaries = computed(() =>
    characterStore.characters.flatMap((character) => {
        const world = characterStore.worldOf(character);
        return world ? [characterSummary(character, world, t('HomeDeck.unnamed'))] : [];
    })
);

function onCreate() {
    characterStore.startNew();
    void router.push({ name: PageName.CREATE });
}

function openSheet(id: string) {
    void router.push({ name: PageName.SHEET, params: { characterId: id } });
}

const fileInput = ref<HTMLInputElement | null>(null);
const importError = ref<string | null>(null);

async function onImportFile(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const text = await readFileText(file);
    const read = text === null ? null : readCharacterText(text, worldStore.world);
    if (!read?.ok) {
        importError.value = t(read ? `CharacterIO.${read.error}` : 'CharacterIO.unreadable');
        return;
    }
    // The saved list only keeps characters of the live world; another world's can only be viewed.
    if (read.fromSnapshot) {
        importError.value = t('CharacterIO.other-world-import', { world: read.world.name });
        return;
    }
    importError.value = null;
    openSheet(characterStore.add(read.character));
}
</script>

<style scoped lang="scss">
.deck {
    max-width: 120rem;
}
</style>
