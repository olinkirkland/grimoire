<template>
    <Card class="talent-card" :class="{ 'talent-card--chosen': chosen, 'talent-card--unavailable': unavailable }">
        <header class="flex items-start justify-between gap-4 w-full">
            <div class="flex flex-col">
                <strong class="talent-card__name">{{ talent.name }}</strong>
                <span class="muted talent-card__meta">
                    {{ pathName }}<template v-if="talent.core"> · {{ t('Create.Talents.core') }}</template>
                    <template v-if="talent.page"> · {{ t('Reference.page', { page: talent.page }) }}</template>
                </span>
            </div>
            <slot name="action"></slot>
        </header>
        <RichText :text="talent.text" class="talent-card__text" />
        <p v-if="talent.growth" class="talent-card__growth">
            <strong>{{ t('Create.Talents.growth') }}</strong> <RichText :text="talent.growth" tag="span" />
        </p>
        <div v-if="talent.trackers?.length" class="flex flex-wrap gap-4">
            <TrackerView v-for="(tracker, index) in talent.trackers" :key="index" :block="tracker" />
        </div>
    </Card>
</template>

<script setup lang="ts">
import Card from '@/components/ui/Card.vue';
import RichText from '@/components/ui/RichText.vue';
import type { Talent } from '@/schema/world';
import { useI18n } from 'vue-i18n';
import TrackerView from './TrackerView.vue';

/** `unavailable`: its prerequisites aren't met, so its name and source are dimmed. */
defineProps<{ talent: Talent; pathName: string; chosen?: boolean; unavailable?: boolean }>();
const { t } = useI18n();
</script>

<style scoped lang="scss">
.talent-card__name {
    font-size: 2rem;
    color: var(--primary-alt);
}

.talent-card__meta,
.talent-card__growth,
.talent-card__growth * {
    font-size: 1.3rem;
}

.talent-card--unavailable .talent-card__name,
.talent-card--unavailable .talent-card__meta {
    opacity: 0.4;
}

.talent-card--chosen {
    border-color: var(--primary);
}
</style>
