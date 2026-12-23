<template>
    <component :is="tag" class="rich-text"><MarkupNodes :nodes="nodes" /></component>
</template>

<script setup lang="ts">
import { parseMarkup, type MarkupNode } from '@/utils/markup';
import { computed, h, type FunctionalComponent, type VNodeChild } from 'vue';

// World text with `**bold**`, `_italic_` and line breaks, rendered as elements (never as HTML). With `variable`,
// each `{{bind.path}}` shows what it returns, as plain text (an answer is never read as HTML or markup); an empty
// answer shows a muted "…" (or the `empty` text) so the sentence still reads. Without it, a variable stays as written.
const props = withDefaults(
    defineProps<{ text: string; tag?: string; variable?: (path: string) => string; empty?: string }>(),
    { tag: 'p', variable: undefined, empty: '…' }
);

const nodes = computed(() => parseMarkup(props.text));

function renderVariable(path: string): VNodeChild {
    if (!props.variable) return `{{${path}}}`;
    const value = props.variable(path);
    if (value) return h('span', { class: 'rich-text__variable', 'data-variable': path }, value);
    return h('span', { class: 'rich-text__variable rich-text__variable--empty', 'data-variable': path }, props.empty);
}

function render(list: MarkupNode[]): VNodeChild[] {
    return list.map((node) => {
        if (node.type === 'text') return node.text;
        if (node.type === 'break') return h('br');
        if (node.type === 'variable') return renderVariable(node.path);
        return h(node.type, render(node.children));
    });
}

const MarkupNodes: FunctionalComponent<{ nodes: MarkupNode[] }> = (p) => render(p.nodes);
MarkupNodes.props = ['nodes'];
</script>

<style scoped lang="scss">
// The spans are made by a render function, so they don't carry this component's scope attribute.
.rich-text :deep(.rich-text__variable--empty) {
    font-style: italic;
    color: var(--surface-dark);
}
</style>
