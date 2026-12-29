<template>
    <section class="flex flex-col gap-8" data-step-properties>
        <div class="flex items-center justify-between gap-3">
            <h3 class="small-heading">{{ t('Designer.Step.title') }}</h3>
            <Button danger data-action="remove-step" @click="removing = true">
                <i class="fas fa-trash"></i>
                <span>{{ t('Designer.Rail.remove') }}</span>
            </Button>
        </div>
        <form class="flex flex-col gap-8" @submit.prevent>
            <TextInput
                :label="t('Designer.Step.name')"
                name="step-label"
                :value="label"
                @update="rename"
                @blur="settled.done"
            />
        </form>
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
import { useSettledName } from '@/composables/use-settled-name';
import { useDesignerStore } from '@/store/designer-store';
import { rawStepLabel } from '@/utils/designer/designer-draft';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';

// Step Properties in the drawer, for the step on the canvas while no block is selected: its name (written into
// the draft as it is typed; an empty name is not stored; a changed one is made unique on blur) and Remove step, after a confirm. The step's id stays out
// of sight: the designer makes a unique one when it adds a step, and nothing here shows or changes it.
const props = defineProps<{ index: number }>();
const { t } = useI18n();
const designer = useDesignerStore();

const step = computed(() => designer.steps[props.index]);
const label = computed(() => rawStepLabel(step.value));
const removing = ref(false);

const settled = useSettledName(
    () => label.value,
    () => designer.settleStepName(props.index)
);

function rename(value: string | undefined) {
    if (!value?.trim()) return;
    settled.typing();
    designer.renameStep(props.index, value);
}

function confirmRemove() {
    removing.value = false;
    designer.removeStep(props.index);
}
</script>
