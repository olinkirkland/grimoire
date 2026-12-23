<template>
    <main class="designer grow flex flex-col overflow-hidden" data-designer>
        <div
            v-if="status !== 'ok'"
            class="grow flex flex-col items-center justify-center gap-4 p-6"
            :data-designer-blocked="status"
        >
            <h2>{{ t(`Designer.Blocked.${status}`) }}</h2>
            <router-link :to="{ name: PageName.HOME }" class="designer__home">{{
                t('Designer.back-home')
            }}</router-link>
        </div>
        <template v-else>
            <!-- The designer needs room for three panes; narrower windows get a message instead. -->
            <div class="designer__narrow grow flex-col items-center justify-center gap-4 p-6" data-designer-narrow>
                <h2>{{ t('Designer.narrow') }}</h2>
                <router-link :to="{ name: PageName.HOME }" class="designer__home">{{
                    t('Designer.back-home')
                }}</router-link>
            </div>
            <div class="designer__workspace grow flex-col overflow-hidden" data-designer-workspace>
                <DesignerTopBar
                    @save="onSave"
                    @exit="onExit"
                    @problems="showProblems = true"
                    @settings="showSettings = true"
                />
                <div
                    class="designer__panes grow overflow-hidden"
                    :class="{ 'designer__panes--bare': dataMode && !hasDataItems }"
                >
                    <DesignerLeftPanel />
                    <SheetCanvas v-if="designer.panel === 'sheet'" />
                    <DataCanvas v-else-if="dataMode && hasDataItems" />
                    <DesignerCanvas v-else-if="!dataMode" />
                    <PropertiesDrawer v-if="!dataMode || hasDataItems" />
                </div>
            </div>
        </template>
        <Modal
            :open="showSettings"
            :title="t('Designer.Settings.title')"
            data-settings-modal
            @close="showSettings = false"
        >
            <WorldSettingsForm @export="onExport" />
            <Button danger data-action="delete-world" @click="askDelete">
                <i class="fas fa-trash-alt"></i>
                <span>{{ t('Designer.Settings.delete') }}</span>
            </Button>
        </Modal>
        <ConfirmModal
            :open="confirmDelete"
            :title="t('Worlds.Delete.title')"
            :message="t('Worlds.Delete.body', { world: designer.loaded?.world.name ?? '' })"
            :cancel-label="t('Worlds.Delete.cancel')"
            :confirm-label="t('Worlds.Delete.confirm')"
            cancel-action="cancel-delete-world"
            confirm-action="confirm-delete-world"
            data-delete-world
            @cancel="confirmDelete = false"
            @confirm="onDeleteWorld"
        >
            <p v-if="characterCount">{{ t('Worlds.Delete.characters', { count: characterCount }, characterCount) }}</p>
        </ConfirmModal>
        <ProblemsModal :open="showProblems" :problems="designer.loaded?.errors ?? []" @close="showProblems = false" />
        <Modal :open="pendingLeave !== null" :title="t('Designer.Leave.title')" data-leave @close="cancelLeave">
            <p>{{ t('Designer.Leave.body') }}</p>
            <template #actions>
                <Button data-action="cancel-leave" @click="cancelLeave">{{ t('Designer.cancel') }}</Button>
                <Button danger data-action="discard-leave" @click="leave">{{ t('Designer.Leave.discard') }}</Button>
                <Button primary data-action="save-leave" @click="saveAndLeave">{{ t('Designer.save') }}</Button>
            </template>
        </Modal>
        <Modal :open="saveFailed" :title="t('Designer.SaveFailed.title')" data-save-failed @close="saveFailed = false">
            <p>{{ t('Designer.SaveFailed.body') }}</p>
        </Modal>
        <Modal
            :open="deletedElsewhere"
            :title="t('Designer.DeletedElsewhere.title')"
            data-deleted-elsewhere
            @close="deletedElsewhere = false"
        >
            <p>{{ t('Designer.DeletedElsewhere.body') }}</p>
            <template #actions>
                <Button primary data-action="export-deleted" @click="onExport">{{
                    t('Designer.DeletedElsewhere.export')
                }}</Button>
            </template>
        </Modal>
    </main>
</template>

<script setup lang="ts">
import DataCanvas from '@/components/designer/DataCanvas.vue';
import DesignerCanvas from '@/components/designer/DesignerCanvas.vue';
import DesignerLeftPanel from '@/components/designer/DesignerLeftPanel.vue';
import DesignerTopBar from '@/components/designer/DesignerTopBar.vue';
import ProblemsModal from '@/components/designer/ProblemsModal.vue';
import PropertiesDrawer from '@/components/designer/PropertiesDrawer.vue';
import SheetCanvas from '@/components/designer/SheetCanvas.vue';
import WorldSettingsForm from '@/components/designer/WorldSettingsForm.vue';
import Button from '@/components/ui/Button.vue';
import ConfirmModal from '@/components/ui/ConfirmModal.vue';
import Modal from '@/components/ui/Modal.vue';
import { useDesignerUndo } from '@/composables/use-designer-undo';
import { useEventListener } from '@/composables/use-event-listener';
import { PageName } from '@/router/page-name';
import { useDesignerStore } from '@/store/designer-store';
import type { DesignerOpenResult } from '@/store/designer-types';
import { useCharacterStore } from '@/store/character-store';
import { useWorldStore } from '@/store/world-store';
import { dataItems, sortedDataItems } from '@/utils/designer-data';
import { downloadJson } from '@/utils/file-util';
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import {
    onBeforeRouteLeave,
    onBeforeRouteUpdate,
    useRoute,
    useRouter,
    type RouteLocationNormalized,
    type RouteLocationRaw
} from 'vue-router';

// The World Designer for one library world (opened from Manage worlds). It edits a draft; nothing is stored
// until Save. Properties open in a dialog from the top bar and write into the draft as they are typed. Leaving with unsaved changes asks first (Save / Exit without saving / Cancel), and so does closing the tab.
const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const designer = useDesignerStore();

const characterStore = useCharacterStore();
const worldStore = useWorldStore();

const status = ref<DesignerOpenResult>('missing');
// Data mode: the list, the selected item's form on the canvas and its name and id in the drawer. With nothing in the
// listed category only the list shows.
const dataMode = computed(() => designer.panel === 'data');
const hasDataItems = computed(
    () => !!designer.draft && sortedDataItems(dataItems(designer.draft), designer.dataFilter).length > 0
);
const showProblems = ref(false);
const showSettings = ref(false);
const saveFailed = ref(false);
const confirmDelete = ref(false);
const characterCount = computed(
    () => characterStore.characters.filter((character) => character.worldId === designer.worldId).length
);
/** Where the player wanted to go when unsaved changes stopped them. */
const pendingLeave = ref<RouteLocationRaw | null>(null);
/** Set once the player chose to leave, so the guard lets the navigation through. */
let leaving = false;

watch(
    () => route.params.worldId,
    (id) => {
        status.value = typeof id === 'string' ? designer.open(id) : 'missing';
        showProblems.value = false;
        showSettings.value = false;
        confirmDelete.value = false;
    },
    { immediate: true }
);

// The world was deleted in another tab. The draft stays open, so it can still be exported.
const deletedElsewhere = ref(false);
const isGone = () => designer.worldId !== null && !worldStore.has(designer.worldId);
watch(
    isGone,
    (gone) => {
        deletedElsewhere.value = gone && !leaving;
    },
    // At once, while `leaving` still tells a world deleted here (`onDeleteWorld`) apart.
    { flush: 'sync' }
);

async function onSave() {
    if (!(await designer.save())) showSaveFailed();
}

function showSaveFailed() {
    if (isGone()) deletedElsewhere.value = true;
    else saveFailed.value = true;
}

function onExport() {
    if (!designer.draft) return;
    downloadJson(`${designer.worldId ?? 'world'}.json`, designer.draft);
}

/** Properties hand over to the confirmation, so Cancel doesn't land back on the form. */
function askDelete() {
    showSettings.value = false;
    confirmDelete.value = true;
}

/** Deletes the world being edited (unsaved changes go with it) and goes Home. */
function onDeleteWorld() {
    const id = designer.worldId;
    confirmDelete.value = false;
    if (!id) return;
    leaving = true;
    // Its characters stay, read from the copy of the world they carry.
    characterStore.deleteWorld(id);
    void router.push({ name: PageName.HOME }).finally(() => {
        leaving = false;
    });
}

function onExit() {
    void router.push({ name: PageName.HOME });
}

function guard(to: RouteLocationNormalized): boolean {
    if (leaving || !designer.dirty) return true;
    pendingLeave.value = to.fullPath;
    return false;
}

onBeforeRouteLeave(guard);
onBeforeRouteUpdate(guard);

function cancelLeave() {
    pendingLeave.value = null;
}

function leave() {
    const target = pendingLeave.value;
    pendingLeave.value = null;
    if (target === null) return;
    leaving = true;
    void router.push(target).finally(() => {
        leaving = false;
    });
}

/** Set while Save in the leave prompt is writing, so a second click doesn't start another save and leave. */
let savingToLeave = false;

/** Leaves only once the save succeeded; on failure it stays, with the draft unsaved, and says so. */
async function saveAndLeave() {
    if (savingToLeave) return;
    savingToLeave = true;
    try {
        if (await designer.save()) leave();
        else {
            pendingLeave.value = null;
            showSaveFailed();
        }
    } finally {
        savingToLeave = false;
    }
}

function onBeforeUnload(event: BeforeUnloadEvent) {
    if (!designer.dirty) return;
    event.preventDefault();
    // Older browsers show the prompt only when returnValue is set.
    event.returnValue = '';
}

// A selected block or sheet box is let go by a press anywhere outside it (the canvas, the rail, the top bar) or by
// Escape. Presses in the properties drawer (which edits it), in dialogs, on Undo and Redo and on the sheet's Fit /
// 100% toggle keep it; while a dialog is open, Escape closes the dialog instead.
const KEEPS_SELECTION =
    '[data-canvas-block], [data-sheet-box], [data-sheet-handle], [data-sheet-toolbar], [data-properties-drawer], [data-modal-backdrop], [data-floating-panel], [data-history-controls]';

/** Whether a block or a sheet box is selected. */
const holdsBox = () => designer.selection?.kind === 'block' || designer.selection?.kind === 'box';

function onPointerDown(event: Event) {
    if (!holdsBox()) return;
    const target = event.target;
    if (target instanceof Element && target.closest(KEEPS_SELECTION)) return;
    designer.clearSelection();
}

function onKeydown(event: KeyboardEvent) {
    if (event.key !== 'Escape' || event.defaultPrevented || !holdsBox()) return;
    if (document.querySelector('[data-modal-backdrop]')) return;
    designer.clearSelection();
}

useDesignerUndo();
useEventListener(window, 'beforeunload', onBeforeUnload);
useEventListener(document, 'pointerdown', onPointerDown);
useEventListener(document, 'keydown', onKeydown);
onBeforeUnmount(() => designer.close());
</script>

<style scoped lang="scss">
.designer__home {
    color: var(--primary-dark);
}

// Exactly one of these shows: the message below 1024px, the designer from 1024px. Their `display` lives here,
// not in utilities, because an unlayered `flex` utility would beat a `lg:hidden` one.
.designer__narrow {
    display: flex;

    @media (min-width: 1024px) {
        display: none;
    }
}

.designer__workspace {
    display: none;

    @media (min-width: 1024px) {
        display: flex;
    }
}

.designer__panes {
    // The rail and the drawer share one width: 36rem (360px) on wide screens, 28vw below 1286px, so the canvas
    // keeps about 560px at 1280px and about 450px at the 1024px minimum.
    --designer-side: min(36rem, 28vw);

    display: grid;
    grid-template-columns: var(--designer-side) minmax(0, 1fr) var(--designer-side);

    // Data mode with nothing in the listed category: the list alone.
    &--bare {
        grid-template-columns: var(--designer-side);
    }
}
</style>
