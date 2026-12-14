<template>
    <div class="modal__header relative flex items-center! h-16 px-6.5 pr-1.5 w-full gap-6.5!">
        <slot></slot>
        <Button icon class="close ml-auto" :class="closeButton ? '' : 'close--hidden'" @click="onClickClose">
            <i class="fas fa-times"></i>
        </Button>
    </div>
</template>

<script setup lang="ts">
import ModalController from '@/controllers/modal-controller';

const props = defineProps({
    closeButton: Boolean,
    closeButtonAction: Function
});

function onClickClose() {
    props.closeButtonAction ? props.closeButtonAction() : ModalController.close();
}
</script>

<style lang="scss" scoped>
.modal__header {
    background-color: var(--overlay);
    border-bottom: 1px solid var(--surface-border);
}

.close--hidden {
    opacity: 0;
    pointer-events: none;
}
</style>
