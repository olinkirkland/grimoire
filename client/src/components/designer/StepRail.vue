<template>
    <div class="flex flex-col grow min-h-0" data-steps-panel>
        <div class="grow min-h-0 overflow-y-auto px-3 pb-3">
            <div v-if="!designer.steps.length" class="flex flex-col gap-3 px-3" data-steps-empty>
                <p class="step-rail__empty">{{ t('Designer.Rail.no-steps') }}</p>
                <Button primary full-width data-action="add-first-step" @click="showNew = true">
                    <i class="fas fa-plus-circle"></i>
                    <span>{{ t('Designer.Rail.add') }}</span>
                </Button>
            </div>
            <ol ref="list" class="flex flex-col gap-1.5">
                <template v-for="row in rows" :key="row.key">
                    <StepRailItem
                        v-if="row.kind === 'step'"
                        :label="rawStepLabel(row.step)"
                        :data-rail-step="row.index + 1"
                        :current="designer.view === 'step' && row.index === designer.stepIndex"
                        @select="designer.selectStep(row.index)"
                    />
                    <TalentPageRailItem
                        v-else
                        :name="row.page.name"
                        :core="row.page.core"
                        :current="designer.view === 'talent' && designer.talentIndex === row.page.index"
                        @select="designer.selectTalentPage(row.page.index)"
                    />
                </template>
            </ol>
        </div>
        <div v-if="designer.steps.length" class="step-rail__foot p-3">
            <Button primary full-width data-action="add-step" @click="showNew = true">
                <i class="fas fa-plus-circle"></i>
                <span>{{ t('Designer.Rail.add') }}</span>
            </Button>
        </div>
        <NewItemModal
            :open="showNew"
            :title="t('Designer.New.step-title')"
            :kinds="['path']"
            @close="showNew = false"
            @create="(_kind, name) => onCreate(name)"
        />
    </div>
</template>

<script setup lang="ts">
import Button from '@/components/ui/Button.vue';
import { useDesignerStore } from '@/store/designer-store';
import { pickerStepIndex, talentPages } from '@/utils/catalog-groups';
import { rawStepId, rawStepLabel } from '@/utils/designer-draft';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import NewItemModal from './NewItemModal.vue';
import StepRailItem from './StepRailItem.vue';
import TalentPageRailItem from './TalentPageRailItem.vue';
import { useSortableList } from './use-sortable';

// Steps mode of the left panel: the draft's steps, each dragged to a new place by its ⋮ grip, then Add step
// pinned at the bottom (the panel's call to action; it asks for the new step's name). With no steps, the add button takes the list's place. Talent pages are listed under the first step holding a talent
// picker (where players meet them), or at the top when no step holds one; they follow their talent, so they
// don't drag.
const { t } = useI18n();
const designer = useDesignerStore();

const showNew = ref(false);

function onCreate(name: string) {
    showNew.value = false;
    designer.addStep(name);
}

const pages = computed(() => (designer.draft ? talentPages(designer.draft) : []));
const pickerStep = computed(() => (designer.draft ? pickerStepIndex(designer.draft) : -1));

/**
 * The list's rows in order: each step, then (under the step holding the talent picker) the talent pages. A step is
 * keyed by its id, so a dropped row is moved instead of re-created; a step with no usable id, or one sharing an
 * id, falls back to its place.
 */
type Row =
    | { kind: 'step'; key: string; index: number; step: unknown }
    | { kind: 'talent'; key: string; page: (typeof pages.value)[number] };
const rows = computed((): Row[] => {
    const seen = new Set<string>();
    const pageRows = (): Row[] =>
        pages.value.map((page) => ({ kind: 'talent', key: `talent-${page.index}`, page }) as Row);
    const result: Row[] = pickerStep.value === -1 ? pageRows() : [];
    designer.steps.forEach((step, index) => {
        const id = rawStepId(step);
        const key = id !== null && !seen.has(id) ? `step-${id}` : `step-at-${index}`;
        seen.add(id ?? '');
        result.push({ kind: 'step', key, index, step });
        if (index === pickerStep.value) result.push(...pageRows());
    });
    return result;
});

const list = ref<HTMLElement | null>(null);
useSortableList(list, {
    rowAttribute: 'data-rail-step',
    handle: '[data-drag-handle]',
    onReorder: (from, to) => designer.reorderStep(from, to)
});
</script>

<style scoped lang="scss">
.step-rail__foot {
    border-top: 1px solid var(--surface-border);
}

.step-rail__empty {
    font-size: 1.4rem;
    font-style: italic;
    color: var(--surface-dark);
}
</style>
