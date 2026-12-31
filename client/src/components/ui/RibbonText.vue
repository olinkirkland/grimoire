<template>
    <div class="ribbon-text w-full">
        <!-- Beside running text, the margin centers the ribbon on the first line and keeps it within that line. -->
        <h5 v-if="label" class="ribbon-text__ribbon mt-0.5" :class="`ribbon-text__ribbon--${color ?? 'surface'}`">
            {{ label }}
        </h5>
        <slot></slot>
    </div>
</template>

<script setup lang="ts">
// A step's instructions. With a `label`, it opens with a notched ribbon (in the `color` family, `surface` by
// default) that the first line of text runs on from; without one, it is plain text. It draws no card
// of its own: a frame gives it one.
defineProps<{ label?: string; color?: 'primary' | 'secondary' | 'surface' }>();
</script>

<style lang="scss" scoped>
// A plain block (not flex), so the floated ribbon sits on the first line and the text wraps after it; `flow-root`
// keeps the ribbon inside when it is taller than the text.
.ribbon-text {
    display: flow-root;
}

.ribbon-text__ribbon {
    float: left;
    // Lined up by its margin, not by the offset of a ribbon inside running text
    top: 0;
}

.ribbon-text__ribbon--primary {
    --badge-color: var(--primary);
}

.ribbon-text__ribbon--secondary {
    --badge-color: var(--secondary);
}

.ribbon-text__ribbon--surface {
    --badge-color: var(--surface-dark);
}
</style>
