<template>
    <div class="flex flex-col grow min-h-0" data-sheet-panel>
        <div class="grow min-h-0 overflow-y-auto px-3 pb-3">
            <div v-if="!pages.length" class="flex flex-col gap-3 px-3" data-sheet-empty>
                <p class="sheet-panel__note">{{ t('Designer.Sheet.empty') }}</p>
                <Button primary full-width data-action="add-first-page" @click="designer.addSheetPage()">
                    <i class="fas fa-plus-circle"></i>
                    <span>{{ t('Designer.Sheet.add') }}</span>
                </Button>
            </div>
            <ol ref="list" class="flex flex-col gap-1.5">
                <RailListItem
                    v-for="(page, index) in pages"
                    :key="index"
                    :label="t('Designer.Sheet.page', { n: index + 1 })"
                    :current="index === designer.pageIndex"
                    :data-sheet-page-row="index + 1"
                    aria-current="page"
                    handle
                    select-action="select-page"
                    @select="designer.selectSheetPage(index)"
                >
                    <template #end>
                        <span class="sheet-panel__orientation" data-page-orientation>{{
                            t(`Designer.Sheet.${rawOrientation(page)}`)
                        }}</span>
                    </template>
                </RailListItem>
            </ol>
            <template v-if="shown && designer.mode === 'edit'">
                <h3 class="sheet-panel__heading px-3 pt-5 pb-2">{{ t('Designer.Sheet.boxes') }}</h3>
                <p v-if="!boxes.length" class="sheet-panel__note px-3" data-no-boxes>
                    {{ t('Designer.Sheet.no-boxes') }}
                </p>
                <ol class="flex flex-col gap-1.5" data-sheet-box-list>
                    <RailListItem
                        v-for="entry in boxes"
                        :key="entry.index"
                        :label="boxName(entry, t)"
                        :current="selectedBox === entry.index"
                        :data-sheet-box-row="entry.index + 1"
                        aria-current="true"
                        select-action="select-box"
                        @select="designer.selectShownBox(entry.index)"
                    >
                        <template v-if="entry.issues.length" #end>
                            <i
                                class="fas fa-exclamation-triangle sheet-panel__warn"
                                v-tooltip="t('Designer.Sheet.has-problem')"
                                :aria-label="t('Designer.Sheet.has-problem')"
                                role="img"
                                data-box-problem
                            ></i>
                        </template>
                    </RailListItem>
                </ol>
            </template>
        </div>
        <div v-if="pages.length" class="sheet-panel__foot p-3">
            <Button primary full-width data-action="add-page" @click="designer.addSheetPage()">
                <i class="fas fa-plus-circle"></i>
                <span>{{ t('Designer.Sheet.add') }}</span>
            </Button>
        </div>
    </div>
</template>

<script setup lang="ts">
import Button from '@/components/ui/Button.vue';
import { useSortableList } from '@/composables/use-sortable';
import { vTooltip } from '@/directives/tooltip';
import { useDesignerStore } from '@/store/designer-store';
import { boxName } from '@/utils/sheet-box-name';
import { rawOrientation, rawSheetPages, sheetBoxEntries } from '@/utils/sheet-draft';
import { computed, nextTick, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import RailListItem from './RailListItem.vue';

// Sheet mode of the left panel: the sheet's pages (each with its orientation, dragged to a new place by its grip),
// then the boxes of the page shown in drawing order, so one hidden under another can still be picked, then Add page
// pinned at the bottom. With no pages, the add button takes the list's place.
const { t } = useI18n();
const designer = useDesignerStore();

const pages = computed(() => (designer.draft ? rawSheetPages(designer.draft) : []));
const shown = computed(() => designer.pageIndex >= 0 && designer.pageIndex < pages.value.length);
const boxes = computed(() =>
    designer.draft && shown.value
        ? sheetBoxEntries(designer.draft, designer.pageIndex, designer.loaded?.errors ?? [])
        : []
);
const selectedBox = computed(() =>
    designer.selection?.kind === 'box' && designer.selection.page === designer.pageIndex ? designer.selection.box : -1
);

// A box picked on the canvas may be a row below the visible part of the list: bring it into view.
watch(selectedBox, async (box) => {
    if (box === -1) return;
    await nextTick();
    const row = document.querySelector<HTMLElement>(`[data-sheet-box-row="${box + 1}"]`);
    // jsdom has no scrolling.
    if (typeof row?.scrollIntoView === 'function') row.scrollIntoView({ block: 'nearest' });
});

const list = ref<HTMLElement | null>(null);
useSortableList(list, {
    rowAttribute: 'data-sheet-page-row',
    handle: '[data-drag-handle]',
    onReorder: (from, to) => designer.reorderSheetPage(from, to)
});
</script>

<style scoped lang="scss">
.sheet-panel__foot {
    border-top: 1px solid var(--surface-border);
}

.sheet-panel__note {
    font-size: 1.4rem;
    font-style: italic;
    color: var(--surface-dark);
}

.sheet-panel__heading {
    font-size: 1.2rem;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: var(--surface-dark);
}

.sheet-panel__orientation {
    font-size: 1.2rem;
    opacity: 75%;
}

.sheet-panel__warn {
    color: var(--color-gold);
}
</style>
