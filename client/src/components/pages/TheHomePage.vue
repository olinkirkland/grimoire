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
        <CardDeck
            class="deck"
            :summaries="summaries"
            :world-name="worldStore.world?.name"
            @open="onOpen"
            @delete="characterStore.remove($event)"
            @create="onCreate"
        />
    </main>
</template>

<script setup lang="ts">
import CardDeck from '@/components/ui/CardDeck.vue';
import Notice from '@/components/ui/Notice.vue';
import { PageName } from '@/router';
import { useCharacterStore } from '@/store/character-store';
import { useWorldStore } from '@/store/world-store';
import { characterSummary } from '@/utils/character-summary';
import { computed } from 'vue';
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

// Until the sheet has a route (#62), opening a character goes back into the creation flow to edit it.
function onOpen(id: string) {
    if (characterStore.select(id)) void router.push({ name: PageName.CREATE });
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
