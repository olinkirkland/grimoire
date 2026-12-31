<template>
    <div class="choice flex flex-col gap-3 w-full">
        <p v-if="!options.length" class="muted">{{ t('Create.Choice.no-options') }}</p>
        <ul
            v-else
            class="choice__options grid"
            :class="
                hasPaths
                    ? 'choice__options--paths gap-6.5'
                    : hasText
                      ? 'choice__options--long panel'
                      : 'choice__options--short panel'
            "
        >
            <li
                v-for="option in options"
                :key="option.id"
                class="choice__cell flex"
                :class="{ '-mr-px -mb-px': !hasPaths }"
            >
                <PathCard
                    v-if="option.path"
                    :name="option.label"
                    :tagline="option.subtitle"
                    :description="option.description"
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
                    <small v-if="option.subtitle"
                        ><em>{{ option.subtitle }}</em></small
                    >
                    <RichText v-if="option.description" :text="option.description" class="secondary mt-2" />
                </ToggleCard>
            </li>
        </ul>
        <TextInput
            v-if="block.allowCustom && block.pick === 1"
            class="w-full"
            answer
            :label="t('Create.Choice.custom')"
            :value="customValue"
            :placeholder="t('Create.Choice.custom-placeholder')"
            @update="onCustom($event ?? '')"
        />
    </div>
</template>

<script setup lang="ts">
import type { ChoiceBlock } from '@/blocks/choice';
import PathCard from '@/components/ui/PathCard.vue';
import RichText from '@/components/ui/RichText.vue';
import TextInput from '@/components/ui/TextInput.vue';
import ToggleCard from '@/components/ui/ToggleCard.vue';
import { sourceOptions, type BlockOption } from '@/utils/character/block-options';
import { withEffects } from '@/utils/character/effects';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { applyPayload } from './payload';
import { useCharacterFields, useStringListField } from './use-field';

const props = defineProps<{ block: ChoiceBlock }>();
const { t } = useI18n();
const { fields, world, write } = useCharacterFields();
const selected = useStringListField(() => props.block.bind);

const options = computed(() =>
    world.value ? sourceOptions(props.block.source, world.value, withEffects(world.value, fields.value)) : []
);
const hasText = computed(() => options.value.some((option) => option.description));
const atLimit = computed(() => selected.value.length >= props.block.pick);
const hasPaths = computed(() => options.value.some((option) => option.path));

/** The answer when it is the player's own words rather than one of the options. */
const customValue = computed(() => {
    const [value] = selected.value;
    return value !== undefined && !options.value.some((option) => option.id === value) ? value : '';
});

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

function onCustom(text: string) {
    applyPayload(fields.value, write, props.block.payloadTarget, optionById(selected.value[0])?.payload, undefined);
    write(props.block.bind, text);
}
</script>

<style scoped lang="scss">
.choice__options {
    // Paths keep their own gapped grid; ledger variants below are one ruled box.
    &--paths {
        grid-template-columns: repeat(2, minmax(0, 1fr));

        @media (max-width: 767px) {
            grid-template-columns: minmax(0, 1fr);
        }
    }

    &--short,
    &--long {
        overflow: hidden;

        // Each cell draws its right and bottom rule and overhangs its track by 1px, so the
        // box clips the outer ones and a partly filled last row still looks right.
        .choice__cell {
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

// Haunted City: separate cards instead of one ruled box
[data-theme='haunted-city'] {
    .choice__options--short,
    .choice__options--long {
        gap: 0.8rem;
        border: none;
        background: none;
        overflow: visible;

        .choice__cell {
            margin: 0;
            border: none;
        }

        .choice__option {
            border: 1px solid var(--option-edge);
            border-radius: var(--radius);
            background-color: var(--option-fill);

            &:hover:not(.dimmed, .selected) {
                background-color: var(--option-fill-hover);
            }

            &.selected {
                border-color: var(--primary);
                background-color: var(--primary-light);
            }

            // Separate cards have room for the usual ring, so not the inset one of a ruled cell
            &:focus-visible {
                outline-color: var(--primary-dark);
                outline-offset: 2px;
            }
        }
    }
}
</style>
