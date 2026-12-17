<template>
    <StepFrame>
        <ReferenceCard :page="85" floating-reference-tip>
            <div>
                <h2>{{ t('Step.Core-talent.heading') }}</h2>
                <h3>◈ {{ t('Step.Hidden-magic.title') }}</h3>
                <p v-html="t('Step.Hidden-magic.description')"></p>
                <Card class="growth mt-4">
                    <p>
                        <strong>{{ t('Step.Core-talent.growth') }}</strong
                        >: {{ t('Step.Hidden-magic.growth') }}
                    </p>
                </Card>
            </div>
        </ReferenceCard>
        <Card class="words-of-power">
            <p v-html="t('Step.Hidden-magic.Words-of-power.instructions')"></p>
            <p class="text-center">
                <em>{{ t('Step.Hidden-magic.Words-of-power.count', { count: String(data.words.length) }) }}</em>
            </p>
            <ul class="words w-full grid grid-cols-6 gap-2.5 max-md:grid-cols-3">
                <ToggleCard
                    v-for="word in wordsOfPowerData"
                    :key="word"
                    @click="onClickToggleWord(word)"
                    :selected="data.words.includes(word)"
                >
                    <em>{{ t(`Step.Hidden-magic.Words.${word}`) }}</em>
                </ToggleCard>
            </ul>
            <InputGroup
                v-model="data.customWords"
                :placeholder="t('Step.Hidden-magic.Words-of-power.custom-placeholder')"
            >
                {{ t('Step.Hidden-magic.Words-of-power.custom-label') }}
            </InputGroup>
        </Card>
        <Card class="afflictions">
            <p v-html="t('Step.Hidden-magic.Afflictions.instructions')"></p>
            <ul class="w-full grid grid-cols-3 gap-4 max-md:grid-cols-1">
                <ToggleCard
                    v-for="affliction in afflictionsData"
                    :key="affliction"
                    @click="data.affliction = data.affliction === affliction ? '' : affliction"
                    :selected="data.affliction === affliction"
                >
                    <em>{{ t(`Step.Hidden-magic.Afflictions.Table.${affliction}`) }}</em>
                </ToggleCard>
            </ul>
            <InputGroup
                v-model="data.customAffliction"
                :placeholder="t('Step.Hidden-magic.Afflictions.custom-placeholder')"
            >
                {{ t('Step.Hidden-magic.Afflictions.custom-label') }}
            </InputGroup>
        </Card>
    </StepFrame>
</template>

<script setup lang="ts">
import type { AdventurerWithTalent } from '@/adventurer';
import afflictionsData from '@/assets/data/afflictions.json';
import wordsOfPowerData from '@/assets/data/words-of-power.json';
import { t } from '@/i18n/locale';
import { Step } from '@/step';
import { computed } from 'vue';

const props = defineProps({
    adventurer: {
        type: Object as () => AdventurerWithTalent<'hidden-magic'>,
        required: true
    }
});

const data = computed(() => props.adventurer.talentsData[Step.HIDDEN_MAGIC]);

/** No cap: a witch starts with 6 words and gains +2 at levels 2, 4 and 6. */
function onClickToggleWord(word: string) {
    const words = data.value.words;
    const index = words.indexOf(word);
    if (index === -1) words.push(word);
    else words.splice(index, 1);
}
</script>

<style scoped lang="scss">
:deep(.card--reference h2) {
    font-style: italic;
    color: var(--surface-alt);
}

.card.growth {
    background-color: var(--surface);
}

.words :deep(.card) {
    padding: 0.6rem;
}
</style>
