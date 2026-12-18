<template>
    <nav
        class="step-rail flex flex-col gap-3 p-3 overflow-y-auto"
        :aria-label="t('Designer.Rail.label')"
        data-step-rail
    >
        <button
            class="step-rail__settings flex items-center gap-2.5 px-3 py-2.5"
            :class="{ 'step-rail__settings--current': designer.selection?.kind === 'settings' }"
            data-action="world-settings"
            @click="designer.selectSettings()"
        >
            <i class="fas fa-globe"></i>
            <span>{{ t('Designer.Rail.settings') }}</span>
        </button>
        <button
            class="step-rail__settings flex items-center gap-2.5 px-3 py-2.5"
            :class="{ 'step-rail__settings--current': designer.view === 'catalog' }"
            :aria-current="designer.view === 'catalog' ? 'page' : undefined"
            data-action="paths-talents"
            @click="designer.selectCatalog()"
        >
            <TalentIcon core />
            <span>{{ t('Designer.Rail.catalog') }}</span>
        </button>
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
        <ol class="flex flex-col gap-1.5">
            <template v-for="(step, index) in designer.steps" :key="index">
                <StepRailItem
                    :label="rawStepLabel(step)"
                    :number="index + 1"
                    :current="designer.view === 'step' && index === designer.stepIndex"
                    :first="index === 0"
                    :last="index === designer.steps.length - 1"
                    @select="designer.selectStep(index)"
                    @rename="(label) => designer.renameStep(index, label)"
                    @move="(delta) => designer.moveStep(index, delta)"
                    @remove="removing = index"
                />
                <template v-if="index === pickerStep">
                    <TalentPageRailItem
                        v-for="page in pages"
                        :key="`talent-${page.index}`"
                        :name="page.name"
                        :core="page.core"
                        :current="designer.view === 'talent' && designer.talentIndex === page.index"
                        @select="designer.selectTalentPage(page.index)"
                    />
                </template>
            </template>
        </ol>
        <Button mini full-width data-action="add-step" @click="designer.addStep()">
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
                <Button mini data-action="cancel" @click="removing = null">{{ t('Designer.cancel') }}</Button>
                <Button mini danger data-action="confirm-remove-step" @click="confirmRemove">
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
import { rawStepLabel } from '@/utils/designer-draft';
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

.step-rail__settings {
    border-radius: var(--radius);
    color: var(--primary-dark);

    i,
    svg {
        color: inherit;
    }

    &:hover,
    &:focus-visible {
        background-color: var(--overlay);
    }
}

.step-rail__settings--current {
    background-color: var(--primary-light);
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
