<template>
    <aside class="hint-panel border-l-4 mt-4">
        <small>
            <slot />
        </small>
    </aside>
</template>

<style scoped>
.hint-panel {
    position: relative;
    background-color: rgba(0, 0, 0, 0.05);
    border-left-color: rgba(0, 0, 0, 0.1);
}

.hint-panel::before {
    content: '';
    position: absolute;
    bottom: 100%;
    left: 50%;
    transform: translateX(-50%);
    border-width: 6px;
    border-style: solid;
    border-color: transparent transparent rgba(0, 0, 0, 0.05) transparent;
}
</style>
