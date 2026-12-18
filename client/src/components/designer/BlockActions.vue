<template>
    <ItemActions
        name="block"
        :first="index === 0"
        :last="index === count - 1"
        :up-label="t('Designer.Block.up')"
        :down-label="t('Designer.Block.down')"
        :remove-label="t('Designer.Block.remove')"
        :remove-title="t('Designer.Block.remove-title')"
        :remove-body="t('Designer.Block.remove-body', { type: typeLabel })"
        @move="(delta) => designer.moveBlock(index, delta)"
        @remove="designer.removeBlock(index)"
    />
</template>

<script setup lang="ts">
import { useDesignerStore } from '@/store/designer-store';
import { useI18n } from 'vue-i18n';
import ItemActions from './ItemActions.vue';

// The selected block's actions in the drawer header: move it up or down within its step or talent page, or
// remove it (after a confirm).
defineProps<{ index: number; count: number; typeLabel: string }>();
const { t } = useI18n();
const designer = useDesignerStore();
</script>
