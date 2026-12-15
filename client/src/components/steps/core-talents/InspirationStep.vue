<template>
    <StepFrame>
        <ReferenceCard :page="54" floating-reference-tip>
            <div>
                <h2>{{ t('Step.Core-talent.heading') }}</h2>
                <h3>◈ {{ t(`Step.Inspiration.title`) }}</h3>
                <p v-html="t(`Step.Inspiration.description`)"></p>
                <Card class="growth mt-4">
                    <p>
                        <strong>{{ t('Step.Core-talent.growth') }}</strong
                        >: {{ t('Step.Inspiration.growth') }}
                    </p>
                </Card>
            </div>
        </ReferenceCard>
        <Card class="song-composition">
            <p v-html="t('Step.Inspiration.instructions')"></p>
            <TableGroup>
                <TableCard :title="t('Step.Inspiration.Style.name')" :items="bardsongData.style">
                    <template #item="{ item }">
                        <span class="ellipsis text-center">{{ t(`Step.Inspiration.Style.${item}`) }}</span>
                    </template>
                </TableCard>
                <TableCard :title="t('Step.Inspiration.Tune.name')" :items="bardsongData.tune">
                    <template #item="{ item }">
                        <span class="ellipsis text-center">{{ t(`Step.Inspiration.Tune.${item}`) }}</span>
                    </template>
                </TableCard>
                <TableCard :title="t('Step.Inspiration.Impact.name')" :items="bardsongData.impact">
                    <template #item="{ item }">
                        <span class="ellipsis text-center">{{ t(`Step.Inspiration.Impact.${item}`) }}</span>
                    </template>
                </TableCard>
            </TableGroup>
            <p class="song-examples" v-html="t('Step.Inspiration.examples')"></p>
        </Card>
        <Card>
            <p v-html="t('Step.Inspiration.Bardic-instrument.instructions')"></p>
            <TableGroup>
                <TableCard
                    v-for="(category, categoryKey) in bardicInstrumentsData"
                    :key="categoryKey"
                    :title="t(`Step.Inspiration.Bardic-instrument.${categoryKey}`)"
                    :items="category"
                >
                    <template #item="{ item }">
                        <span
                            class="ellipsis text-center instrument-item"
                            @click="
                                adventurer.talentsData[Step.INSPIRATION].bardicInstrument = t(
                                    `Step.Inspiration.Bardic-instrument.${item}`
                                )
                            "
                        >
                            {{ t(`Step.Inspiration.Bardic-instrument.${item}`) }}
                        </span>
                    </template>
                </TableCard>
            </TableGroup>
            <InputGroup
                v-model="adventurer.talentsData[Step.INSPIRATION].bardicInstrument"
                class="bardic-instrument-input"
                :placeholder="t('Step.Inspiration.Bardic-instrument.placeholder')"
            >
                <i class="fas fa-music"></i>
                <span>{{ t('Step.Inspiration.Bardic-instrument.label') }}</span>
            </InputGroup>
        </Card>
    </StepFrame>
</template>

<script setup lang="ts">
import type { AdventurerWithTalent } from '@/adventurer';
import bardicInstrumentsData from '@/assets/data/bardic-instruments.json';
import bardsongData from '@/assets/data/bardsong.json';
import { t } from '@/i18n/locale';
import { Step } from '@/step';

const props = defineProps({
    adventurer: {
        type: Object as () => AdventurerWithTalent<'inspiration'>,
        required: true
    }
});
</script>

<style scoped lang="scss">
:deep(.card--reference h2) {
    font-style: italic;
    color: var(--surface-alt);
}

.card.growth {
    background-color: var(--surface);
}

.instrument-item {
    cursor: pointer;
}

@media (max-width: 768px) {
    :deep(.bardic-instrument-input span) {
        display: none;
    }
}
</style>
