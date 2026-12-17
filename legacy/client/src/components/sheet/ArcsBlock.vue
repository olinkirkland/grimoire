<template>
    <SheetSection class="arcs-block" :title="t('Sheet.Arcs.title')" :rule="t('Sheet.Arcs.rule')">
        <SheetField class="arcs-block__field" :label="t('Sheet.Arcs.group')"></SheetField>
        <SheetField class="arcs-block__field" :label="t('Sheet.Arcs.character')">
            <span v-for="(arc, i) in arcs" :key="i" class="arcs-block__arc">{{ arc }}</span>
        </SheetField>
    </SheetSection>
</template>

<script setup lang="ts">
import type Adventurer from '@/adventurer';
import { t } from '@/i18n/locale';
import { computed } from 'vue';
import SheetField from './SheetField.vue';
import SheetSection from './SheetSection.vue';

const props = defineProps<{ adventurer: Adventurer }>();

// The app's arcs step records character arcs; the group arc is agreed at the table and left blank
const arcs = computed(() => props.adventurer.arcs.map((arc) => arc.description).filter((arc) => arc.trim() !== ''));
</script>

<style scoped lang="scss">
.arcs-block__field {
    flex: 1;
    min-height: 0.5in;
}

.arcs-block__arc {
    display: block;
}
</style>
