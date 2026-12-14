<template>
    <SheetSection class="identity-block">
        <div class="identity-block__grid">
            <SheetField class="identity-block__name" :label="t('Sheet.Identity.name')">{{
                adventurer.name
            }}</SheetField>
            <SheetField class="identity-block__player" :label="t('Sheet.Identity.player')">
                {{ adventurer.playerName }}
            </SheetField>
            <SheetField class="identity-block__features" :label="t('Sheet.Identity.features')">
                <span v-for="(feature, i) in features" :key="i" class="identity-block__feature">{{ feature }}</span>
            </SheetField>
        </div>
    </SheetSection>
</template>

<script setup lang="ts">
import type Adventurer from '@/adventurer';
import { t } from '@/i18n/locale';
import { computed } from 'vue';
import SheetField from './SheetField.vue';
import SheetSection from './SheetSection.vue';

const props = defineProps<{ adventurer: Adventurer }>();

const features = computed(() => props.adventurer.features.filter((feature) => feature.trim() !== ''));
</script>

<style scoped lang="scss">
.identity-block__grid {
    display: grid;
    grid-template-columns: 1.5fr 1fr;
    grid-template-rows: auto auto;
    gap: 0.07in;
}

.identity-block__name,
.identity-block__player {
    min-height: 0.36in;

    :deep(.sheet-field__value) {
        font-size: 1.35em;
    }
}

.identity-block__features {
    grid-column: 2;
    grid-row: 1 / span 2;
}

.identity-block__feature {
    display: block;
}
</style>
