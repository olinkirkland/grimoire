<template>
    <Card class="card crucible">
        <header class="w-full py-2.5 px-3">
            {{ t('Crucible.heading', { title }) }}
        </header>

        <div class="card-content w-full p-6.5 pt-3 flex flex-col items-center gap-4">
            <p v-if="props.modelValue" class="crucible-value">
                {{ props.labelFunction(props.modelValue) }}
            </p>
            <p v-else class="crucible-value-empty">
                <em>{{ t('Crucible.no-data') }}</em>
            </p>
            <div class="flex items-start gap-4">
                <Button @click="onClickRoll">
                    <i class="fas fa-random"></i>
                    <span class="hide-on-tablet">{{ t('Crucible.roll') }}</span>
                </Button>
                <Button @click="onClickOpenCrucible">
                    <i class="fas fa-border-all"></i>
                    <!-- <span>{{ t('Crucible.choose') }}</span> -->
                </Button>
                <Button @click="onClickCopy">
                    <i class="fas fa-copy"></i>
                </Button>
            </div>
        </div>
    </Card>
</template>

<script setup lang="ts">
import ModalController from '@/controllers/modal-controller';
import { t } from '@/i18n/locale';
import CrucibleModal from '../modals/templates/CrucibleModal.vue';

const props = defineProps({
    title: {
        type: String,
        required: true
    },
    items: {
        type: Array as () => string[],
        required: true
    },
    labelFunction: {
        type: Function as unknown as () => (value: string) => string,
        required: false,
        default: (value: string) => value
    },
    modelValue: {
        type: String,
        default: ''
    }
});

const emit = defineEmits<{
    (e: 'update:modelValue', value: string): void;
}>();

function onClickRoll() {
    const randomIndex = Math.floor(Math.random() * props.items.length);
    const randomItem = props.items[randomIndex];
    emit('update:modelValue', randomItem);
}

function onClickOpenCrucible() {
    ModalController.open(CrucibleModal, {
        title: t('Crucible.heading', { title: props.title }),
        items: props.items,
        labelFunction: props.labelFunction,
        modelValue: props.modelValue,
        onUpdateModelValue: (value: string) => {
            emit('update:modelValue', value);
        }
    });
}

function onClickCopy() {
    if (props.modelValue) {
        navigator.clipboard
            .writeText(props.labelFunction(props.modelValue))
            .then(() => {
                // Optionally show a success message or toast
            })
            .catch((err) => {
                console.error('Failed to copy: ', err);
            });
    }
}
</script>

<style lang="scss" scoped>
.card {
    width: fit-content;
    align-items: center;
    justify-content: space-between;
    padding: 0;
    gap: 0;

    header {
        background-color: var(--overlay);
        border-bottom: 1px solid var(--surface-border);
        color: var(--surface-alt);
        text-align: center;
        font-size: 1.2rem;
        text-transform: uppercase;
        font-weight: bold;
        letter-spacing: 0.1rem;
    }

    p.crucible-value {
        color: var(--primary-alt);
        text-align: center;
    }

    p.crucible-value-empty {
        color: var(--surface-alt);
        text-align: center;
    }
}
</style>
