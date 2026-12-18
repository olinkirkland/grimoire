<template>
    <RailListItem
        :label="label || t('Designer.Rail.untitled')"
        :current="current"
        tools
        :first="first"
        :last="last"
        select-action="select-step"
        @select="emit('select')"
        @rename="(name) => emit('rename', name)"
        @move="(delta) => emit('move', delta)"
        @remove="emit('remove')"
    />
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import RailListItem from './RailListItem.vue';

// One step in the designer's rail, on the shared rail row: its label (no number), with rename and move/remove
// tools under the name while it is the current step.
defineProps<{ label: string; current: boolean; first: boolean; last: boolean }>();
const emit = defineEmits<{ select: []; rename: [label: string]; move: [delta: number]; remove: [] }>();
const { t } = useI18n();
</script>
