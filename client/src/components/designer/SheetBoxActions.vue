<template>
    <div class="grid grid-cols-2 gap-3" data-sheet-box-actions>
        <Button full-width data-action="duplicate-box" @click="designer.duplicateSheetBox(page, index)">
            <i class="fas fa-clone"></i>
            <span>{{ t('Designer.Sheet.Actions.duplicate') }}</span>
        </Button>
        <Button danger full-width data-action="remove-box" @click="designer.removeSheetBox(page, index)">
            <i class="fas fa-trash-alt"></i>
            <span>{{ t('Designer.Sheet.Actions.remove') }}</span>
        </Button>
        <Button
            full-width
            :disabled="index >= count - 1"
            v-tooltip="t('Designer.Sheet.Actions.forward')"
            :aria-label="t('Designer.Sheet.Actions.forward')"
            data-action="box-forward"
            @click="designer.moveSheetBox(page, index, 1)"
        >
            <i class="fas fa-arrow-up"></i>
            <span>{{ t('Designer.Sheet.Actions.forward-short') }}</span>
        </Button>
        <Button
            full-width
            :disabled="index <= 0"
            v-tooltip="t('Designer.Sheet.Actions.back')"
            :aria-label="t('Designer.Sheet.Actions.back')"
            data-action="box-back"
            @click="designer.moveSheetBox(page, index, -1)"
        >
            <i class="fas fa-arrow-down"></i>
            <span>{{ t('Designer.Sheet.Actions.back-short') }}</span>
        </Button>
    </div>
</template>

<script setup lang="ts">
import Button from '@/components/ui/Button.vue';
import { vTooltip } from '@/directives/tooltip';
import { useDesignerStore } from '@/store/designer-store';
import { useI18n } from 'vue-i18n';

// The selected box's actions at the bottom of the drawer: a copy, remove (no confirmation: undo brings it back), and
// one place forward or back in drawing order (disabled at either end). `index` is the box's place in the stored
// boxes of `page`, `count` how many there are.
defineProps<{ page: number; index: number; count: number }>();
const { t } = useI18n();
const designer = useDesignerStore();
</script>
