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
                <DesignerTopBar @save="onSave" @export="onExport" @exit="onExit" @problems="showProblems = true" />
                <div class="designer__panes grow overflow-hidden">
                    <StepRail />
                    <DesignerCanvas />
                    <PropertiesDrawer />
                </div>
            </div>
        </template>
        <ProblemsModal :open="showProblems" :problems="designer.loaded?.errors ?? []" @close="showProblems = false" />
        <Modal :open="pendingLeave !== null" :title="t('Designer.Leave.title')" data-leave @close="cancelLeave">
            <p>{{ t('Designer.Leave.body') }}</p>
            <template #actions>
                <Button mini data-action="cancel-leave" @click="cancelLeave">{{ t('Designer.cancel') }}</Button>
                <Button mini danger data-action="discard-leave" @click="leave">{{
                    t('Designer.Leave.discard')
                }}</Button>
                <Button mini primary data-action="save-leave" @click="saveAndLeave">{{ t('Designer.save') }}</Button>
            </template>
        </Modal>
        <Modal :open="saveFailed" :title="t('Designer.SaveFailed.title')" data-save-failed @close="saveFailed = false">
            <p>{{ t('Designer.SaveFailed.body') }}</p>
            <template #actions>
                <Button mini data-action="close-save-failed" @click="saveFailed = false">{{
                    t('Designer.close')
                }}</Button>
            </template>
        </Modal>
    </main>
</template>

<script setup lang="ts">
import DesignerCanvas from '@/components/designer/DesignerCanvas.vue';
import DesignerTopBar from '@/components/designer/DesignerTopBar.vue';
import ProblemsModal from '@/components/designer/ProblemsModal.vue';
import PropertiesDrawer from '@/components/designer/PropertiesDrawer.vue';
import StepRail from '@/components/designer/StepRail.vue';
import Button from '@/components/ui/Button.vue';
import Modal from '@/components/ui/Modal.vue';
import { PageName } from '@/router';
import { useDesignerStore, type DesignerOpenResult } from '@/store/designer-store';
import { downloadJson } from '@/utils/file-util';
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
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
// until Save. Leaving with unsaved changes asks first (Save / Discard / Cancel), and so does closing the tab.
const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const designer = useDesignerStore();

const status = ref<DesignerOpenResult>('missing');
const showProblems = ref(false);
const saveFailed = ref(false);
/** Where the player wanted to go when unsaved changes stopped them. */
const pendingLeave = ref<RouteLocationRaw | null>(null);
/** Set once the player chose to leave, so the guard lets the navigation through. */
let leaving = false;

watch(
    () => route.params.worldId,
    (id) => {
        status.value = typeof id === 'string' ? designer.open(id) : 'missing';
        showProblems.value = false;
    },
    { immediate: true }
);

function onSave() {
    if (!designer.save()) saveFailed.value = true;
}

function onExport() {
    if (!designer.draft) return;
    downloadJson(`${designer.worldId ?? 'world'}.json`, designer.draft);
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

function saveAndLeave() {
    if (designer.save()) leave();
    else {
        pendingLeave.value = null;
        saveFailed.value = true;
    }
}

function onBeforeUnload(event: BeforeUnloadEvent) {
    if (!designer.dirty) return;
    event.preventDefault();
    // Older browsers show the prompt only when returnValue is set.
    event.returnValue = '';
}

onMounted(() => window.addEventListener('beforeunload', onBeforeUnload));
onBeforeUnmount(() => {
    window.removeEventListener('beforeunload', onBeforeUnload);
    designer.close();
});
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
    display: grid;
    grid-template-columns: 26rem minmax(0, 1fr) 34rem;
}
</style>
