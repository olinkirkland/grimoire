<template>
    <button type="button" class="mini-button flex items-center justify-center shrink-0">
        <slot />
    </button>
</template>

<style lang="scss" scoped>
.mini-button {
    width: 2.8rem;
    height: 2.8rem;
    background: transparent;
    font-size: 1rem;
    cursor: pointer;
    color: var(--surface-dark);
    border-radius: var(--radius);

    &:hover {
        color: var(--primary-dark);
        background: var(--overlay);
    }
}
</style>
