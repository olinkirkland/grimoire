<template>
    <section class="sheet-section">
        <header class="sheet-section__bar" :class="{ 'sheet-section__bar--thin': !title }">
            <h2 v-if="title">{{ title }}</h2>
            <span v-if="rule" class="sheet-section__rule">{{ rule }}</span>
            <slot name="bar"></slot>
        </header>
        <div class="sheet-section__body">
            <slot></slot>
        </div>
    </section>
</template>

<script setup lang="ts">
defineProps<{
    /** Heading in the black bar; without one the bar is a thin rule, like the sheet's identity block. */
    title?: string;
    /** Small rule reminder on the right of the bar. */
    rule?: string;
}>();
</script>

<style scoped lang="scss">
.sheet-section {
    display: flex;
    flex-direction: column;
    background: var(--sheet-panel);
    border-radius: 0.06in;
    overflow: hidden;
}

.sheet-section__bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.1in;
    background: var(--sheet-black);
    color: white;
    padding: 0.04in 0.07in;
    min-height: 0.2in;

    h2 {
        font-family: var(--sheet-bar);
        font-weight: 700;
        font-size: 1.45em;
        line-height: 1;
        text-transform: uppercase;
        letter-spacing: 0.02em;
    }
}

.sheet-section__bar--thin {
    min-height: 0;
    padding: 0;
    height: 0.09in;
}

.sheet-section__rule {
    font-size: 0.82em;
    font-weight: bold;
    text-transform: uppercase;
    text-align: right;
}

.sheet-section__body {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 0.06in;
    padding: 0.07in;
}
</style>
