<template>
    <div class="choice flex flex-col gap-3 w-full">
        <h4 v-if="block.label" class="choice__label">{{ block.label }}</h4>
        <p v-if="!options.length" class="muted">{{ t('Create.Choice.no-options') }}</p>
        <ul
            v-else
            class="choice__options grid"
            :class="hasPaths ? 'choice__options--paths' : hasText ? 'choice__options--long' : 'choice__options--short'"
        >
            <li v-for="option in options" :key="option.id" class="choice__cell flex">
                <PathCard
                    v-if="option.path"
                    :name="option.label"
                    :also="option.subtitle"
                    :description="option.text"
                    :core-talent="option.path.coreTalent"
                    :selected="selected.includes(option.id)"
                    class="choice__option h-full w-full"
                    @toggle="toggle(option)"
                />
                <ToggleCard
                    v-else
                    :selected="selected.includes(option.id)"
                    :dimmed="atLimit && !selected.includes(option.id)"
                    class="choice__option"
                    role="button"
                    tabindex="0"
                    :aria-pressed="selected.includes(option.id)"
                    @click="toggle(option)"
                    @keydown.enter.prevent="toggle(option)"
                    @keydown.space.prevent="toggle(option)"
                >
                    <strong class="choice__name">{{ option.label }}</strong>
                    <em v-if="option.subtitle">{{ option.subtitle }}</em>
                    <RichText v-if="option.text" :text="option.text" class="choice__text mt-2" />
                </ToggleCard>
            </li>
        </ul>
        <InputGroup
            v-if="block.allowCustom && block.pick === 1"
            :model-value="customValue"
            :placeholder="t('Create.Choice.custom-placeholder')"
            @update:model-value="onCustom"
        >
            <span>{{ t('Create.Choice.custom') }}</span>
        </InputGroup>
    </div>
</template>

<script setup lang="ts">
import type { ChoiceBlock } from '@/blocks/choice';
import InputGroup from '@/components/ui/InputGroup.vue';
import PathCard from '@/components/ui/PathCard.vue';
import RichText from '@/components/ui/RichText.vue';
import ToggleCard from '@/components/ui/ToggleCard.vue';
import { filterOptions, sourceOptions, type BlockOption } from '@/utils/block-options';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { applyPayload } from './payload';
import { useCharacterFields, useStringListField } from './use-field';

const props = defineProps<{ block: ChoiceBlock }>();
const { t } = useI18n();
const { fields, world, write } = useCharacterFields();
const selected = useStringListField(() => props.block.bind);

const allOptions = computed(() => (world.value ? sourceOptions(props.block.source, world.value, fields.value) : []));
const options = computed(() =>
    filterOptions(allOptions.value, props.block.filterBy ? fields.value[props.block.filterBy] : undefined)
);
const hasText = computed(() => options.value.some((option) => option.text));
const atLimit = computed(() => selected.value.length >= props.block.pick);
const hasPaths = computed(() => options.value.some((option) => option.path));

/** The answer when it is the player's own words rather than one of the options. */
const customValue = computed(() => {
    const [value] = selected.value;
    return value !== undefined && !allOptions.value.some((option) => option.id === value) ? value : '';
});

function optionById(id: string | undefined): BlockOption | undefined {
    return allOptions.value.find((option) => option.id === id);
}

function toggle(option: BlockOption) {
    const current = selected.value;
    if (props.block.pick === 1) {
        const previous = optionById(current[0]);
        const next = current[0] === option.id ? undefined : option;
        applyPayload(fields.value, write, previous?.payload, next?.payload);
        write(props.block.bind, next?.id);
        return;
    }
    if (current.includes(option.id)) {
        applyPayload(fields.value, write, option.payload, undefined);
        write(
            props.block.bind,
            current.filter((id) => id !== option.id)
        );
    } else if (current.length < props.block.pick) {
        applyPayload(fields.value, write, undefined, option.payload);
        write(props.block.bind, [...current, option.id]);
    }
}

function onCustom(text: string) {
    applyPayload(fields.value, write, optionById(selected.value[0])?.payload, undefined);
    write(props.block.bind, text);
}
</script>

<style scoped lang="scss">
.choice__label {
    text-align: left;
}

.choice__options {
    // Paths keep their own gapped grid; ledger variants below are one ruled box.
    &--paths {
        gap: 1.6rem;
        grid-template-columns: repeat(2, minmax(0, 1fr));

        @media (max-width: 767px) {
            grid-template-columns: minmax(0, 1fr);
        }
    }

    &--short,
    &--long {
        gap: 0;
        border: 1px solid var(--surface-border);
        border-radius: var(--radius);
        background-color: var(--background);
        overflow: hidden;

        // Each cell draws its right and bottom rule and overhangs its track by 1px, so the
        // box clips the outer ones and a partly filled last row still looks right.
        .choice__cell {
            margin: 0 -1px -1px 0;
            border-right: 1px solid var(--surface-border);
            border-bottom: 1px solid var(--surface-border);
        }
    }

    &--short {
        grid-template-columns: repeat(4, minmax(0, 1fr));

        @media (max-width: 767px) {
            grid-template-columns: repeat(2, minmax(0, 1fr));
        }
    }

    &--long {
        grid-template-columns: repeat(2, minmax(0, 1fr));

        @media (max-width: 767px) {
            grid-template-columns: minmax(0, 1fr);
        }
    }
}

.choice__option {
    text-align: center;
}

.choice__text {
    font-size: 1.4rem;
}
</style>
