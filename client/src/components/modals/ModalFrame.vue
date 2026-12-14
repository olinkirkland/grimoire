<template>
    <div class="modal relative flex flex-col items-stretch! gap-0! overflow-hidden">
        <slot name="header"></slot>
        <div
            class="modal__content flex flex-col items-stretch! gap-0! p-8 flex-1 max-w-full overflow-x-hidden overflow-y-auto"
        >
            <slot name="content"></slot>
        </div>
        <footer v-if="$slots.footer" class="p-4 w-full flex items-stretch! gap-4 justify-end! max-md:justify-center!">
            <slot name="footer"></slot>
        </footer>
        <div class="modal__background absolute top-0 left-0 -z-1 w-full h-full"></div>
    </div>
</template>

<script setup lang="ts"></script>

<style lang="scss" scoped>
.modal {
    color: var(--on-surface);
    box-shadow: var(--shadow-sm);
    border-radius: 5px;

    .modal__background {
        background-color: var(--background);
    }

    footer {
        border-top: 1px solid var(--surface-border);
        background-color: var(--overlay);
    }
}

:deep(.modal__content > *) {
    width: 100%;
}
</style>
