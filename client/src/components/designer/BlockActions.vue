<template>
    <div class="flex items-center">
        <button
            class="block-actions__button p-1.5"
            :disabled="index === 0"
            :title="t('Designer.Block.up')"
            :aria-label="t('Designer.Block.up')"
            data-action="move-block-up"
            @click="designer.moveBlock(index, -1)"
        >
            <i class="fas fa-arrow-up"></i>
        </button>
        <button
            class="block-actions__button p-1.5"
            :disabled="index === count - 1"
            :title="t('Designer.Block.down')"
            :aria-label="t('Designer.Block.down')"
            data-action="move-block-down"
            @click="designer.moveBlock(index, 1)"
        >
            <i class="fas fa-arrow-down"></i>
        </button>
        <button
            class="block-actions__button block-actions__button--danger p-1.5"
            :title="t('Designer.Block.remove')"
            :aria-label="t('Designer.Block.remove')"
            data-action="remove-block"
            @click="removing = true"
        >
            <i class="fas fa-trash"></i>
        </button>
        <Modal :open="removing" :title="t('Designer.Block.remove-title')" data-remove-block @close="removing = false">
            <p>{{ t('Designer.Block.remove-body', { type: typeLabel }) }}</p>
            <template #actions>
                <Button mini data-action="cancel" @click="removing = false">{{ t('Designer.cancel') }}</Button>
                <Button mini danger data-action="confirm-remove-block" @click="confirmRemove">
                    {{ t('Designer.Block.remove') }}
                </Button>
            </template>
        </Modal>
    </div>
</template>

<script setup lang="ts">
import Button from '@/components/ui/Button.vue';
import Modal from '@/components/ui/Modal.vue';
import { useDesignerStore } from '@/store/designer-store';
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';

// The selected block's actions in the drawer header: move it up or down within its step, or remove it (after a
// confirm).
const props = defineProps<{ index: number; count: number; typeLabel: string }>();
const { t } = useI18n();
const designer = useDesignerStore();
const removing = ref(false);

function confirmRemove() {
    removing.value = false;
    designer.removeBlock(props.index);
}
</script>

<style scoped lang="scss">
@use '@/assets/scss/designer-fields' as *;

.block-actions__button {
    @include designer-icon-button;
}

.block-actions__button--danger:hover:not(:disabled),
.block-actions__button--danger:focus-visible {
    color: var(--danger);
}
</style>
