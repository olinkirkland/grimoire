<template>
    <FieldShell :label="label" :optional="optional" :hint="hint">
        <ol v-if="items.length" ref="rows" class="list-editor flex flex-col gap-2.5" :data-list="name">
            <li
                v-for="(item, index) in items"
                :key="index"
                class="list-editor__row drag-host flex items-start gap-1.5 p-2"
                data-list-row
            >
                <DragHandle
                    class="list-editor__handle px-2 py-2"
                    :item="t('Designer.List.row', { list: label, n: index + 1 })"
                />
                <div class="grow flex flex-col gap-2 min-w-0">
                    <slot :item="item" :index="index" :set="(value: unknown) => setItem(index, value)"></slot>
                </div>
                <div class="flex shrink-0">
                    <Button
                        icon
                        type="button"
                        v-tooltip="t('Designer.List.remove')"
                        :aria-label="t('Designer.List.remove')"
                        :disabled="items.length <= (min ?? 0)"
                        data-action="list-remove"
                        @click="remove(index)"
                    >
                        <i class="fas fa-trash"></i>
                    </Button>
                </div>
            </li>
        </ol>
        <p v-else class="list-editor__empty">{{ t('Designer.List.empty') }}</p>
        <div class="list-editor__add">
            <Button type="button" full-width data-action="list-add" @click="emit('update', [...items, create()])">
                <i class="fas fa-plus"></i>
                <span>{{ addLabel ?? t('Designer.List.add') }}</span>
            </Button>
        </div>
    </FieldShell>
</template>

<script setup lang="ts">
import { vTooltip } from '@/directives/tooltip';
import Button from '@/components/ui/Button.vue';
import { useI18n } from 'vue-i18n';
import { useSortableList } from '@/composables/use-sortable';
import { moveItem, removeAt } from '@/utils/array';
import { ref } from 'vue';
import DragHandle from './DragHandle.vue';
import FieldShell from './FieldShell.vue';

// A list field of a block form: one row per item (its inputs come from the slot, which gets the item, its index
// and `set` to replace it), with a grip to drag it to a new place, and remove, and an Add button that appends `create()`.
// Every change emits the whole new list.
const props = defineProps<{
    label: string;
    items: readonly unknown[];
    create: () => unknown;
    name?: string;
    addLabel?: string;
    optional?: boolean;
    hint?: string;
    /** How many rows stay: Remove is disabled at this many. */
    min?: number;
}>();
const emit = defineEmits<{ update: [items: unknown[]] }>();
const { t } = useI18n();

function setItem(index: number, value: unknown) {
    emit(
        'update',
        props.items.map((item, i) => (i === index ? value : item))
    );
}

function move(from: number, to: number) {
    emit('update', moveItem(props.items, from, to));
}

const rows = ref<HTMLElement | null>(null);
useSortableList(rows, { rowAttribute: 'data-list-row', handle: '[data-drag-handle]', onReorder: move });

function remove(index: number) {
    emit('update', removeAt(props.items, index));
}
</script>

<style scoped lang="scss">
.list-editor {
    list-style: none;
}

.list-editor__add {
    margin-top: 0.8rem;
}

.list-editor__handle {
    color: var(--surface-dark);
    touch-action: none;
}

.list-editor__row {
    background-color: var(--overlay);
    border-radius: var(--radius);
}

.list-editor__empty {
    font-size: 1.2rem;
    font-style: italic;
    color: var(--surface-dark);
}
</style>
