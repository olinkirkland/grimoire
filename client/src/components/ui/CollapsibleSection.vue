<template>
    <section class="collapsible-section flex flex-col gap-2" :data-collapsible="open ? 'open' : 'closed'">
        <div class="flex items-center gap-1">
            <button
                v-if="$slots.header"
                v-tooltip="toggleLabel"
                type="button"
                class="collapsible-section__toggle flex items-center justify-center flex-none"
                :aria-expanded="open ? 'true' : 'false'"
                :aria-controls="bodyId"
                :aria-label="toggleLabel"
                data-collapsible-toggle
                @click="open = !open"
            >
                <i class="fas" :class="open ? 'fa-chevron-down' : 'fa-chevron-right'" aria-hidden="true"></i>
            </button>
            <button
                v-else
                type="button"
                class="collapsible-section__toggle flex items-center gap-3 px-1"
                :class="{ 'collapsible-section__toggle--wide grow px-3': wide }"
                :aria-expanded="open ? 'true' : 'false'"
                :aria-controls="bodyId"
                data-collapsible-toggle
                @click="open = !open"
            >
                <i class="fas" :class="open ? 'fa-chevron-down' : 'fa-chevron-right'" aria-hidden="true"></i>
                <span class="collapsible-section__title">{{ heading }}</span>
            </button>
            <slot name="header"></slot>
        </div>
        <div v-show="open" :id="bodyId" class="collapsible-section__body pl-7">
            <slot></slot>
        </div>
    </section>
</template>

<script setup lang="ts">
import { vTooltip } from '@/directives/tooltip';
import { computed, ref, useId } from 'vue';
import { useI18n } from 'vue-i18n';

// A folder-like section: a chevron that shows or hides its body (indented). Without a `header` slot the chevron and
// `heading` make one toggle button; with one, the chevron is its own button (named "Show/Hide <heading>") and the slot,
// such as a checkbox, sits beside it. Starts open unless `collapsed`. `wide` (without a header slot) makes the toggle a
// full-width row.
const props = defineProps<{ heading: string; collapsed?: boolean; wide?: boolean }>();
const { t } = useI18n();
const bodyId = useId();
const open = ref(!props.collapsed);
const toggleLabel = computed(() =>
    t(open.value ? 'Collapsible.collapse' : 'Collapsible.expand', { name: props.heading })
);
</script>

<style scoped lang="scss">
.collapsible-section__toggle {
    min-width: 2.8rem;
    height: 2.8rem;
    background: transparent;
    color: var(--surface-dark);
    border-radius: var(--radius);
    cursor: pointer;

    i {
        width: 1.2rem;
        font-size: 1.2rem;
    }

    &:hover {
        color: var(--primary-dark);
        background: var(--overlay);
    }

    &:focus {
        outline: none;
    }

    &:focus-visible {
        outline: 2px solid var(--primary-dark);
        outline-offset: 2px;
    }
}

.collapsible-section__toggle--wide {
    height: 3.6rem;
    background: var(--overlay);
    border: 1px solid var(--surface-border);
}

.collapsible-section__title {
    font-size: 1.4rem;
    font-weight: 700;
    color: var(--ink);
}
</style>
