<template>
    <li class="talent-row flex items-center ml-6" :class="{ 'talent-row--current': current }" data-rail-talent-page>
        <button
            class="talent-row__select flex items-center gap-2 grow px-1.5 py-1.5 overflow-hidden"
            :aria-current="current ? 'page' : undefined"
            :aria-label="t('Designer.Rail.talent-page', { talent: shownName })"
            data-action="select-talent-page"
            @click="emit('select')"
        >
            <TalentIcon :core="core" />
            <span class="talent-row__label">{{ shownName }}</span>
        </button>
    </li>
</template>

<script setup lang="ts">
import TalentIcon from '@/components/ui/TalentIcon.vue';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

// A talent's page in the step rail: indented under the step holding the talent picker, marked with the talent or
// core-talent diamond like the player's step row. It can be selected, not reordered (its place follows the talent).
const props = defineProps<{ name: string; core: boolean; current: boolean }>();
const emit = defineEmits<{ select: [] }>();
const { t } = useI18n();
const shownName = computed(() => props.name || t('Designer.Catalog.untitled-talent'));
</script>

<style scoped lang="scss">
.talent-row {
    font-size: 1.4rem;
    border-radius: var(--radius);
    border: 1px solid transparent;
    color: var(--surface-dark);

    &:hover {
        background-color: var(--overlay);
    }
}

.talent-row--current {
    background-color: var(--primary-light);
    border-color: var(--primary);
    color: var(--primary-dark);

    &:hover {
        background-color: var(--primary-light);
    }
}

.talent-row__select {
    text-align: left;
    color: inherit;
}

.talent-row__label {
    white-space: nowrap;
    text-overflow: ellipsis;
    overflow: hidden;
}
</style>
