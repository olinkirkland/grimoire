<template>
    <main class="home w-full min-h-full px-8 py-12 flex flex-col items-center gap-10 max-md:px-4 max-md:py-8">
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
        <div v-if="importError" class="w-full max-w-xl" data-import-error>
            <Notice :message="importError" :dismiss-label="t('Notice.dismiss')" @dismiss="importError = null" />
        </div>
        <CardDeck
            class="deck"
            :summaries="summaries"
            :world-name="worldStore.world?.name"
            @open="onOpen"
            @delete="characterStore.remove($event)"
            @create="onCreate"
        />
        <Button :title="t('HomeDeck.import-hint')" data-action="import" @click="fileInput?.click()">
            <i class="fas fa-file-import"></i>
            <span>{{ t('HomeDeck.import') }}</span>
        </Button>
        <input
            ref="fileInput"
            class="hidden"
            type="file"
            accept=".json,application/json"
            data-import-input
            @change="onImportFile"
        />
    </main>
</template>

<script setup lang="ts">
import Button from '@/components/ui/Button.vue';
import CardDeck from '@/components/ui/CardDeck.vue';
import Notice from '@/components/ui/Notice.vue';
import { PageName } from '@/router';
import { useCharacterStore } from '@/store/character-store';
import { useWorldStore } from '@/store/world-store';
import { characterSummary } from '@/utils/character-summary';
import { readCharacterText } from '@/utils/character-io';
import { readFileText } from '@/utils/file-util';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';

const { t } = useI18n();
const router = useRouter();
const characterStore = useCharacterStore();
const worldStore = useWorldStore();

const summaries = computed(() => {
    const world = worldStore.world;
    if (!world) return [];
    return characterStore.characters.map((character) => characterSummary(character, world, t('HomeDeck.unnamed')));
});

function onCreate() {
    characterStore.startNew();
    void router.push({ name: PageName.CREATE });
}

function onOpen(id: string) {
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
    onOpen(characterStore.add(read.character));
}
</script>

<style scoped lang="scss">
h1 {
    font-size: 6.4rem;
    color: var(--primary-alt);
}

.deck {
    max-width: 120rem;
}
</style>
