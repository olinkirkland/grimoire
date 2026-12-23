<template>
    <Card class="card--reference">
        <div class="reference-card__body w-full" :class="{ 'reference-card__body--row gap-1': row }">
            <!-- Beside running text, the margin centers the ribbon on the first line and keeps it within that line. -->
            <h5
                v-if="label"
                class="reference-card__ribbon"
                :class="[`reference-card__ribbon--${color ?? 'surface'}`, { 'mt-0.5': !row }]"
            >
                {{ label }}
            </h5>
            <slot></slot>
        </div>
    </Card>
</template>

<script setup lang="ts">
import Card from './Card.vue';

// A step's instructions. With a `label`, it opens with a notched ribbon (in the `color` family, `surface` by
// default) that the first line of text runs on from; without one, it is plain text on the card. With `row` the ribbon
// and the content share one centered row.
defineProps<{ label?: string; color?: 'primary' | 'secondary' | 'surface'; row?: boolean }>();
</script>

<style lang="scss" scoped>
// A plain block (not flex), so the floated ribbon sits on the first line and the text wraps after it
.reference-card__body {
    display: block;
}

.reference-card__ribbon {
    float: left;
    // Lined up by its margin or its row, not by the offset of a ribbon inside running text
    top: 0;
}

.reference-card__body--row {
    display: flex;
    align-items: center;

    .reference-card__ribbon {
        flex-shrink: 0;
    }
}

.reference-card__ribbon--primary {
    --badge-color: var(--primary);
}

.reference-card__ribbon--secondary {
    --badge-color: var(--secondary);
}

.reference-card__ribbon--surface {
    --badge-color: var(--surface-dark);
}
</style>
