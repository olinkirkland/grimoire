<template>
    <div
        class="canvas-block relative p-3"
        :class="{ 'canvas-block--selected': selected, 'canvas-block--broken': !item.block }"
        :data-canvas-block="item.index"
        @click="emit('select')"
    >
        <button
            class="canvas-block__badge absolute z-10 flex items-center px-2.5 py-1"
            :aria-pressed="selected"
            :aria-label="t('Designer.Canvas.edit-block', { type: typeLabel })"
            data-action="edit-block"
        >
            <i class="fas fa-pen"></i>
        </button>
        <!-- The player view, shown but not usable: a click anywhere on it (or on the badge) selects the block. -->
        <div class="canvas-block__view" inert>
            <component :is="playerViews[item.block.type]" v-if="item.block" :block="item.block" />
            <p v-else class="canvas-block__problem flex items-center gap-2.5" data-broken-block>
                <i class="fas fa-exclamation-triangle"></i>
                <span>{{ t('Designer.Canvas.broken', { type: typeLabel }) }}</span>
            </p>
        </div>
    </div>
</template>

<script setup lang="ts">
import { playerViews } from '@/components/blocks/player';
import type { CanvasBlock } from '@/utils/designer-canvas';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

// One block on the Edit mode canvas: a dashed outline and an Edit badge around its player view. A block the
// draft world leaves out (it has problems) shows a note in its place, so it can still be selected.
const props = defineProps<{ item: CanvasBlock; selected: boolean }>();
const emit = defineEmits<{ select: [] }>();
const { t } = useI18n();

const typeLabel = computed(() => props.item.type ?? t('Designer.unknown-type'));
</script>

<style scoped lang="scss">
.canvas-block {
    border: 2px dashed var(--surface-dark);
    border-radius: var(--radius);
    cursor: pointer;

    &:hover {
        border-style: solid;
        border-color: var(--primary);
    }
}

.canvas-block--selected,
.canvas-block--selected:hover {
    border-style: solid;
    border-color: var(--primary-dark);
}

.canvas-block--broken {
    border-color: var(--color-gold);
}

.canvas-block__badge {
    top: -1.1rem;
    right: 1rem;
    font-size: 1.2rem;
    color: var(--background);
    background-color: var(--primary);
    border-radius: var(--radius);
    box-shadow: var(--shadow-sm);
    cursor: pointer;

    i {
        color: inherit;
    }

    &:hover,
    &:focus-visible {
        background-color: var(--primary-dark);
    }
}

.canvas-block__problem {
    font-style: italic;
    color: var(--color-gold);

    i {
        color: inherit;
    }
}
</style>
