<template>
    <main class="create flex grow min-h-0 max-md:flex-col">
        <aside class="create__rail shrink-0 p-4 overflow-y-auto max-md:p-2">
            <router-link :to="{ name: PageName.HOME }" class="create__home logo block mb-4 max-md:hidden">
                {{ t('Brand.name') }}
            </router-link>
            <CreationRail :entries="entries" :current="currentIndex" :missing="missing" />
        </aside>
        <section class="create__content grow overflow-y-auto p-6 max-md:p-3">
            <div class="create__column flex flex-col gap-6 mx-auto">
                <Notice
                    v-if="characterStore.notice"
                    :message="t(`Notice.${characterStore.notice}`)"
                    :dismiss-label="t('Notice.dismiss')"
                    @dismiss="characterStore.dismissNotice()"
                />
                <template v-if="current">
                    <header class="flex items-center gap-3">
                        <h5 v-if="current.kind === 'talent'">{{ t('Create.talent-page') }}</h5>
                        <h2 class="create__title">{{ current.label }}</h2>
                    </header>
                    <TalentCard
                        v-if="current.kind === 'talent'"
                        :talent="current.talent"
                        :path-name="pathName(current.talent.path)"
                    />
                    <CreationDone v-if="current.kind === 'done'" :entries="entries" :missing="missing" />
                    <BlockList v-else :key="`${current.kind}-${current.id}`" :blocks="current.blocks" />
                </template>
                <nav class="flex justify-between gap-4 pb-6">
                    <Button v-if="previous" @click="router.push(entryLocation(previous))">
                        <i class="fas fa-arrow-left"></i>
                        <span>{{ t('Create.back') }}</span>
                    </Button>
                    <Button v-else @click="router.push({ name: PageName.HOME })">
                        <i class="fas fa-home"></i>
                        <span>{{ t('Create.home') }}</span>
                    </Button>
                    <Button v-if="next" primary class="ml-auto" @click="router.push(entryLocation(next))">
                        <span>{{ next.kind === 'done' ? t('Create.finish') : t('Create.next') }}</span>
                        <i class="fas fa-arrow-right"></i>
                    </Button>
                    <Button
                        v-else-if="current?.kind === 'done' && characterStore.isListed(characterStore.character.id)"
                        primary
                        class="ml-auto"
                        data-action="open-sheet"
                        @click="
                            router.push({ name: PageName.SHEET, params: { characterId: characterStore.character.id } })
                        "
                    >
                        <span>{{ t('Create.Done.sheet') }}</span>
                        <i class="fas fa-scroll"></i>
                    </Button>
                </nav>
            </div>
        </section>
    </main>
</template>

<script setup lang="ts">
import BlockList from '@/components/blocks/player/BlockList.vue';
import TalentCard from '@/components/blocks/player/TalentCard.vue';
import { syncTalentPickers } from '@/components/blocks/player/talent-sync';
import { useCharacterFields } from '@/components/blocks/player/use-field';
import Button from '@/components/ui/Button.vue';
import Notice from '@/components/ui/Notice.vue';
import { PageName } from '@/router';
import { useCharacterStore } from '@/store/character-store';
import { creationPages } from '@/utils/creation-pages';
import { missingForBlocks } from '@/utils/missing-picks';
import { computed, watch, watchEffect } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { entryIndex, entryLocation, type CreationEntry } from './create/creation-entries';
import CreationDone from './create/CreationDone.vue';
import CreationRail from './create/CreationRail.vue';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const characterStore = useCharacterStore();
const { fields, world, write } = useCharacterFields();

const entries = computed((): CreationEntry[] => [
    ...(world.value ? creationPages(world.value, fields.value) : []),
    { kind: 'done', id: 'done', label: t('Create.Done.label') }
]);

const missing = computed(() =>
    entries.value.map((entry) =>
        entry.kind === 'done' || !world.value ? [] : missingForBlocks(entry.blocks, fields.value, world.value)
    )
);

const currentIndex = computed(() => entryIndex(entries.value, route.name, route.params));
const current = computed(() => entries.value[currentIndex.value]);
const previous = computed(() => entries.value[currentIndex.value - 1]);
const next = computed(() => entries.value[currentIndex.value + 1]);

// `/create`, or a page that left the flow (a talent no longer chosen): resume the page the saved character was
// last on if it still exists, else go to the first page.
watch(
    currentIndex,
    (index) => {
        if (index !== -1) return;
        const remembered = characterStore.lastPage(characterStore.character.id);
        const target = entries.value.find((entry) => remembered?.kind === entry.kind && remembered.id === entry.id);
        const destination = target ?? entries.value[0];
        if (destination) void router.replace(entryLocation(destination));
    },
    { immediate: true }
);

// Remember the page, once the character is saved, for the next time it is opened.
watch(
    [current, () => characterStore.isListed(characterStore.character.id)],
    ([page, listed]) => {
        if (page && listed) characterStore.rememberPage(characterStore.character.id, { kind: page.kind, id: page.id });
    },
    { immediate: true }
);

// Keep the talent pickers in step with the chosen path (core talent given, stale picks dropped).
watchEffect(() => {
    if (world.value) syncTalentPickers(world.value, fields.value, write);
});

function pathName(id: string): string {
    return world.value?.paths.find((path) => path.id === id)?.name ?? id;
}
</script>

<style scoped lang="scss">
.create__rail {
    width: 26rem;
    border-right: 1px solid var(--surface-border);
    background-color: var(--background);

    @media (max-width: 768px) {
        width: 100%;
        border-right: none;
        border-bottom: 1px solid var(--surface-border);
    }
}

.create__home {
    font-size: 3.2rem;
    color: var(--primary-alt);
    text-decoration: none;
}

.create__column {
    max-width: 96rem;
}

.create__title {
    font-size: 2.8rem;
    color: var(--primary-alt);
}
</style>
