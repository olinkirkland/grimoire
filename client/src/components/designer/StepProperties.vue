<template>
    <section class="flex flex-col gap-5" data-step-properties>
        <h3 class="step-properties__title">{{ t('Designer.Step.title') }}</h3>
        <form class="flex flex-col gap-5" @submit.prevent>
            <TextInput
                :label="t('Designer.Step.name')"
                name="step-label"
                :value="label"
                :hint="t('Designer.Step.id', { id: stepId })"
                @update="rename"
            />
        </form>
        <div>
            <Button danger data-action="remove-step" @click="removing = true">
                <i class="fas fa-trash"></i>
                <span>{{ t('Designer.Rail.remove') }}</span>
            </Button>
        </div>
        <Modal :open="removing" :title="t('Designer.Rail.remove-title')" data-remove-step @close="removing = false">
            <p>{{ t('Designer.Rail.remove-body', { step: label || t('Designer.Rail.untitled') }) }}</p>
            <template #actions>
                <Button data-action="cancel" @click="removing = false">{{ t('Designer.cancel') }}</Button>
                <Button danger data-action="confirm-remove-step" @click="confirmRemove">
                    {{ t('Designer.Rail.remove') }}
                </Button>
            </template>
        </Modal>
    </section>
</template>

<script setup lang="ts">
import Button from '@/components/ui/Button.vue';
import Modal from '@/components/ui/Modal.vue';
import TextInput from '@/components/ui/TextInput.vue';
import { useDesignerStore } from '@/store/designer-store';
import { rawStepId, rawStepLabel } from '@/utils/designer-draft';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';

// Step Properties in the drawer, for the step on the canvas while no block is selected: its name (written into
// the draft as it is typed; an empty name is not stored) and Remove step, after a confirm.
const props = defineProps<{ index: number }>();
const { t } = useI18n();
const designer = useDesignerStore();

const step = computed(() => designer.steps[props.index]);
const label = computed(() => rawStepLabel(step.value));
const stepId = computed(() => rawStepId(step.value) ?? '');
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
