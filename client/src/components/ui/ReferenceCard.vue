<template>
    <Card class="card--reference">
        <div class="reference-card__body w-full">
            <h5 class="reference-card__ribbon">{{ label || t('Reference.guide') }}</h5>
            <slot></slot>
        </div>
    </Card>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import Card from './Card.vue';

// A step's instructions. It always opens with a notched ribbon ("Guide", or the given label) that the
// first line of text runs on from, so every reference card starts the same way.
defineProps<{ label?: string }>();
const { t } = useI18n();
</script>

<style lang="scss" scoped>
// A plain block (not flex), so the floated ribbon sits on the first line and the text wraps after it
.reference-card__body {
    display: block;
}

.reference-card__ribbon {
    float: left;
    margin-top: 0.2rem; // centres the 2rem ribbon on the first 2.24rem line
}
</style>
