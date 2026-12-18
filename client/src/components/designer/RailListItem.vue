<template>
    <li class="rail-item" :class="{ 'rail-item--current': current, 'rail-item--indent': indent }">
        <input
            v-if="editing"
            ref="input"
            v-model="text"
            v-bind="NO_AUTOFILL"
            class="rail-item__input"
            :aria-label="t('Designer.Rail.rename-label')"
            data-rename-input
            @keydown.enter.prevent="commit"
            @keydown.esc.stop.prevent="cancel"
            @blur="commit"
        />
        <button
            v-else
            class="rail-item__select flex items-center gap-2 w-full"
            :aria-current="current ? ariaCurrent : undefined"
            :aria-label="ariaLabel"
            :data-action="selectAction"
            @click="emit('select')"
            @dblclick="start"
        >
            <slot name="icon"></slot>
            <span class="rail-item__label">{{ label }}</span>
        </button>
        <div v-if="tools" class="rail-item__drawer" :class="{ 'rail-item__drawer--open': current }">
            <div class="rail-item__drawer-inner">
                <div class="rail-item__tools grid grid-cols-4" :inert="current ? undefined : true" data-rail-tools>
                    <Button
                        icon
                        full-width
                        :title="t('Designer.Rail.rename')"
                        :aria-label="t('Designer.Rail.rename')"
                        data-action="rename-step"
                        @click="start"
                    >
                        <i class="fas fa-pen"></i>
                    </Button>
                    <Button
                        icon
                        full-width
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
                        full-width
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
                        full-width
                        :title="t('Designer.Rail.remove')"
                        :aria-label="t('Designer.Rail.remove')"
                        data-action="remove-step"
                        @click="emit('remove')"
                    >
                        <i class="fas fa-trash"></i>
                    </Button>
                </div>
            </div>
        </div>
    </li>
</template>

<script setup lang="ts">
import Button from '@/components/ui/Button.vue';
import { NO_AUTOFILL } from '@/utils/no-autofill';
import { nextTick, ref } from 'vue';
import { useI18n } from 'vue-i18n';

// One row of the designer's rail, shared by steps and talent pages: a single rounded shape (olive when current)
// with a full-bleed select button. With `tools` (steps) it can be renamed inline (double-click or the pen; Enter
// or blur keeps, Escape or an empty name cancels), and its rename / up / down / remove buttons sit on a second
// line under the name, spread across the row, which slides open while the row is current.
const props = withDefaults(
    defineProps<{
        label: string;
        current: boolean;
        tools?: boolean;
        first?: boolean;
        last?: boolean;
        indent?: boolean;
        ariaCurrent?: 'step' | 'page';
        ariaLabel?: string;
        selectAction: string;
    }>(),
    { ariaCurrent: 'step', ariaLabel: undefined }
);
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
    color: var(--surface-dark);

    &:hover {
        background-color: var(--overlay);
    }
}

.rail-item--indent {
    margin-left: 2.4rem;
    font-size: 1.4rem;
}

.rail-item--current {
    background-color: var(--primary-light);
    border-color: var(--primary);
    color: var(--primary-dark);

    &:hover {
        background-color: var(--primary-light);
    }
}

.rail-item__select {
    padding: 0.8rem 0.8rem;
    text-align: left;
    color: inherit;
    background: transparent;
    border-radius: var(--radius);
    overflow: hidden;
}

.rail-item__label {
    white-space: nowrap;
    text-overflow: ellipsis;
    overflow: hidden;
}

.rail-item--current .rail-item__label {
    white-space: normal;
    overflow-wrap: anywhere;
}

.rail-item__input {
    display: block;
    box-sizing: border-box;
    width: calc(100% - 0.8rem);
    min-width: 0;
    margin: 0.4rem;
    // Margin + border + padding match the select button's padding, so the row keeps its height while renaming.
    padding: 0.3rem 0.4rem;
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

// The tools line opens by growing its row from 0fr to 1fr, so the rows below slide instead of jumping.
.rail-item__drawer {
    display: grid;
    grid-template-rows: 0fr;
    transition: grid-template-rows 0.18s ease-in-out;
}

.rail-item__drawer--open {
    grid-template-rows: 1fr;
}

.rail-item__drawer-inner {
    min-height: 0;
    overflow: hidden;
}

.rail-item__tools {
    padding: 0 0.4rem 0.4rem;

    :deep(.btn__content) {
        width: 100%;
    }
}

@media (prefers-reduced-motion: reduce) {
    .rail-item__drawer {
        transition: none;
    }
}
</style>
