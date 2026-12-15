<template>
    <StepFrame>
        <ReferenceCard :page="talent?.page" floating-reference-tip>
            <div>
                <h2>{{ t('Step.Talents.talent-by-path', { path: t('Step.Path.Swashbuckler.name') }) }}</h2>
                <h3>⬦ {{ t('Step.The-legend-of.title') }}</h3>
                <p v-html="t('Step.Talents.The-legend-of.description')"></p>
            </div>
        </ReferenceCard>
        <Card class="legend-name">
            <p v-html="t('Step.The-legend-of.instructions')"></p>
            <InputGroup
                v-model="adventurer.talentsData[Step.THE_LEGEND_OF].name"
                :placeholder="t('Step.The-legend-of.Name.placeholder')"
            >
                {{ t('Step.The-legend-of.Name.label') }}
                <template #append>
                    <Button @click="adventurer.talentsData[Step.THE_LEGEND_OF].name = randomName()">
                        <i class="fas fa-magic"></i>
                    </Button>
                </template>
            </InputGroup>
            <TableGroup>
                <TableCard
                    v-for="(words, column) in legendNamesData"
                    :key="column"
                    :title="t(`Step.The-legend-of.Columns.${column}`)"
                    :items="words"
                >
                    <template #item="{ item }">
                        <span class="ellipsis text-center">{{ t(`Step.The-legend-of.Words.${item}`) }}</span>
                    </template>
                </TableCard>
            </TableGroup>
        </Card>
    </StepFrame>
</template>

<script setup lang="ts">
import type { AdventurerWithTalent } from '@/adventurer';
import legendNamesData from '@/assets/data/legend-names.json';
import talentDefinitionsData from '@/assets/data/talents.json';
import { t } from '@/i18n/locale';
import { Step } from '@/step';
import { capitalizeFirstLetter } from '@/utils/string-util';

const props = defineProps({
    adventurer: {
        type: Object as () => AdventurerWithTalent<'the-legend-of'>,
        required: true
    }
});

const talent = talentDefinitionsData.find((talent) => talent.id === Step.THE_LEGEND_OF);

const pick = (items: string[]): string => items[Math.floor(Math.random() * items.length)];

/** One word from the crucible's left side (playful, witty, mysterious) and one from its right. */
function randomName(): string {
    const { playful, witty, mysterious, abstract, animal, trade } = legendNamesData;
    return t('Step.The-legend-of.template', {
        left: capitalizeFirstLetter(t(`Step.The-legend-of.Words.${pick([...playful, ...witty, ...mysterious])}`)),
        right: capitalizeFirstLetter(t(`Step.The-legend-of.Words.${pick([...abstract, ...animal, ...trade])}`))
    });
}
</script>

<style scoped lang="scss">
:deep(.card--reference h2) {
    font-style: italic;
    color: var(--surface-alt);
}
</style>
