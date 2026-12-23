<template>
    <section class="flex flex-col gap-5" data-step-properties>
        <h3 class="step-properties__title">{{ t('Designer.Step.title') }}</h3>
        <form class="flex flex-col gap-5" @submit.prevent>
            <TextInput :label="t('Designer.Step.name')" name="step-label" :value="label" @update="rename" />
        </form>
        <div>
            <Button danger full-width data-action="remove-step" @click="removing = true">
                <i class="fas fa-trash"></i>
                <span>{{ t('Designer.Rail.remove') }}</span>
            </Button>
        </div>
        <ConfirmModal
            :open="removing"
            :title="t('Designer.Rail.remove-title')"
            :message="t('Designer.Rail.remove-body', { step: label || t('Designer.Rail.untitled') })"
            :cancel-label="t('Designer.cancel')"
            :confirm-label="t('Designer.Rail.remove')"
            cancel-action="cancel"
            confirm-action="confirm-remove-step"
            data-remove-step
            @cancel="removing = false"
            @confirm="confirmRemove"
        />
    </section>
</template>

<script setup lang="ts">
import Button from '@/components/ui/Button.vue';
import ConfirmModal from '@/components/ui/ConfirmModal.vue';
import TextInput from '@/components/ui/TextInput.vue';
import { useDesignerStore } from '@/store/designer-store';
import { rawStepLabel } from '@/utils/designer-draft';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';

// Step Properties in the drawer, for the step on the canvas while no block is selected: its name (written into
// the draft as it is typed; an empty name is not stored) and Remove step, after a confirm. The step's id stays out
// of sight: the designer makes a unique one when it adds a step, and nothing here shows or changes it.
const props = defineProps<{ index: number }>();
const { t } = useI18n();
const designer = useDesignerStore();

const step = computed(() => designer.steps[props.index]);
const label = computed(() => rawStepLabel(step.value));
const removing = ref(false);

function rename(value: string | undefined) {
    if (value?.trim()) designer.renameStep(props.index, value);
}

function confirmRemove() {
    removing.value = false;
    designer.removeStep(props.index);
}
</script>

<style scoped lang="scss">
.step-properties__title {
    font-size: 1.2rem;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: var(--surface-dark);
}
</style>
