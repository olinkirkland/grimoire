<template>
    <nav
        class="step-rail flex flex-col gap-3 p-3 overflow-y-auto"
        :aria-label="t('Designer.Rail.label')"
        data-step-rail
    >
        <Button
            full-width
            :pressed="designer.selection?.kind === 'settings'"
            data-action="world-settings"
            @click="designer.selectSettings()"
        >
            <i class="fas fa-globe"></i>
            <span>{{ t('Designer.Rail.settings') }}</span>
        </Button>
        <Button
            full-width
            :pressed="designer.view === 'catalog'"
            :aria-current="designer.view === 'catalog' ? 'page' : undefined"
            data-action="paths-talents"
            @click="designer.selectCatalog()"
        >
            <TalentIcon core />
            <span>{{ t('Designer.Rail.catalog') }}</span>
        </Button>
        <ol v-if="pickerStep === -1 && pages.length" class="flex flex-col gap-1.5">
            <TalentPageRailItem
                v-for="page in pages"
                :key="page.index"
                :name="page.name"
                :core="page.core"
                :current="designer.view === 'talent' && designer.talentIndex === page.index"
                @select="designer.selectTalentPage(page.index)"
            />
        </ol>
        <h3 class="step-rail__heading px-3">{{ t('Designer.Rail.steps') }}</h3>
        <p v-if="!designer.steps.length" class="step-rail__empty px-3">{{ t('Designer.Rail.no-steps') }}</p>
        <TransitionGroup tag="ol" name="rail" :css="false" move-class="rail-move" class="flex flex-col gap-1.5">
            <template v-for="row in rows" :key="row.key">
                <StepRailItem
                    v-if="row.kind === 'step'"
                    :label="rawStepLabel(row.step)"
                    :data-rail-step="row.index + 1"
                    :current="designer.view === 'step' && row.index === designer.stepIndex"
                    :first="row.index === 0"
                    :last="row.index === designer.steps.length - 1"
                    @select="designer.selectStep(row.index)"
                    @rename="(label) => designer.renameStep(row.index, label)"
                    @move="(delta) => designer.moveStep(row.index, delta)"
                    @remove="removing = row.index"
                />
                <TalentPageRailItem
                    v-else
                    :name="row.page.name"
                    :core="row.page.core"
                    :current="designer.view === 'talent' && designer.talentIndex === row.page.index"
                    @select="designer.selectTalentPage(row.page.index)"
                />
            </template>
        </TransitionGroup>
        <Button full-width data-action="add-step" @click="designer.addStep()">
            <i class="fas fa-plus-circle"></i>
            <span>{{ t('Designer.Rail.add') }}</span>
        </Button>
        <Modal
            :open="removing !== null"
            :title="t('Designer.Rail.remove-title')"
            data-remove-step
            @close="removing = null"
        >
            <p>{{ t('Designer.Rail.remove-body', { step: removingLabel }) }}</p>
            <template #actions>
                <Button data-action="cancel" @click="removing = null">{{ t('Designer.cancel') }}</Button>
                <Button danger data-action="confirm-remove-step" @click="confirmRemove">
                    {{ t('Designer.Rail.remove') }}
                </Button>
            </template>
        </Modal>
    </nav>
</template>

<script setup lang="ts">
import Button from '@/components/ui/Button.vue';
import Modal from '@/components/ui/Modal.vue';
import TalentIcon from '@/components/ui/TalentIcon.vue';
import { useDesignerStore } from '@/store/designer-store';
import { pickerStepIndex, talentPages } from '@/utils/catalog-groups';
import { rawStepId, rawStepLabel } from '@/utils/designer-draft';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import StepRailItem from './StepRailItem.vue';
import TalentPageRailItem from './TalentPageRailItem.vue';

// The step rail: World Settings and Paths & Talents, then the draft's steps (select, rename, reorder, remove), then
// Add step. Talent pages are listed under the first step holding a talent picker (where players meet them), or
// under Paths & Talents when no step holds one.
const { t } = useI18n();
const designer = useDesignerStore();

const pages = computed(() => (designer.draft ? talentPages(designer.draft) : []));
const pickerStep = computed(() => (designer.draft ? pickerStepIndex(designer.draft) : -1));

/**
 * The rail's rows in order: each step, then (under the step holding the talent picker) the talent pages. A step is
 * keyed by its id, so moving it up or down slides the row instead of re-creating it; a step with no usable id, or
 * one sharing an id, falls back to its place.
 */
type Row =
    | { kind: 'step'; key: string; index: number; step: unknown }
    | { kind: 'talent'; key: string; page: (typeof pages.value)[number] };
const rows = computed((): Row[] => {
    const seen = new Set<string>();
    const result: Row[] = [];
    designer.steps.forEach((step, index) => {
        const id = rawStepId(step);
        const key = id !== null && !seen.has(id) ? `step-${id}` : `step-at-${index}`;
        seen.add(id ?? '');
        result.push({ kind: 'step', key, index, step });
        if (index === pickerStep.value) {
            for (const page of pages.value) result.push({ kind: 'talent', key: `talent-${page.index}`, page });
        }
    });
    return result;
});

/** The step waiting for the remove confirmation. */
const removing = ref<number | null>(null);
const removingLabel = computed(() => {
    if (removing.value === null) return '';
    return rawStepLabel(designer.steps[removing.value]) || t('Designer.Rail.untitled');
});

function confirmRemove() {
    if (removing.value !== null) designer.removeStep(removing.value);
    removing.value = null;
}
</script>

<style scoped lang="scss">
.step-rail {
    background-color: var(--background);
    border-right: 1px solid var(--surface-border);
}

// Rows slide past each other when a step moves; no motion for those who ask for none.
.rail-move {
    transition: transform 0.18s ease-in-out;
}

@media (prefers-reduced-motion: reduce) {
    .rail-move {
        transition: none;
    }
}

.step-rail__heading {
    font-size: 1.2rem;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: var(--surface-dark);
}

.step-rail__empty {
    font-size: 1.4rem;
    font-style: italic;
    color: var(--surface-dark);
}
</style>
