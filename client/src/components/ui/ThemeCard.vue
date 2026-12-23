<template>
    <button
        type="button"
        class="theme-card flex flex-col gap-3 p-4"
        :class="{ 'theme-card--selected': selected }"
        :data-theme="theme"
        :data-theme-card="theme"
        :aria-pressed="selected"
        @click="emit('select', theme)"
    >
        <span class="theme-card__name">{{ name }}</span>
        <span class="theme-card__dots flex" aria-hidden="true">
            <i
                v-for="(token, index) in DOTS"
                :key="token"
                :class="{ '-ml-3': index > 0 }"
                :style="{ backgroundColor: `var(--${token})` }"
            ></i>
        </span>
    </button>
</template>

<script setup lang="ts">
// A theme as a tile: its name, then its colors as overlapping circles, on its own background. The card carries `data-theme`, so every token
// inside it is the theme's own. The selected card has an olive ring.
import type { ThemeId } from '@/utils/theme';

defineProps<{ theme: ThemeId; name: string; selected: boolean }>();
const emit = defineEmits<{ select: [theme: ThemeId] }>();

const DOTS = ['primary', 'primary-dark', 'secondary', 'secondary-dark', 'ink'];
</script>

<style scoped lang="scss">
.theme-card {
    min-width: 0;
    text-align: left;
    cursor: pointer;
    background-color: var(--background);
    border: 1px solid var(--surface-border);
    border-radius: var(--radius);
    outline: 2px solid transparent;
    outline-offset: 2px;

    &:focus-visible {
        outline-color: var(--primary-dark);
    }
}

// Haunted City's own pale focus ring would vanish on the light panel the cards sit on
.theme-card[data-theme='haunted-city']:focus-visible {
    outline-color: #5c614b;
}

// The ring is Grimwild Light's olive in every theme, as in the design
.theme-card.theme-card--selected,
.theme-card.theme-card--selected:focus-visible {
    outline-color: #717854;
}

.theme-card__name {
    font-family: var(--title);
    font-weight: 700;
    color: var(--secondary-dark);
}

.theme-card__dots i {
    width: 2.4rem;
    height: 2.4rem;
    border-radius: 50%;
    border: 2px solid var(--background);
}
</style>
