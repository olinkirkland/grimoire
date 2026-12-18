<template>
    <FieldShell :label="label" :optional="optional" :hint="hint">
        <ol v-if="items.length" class="list-editor flex flex-col gap-2.5" :data-list="name">
            <li v-for="(item, index) in items" :key="index" class="list-editor__row flex items-start gap-1.5 p-2">
                <div class="grow flex flex-col gap-2 min-w-0">
                    <slot :item="item" :index="index" :set="(value: unknown) => setItem(index, value)"></slot>
                </div>
                <div class="flex shrink-0">
                    <button
                        class="list-editor__action p-1.5"
                        type="button"
                        :disabled="index === 0"
                        :title="t('Designer.List.up')"
                        :aria-label="t('Designer.List.up')"
                        data-action="list-up"
                        @click="move(index, -1)"
                    >
                        <i class="fas fa-arrow-up"></i>
                    </button>
                    <button
                        class="list-editor__action p-1.5"
                        type="button"
                        :disabled="index === items.length - 1"
                        :title="t('Designer.List.down')"
                        :aria-label="t('Designer.List.down')"
                        data-action="list-down"
                        @click="move(index, 1)"
                    >
                        <i class="fas fa-arrow-down"></i>
                    </button>
                    <button
                        class="list-editor__action p-1.5"
                        type="button"
                        :title="t('Designer.List.remove')"
                        :aria-label="t('Designer.List.remove')"
                        data-action="list-remove"
                        @click="remove(index)"
                    >
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </li>
        </ol>
        <p v-else class="list-editor__empty">{{ t('Designer.List.empty') }}</p>
        <div>
            <Button mini type="button" data-action="list-add" @click="emit('update', [...items, create()])">
                <i class="fas fa-plus"></i>
                <span>{{ addLabel ?? t('Designer.List.add') }}</span>
            </Button>
        </div>
    </FieldShell>
</template>

<script setup lang="ts">
import Button from '@/components/ui/Button.vue';
import { useI18n } from 'vue-i18n';
import FieldShell from './FieldShell.vue';

// A list field of a block form: one row per item (its inputs come from the slot, which gets the item, its index
// and `set` to replace it), with move up, move down and remove, and an Add button that appends `create()`.
// Every change emits the whole new list.
const props = defineProps<{
    label: string;
    items: readonly unknown[];
    create: () => unknown;
    name?: string;
    addLabel?: string;
    optional?: boolean;
    hint?: string;
}>();
const emit = defineEmits<{ update: [items: unknown[]] }>();
const { t } = useI18n();

function setItem(index: number, value: unknown) {
    emit(
        'update',
        props.items.map((item, i) => (i === index ? value : item))
    );
}

function move(index: number, delta: number) {
    const items = [...props.items];
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const [item] = items.splice(index, 1);
    items.splice(target, 0, item);
    emit('update', items);
}

function remove(index: number) {
    emit(
        'update',
        props.items.filter((_item, i) => i !== index)
    );
}
</script>

<style scoped lang="scss">
@use '@/assets/scss/designer-fields' as *;

.list-editor {
    list-style: none;
}

.list-editor__row {
    background-color: var(--overlay);
    border-radius: var(--radius);
}

.list-editor__action {
    @include designer-icon-button;
}

.list-editor__empty {
    font-size: 1.2rem;
    font-style: italic;
    color: var(--surface-dark);
}
</style>
