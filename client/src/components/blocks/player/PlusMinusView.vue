<template>
    <Card class="plus-minus-view">
        <h4 v-if="block.label" class="plus-minus-view__label">{{ block.label }}</h4>
        <PlusMinusList
            :items="items"
            :plus="value.plus"
            :minus="value.minus"
            :plus-max="block.plus"
            :minus-max="block.minus"
            :plus-label="block.plusLabel ?? t('Create.PlusMinus.plus')"
            :minus-label="block.minusLabel ?? t('Create.PlusMinus.minus')"
            :none-label="t('Create.PlusMinus.none')"
            @change="onChange"
        />
    </Card>
</template>

<script setup lang="ts">
// One card per question: its label and tallies over the options in an inset grid.
import type { PlusMinusBlock } from '@/blocks/plus-minus';
import Card from '@/components/ui/Card.vue';
import PlusMinusList from '@/components/ui/PlusMinusList.vue';
import { sourceOptions } from '@/utils/block-options';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useCharacterFields } from './use-field';

const props = defineProps<{ block: PlusMinusBlock }>();
const { t } = useI18n();
const { fields, world, write } = useCharacterFields();

const items = computed(() => (world.value ? sourceOptions(props.block.source, world.value, fields.value) : []));

const value = computed(() => {
    const stored = fields.value[props.block.bind];
    const record = typeof stored === 'object' && stored !== null && !Array.isArray(stored) ? stored : {};
    const list = (key: string) => {
        const entry = (record as Record<string, unknown>)[key];
        return Array.isArray(entry) ? entry.filter((item): item is string => typeof item === 'string') : [];
    };
    return { plus: list('plus'), minus: list('minus') };
});

function onChange(next: { plus: string[]; minus: string[] }) {
    write(props.block.bind, next.plus.length || next.minus.length ? next : undefined);
}
</script>

<style scoped lang="scss">
.plus-minus-view__label {
    text-align: left;
}
</style>
