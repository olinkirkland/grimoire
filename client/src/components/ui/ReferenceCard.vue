<template>
    <Card
        class="card--reference relative justify-between"
        :class="{ 'floating-reference-tip': props.floatingReferenceTip }"
    >
        <slot></slot>
        <div v-if="page > 0" class="reference-tip flex items-center justify-center gap-4">
            <i class="fas fa-book-open" :title="t('Reference.page', { page })"></i>
            <p class="muted">{{ t('Reference.page', { page }) }}</p>
        </div>
    </Card>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import Card from './Card.vue';

const { t } = useI18n();

const props = defineProps({
    page: {
        type: Number,
        default: 0
    },
    floatingReferenceTip: {
        type: Boolean,
        default: false
    }
});
</script>

<style lang="scss" scoped>
.card {
    flex-direction: row;
    gap: 1.2rem;
}

.floating-reference-tip > .reference-tip {
    position: absolute;
    padding: 2rem;
    top: 0;
    right: 0;
}

.reference-tip {
    i {
        font-size: 1.6rem;
        color: var(--primary);
        opacity: 0.2;
    }

    p {
        display: none;
        font-size: 1.2rem;
    }
}

// iPad
@media (max-width: 768px) {
    .card {
        flex-direction: column;

        .reference-tip {
            position: static;
            padding: unset;

            i {
                display: none;
            }

            p {
                display: block;
            }
        }
    }
}
</style>
