<template>
    <div
        class="path-card flex"
        :class="{ 'path-card--selected': selected }"
        role="button"
        tabindex="0"
        :aria-pressed="selected"
        @click="emit('toggle')"
        @keydown.enter.prevent="emit('toggle')"
        @keydown.space.prevent="emit('toggle')"
    >
        <div class="path-card__plate flex flex-col items-center grow gap-2.5 p-6.5">
            <h1 class="path-card__name">{{ name }}</h1>
            <p v-if="tagline" class="path-card__tagline">{{ tagline }}</p>
            <p class="path-card__ornament" aria-hidden="true">⬥⬥⬥</p>
            <p v-if="description" class="path-card__description">{{ description }}</p>
            <p v-if="coreTalent" class="path-card__core mt-auto flex gap-2 items-center">
                <TalentIcon core />
                <span>{{ coreTalent }}</span>
            </p>
        </div>
    </div>
</template>

<script setup lang="ts">
import TalentIcon from './TalentIcon.vue';

// A path as a book plate: a card inside a framing rule, centered, with the core talent at the foot.
// Presentational: it only reports a click or Enter/Space as `toggle`.
defineProps<{
    name: string;
    /** Other names for the path ("Blademaster, Warrior, Sergeant"). */
    tagline?: string;
    description?: string;
    /** Name of the path's core talent. */
    coreTalent?: string;
    selected?: boolean;
}>();
const emit = defineEmits<{ toggle: [] }>();
</script>

<style scoped lang="scss">
.path-card {
    padding: 0.6rem;
    border-radius: var(--radius);
    background: var(--option-fill);
    border: 1px solid var(--option-edge);
    box-shadow: var(--shadow-sm);
    cursor: pointer;
    text-align: center;
    transition: box-shadow 0.2s ease-in-out;

    &:hover:not(.path-card--selected) {
        background: var(--option-fill-hover);
    }

    &__plate {
        border: 1px solid var(--surface-border);
        border-radius: 0.3rem;
    }

    &__tagline {
        font-style: italic;
        color: var(--surface-dark);
    }

    &__ornament {
        color: var(--surface-dark);
        font-size: 1.2rem;
        letter-spacing: 0.6rem;
    }

    &__core {
        padding: 0.4rem 1rem;
        border-radius: var(--radius);
        background: var(--overlay);
    }

    &--selected {
        transition: none;
        box-shadow: none;
        background: var(--primary-light);
        border-color: var(--primary);
        color: var(--primary-dark);

        .path-card__plate {
            border-color: var(--primary);
        }
        .path-card__tagline {
            color: var(--primary);
        }
        .path-card__ornament {
            color: var(--primary-dark);
        }
    }
}
</style>
