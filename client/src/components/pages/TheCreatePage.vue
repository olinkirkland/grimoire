<template>
    <main class="create world-page flex flex-col grow min-h-0" :data-theme="theme">
        <CreationRail class="shrink-0" :entries="entries" :current="currentIndex" :missing="missing" :labels="labels" />
        <section class="create__content grow overflow-y-auto overflow-x-hidden p-6 max-md:p-3">
            <div class="create__column flex flex-col gap-4 mx-auto w-full">
                <Notice
                    v-if="characterStore.notice"
                    :message="t(`Notice.${characterStore.notice}`)"
                    :dismiss-label="t('Notice.dismiss')"
                    @dismiss="characterStore.dismissNotice()"
                />
                <Notice
                    v-if="worldErrors.length && !problemsDismissed"
                    data-world-problems
                    :message="t('Create.world-problems', { count: worldErrors.length }, worldErrors.length)"
                    :dismiss-label="t('Notice.dismiss')"
                    @dismiss="problemsDismissed = true"
                />
                <!-- Steps slide like the legacy flow: forward from the right, back from the left. -->
                <Transition :name="`step-transition--${direction}`" mode="out-in">
                    <div v-if="current" :key="`${current.kind}-${current.id}`" class="flex flex-col gap-4">
                        <h3 v-if="current.kind === 'talent'" class="create__title flex items-center gap-3">
                            <TalentIcon :core="current.talent.core" />
                            <span>{{ current.label }}</span>
                        </h3>
                        <TalentCard
                            v-if="current.kind === 'talent'"
                            :talent="current.talent"
                            :path-name="talentPathName(current.talent.id)"
                        />
                        <CreationDone v-if="current.kind === 'done'" :entries="entries" :missing="missing" />
                        <BlockList v-else :key="`${current.kind}-${current.id}`" :blocks="current.blocks" />
                    </div>
                </Transition>
            </div>
        </section>
        <footer class="create__footer shrink-0 flex justify-center gap-1.5 p-4">
            <Button
                data-action="home"
                v-tooltip="t('Create.home')"
                :aria-label="t('Create.home')"
                @click="router.push({ name: PageName.HOME })"
            >
                <i class="fas fa-door-open"></i>
            </Button>
            <CharacterSettings />
            <Button v-if="next" primary data-action="next" @click="router.push(entryLocation(next))">
                <TalentIcon v-if="next.kind === 'talent'" :core="next.talent.core" />
                <span>{{ next.kind === 'done' ? t('Create.finish') : (labels[currentIndex + 1] ?? next.label) }}</span>
                <i class="fas fa-arrow-right"></i>
            </Button>
            <Button
                v-else-if="current?.kind === 'done' && characterStore.isListed(characterStore.character.id)"
                primary
                data-action="open-sheet"
                @click="router.push({ name: PageName.SHEET, params: { characterId: characterStore.character.id } })"
            >
                <span>{{ t('Create.Done.sheet') }}</span>
                <i class="fas fa-scroll"></i>
            </Button>
        </footer>
    </main>
</template>

<script setup lang="ts">
import { vTooltip } from '@/directives/tooltip';
import { characterPathId, talentPath } from '@/utils/path-talents';
import BlockList from '@/components/blocks/player/BlockList.vue';
import TalentCard from '@/components/blocks/player/TalentCard.vue';
import { syncTalentPickers } from '@/components/blocks/player/talent-sync';
import { useCharacterFields } from '@/components/blocks/player/use-field';
import Button from '@/components/ui/Button.vue';
import Notice from '@/components/ui/Notice.vue';
import TalentIcon from '@/components/ui/TalentIcon.vue';
import { PageName } from '@/router/page-name';
import { useCharacterStore } from '@/store/character-store';
import { useWorldStore } from '@/store/world-store';
import { creationPages } from '@/utils/creation-pages';
import { missingForBlocks } from '@/utils/missing-picks';
import { useStepDirection } from '@/utils/step-direction';
import { resolveTheme } from '@/utils/theme';
import { computed, ref, watch, watchEffect } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { entryIndex, entryLocation, pickedPathName, type CreationEntry } from './create/creation-entries';
import CharacterSettings from './create/CharacterSettings.vue';
import CreationDone from './create/CreationDone.vue';
import CreationRail from './create/CreationRail.vue';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const characterStore = useCharacterStore();
const worldStore = useWorldStore();
const { fields, world, write } = useCharacterFields();

// The page shows its character's world's theme.
const theme = computed(() => resolveTheme(world.value?.theme));

// The character's world is unfinished: say so once per world, and where to look.
const worldErrors = computed(() => worldStore.errorsOf(characterStore.character.worldId));
const problemsDismissed = ref(false);
watch(
    () => characterStore.character.worldId,
    () => (problemsDismissed.value = false)
);

const entries = computed((): CreationEntry[] => [
    ...(world.value ? creationPages(world.value, fields.value) : []),
    { kind: 'done', id: 'done', label: t('Create.Done.label') }
]);

const missing = computed(() =>
    entries.value.map((entry) =>
        entry.kind === 'done' || !world.value ? [] : missingForBlocks(entry.blocks, fields.value, world.value)
    )
);

// Tab labels: the path step reads "Path of the Wizard" once a path is picked.
const labels = computed(() =>
    entries.value.map((entry) => {
        const path = world.value ? pickedPathName(entry, world.value, fields.value) : undefined;
        return path ? t('Create.path-of', { path }) : undefined;
    })
);

const currentIndex = computed(() => entryIndex(entries.value, route.name, route.params));
const current = computed(() => entries.value[currentIndex.value]);
const next = computed(() => entries.value[currentIndex.value + 1]);
// The slide follows the move along the step row, whether made by a tab or the footer buttons.
const direction = useStepDirection(() => currentIndex.value);

const CREATE_PAGES: unknown[] = [PageName.CREATE, PageName.CREATE_STEP, PageName.CREATE_TALENT, PageName.CREATE_DONE];
/** Set once the character being edited is gone, so nothing below moves to a page of the blank one after it. */
let gone = false;
// Only another tab can take away the character in hand while this page is open (deleting it here goes Home first):
// it, or its system, was deleted there. Say so on Home.
watch(
    () => characterStore.character.id,
    () => {
        if (gone || !CREATE_PAGES.includes(route.name)) return;
        gone = true;
        characterStore.notice = 'deleted-elsewhere';
        void router.replace({ name: PageName.HOME });
    },
    { flush: 'sync' }
);

// `/create`, or a page that left the flow (a talent no longer chosen): resume the page the saved character was
// last on if it still exists, else go to the first page.
watch(
    currentIndex,
    (index) => {
        if (index !== -1 || gone) return;
        const remembered = characterStore.lastPage(characterStore.character.id);
        const target = entries.value.find((entry) => remembered?.kind === entry.kind && remembered.id === entry.id);
        const destination = target ?? entries.value[0];
        if (destination) void router.replace(entryLocation(destination));
    },
    { immediate: true }
);

// Remember the page, once the character is saved, for the next time it is opened.
// Only a move here counts, not a change to the character: with it open in two tabs, each would answer the other's page.
watch(
    [
        () => current.value?.kind,
        () => current.value?.id,
        () => characterStore.character.id,
        () => characterStore.isListed(characterStore.character.id)
    ],
    ([kind, id, characterId, listed]) => {
        if (kind && id && listed) characterStore.rememberPage(characterId, { kind, id });
    },
    { immediate: true }
);

// Keep the talent pickers in step with the chosen path (core talent given, stale picks dropped).
watchEffect(() => {
    if (world.value) syncTalentPickers(world.value, fields.value, write);
});

/** The name of the path a talent page is shown under: the character's when it names the talent. */
function talentPathName(talentId: string): string {
    if (!world.value) return '';
    return talentPath(world.value, talentId, characterPathId(world.value, fields.value))?.name ?? '';
}
</script>

<style scoped lang="scss">
.create__column {
    max-width: var(--step-width);
}

.create__title {
    color: var(--primary-dark);

    > * {
        color: var(--text);
    }
}

.create__footer {
    background-color: var(--bar-fill);
    border-top: 1px solid var(--bar-edge);
}
</style>
