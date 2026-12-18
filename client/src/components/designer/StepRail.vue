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
        <h3 class="step-rail__heading px-3">{{ t('Designer.Rail.steps') }}</h3>
        <p v-if="!designer.steps.length" class="step-rail__empty px-3">{{ t('Designer.Rail.no-steps') }}</p>
        <ol class="flex flex-col gap-1.5">
            <StepRailItem
                v-for="(step, index) in designer.steps"
                :key="index"
                :label="rawStepLabel(step)"
                :number="index + 1"
                :current="index === designer.stepIndex"
                :first="index === 0"
                :last="index === designer.steps.length - 1"
                @select="designer.selectStep(index)"
                @rename="(label) => designer.renameStep(index, label)"
                @move="(delta) => designer.moveStep(index, delta)"
                @remove="removing = index"
            />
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
import { useDesignerStore } from '@/store/designer-store';
import { rawStepLabel } from '@/utils/designer-draft';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import StepRailItem from './StepRailItem.vue';

// The step rail: World Settings, then the draft's steps (select, rename, reorder, remove), then Add step.
const { t } = useI18n();
const designer = useDesignerStore();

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

    i {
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
