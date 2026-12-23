<template>
    <TalentIcon
        v-if="item.kind === 'talent'"
        :core="item.core"
        :label="t(item.core ? 'Create.Talents.core-talent' : 'Create.Talents.talent')"
    />
    <i
        v-else
        :class="item.kind === 'path' ? 'fas fa-route' : 'fas fa-shapes'"
        role="img"
        :aria-label="t(`Designer.Data.kind.${item.kind}`)"
        v-tooltip="t(`Designer.Data.kind.${item.kind}`)"
    ></i>
</template>

<script setup lang="ts">
import { vTooltip } from '@/directives/tooltip';
import TalentIcon from '@/components/ui/TalentIcon.vue';
import type { DataItem } from '@/utils/designer/designer-data';
import { useI18n } from 'vue-i18n';

// The icon of a Data item's kind: a path, a talent (core or not) or a list.
defineProps<{ item: DataItem }>();
const { t } = useI18n();
</script>
