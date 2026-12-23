<template>
    <FieldShell :label="label" :optional="optional" :hint="hint">
        <ol
            v-if="items.length"
            ref="rows"
            class="list-editor flex flex-col gap-2.5"
            :class="{ 'list-editor--fixed': fixed }"
            :data-list="name"
        >
            <li
                v-for="(item, index) in items"
                :key="index"
                class="list-editor__row drag-host relative flex items-start gap-1.5 p-2"
                data-list-row
            >
                <!-- Hangs off the row's left edge, in the list's gutter, centered on the row's full height. -->
                <DragHandle v-if="!fixed" class="list-editor__handle" />
                <div class="list-editor__body grow flex flex-col gap-2 min-w-0">
                    <slot :item="item" :index="index" :set="(value: unknown) => setItem(index, value)"></slot>
                </div>
                <!-- Level with the row's first control (its input), however tall the row grows. -->
                <div class="list-editor__remove flex items-center shrink-0">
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
        <EmptyMessage v-else>{{ t('Designer.List.empty') }}</EmptyMessage>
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
import { nextTick, onBeforeUnmount, onMounted, onUpdated, ref } from 'vue';
import EmptyMessage from './EmptyMessage.vue';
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
    /** The rows keep their order: no grip, no gutter for it and no dragging. */
    fixed?: boolean;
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
if (!props.fixed)
    useSortableList(rows, { rowAttribute: 'data-list-row', handle: '[data-drag-handle]', onReorder: move });

// Remove is centered on the row's first control: the row's first line, below the label of a labeled field. It is
// measured (the labels differ by form) and kept up to date as the rows change size.
const CONTROL = 'input:not([type="hidden"]), select, textarea, [role="combobox"]';
let observer: ResizeObserver | undefined;

function alignRemove() {
    const list = rows.value;
    if (!list) return;
    observer?.disconnect();
    observer?.observe(list);
    for (const row of list.querySelectorAll<HTMLElement>(':scope > [data-list-row]')) {
        const body = row.querySelector<HTMLElement>('.list-editor__body');
        const control = body?.querySelector<HTMLElement>(CONTROL);
        if (!body || !control) continue;
        observer?.observe(body);
        const box = control.getBoundingClientRect();
        if (!box.height) continue;
        row.style.setProperty('--remove-top', `${box.top + box.height / 2 - body.getBoundingClientRect().top}px`);
    }
}

onMounted(() => {
    if (typeof ResizeObserver !== 'undefined') observer = new ResizeObserver(alignRemove);
    alignRemove();
});
onUpdated(() => void nextTick(alignRemove));
onBeforeUnmount(() => observer?.disconnect());

function remove(index: number) {
    emit('update', removeAt(props.items, index));
}
</script>

<style scoped lang="scss">
.list-editor {
    list-style: none;
    // The gutter the rows' grips hang in, so nothing pokes out of the list (and clips, or scrolls the form sideways).
    padding-left: 2.4rem;
}

.list-editor--fixed {
    padding-left: 0;
}

.list-editor__add {
    margin-top: 0.8rem;
}

.list-editor__handle {
    position: absolute;
    top: 50%;
    left: -2.4rem;
    width: 2.4rem;
    padding: 0.8rem 0.4rem 0.8rem 0;
    transform: translateY(-50%);
    color: var(--surface-dark);
    touch-action: none;
}

.list-editor__remove {
    align-self: flex-start;
    // No height of its own: the button, centered on the line at `--remove-top`, overflows evenly both ways and adds
    // nothing to the row's height.
    height: 0;
    margin-top: var(--remove-top, 1.6rem);
}

.list-editor__row {
    background-color: var(--overlay);
    border-radius: var(--radius);
}
</style>
