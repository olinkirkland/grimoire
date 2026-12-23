<template>
    <template v-if="box">
        <div class="flex items-center justify-between gap-3">
            <h3 class="sheet-properties__title" data-sheet-box-name>{{ boxName(box.entry, t) }}</h3>
            <CloseButton @click="designer.clearSelection()" />
        </div>
        <SheetBoxForm
            :key="`${box.page}-${box.entry.index}`"
            :box="box.entry.raw"
            @update="designer.replaceSheetBox(box.page, box.entry.index, $event)"
        />
        <BlockProblems :issues="box.entry.issues" />
        <SheetBoxActions :page="box.page" :index="box.entry.index" :count="boxCount" />
    </template>
    <template v-else-if="pageShown">
        <h3 class="sheet-properties__title" data-sheet-page-title>
            {{ t('Designer.Sheet.page-properties', { n: designer.pageIndex + 1 }) }}
        </h3>
        <div class="flex flex-col gap-2">
            <span class="sheet-properties__label">{{ t('Designer.Sheet.orientation') }}</span>
            <ButtonBar full-width data-sheet-orientation-bar>
                <Button
                    v-for="option in ORIENTATIONS"
                    :key="option"
                    :pressed="orientation === option"
                    :aria-pressed="orientation === option"
                    :data-orientation="option"
                    @click="designer.setSheetOrientation(designer.pageIndex, option)"
                >
                    <span>{{ t(`Designer.Sheet.${option}`) }}</span>
                </Button>
            </ButtonBar>
        </div>
        <Button danger data-action="remove-page" @click="confirming = true">
            <i class="fas fa-trash-alt"></i>
            <span>{{ t('Designer.Sheet.remove') }}</span>
        </Button>
        <ConfirmModal
            :open="confirming"
            :title="t('Designer.Sheet.remove-title')"
            :message="t('Designer.Sheet.remove-body', { n: designer.pageIndex + 1 })"
            :cancel-label="t('Designer.cancel')"
            :confirm-label="t('Designer.Sheet.remove')"
            cancel-action="cancel-remove-page"
            confirm-action="confirm-remove-page"
            icon="fas fa-trash-alt"
            data-remove-page
            @cancel="confirming = false"
            @confirm="onRemove"
        />
        <template v-if="designer.mode === 'edit'">
            <hr class="sheet-properties__rule" data-drawer-rule />
            <SheetBoxPalette />
        </template>
    </template>
    <p v-else class="sheet-properties__note" data-sheet-no-page>{{ t('Designer.Sheet.no-page-properties') }}</p>
</template>

<script setup lang="ts">
import Button from '@/components/ui/Button.vue';
import ButtonBar from '@/components/ui/ButtonBar.vue';
import ConfirmModal from '@/components/ui/ConfirmModal.vue';
import { useDesignerStore } from '@/store/designer-store';
import { boxName } from '@/utils/sheet-box-name';
import { rawOrientation, rawPageBoxes, rawSheetPages, sheetBoxEntries } from '@/utils/sheet-draft';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import BlockProblems from './BlockProblems.vue';
import CloseButton from './DrawerCloseButton.vue';
import SheetBoxActions from './SheetBoxActions.vue';
import SheetBoxForm from './SheetBoxForm.vue';
import SheetBoxPalette from './SheetBoxPalette.vue';

// The drawer of the Sheet tab: the picked box's name, form, problems and actions, or, with none picked, the page's
// properties: its orientation, the box palette (edit mode) and Remove page (which asks first).
const { t } = useI18n();
const designer = useDesignerStore();

const ORIENTATIONS = ['portrait', 'landscape'] as const;
const confirming = ref(false);

const pageShown = computed(
    () => !!designer.draft && designer.pageIndex >= 0 && designer.pageIndex < rawSheetPages(designer.draft).length
);
const orientation = computed(() =>
    designer.draft ? rawOrientation(rawSheetPages(designer.draft)[designer.pageIndex]) : 'portrait'
);
const boxCount = computed(() => (designer.draft ? rawPageBoxes(designer.draft, designer.pageIndex).length : 0));
const box = computed(() => {
    const selection = designer.selection;
    if (selection?.kind !== 'box' || !designer.draft || selection.page !== designer.pageIndex) return null;
    const entries = sheetBoxEntries(designer.draft, selection.page, designer.loaded?.errors ?? []);
    const entry = entries.find((item) => item.index === selection.box);
    return entry ? { page: selection.page, entry } : null;
});

function onRemove() {
    confirming.value = false;
    designer.removeSheetPage(designer.pageIndex);
}
</script>

<style scoped lang="scss">
.sheet-properties__title,
.sheet-properties__label {
    font-size: 1.2rem;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: var(--surface-dark);
}

.sheet-properties__rule {
    border: 0;
    border-top: 1px solid var(--surface-border);
}

.sheet-properties__note {
    font-size: 1.4rem;
    font-style: italic;
    color: var(--surface-dark);
}
</style>
