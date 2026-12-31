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
                    @save="dialogs?.save()"
                    @exit="onExit"
                    @problems="dialogs?.showProblems()"
                    @settings="dialogs?.showSettings()"
                />
                <div
                    class="designer__panes grow overflow-hidden"
                    :class="{ 'designer__panes--bare': dataMode && !hasDataItems }"
                >
                    <DesignerLeftPanel />
                    <SheetCanvas v-if="designer.panel === 'sheet'" />
                    <DataCanvas v-else-if="dataMode && hasDataItems" />
                    <DesignerCanvas v-else-if="!dataMode" />
                    <TestInspector v-if="designer.mode === 'test'" />
                    <PropertiesDrawer v-else-if="!dataMode || hasDataItems" />
                </div>
            </div>
        </template>
        <DesignerDialogs ref="dialogs" />
    </main>
</template>

<script setup lang="ts">
import DataCanvas from '@/components/designer/DataCanvas.vue';
import DesignerCanvas from '@/components/designer/DesignerCanvas.vue';
import DesignerDialogs from '@/components/designer/DesignerDialogs.vue';
import DesignerLeftPanel from '@/components/designer/DesignerLeftPanel.vue';
import DesignerTopBar from '@/components/designer/DesignerTopBar.vue';
import PropertiesDrawer from '@/components/designer/PropertiesDrawer.vue';
import SheetCanvas from '@/components/designer/SheetCanvas.vue';
import TestInspector from '@/components/designer/TestInspector.vue';
import { useDesignerUndo } from '@/composables/use-designer-undo';
import { useEventListener } from '@/composables/use-event-listener';
import { PageName } from '@/router/page-name';
import { useDesignerStore } from '@/store/designer-store';
import type { DesignerOpenResult } from '@/store/designer-types';
import { dataItems, sortedDataItems } from '@/utils/designer/designer-data';
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';

// The World Designer for one library world (opened from Manage worlds). It edits a draft; nothing is stored
// until Save. Its dialogs (properties, problems, leaving, deleting) are in `DesignerDialogs`.
const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const designer = useDesignerStore();

const status = ref<DesignerOpenResult>('missing');
// Data mode: the list, the selected item's form on the canvas and its name and id in the drawer. With nothing in the
// listed category only the list shows.
const dataMode = computed(() => designer.panel === 'data');
const hasDataItems = computed(
    () => !!designer.draft && sortedDataItems(dataItems(designer.draft), designer.dataFilter).length > 0
);
const dialogs = ref<InstanceType<typeof DesignerDialogs> | null>(null);

watch(
    () => route.params.worldId,
    (id) => {
        status.value = typeof id === 'string' ? designer.open(id) : 'missing';
    },
    { immediate: true }
);

function onExit() {
    void router.push({ name: PageName.HOME });
}

// A selected block or sheet box stays selected until something else is, its drawer's X is pressed or Escape is; a
// press outside it does nothing, and neither does Escape in Test mode, where the drawer is locked. While a dialog is
// open, Escape closes the dialog instead.

/** Whether a block or a sheet box is selected. */
const holdsBox = () => designer.selection?.kind === 'block' || designer.selection?.kind === 'box';

function onKeydown(event: KeyboardEvent) {
    if (event.key !== 'Escape' || event.defaultPrevented || designer.mode === 'test' || !holdsBox()) return;
    if (document.querySelector('[data-modal-backdrop]')) return;
    designer.clearSelection();
}

useDesignerUndo();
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
