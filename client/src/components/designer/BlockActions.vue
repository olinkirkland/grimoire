<template>
    <ItemActions
        name="block"
        :movable="false"
        labelled
        :remove-label="t('Designer.Block.remove')"
        :remove-title="t('Designer.Block.remove-title')"
        :remove-body="t('Designer.Block.remove-body', { type: typeLabel })"
        @remove="designer.removeBlock(index)"
    />
</template>

<script setup lang="ts">
import { useDesignerStore } from '@/store/designer-store';
import { useI18n } from 'vue-i18n';
import ItemActions from './ItemActions.vue';

// The selected block's Delete at the bottom of the drawer: remove it (after a confirm). Blocks move by dragging them on
// the canvas.
defineProps<{ index: number; typeLabel: string }>();
const { t } = useI18n();
const designer = useDesignerStore();
</script>
