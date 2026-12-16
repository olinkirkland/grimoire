<template>
    <StepFrame>
        <ReferenceCard :page="talent?.page" floating-reference-tip>
            <div>
                <h2>{{ t('Step.Talents.talent-by-path', { path: t('Step.Path.Witch.name') }) }}</h2>
                <h3>⬦ {{ t('Step.Bailiwick.title') }}</h3>
                <p v-html="t('Step.Talents.Bailiwick.description')"></p>
            </div>
        </ReferenceCard>
        <Card class="bailiwick-word">
            <p v-html="t('Step.Bailiwick.Word.instructions')"></p>
            <ul class="words w-full grid grid-cols-6 gap-2.5 max-md:grid-cols-3">
                <ToggleCard
                    v-for="word in wordsOfPowerData"
                    :key="word"
                    @click="data.word = data.word === word ? '' : word"
                    :selected="data.word === word"
                >
                    <em>{{ t(`Step.Hidden-magic.Words.${word}`) }}</em>
                </ToggleCard>
            </ul>
        </Card>
        <Card class="bailiwick-title">
            <p v-html="t('Step.Bailiwick.Title.instructions')"></p>
            <InputGroup v-model="data.title" :placeholder="t('Step.Bailiwick.Title.placeholder')">
                {{ t('Step.Bailiwick.Title.label') }}
            </InputGroup>
        </Card>
    </StepFrame>
</template>

<script setup lang="ts">
import type { AdventurerWithTalent } from '@/adventurer';
import talentDefinitionsData from '@/assets/data/talents.json';
import wordsOfPowerData from '@/assets/data/words-of-power.json';
import { t } from '@/i18n/locale';
import { Step } from '@/step';
import { computed } from 'vue';

const props = defineProps({
    adventurer: {
        type: Object as () => AdventurerWithTalent<'bailiwick'>,
        required: true
    }
});

const talent = talentDefinitionsData.find((talent) => talent.id === Step.BAILIWICK);
const data = computed(() => props.adventurer.talentsData[Step.BAILIWICK]);
</script>

<style scoped lang="scss">
:deep(.card--reference h2) {
    font-style: italic;
    color: var(--surface-alt);
}

.words :deep(.card) {
    padding: 0.6rem;
}
</style>
