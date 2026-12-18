<template>
    <RailListItem
        :label="label || t('Designer.Rail.untitled')"
        :current="current"
        handle
        :handle-label="t('Designer.Rail.drag')"
        select-action="select-step"
        @select="emit('select')"
    />
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import RailListItem from './RailListItem.vue';

// One step in the Steps list, on the shared rail row: its label (no number) and the ⋮ grip that drags it to a new
// place. Rename and remove live in the Step Properties panel.
defineProps<{ label: string; current: boolean }>();
const emit = defineEmits<{ select: [] }>();
const { t } = useI18n();
</script>
