<template>
    <aside class="hint-panel relative border-l-4 p-3">
        <small class="muted"><slot></slot></small>
    </aside>
</template>

<script setup lang="ts">
// A hint's translucent panel, with a small arrow pointing up at what it explains. The parent leaves room above it.
</script>

<style scoped lang="scss">
.hint-panel {
    font-style: italic;
    line-height: 1.2;
    color: var(--ink);
    background-color: var(--overlay);
    border-left-color: rgba(0, 0, 0, 0.1);
    border-radius: var(--radius);

    &::before {
        content: '';
        position: absolute;
        bottom: 100%;
        left: 50%;
        transform: translateX(-50%);
        border-width: 6px;
        border-style: solid;
        border-color: transparent transparent rgba(0, 0, 0, 0.05) transparent;
    }
}
</style>
