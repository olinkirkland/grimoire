<template>
    <StepFrame>
        <ReferenceCard :page="79" floating-reference-tip>
            <div>
                <h2>{{ t('Step.Core-talent.heading') }}</h2>
                <h3>◈ {{ t('Step.Vassal.title') }}</h3>
                <p v-html="t('Step.Vassal.description')"></p>
                <Card class="growth mt-4">
                    <p>
                        <strong>{{ t('Step.Core-talent.growth') }}</strong
                        >: {{ t('Step.Vassal.growth') }}
                    </p>
                </Card>
                <Card class="fallout mt-4">
                    <p>
                        <strong>{{ t('Step.Vassal.Fallout.title') }}</strong
                        >: {{ t('Step.Vassal.Fallout.text') }}
                    </p>
                </Card>
            </div>
        </ReferenceCard>
        <Card class="form">
            <p v-html="t('Step.Vassal.Form.instructions')"></p>
            <InputGroup v-model="data.form" :placeholder="t('Step.Vassal.Form.placeholder')">
                {{ t('Step.Vassal.Form.label') }}
                <template #append>
                    <Button @click="data.form = randomVassalForm()">
                        <i class="fas fa-magic"></i>
                    </Button>
                </template>
            </InputGroup>
            <TableGroup>
                <TableCard :title="t('Step.Vassal.Form.shapes-title')" :items="vassalData.shapes">
                    <template #item="{ item }">
                        <span class="ellipsis text-center">{{ t(`Step.Vassal.Shapes.${item}`) }}</span>
                    </template>
                </TableCard>
                <TableCard :title="t('Step.Vassal.Form.creatures-title')" :items="vassalData.creatures">
                    <template #item="{ item }">
                        <span class="ellipsis text-center">{{ t(`Step.Vassal.Creatures.${item}`) }}</span>
                    </template>
                </TableCard>
                <TableCard :title="t('Step.Vassal.Form.movements-title')" :items="vassalData.movements">
                    <template #item="{ item }">
                        <span class="ellipsis text-center">{{ t(`Step.Vassal.Movements.${item}.name`) }}</span>
                    </template>
                </TableCard>
            </TableGroup>
        </Card>
        <Card class="aspects">
            <p v-html="t('Step.Vassal.Aspects.instructions')"></p>
            <div class="grid grid-cols-2 gap-4 w-full max-md:grid-cols-1">
                <InputGroup
                    v-for="(label, i) in aspectLabels"
                    :key="i"
                    v-model="data.aspects[i]"
                    :placeholder="aspectPlaceholder(i)"
                >
                    {{ label }}
                </InputGroup>
            </div>
            <p v-html="t('Step.Vassal.Aspects.examples-instructions')"></p>
            <ul class="examples w-full grid grid-cols-3 gap-2.5 max-md:grid-cols-1">
                <ToggleCard
                    v-for="example in examples"
                    :key="example.creature"
                    @click="onClickExample(example.aspect)"
                    :selected="data.aspects.includes(example.aspect)"
                >
                    <p>{{ t(`Step.Vassal.Aspects.Creatures.${example.creature}`) }}</p>
                    <em>{{ example.label }}</em>
                </ToggleCard>
            </ul>
        </Card>
    </StepFrame>
</template>

<script setup lang="ts">
import type { AdventurerWithTalent } from '@/adventurer';
import talentDefinitionsData from '@/assets/data/talents.json';
import vassalData from '@/assets/data/vassal.json';
import { t } from '@/i18n/locale';
import { Step } from '@/step';
import { randomVassalForm } from '@/talents/vassal-form';
import { capitalizeFirstLetter } from '@/utils/string-util';
import { computed } from 'vue';

/** Levels at which the vassal gains an aspect (slots 3 and 4). */
const GROWTH_LEVELS = [3, 6];

const props = defineProps({
    adventurer: {
        type: Object as () => AdventurerWithTalent<'vassal'>,
        required: true
    }
});

const data = computed(() => props.adventurer.talentsData[Step.VASSAL]);

const aspectLabels = [
    `${t('Step.Vassal.Aspects.label')} #1`,
    `${t('Step.Vassal.Aspects.label')} #2`,
    ...GROWTH_LEVELS.map((level) => t('Step.Vassal.Aspects.label-level', { level: String(level) }))
];

function aspectPlaceholder(index: number): string {
    if (index < 2) return t(`Step.Vassal.Aspects.placeholder-${index + 1}`);
    return t('Step.Vassal.Aspects.placeholder-growth', { level: String(GROWTH_LEVELS[index - 2]) });
}

/** The rules' example creatures, each with the existing talent it borrows as an aspect. */
const examples = vassalData.aspects.map(({ creature, talent }) => {
    const definition = talentDefinitionsData.find((definition) => definition.id === talent);
    const source = definition?.source ?? '';
    const aspect = t(`Step.Talents.${capitalizeFirstLetter(talent)}.name`);
    return {
        creature,
        aspect,
        label: t('Step.Vassal.Aspects.example', {
            talent: aspect,
            path: source ? t(`Step.Path.${capitalizeFirstLetter(source)}.name`) : '',
            page: String(definition?.page ?? '')
        })
    };
});

/** Puts the example's talent in the first empty aspect slot, or takes it out again. */
function onClickExample(aspect: string) {
    const aspects = data.value.aspects;
    const index = aspects.indexOf(aspect);
    if (index !== -1) {
        aspects[index] = '';
        return;
    }
    const empty = aspects.findIndex((slot) => slot.trim() === '');
    if (empty !== -1) aspects[empty] = aspect;
}
</script>

<style scoped lang="scss">
:deep(.card--reference h2) {
    font-style: italic;
    color: var(--surface-alt);
}

.card.growth,
.card.fallout {
    background-color: var(--surface);
}

.examples :deep(.card) {
    padding: 0.6rem;
}
</style>
