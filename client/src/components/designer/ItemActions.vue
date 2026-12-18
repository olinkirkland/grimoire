<template>
    <div class="flex items-center">
        <button
            class="item-actions__button p-1.5"
            :disabled="first"
            :title="upLabel"
            :aria-label="upLabel"
            :data-action="`move-${name}-up`"
            @click="emit('move', -1)"
        >
            <i class="fas fa-arrow-up"></i>
        </button>
        <button
            class="item-actions__button p-1.5"
            :disabled="last"
            :title="downLabel"
            :aria-label="downLabel"
            :data-action="`move-${name}-down`"
            @click="emit('move', 1)"
        >
            <i class="fas fa-arrow-down"></i>
        </button>
        <button
            class="item-actions__button item-actions__button--danger p-1.5"
            :title="removeLabel"
            :aria-label="removeLabel"
            :data-action="`remove-${name}`"
            @click="removing = true"
        >
            <i class="fas fa-trash"></i>
        </button>
        <Modal :open="removing" :title="removeTitle" v-bind="{ [`data-remove-${name}`]: '' }" @close="removing = false">
            <p>{{ removeBody }}</p>
            <template #actions>
                <Button mini data-action="cancel" @click="removing = false">{{ t('Designer.cancel') }}</Button>
                <Button mini danger :data-action="`confirm-remove-${name}`" @click="confirmRemove">
                    {{ removeLabel }}
                </Button>
            </template>
        </Modal>
    </div>
</template>

<script setup lang="ts">
import Button from '@/components/ui/Button.vue';
import Modal from '@/components/ui/Modal.vue';
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';

// Move up, move down and remove (after a confirm) for the item in the drawer header: a block, a path or a talent.
// `name` names the item in the buttons' data attributes (`move-block-up`, `confirm-remove-path`…).
defineProps<{
    name: string;
    first: boolean;
    last: boolean;
    upLabel: string;
    downLabel: string;
    removeLabel: string;
    removeTitle: string;
    removeBody: string;
}>();
const emit = defineEmits<{ move: [delta: number]; remove: [] }>();
const { t } = useI18n();
const removing = ref(false);

function confirmRemove() {
    removing.value = false;
    emit('remove');
}
</script>

<style scoped lang="scss">
@use '@/assets/scss/designer-fields' as *;

.item-actions__button {
    @include designer-icon-button;
}

.item-actions__button--danger:hover:not(:disabled),
.item-actions__button--danger:focus-visible {
    color: var(--danger);
}
</style>
