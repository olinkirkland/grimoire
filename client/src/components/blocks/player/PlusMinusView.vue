<template>
    <div class="plus-minus-view flex flex-col items-start gap-4 w-full">
        <p v-if="block.prompt || block.example" class="plus-minus-view__prompt">
            <RichText v-if="block.prompt" tag="span" :text="block.prompt" :variable="variable" />
            <template v-if="block.prompt && block.example">{{ ' ' }}</template>
            <RichText
                v-if="block.example"
                tag="span"
                class="muted plus-minus-view__example"
                :text="block.example"
                :variable="variable"
            />
        </p>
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
    </div>
</template>

<script setup lang="ts">
// A "Pick and Reject" block: its prompt (the example after it in muted italics) over the options in an inset grid.
import type { PlusMinusBlock } from '@/blocks/plus-minus';
import PlusMinusList from '@/components/ui/PlusMinusList.vue';
import RichText from '@/components/ui/RichText.vue';
import { sourceOptions } from '@/utils/character/block-options';
import { withEffects } from '@/utils/character/effects';
import { record } from '@/utils/record';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useCharacterFields } from './use-field';
import { useVariables } from './use-variables';

const props = defineProps<{ block: PlusMinusBlock }>();
const { t } = useI18n();
const { fields, world, write } = useCharacterFields();
const variable = useVariables();

const items = computed(() =>
    world.value ? sourceOptions(props.block.source, world.value, withEffects(world.value, fields.value)) : []
);

const value = computed(() => {
    const stored = fields.value[props.block.bind];
    const sides = record(stored);
    const list = (key: string) => {
        const entry = sides?.[key];
        return Array.isArray(entry) ? entry.filter((item): item is string => typeof item === 'string') : [];
    };
    return { plus: list('plus'), minus: list('minus') };
});

function onChange(next: { plus: string[]; minus: string[] }) {
    write(props.block.bind, next.plus.length || next.minus.length ? next : undefined);
}
</script>

<style scoped lang="scss">
.plus-minus-view__example {
    font-style: italic;
}
</style>
