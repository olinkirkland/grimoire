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
                <Button :title="t('Crucible.choose')" @click="emit('choose')">
                    <i class="fas fa-border-all"></i>
                </Button>
                <Button :title="t('Crucible.copy')" :disabled="!props.modelValue" @click="onClickCopy">
                    <i class="fas fa-copy"></i>
                </Button>
            </div>
        </div>
    </Card>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import Button from './Button.vue';
import Card from './Card.vue';

const { t } = useI18n();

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
    /** The player wants to pick from the whole table; the parent opens the picker. */
    (e: 'choose'): void;
    /** The player wants to copy the current value (its label); the parent writes it to the clipboard. */
    (e: 'copy', label: string): void;
}>();

function onClickRoll() {
    if (props.items.length === 0) return;
    const randomIndex = Math.floor(Math.random() * props.items.length);
    emit('update:modelValue', props.items[randomIndex]);
}

function onClickCopy() {
    if (props.modelValue) emit('copy', props.labelFunction(props.modelValue));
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
        color: var(--surface-dark);
        text-align: center;
        font-size: 1.2rem;
        text-transform: uppercase;
        font-weight: bold;
        letter-spacing: 0.1rem;
    }

    p.crucible-value {
        color: var(--primary-dark);
        text-align: center;
    }

    p.crucible-value-empty {
        color: var(--surface-dark);
        text-align: center;
    }
}
</style>
