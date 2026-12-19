<template>
    <button
        type="button"
        class="theme-card flex flex-col gap-4 p-6"
        :class="{ 'theme-card--selected': selected }"
        :data-theme="theme"
        :data-theme-card="theme"
        :aria-pressed="selected"
        @click="emit('select', theme)"
    >
        <span class="theme-card__specimen flex items-baseline gap-3" aria-hidden="true">
            <span class="theme-card__logo">Aa</span>
            <span class="theme-card__title">Aa</span>
            <span class="theme-card__body">Aa</span>
        </span>
        <span class="theme-card__name">{{ name }}</span>
        <span class="theme-card__dots flex" aria-hidden="true">
            <i v-for="token in DOTS" :key="token" :style="{ backgroundColor: `var(--${token})` }"></i>
        </span>
    </button>
</template>

<script setup lang="ts">
// A theme as a specimen (design/variations/themes.html, card 1): its logo, title and body fonts on its own
// background, its name, then its colours as overlapping circles. The card carries `data-theme`, so every token
// inside it is the theme's own. The selected card has an olive ring.
import type { ThemeId } from '@/utils/theme';

defineProps<{ theme: ThemeId; name: string; selected: boolean }>();
const emit = defineEmits<{ select: [theme: ThemeId] }>();

const DOTS = ['primary', 'primary-dark', 'secondary', 'secondary-dark', 'ink'];
</script>

<style scoped lang="scss">
.theme-card {
    width: 20rem;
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

// The ring is Grimwild Light's olive in every theme, as in the design
.theme-card--selected,
.theme-card--selected:focus-visible {
    outline-color: #717854;
}

.theme-card__specimen > span {
    color: var(--ink);
}

.theme-card__logo {
    font-family: var(--logo);
    font-size: 3.6rem;
    line-height: 1;
}

.theme-card__title {
    font-family: var(--title);
    font-weight: 700;
    font-size: 2.6rem;
}

.theme-card__body {
    font-family: var(--body);
    font-size: 2rem;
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

    & + i {
        margin-left: -0.8rem;
    }
}
</style>
