<template>
    <ul v-if="chips.length" ref="list" class="flex flex-wrap items-center gap-1.5" data-chips>
        <li
            v-for="(chip, index) in chips"
            :key="chip.value"
            class="chip-list__chip secondary sortable-full inline-flex items-center gap-1 py-1 pl-4 pr-1.5"
            data-chip-row
            :data-chip="chip.value"
            tabindex="0"
            :aria-label="chip.label"
            v-tooltip="chip.tooltip ?? t('Sortable.hint')"
        >
            <button
                v-if="chipAction"
                type="button"
                class="chip-list__name"
                :aria-label="`${chipAction}: ${chip.label}`"
                data-chip-name
                @click.stop="emit('select', chip.value)"
            >
                {{ chip.label }}
            </button>
            <span v-else class="chip-list__name" data-chip-name>{{ chip.label }}</span>
            <button
                type="button"
                class="chip-list__remove inline-flex items-center justify-center"
                :aria-label="`${removeLabel} ${chip.label}`"
                :data-remove="chip.value"
                @click.stop="emit('remove', index)"
            >
                <i class="fas fa-times"></i>
            </button>
        </li>
    </ul>
</template>

<script setup lang="ts">
import { useSortableList } from '@/composables/use-sortable';
import { vTooltip } from '@/directives/tooltip';
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';

// Chosen values as a row of chips: × removes one and dragging reorders. With `chipAction`, a chip's name is a button
// that emits `select`. A chip's tooltip is its own, else the drag hint. Nothing is drawn without chips.
defineProps<{
    chips: readonly { value: string; label: string; tooltip?: string }[];
    removeLabel: string;
    chipAction?: string;
}>();
const emit = defineEmits<{ remove: [index: number]; move: [from: number, to: number]; select: [value: string] }>();
const { t } = useI18n();

const list = ref<HTMLElement | null>(null);
useSortableList(list, {
    rowAttribute: 'data-chip-row',
    inline: true,
    onReorder: (from, to) => emit('move', from, to)
});
</script>

<style scoped lang="scss">
.chip-list__chip {
    white-space: nowrap;
    border-radius: 999px;
    background-color: var(--chip-fill);
    cursor: grab;
}

.chip-list__name {
    color: inherit;
}

button.chip-list__name {
    background: none;
    border: none;
    cursor: pointer;
}

.chip-list__remove {
    width: 1.8rem;
    height: 1.8rem;
    color: var(--surface-dark);
    border-radius: 999px;
    cursor: pointer;
    background: none;

    &:hover,
    &:focus-visible {
        color: var(--primary-dark);
    }
}
</style>
