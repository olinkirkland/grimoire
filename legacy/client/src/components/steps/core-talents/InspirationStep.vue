<template>
    <StepFrame>
        <ReferenceCard :page="57" floating-reference-tip>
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
        </Card>
        <Card>
            <p v-html="t('Step.Inspiration.Method.instructions')"></p>
            <PickList
                :items="inspirationMethodsData"
                :selected-items="inspiration.methods ?? []"
                :not-selected-items="inspiration.learningMethods ?? []"
                @update:selected-items="inspiration.methods = $event"
                @update:not-selected-items="inspiration.learningMethods = $event"
                not-selected-icon="fas fa-adjust"
                :label-function="(method: string) => t(`Step.Inspiration.Method.${method}`)"
            />
            <InputGroup
                v-model="inspiration.bardicInstrument"
                class="own-method-input"
                :placeholder="t('Step.Inspiration.Method.placeholder')"
            >
                <i class="fas fa-music"></i>
                <span>{{ t('Step.Inspiration.Method.label') }}</span>
            </InputGroup>
        </Card>
    </StepFrame>
</template>

<script setup lang="ts">
import type { AdventurerWithTalent } from '@/adventurer';
import bardsongData from '@/assets/data/bardsong.json';
import inspirationMethodsData from '@/assets/data/inspiration-methods.json';
import { t } from '@/i18n/locale';
import { Step } from '@/step';
import { computed } from 'vue';

const props = defineProps({
    adventurer: {
        type: Object as () => AdventurerWithTalent<'inspiration'>,
        required: true
    }
});

const inspiration = computed(() => props.adventurer.talentsData[Step.INSPIRATION]);
// Saves made before the Community Edition text have no inspiration methods yet
inspiration.value.methods ??= [];
inspiration.value.learningMethods ??= [];
</script>

<style scoped lang="scss">
:deep(.card--reference h2) {
    font-style: italic;
    color: var(--surface-alt);
}

.card.growth {
    background-color: var(--surface);
}

@media (max-width: 768px) {
    :deep(.own-method-input span) {
        display: none;
    }
}
</style>
