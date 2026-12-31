<template>
    <div class="json-tree flex flex-col gap-2 min-h-0">
        <div class="flex items-center gap-2">
            <input
                v-model="query"
                class="json-tree__search grow px-2"
                type="search"
                v-bind="NO_AUTOFILL"
                :placeholder="t('Inspector.search')"
                :aria-label="t('Inspector.search')"
                @keydown.down.prevent="focusRow(activeIndex)"
            />
            <span v-if="query" class="json-tree__matches muted" aria-live="polite">
                {{ t('Inspector.matches', { count: matchCount }, matchCount) }}
            </span>
        </div>
        <ul
            ref="treeEl"
            class="json-tree__rows secondary grow overflow-auto py-1"
            role="tree"
            :aria-label="label"
            @keydown="onKeydown"
        >
            <li
                v-for="(row, index) in rows"
                :key="row.id"
                class="json-tree__row hover-fill flex items-center gap-1 pr-2"
                role="treeitem"
                :style="{ '--depth': row.depth }"
                :data-path="row.id"
                :aria-level="row.depth + 1"
                :aria-expanded="row.expandable ? row.expanded : undefined"
                :aria-selected="index === activeIndex"
                :tabindex="index === activeIndex ? 0 : -1"
                @focus="activeIndex = index"
                @click="onClick(index)"
            >
                <span class="json-tree__caret" aria-hidden="true">{{ caret(row) }}</span>
                <span class="json-tree__key">
                    <template v-for="(part, p) in splitMatches(row.key ?? label, query)" :key="p">
                        <mark v-if="part.hit">{{ part.text }}</mark>
                        <template v-else>{{ part.text }}</template>
                    </template>
                </span>
                <span v-if="row.kind === 'object' || row.kind === 'array'" class="json-tree__count muted">
                    {{
                        t(row.kind === 'array' ? 'Inspector.items' : 'Inspector.keys', { count: row.count }, row.count)
                    }}
                </span>
                <span v-else class="json-tree__value" :class="`json-tree__value--${row.kind}`">
                    <template v-for="(part, p) in splitMatches(row.preview, query)" :key="p">
                        <mark v-if="part.hit">{{ part.text }}</mark>
                        <template v-else>{{ part.text }}</template>
                    </template>
                </span>
                <button
                    v-if="row.id"
                    class="json-tree__copy ml-auto px-1"
                    type="button"
                    tabindex="-1"
                    v-tooltip="t('Inspector.copy-path')"
                    :aria-label="t('Inspector.copy-path-of', { path: row.id })"
                    @click.stop="emit('copy-path', row.id)"
                >
                    {{ t('Inspector.copy-path') }}
                </button>
            </li>
        </ul>
    </div>
</template>

<script setup lang="ts">
import { vTooltip } from '@/directives/tooltip';
import { NO_AUTOFILL } from '@/utils/ui/no-autofill';
import { flattenTree, initialExpanded, searchTree, splitMatches, type TreeRow } from '@/utils/ui/json-tree';
import { computed, nextTick, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

const props = withDefaults(
    defineProps<{
        /** Any JSON-like value. Read-only. */
        data: unknown;
        /** Names the tree for screen readers and labels the root node. */
        label: string;
        /** How many levels start expanded. */
        openDepth?: number;
    }>(),
    { openDepth: 1 }
);

const emit = defineEmits<{
    /** A node's path in `steps[2].blocks[1].bind` form. The parent does the clipboard write. */
    'copy-path': [path: string];
}>();

const { t } = useI18n();

const query = ref('');
const expanded = ref(initialExpanded(props.data, props.openDepth));
const activeIndex = ref(0);
const treeEl = ref<HTMLUListElement>();

// Changed data keeps what is open and closed; only nodes that are new start open, down to `openDepth`.
watch(
    () => props.data,
    (data, before) => {
        const known = initialExpanded(before, props.openDepth);
        const added = [...initialExpanded(data, props.openDepth)].filter((id) => !known.has(id));
        expanded.value = new Set([...expanded.value, ...added]);
    }
);

const search = computed(() => searchTree(props.data, query.value.trim()));
const matchCount = computed(() => search.value.count);

// Expand down to every match; the user can still collapse afterwards.
watch(search, ({ ancestors }) => {
    if (ancestors.size) expanded.value = new Set([...expanded.value, ...ancestors]);
});

const rows = computed(() => flattenTree(props.data, expanded.value));

watch(rows, (list) => {
    if (activeIndex.value >= list.length) activeIndex.value = Math.max(0, list.length - 1);
});

function caret(row: TreeRow): string {
    if (!row.expandable) return '';
    return row.expanded ? '▾' : '▸';
}

function setExpanded(row: TreeRow, open: boolean) {
    const next = new Set(expanded.value);
    if (open) next.add(row.id);
    else next.delete(row.id);
    expanded.value = next;
}

function onClick(index: number) {
    activeIndex.value = index;
    const row = rows.value[index];
    if (row?.expandable) setExpanded(row, !row.expanded);
}

async function focusRow(index: number) {
    activeIndex.value = Math.min(Math.max(index, 0), rows.value.length - 1);
    await nextTick();
    const item = treeEl.value?.children.item(activeIndex.value);
    if (item instanceof HTMLElement) item.focus();
}

function onKeydown(event: KeyboardEvent) {
    const row = rows.value[activeIndex.value];
    if (!row) return;
    const index = activeIndex.value;
    const handled = () => event.preventDefault();
    switch (event.key) {
        case 'ArrowDown':
            handled();
            return void focusRow(index + 1);
        case 'ArrowUp':
            handled();
            return void focusRow(index - 1);
        case 'Home':
            handled();
            return void focusRow(0);
        case 'End':
            handled();
            return void focusRow(rows.value.length - 1);
        case 'ArrowRight':
            handled();
            if (row.expandable && !row.expanded) return setExpanded(row, true);
            if (row.expanded) return void focusRow(index + 1);
            return;
        case 'ArrowLeft':
            handled();
            if (row.expanded) return setExpanded(row, false);
            if (row.parentId !== null) return void focusRow(rows.value.findIndex((r) => r.id === row.parentId));
            return;
        case 'Enter':
        case ' ':
            handled();
            if (row.expandable) setExpanded(row, !row.expanded);
            return;
        case 'c':
        case 'C':
            if (event.ctrlKey || event.metaKey || event.altKey || !row.id) return;
            handled();
            emit('copy-path', row.id);
    }
}
</script>

<style scoped lang="scss">
.json-tree__search {
    height: var(--control-height);
    font: inherit;
    border: 1px solid var(--surface-border);
    border-radius: 0.4rem;
    background-color: var(--background);
}

.json-tree__matches {
    white-space: nowrap;
}

.json-tree__rows {
    line-height: 1.6;

    font-family: ui-monospace, 'Cascadia Mono', Consolas, monospace;
}

.json-tree__row {
    padding-left: calc(var(--depth) * 1.6rem + 0.4rem);
    cursor: default;
    border-radius: 0.2rem;

    &:focus {
        background-color: var(--overlay);
        outline: 2px solid var(--primary);
        outline-offset: -2px;
    }

    &:hover .json-tree__copy,
    &:focus .json-tree__copy {
        visibility: visible;
    }
}

.json-tree__caret {
    width: 1.2rem;
    flex-shrink: 0;
}

.json-tree__key {
    color: var(--primary-dark);

    &::after {
        content: ':';
    }
}

.json-tree__count {
    font-style: italic;
}

.json-tree__value {
    overflow-wrap: anywhere;

    &--string {
        color: var(--danger);
    }

    &--number,
    &--boolean {
        color: var(--color-tapestry);
    }

    &--null {
        color: color-mix(in srgb, var(--text) 60%, transparent);
    }
}

.json-tree__copy {
    visibility: hidden;
    border: 1px solid var(--surface-border);
    border-radius: 0.2rem;
    background-color: var(--background);
    cursor: pointer;
}

mark {
    background-color: var(--color-gold);
    color: inherit;
}
</style>
