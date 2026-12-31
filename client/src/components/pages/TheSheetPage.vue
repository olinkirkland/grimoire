<template>
    <main
        class="sheet-page world-page grow overflow-y-auto flex flex-col items-center gap-6 p-6 max-md:p-3 print:p-0!"
        :data-theme="theme"
    >
        <nav class="sheet-page__bar w-full flex flex-wrap items-center gap-3">
            <Button data-action="home" @click="router.push({ name: PageName.HOME })">
                <i class="fas fa-home"></i>
                <span>{{ t('SheetPage.home') }}</span>
            </Button>
            <template v-if="view.status === 'ok'">
                <Button v-if="view.character && !shared && !view.fromSnapshot" data-action="edit" @click="onEdit">
                    <i class="fas fa-pen"></i>
                    <span>{{ t('SheetPage.edit') }}</span>
                </Button>
                <Button
                    v-if="view.character && shared && !view.fromSnapshot"
                    primary
                    data-action="save"
                    @click="onSave"
                >
                    <i class="fas fa-save"></i>
                    <span>{{ t('SheetPage.save') }}</span>
                </Button>
                <div class="ml-auto flex flex-wrap items-center gap-3">
                    <template v-if="view.world.sheet">
                        <div class="sheet-page__paper">
                            <SelectInput
                                name="paper"
                                :label="t('SheetPage.paper')"
                                hide-label
                                :value="paper"
                                :options="paperOptions"
                                @update="onPaper"
                            />
                        </div>
                        <Button primary data-action="print" @click="onPrint">
                            <i class="fas fa-print"></i>
                            <span>{{ t('SheetPage.print') }}</span>
                        </Button>
                    </template>
                    <template v-if="view.character">
                        <Button data-action="export" @click="onExport">
                            <i class="fas fa-download"></i>
                            <span>{{ t('SheetPage.export') }}</span>
                        </Button>
                        <Button data-action="share" @click="onShare">
                            <i class="fas fa-link"></i>
                            <span>{{ t('SheetPage.share') }}</span>
                        </Button>
                    </template>
                </div>
            </template>
        </nav>

        <div v-if="message" class="sheet-page__notice w-full flex flex-col gap-2">
            <Notice :message="message" :dismiss-label="t('Notice.dismiss')" @dismiss="dismiss" />
            <input
                v-if="fallbackLink"
                class="sheet-page__link w-full px-2"
                readonly
                :value="fallbackLink"
                v-bind="NO_AUTOFILL"
            />
        </div>

        <p v-if="view.status === 'loading'" class="muted">{{ t('SheetPage.loading') }}</p>
        <div v-else-if="view.status !== 'ok'" class="flex flex-col items-center gap-3 py-12" data-missing>
            <p>{{ t(view.status === 'error' ? view.message : 'SheetPage.not-found') }}</p>
            <router-link :to="{ name: PageName.HOME }" class="sheet-page__back">{{
                t('SheetPage.back-home')
            }}</router-link>
        </div>
        <template v-else>
            <p v-if="shared" class="sheet-page__shared muted">
                {{ view.fromSnapshot ? t('SheetPage.other-world', { world: view.world.name }) : t('SheetPage.shared') }}
            </p>
            <CharacterSheet
                v-if="view.world.sheet"
                :world="view.world"
                :fields="view.character?.fields"
                :paper="paper"
            />
            <section v-else class="w-full flex flex-col items-center gap-3 py-12" data-no-sheet>
                <h1>{{ characterName || (view.character ? t('HomeDeck.unnamed') : view.world.name) }}</h1>
                <p class="muted">
                    {{ t(view.fromSnapshot ? 'SheetPage.sheet-needs-system' : 'SheetPage.no-sheet') }}
                </p>
            </section>
        </template>
    </main>
</template>

<script setup lang="ts">
import CharacterSheet from '@/components/sheet/CharacterSheet.vue';
import Button from '@/components/ui/Button.vue';
import Notice from '@/components/ui/Notice.vue';
import SelectInput, { type SelectOption } from '@/components/ui/SelectInput.vue';
import { usePrintPages } from '@/composables/use-print-pages';
import { useOpenCharacter } from '@/controllers/open-character';
import { PageName } from '@/router/page-name';
import type { Character, World } from '@/schema';
import { useCharacterStore } from '@/store/character-store';
import { useWorldStore } from '@/store/world-store';
import { exportFileName, readCharacter, withSnapshot } from '@/utils/character/character-io';
import { SUMMARY_BINDS } from '@/utils/character/character-summary';
import { resolveTheme } from '@/utils/ui/theme';
import { copyText, downloadJson } from '@/utils/storage/file-util';
import { NO_AUTOFILL } from '@/utils/ui/no-autofill';
import { DEFAULT_PAPER, PAPER_IDS, type PaperId } from '@/utils/sheet/sheet-paper';
import { decodeSharePayload, encodeSharePayload, shareUrl } from '@/utils/character/share-link';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';

type View =
    | { status: 'loading' | 'missing' }
    | { status: 'error'; message: string }
    | { status: 'ok'; character: Character | null; world: World; fromSnapshot: boolean };

/**
 * One character's page: a saved one by id, or a shared one decoded from the link's hash.
 * Shows the printed sheet of the character's system, filled in; only a preview, nothing on it can be edited. A shared
 * character carries no copy of the sheet, so it needs its system in the library. Without a character (a system's
 * blank sheet, by its id) it shows the empty sheet. Either can be printed, on the chosen paper.
 */
const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const characterStore = useCharacterStore();
const worldStore = useWorldStore();

const shared = computed(() => route.name === PageName.SHARED_SHEET);
const sharedView = ref<View>({ status: 'loading' });
const message = ref<string | null>(null);
const fallbackLink = ref<string | null>(null);

const view = computed((): View => {
    if (route.name === PageName.BLANK_SHEET) {
        const world = worldStore.worldById(String(route.params.worldId));
        return world ? { status: 'ok', character: null, world, fromSnapshot: false } : { status: 'missing' };
    }
    if (shared.value) return sharedView.value;
    const character = characterStore.characters.find((entry) => entry.id === route.params.characterId);
    if (!character) return { status: 'missing' };
    // Read with its own world; a character whose world left the library is read with the copy it carries.
    const world = characterStore.worldOf(character);
    if (!world) return { status: 'error', message: 'CharacterIO.no-world' };
    return { status: 'ok', character, world, fromSnapshot: !worldStore.has(character.worldId) };
});

watch(
    () => (shared.value ? route.hash : null),
    async (hash) => {
        if (hash === null) return;
        sharedView.value = { status: 'loading' };
        const decoded = await decodeSharePayload(hash.replace(/^#/, ''));
        const read = decoded.ok ? readCharacter(decoded.value, worldStore.worldById) : null;
        sharedView.value = read?.ok
            ? { status: 'ok', character: read.character, world: read.world, fromSnapshot: read.fromSnapshot }
            : { status: 'error', message: read ? `CharacterIO.${read.error}` : 'CharacterIO.bad-link' };
    },
    { immediate: true }
);

// The sheet shows its character's world's theme; Grimwild Light until there is one.
const theme = computed(() => resolveTheme(view.value.status === 'ok' ? view.value.world.theme : undefined));

const characterName = computed(() => {
    const value = view.value;
    const name = value.status === 'ok' && value.character ? value.character.fields[SUMMARY_BINDS.name] : undefined;
    return typeof name === 'string' ? name.trim() : '';
});

function dismiss() {
    message.value = null;
    fallbackLink.value = null;
}

function current() {
    const value = view.value;
    if (value.status !== 'ok' || !value.character) return null;
    // A snapshot world can't rebuild a snapshot of the full world, so that copy is passed on as it came.
    return value.fromSnapshot ? value.character : withSnapshot(value.character, value.world);
}

const opener = useOpenCharacter();

function onEdit() {
    const value = view.value;
    if (value.status === 'ok' && value.character) opener.open(value.character.id);
}

function onSave() {
    const character = current();
    if (!character) return;
    const id = characterStore.add(character);
    void router.push({ name: PageName.SHEET, params: { characterId: id } });
}

function onExport() {
    const character = current();
    if (character) downloadJson(exportFileName(character.fields[SUMMARY_BINDS.name]), character);
}

// The paper to print on, for the preview and the print alike.
const paper = ref<PaperId>(DEFAULT_PAPER);
const paperOptions = computed((): SelectOption[] =>
    PAPER_IDS.map((id) => ({ value: id, label: t(`SheetPage.paper-${id}`) }))
);
usePrintPages();

function onPaper(value: string | undefined) {
    const id = PAPER_IDS.find((entry) => entry === value);
    if (id) paper.value = id;
}

function onPrint() {
    window.print();
}

async function onShare() {
    const character = current();
    if (!character) return;
    const link = shareUrl(window.location.origin, router.options.history.base, await encodeSharePayload(character));
    const copied = await copyText(link);
    message.value = copied ? t('SheetPage.copied', { length: link.length }) : t('SheetPage.copy-failed');
    fallbackLink.value = copied ? null : link;
}
</script>

<style lang="scss">
// On paper only the sheet's pages: no app chrome, and nothing that scrolls or has a fixed height, which would clip
// the print to one page.
@media print {
    html,
    body {
        height: auto !important;
        overflow: visible !important;
        background: #ffffff !important;
    }

    body > :not(#app) {
        display: none !important;
    }

    .app-layout:has(.sheet-page) {
        display: block !important;
        height: auto !important;
        min-height: 0 !important;
        overflow: visible !important;

        > :not(.sheet-page) {
            display: none !important;
        }
    }

    .sheet-page {
        display: block !important;
        height: auto !important;
        overflow: visible !important;
        background: #ffffff !important;
    }

    .sheet-page > :not([data-sheet]):not(:has([data-sheet])) {
        display: none !important;
    }
}
</style>

<style scoped lang="scss">
// Pages shrink to the width there is; without a fixed gutter, a scrollbar coming and going would resize them forever.
.sheet-page {
    scrollbar-gutter: stable;
}

.sheet-page__bar,
.sheet-page__notice {
    max-width: 11in;
}

// Wide enough for its option list; lifted as far as a button's face is, so the two line up.
.sheet-page__paper {
    position: relative;
    top: var(--button-lift);
    width: 16rem;
}

.sheet-page__back {
    color: var(--primary-dark);
}

.sheet-page__link {
    height: var(--control-height);
    border: 1px solid var(--surface-border);
    border-radius: 5px;
    font-family: monospace;
}
</style>
