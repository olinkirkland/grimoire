<template>
    <li
        class="rail-item flex items-center gap-1 pl-1.5 pr-1"
        :class="{ 'rail-item--current': current }"
        :data-rail-step="number"
    >
        <input
            v-if="editing"
            ref="input"
            v-model="text"
            class="rail-item__input grow px-1.5 py-1.5"
            :aria-label="t('Designer.Rail.rename-label')"
            data-rename-input
            v-bind="NO_AUTOFILL"
            @keydown.enter.prevent="commit"
            @keydown.esc.stop.prevent="cancel"
            @blur="commit"
        />
        <button
            v-else
            class="rail-item__select flex items-center gap-2 grow px-1.5 py-2 overflow-hidden"
            :aria-current="current ? 'step' : undefined"
            data-action="select-step"
            @click="emit('select')"
            @dblclick="start"
        >
            <span class="rail-item__number">{{ number }}.</span>
            <span class="rail-item__label">{{ label || t('Designer.Rail.untitled') }}</span>
        </button>
        <div v-if="current" class="rail-item__tools flex shrink-0" data-rail-tools>
            <Button
                icon
                :title="t('Designer.Rail.rename')"
                :aria-label="t('Designer.Rail.rename')"
                data-action="rename-step"
                @click="start"
            >
                <i class="fas fa-pen"></i>
            </Button>
            <Button
                icon
                :disabled="first"
                :title="t('Designer.Rail.up')"
                :aria-label="t('Designer.Rail.up')"
                data-action="move-step-up"
                @click="emit('move', -1)"
            >
                <i class="fas fa-arrow-up"></i>
            </Button>
            <Button
                icon
                :disabled="last"
                :title="t('Designer.Rail.down')"
                :aria-label="t('Designer.Rail.down')"
                data-action="move-step-down"
                @click="emit('move', 1)"
            >
                <i class="fas fa-arrow-down"></i>
            </Button>
            <Button
                icon
                :title="t('Designer.Rail.remove')"
                :aria-label="t('Designer.Rail.remove')"
                data-action="remove-step"
                @click="emit('remove')"
            >
                <i class="fas fa-trash"></i>
            </Button>
        </div>
    </li>
</template>

<script setup lang="ts">
import { NO_AUTOFILL } from '@/utils/no-autofill';
import Button from '@/components/ui/Button.vue';
import { nextTick, ref } from 'vue';
import { useI18n } from 'vue-i18n';

// One step in the designer's rail: its number and label (double-click or the pen renames it inline), and
// buttons to move it up or down and to remove it. Enter or leaving the field keeps a new name; Escape, or a
// name left empty, keeps the old one.
const props = defineProps<{ label: string; number: number; current: boolean; first: boolean; last: boolean }>();
const emit = defineEmits<{ select: []; rename: [label: string]; move: [delta: number]; remove: [] }>();
const { t } = useI18n();

const editing = ref(false);
const text = ref('');
const input = ref<HTMLInputElement | null>(null);

async function start() {
    text.value = props.label;
    editing.value = true;
    await nextTick();
    input.value?.focus();
    input.value?.select();
}

function commit() {
    if (!editing.value) return;
    editing.value = false;
    const label = text.value.trim();
    if (label && label !== props.label) emit('rename', label);
}

function cancel() {
    editing.value = false;
}
</script>

<style scoped lang="scss">
.rail-item {
    border-radius: var(--radius);
    border: 1px solid transparent;

    &:hover {
        background-color: var(--overlay);
    }
}

.rail-item--current {
    background-color: var(--primary-light);
    border-color: var(--primary);

    &:hover {
        background-color: var(--primary-light);
    }

    .rail-item__label,
    .rail-item__number {
        color: var(--primary-dark);
        font-weight: bold;
    }
}

.rail-item__select {
    text-align: left;
}

.rail-item__number {
    color: var(--surface-dark);
}

.rail-item__label {
    white-space: nowrap;
    text-overflow: ellipsis;
    overflow: hidden;
}

.rail-item__input {
    min-width: 0;
    font: inherit;
    color: var(--primary);
    background-color: var(--background);
    border: 1px solid var(--surface-dark);
    border-radius: var(--radius);

    &:focus {
        outline: 2px solid var(--primary-dark);
        outline-offset: 2px;
    }
}
</style>
