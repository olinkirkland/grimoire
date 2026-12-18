<template>
    <RailListItem
        :label="shownName"
        :current="current"
        indent
        aria-current="page"
        :aria-label="t('Designer.Rail.talent-page', { talent: shownName })"
        select-action="select-talent-page"
        data-rail-talent-page
        @select="emit('select')"
    >
        <template #icon><TalentIcon :core="core" /></template>
    </RailListItem>
</template>

<script setup lang="ts">
import TalentIcon from '@/components/ui/TalentIcon.vue';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import RailListItem from './RailListItem.vue';

// A talent's page in the step rail: indented under the step holding the talent picker, marked with the talent or
// core-talent diamond like the player's step row. It can be selected, not reordered (its place follows the talent).
const props = defineProps<{ name: string; core: boolean; current: boolean }>();
const emit = defineEmits<{ select: [] }>();
const { t } = useI18n();
const shownName = computed(() => props.name || t('Designer.Catalog.untitled-talent'));
</script>
