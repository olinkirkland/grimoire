<template>
    <component :is="tag" class="rich-text"><MarkupNodes :nodes="nodes" /></component>
</template>

<script setup lang="ts">
import { parseMarkup, type MarkupNode } from '@/utils/markup';
import { computed, h, type FunctionalComponent, type VNodeChild } from 'vue';

// World text with `**bold**`, `_italic_` and line breaks, rendered as elements (never as HTML).
const props = withDefaults(defineProps<{ text: string; tag?: string }>(), { tag: 'p' });

const nodes = computed(() => parseMarkup(props.text));

function render(list: MarkupNode[]): VNodeChild[] {
    return list.map((node) => {
        if (node.type === 'text') return node.text;
        if (node.type === 'break') return h('br');
        return h(node.type, render(node.children));
    });
}

const MarkupNodes: FunctionalComponent<{ nodes: MarkupNode[] }> = (p) => render(p.nodes);
MarkupNodes.props = ['nodes'];
</script>
