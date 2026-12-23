<template>
    <Modal :open="open" :title="title" @close="emit('cancel')">
        <p>{{ message }}</p>
        <slot></slot>
        <template #actions>
            <Button :data-action="cancelAction" @click="emit('cancel')">
                <span>{{ cancelLabel }}</span>
            </Button>
            <Button danger :data-action="confirmAction" @click="emit('confirm')">
                <i v-if="icon" :class="icon"></i>
                <span>{{ confirmLabel }}</span>
            </Button>
        </template>
    </Modal>
</template>

<script setup lang="ts">
// Asks before something that can't be undone: a message, Cancel (which takes focus first) and a red confirm button.
// The parent owns `open` and closes it on both events; Escape, the X and the backdrop count as Cancel. Extra
// attributes (`data-modal`…) go on the dialog, and more paragraphs than the message go in the slot.
import Button from './Button.vue';
import Modal from './Modal.vue';

defineProps<{
    open: boolean;
    title: string;
    message: string;
    cancelLabel: string;
    confirmLabel: string;
    /** The `data-action` of each button. */
    cancelAction: string;
    confirmAction: string;
    /** The Font Awesome classes of the confirm button's icon; none when left out. */
    icon?: string;
}>();
const emit = defineEmits<{ confirm: []; cancel: [] }>();
</script>
