<template>
    <div class="choice flex flex-col gap-3 w-full">
        <p v-if="!options.length" class="muted">{{ t('Create.Choice.no-options') }}</p>
        <ul
            v-else
            class="choice__options"
            :class="isList ? 'choice__options--list panel' : ['grid gap-1', tileColumns]"
        >
            <li v-for="option in options" :key="option.id" class="choice__cell flex">
                <ToggleCard
                    :selected="selected.includes(option.id)"
                    :dimmed="atLimit && !selected.includes(option.id)"
                    class="choice__option"
                    :class="{ 'gap-6': isList }"
                    role="button"
                    tabindex="0"
                    :aria-pressed="selected.includes(option.id)"
                    @click="toggle(option)"
                    @keydown.enter.prevent="toggle(option)"
                    @keydown.space.prevent="toggle(option)"
                >
                    <strong class="choice__name">{{ option.label }}</strong>
                    <RichText
                        v-if="option.description"
                        :text="option.description"
                        :variable="variable"
                        class="choice__description secondary"
                        :class="{ 'mt-2': !isList }"
                    />
                </ToggleCard>
            </li>
        </ul>
    </div>
</template>

<script setup lang="ts">
import type { ChoiceBlock } from '@/blocks/choice';
import RichText from '@/components/ui/RichText.vue';
import ToggleCard from '@/components/ui/ToggleCard.vue';
import { sourceOptions, type BlockOption } from '@/utils/character/block-options';
import { withEffects } from '@/utils/character/effects';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { applyPayload } from './payload';
import { useCharacterFields, useStringListField } from './use-field';
import { useVariables } from './use-variables';

const props = defineProps<{ block: ChoiceBlock }>();
const { t } = useI18n();
const { fields, world, write } = useCharacterFields();
const variable = useVariables();
const answer = useStringListField(() => props.block.bind);

const options = computed(() =>
    world.value ? sourceOptions(props.block.source, world.value, withEffects(world.value, fields.value)) : []
);
/** The picked options. Text typed in a Text Input that shares the bind is an answer, but picks nothing here. */
const selected = computed(() =>
    props.block.pick === 1 ? answer.value.filter((id) => optionById(id) !== undefined) : answer.value
);
const isList = computed(() => props.block.design === 'list');
/** Tiles with descriptions are wider, so fewer fit side by side. */
const tileColumns = computed(() =>
    options.value.some((option) => option.description) ? 'choice__options--long' : 'choice__options--short'
);
const atLimit = computed(() => selected.value.length >= props.block.pick);

function optionById(id: string | undefined): BlockOption | undefined {
    return options.value.find((option) => option.id === id);
}

function toggle(option: BlockOption) {
    const current = selected.value;
    if (props.block.pick === 1) {
        const previous = optionById(current[0]);
        const next = current[0] === option.id ? undefined : option;
        applyPayload(fields.value, write, props.block.payloadTarget, previous?.payload, next?.payload);
        write(props.block.bind, next?.id);
        return;
    }
    if (current.includes(option.id)) {
        applyPayload(fields.value, write, props.block.payloadTarget, option.payload, undefined);
        write(
            props.block.bind,
            current.filter((id) => id !== option.id)
        );
    } else if (current.length < props.block.pick) {
        applyPayload(fields.value, write, props.block.payloadTarget, undefined, option.payload);
        write(props.block.bind, [...current, option.id]);
    }
}
</script>

<style scoped lang="scss">
.choice__options {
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

    // Tiles stand apart, each with its own border, selected or not
    &--short,
    &--long {
        .choice__option {
            border: 1px solid var(--option-edge);
            border-radius: var(--radius);
        }
    }

    // One ruled box with an option per row: the name at the left, the description at the right
    &--list {
        overflow: hidden;

        .choice__cell:not(:last-child) {
            border-bottom: 1px solid var(--surface-border);
        }

        .choice__option {
            flex-direction: row;
            align-items: baseline;
            justify-content: space-between;
            text-align: left;
        }

        .choice__name {
            flex: none;
            max-width: 40%;
        }

        .choice__description {
            text-align: right;
        }
    }
}

.choice__option:not(.selected) {
    background-color: var(--option-fill);

    &:hover:not(.dimmed) {
        background-color: var(--option-fill-hover);
    }
}

// Haunted City draws no edge around a tile, so a selected one gets the accent
[data-theme='haunted-city'] {
    .choice__options--short,
    .choice__options--long {
        .choice__option.selected {
            border-color: var(--primary);
        }
    }

    .choice__option:focus-visible {
        outline-color: var(--primary-dark);
    }
}
</style>
