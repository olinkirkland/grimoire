<template>
    <StepFrame>
        <ReferenceCard :page="81" floating-reference-tip>
            <div>
                <h2>{{ t('Step.Core-talent.heading') }}</h2>
                <h3>◈ {{ t('Step.Panache.title') }}</h3>
                <p v-html="t('Step.Panache.description')"></p>
                <Card class="growth mt-4">
                    <p>
                        <strong>{{ t('Step.Core-talent.growth') }}</strong
                        >: {{ t('Step.Panache.growth') }}
                    </p>
                </Card>
            </div>
        </ReferenceCard>
        <Card class="past-entanglements">
            <p v-html="t('Step.Panache.Entanglements.instructions')"></p>
            <div class="grid grid-cols-3 gap-4 w-full max-md:grid-cols-1">
                <InputGroup
                    v-for="i in [0, 1]"
                    :key="i"
                    v-model="adventurer.talentsData[Step.PANACHE].entanglements[i]"
                    :placeholder="t(`Step.Panache.Entanglements.placeholder-${i + 1}`)"
                >
                    {{ t('Step.Panache.Entanglements.label') }} #{{ i + 1 }}
                    <template #append>
                        <Button @click="adventurer.talentsData[Step.PANACHE].entanglements[i] = randomEntanglement()">
                            <i class="fas fa-magic"></i>
                        </Button>
                    </template>
                </InputGroup>
                <InputGroup
                    v-model="adventurer.talentsData[Step.PANACHE].entanglements[2]"
                    :placeholder="t('Step.Panache.Entanglements.placeholder-3')"
                >
                    {{ t('Step.Panache.Entanglements.unknown-label') }}
                </InputGroup>
            </div>
            <TableGroup>
                <TableCard
                    :title="t('Step.Panache.Entanglements.adjectives-title')"
                    :items="pastEntanglementsData.adjectives"
                >
                    <template #item="{ item }">
                        <span class="ellipsis text-center">{{
                            t(`Step.Panache.Entanglements.Adjectives.${item}`)
                        }}</span>
                    </template>
                </TableCard>
                <TableCard :title="t('Step.Panache.Entanglements.people-title')" :items="pastEntanglementsData.people">
                    <template #item="{ item }">
                        <span class="ellipsis text-center">{{ t(`Step.Panache.Entanglements.People.${item}`) }}</span>
                    </template>
                </TableCard>
            </TableGroup>
        </Card>
        <Card class="creed">
            <p v-html="t('Step.Panache.Creed.instructions')"></p>
            <ul class="w-full grid grid-cols-3 gap-4 max-md:grid-cols-1">
                <ToggleCard
                    v-for="creed in creedsData"
                    :key="creed"
                    @click="onClickToggleCreed(creed)"
                    :selected="adventurer.talentsData[Step.PANACHE].creeds.includes(creed)"
                >
                    <em>{{ t(`Step.Panache.Creed.Table.${creed}`) }}</em>
                </ToggleCard>
            </ul>
            <InputGroup
                v-model="adventurer.talentsData[Step.PANACHE].customCreed"
                :placeholder="t('Step.Panache.Creed.custom-placeholder')"
            >
                {{ t('Step.Panache.Creed.custom-label') }}
            </InputGroup>
        </Card>
    </StepFrame>
</template>

<script setup lang="ts">
import type { AdventurerWithTalent } from '@/adventurer';
import creedsData from '@/assets/data/creeds.json';
import pastEntanglementsData from '@/assets/data/past-entanglements.json';
import { t } from '@/i18n/locale';
import { Step } from '@/step';

/** The rules let you choose up to 2 creeds. */
const MAX_CREEDS = 2;

const props = defineProps({
    adventurer: {
        type: Object as () => AdventurerWithTalent<'panache'>,
        required: true
    }
});

const pick = (items: string[]): string => items[Math.floor(Math.random() * items.length)];

function randomEntanglement(): string {
    return t('Step.Panache.Entanglements.template', {
        adjective: t(`Step.Panache.Entanglements.Adjectives.${pick(pastEntanglementsData.adjectives)}`),
        person: t(`Step.Panache.Entanglements.People.${pick(pastEntanglementsData.people)}`)
    });
}

/** Toggles a creed; picking a third drops the oldest. */
function onClickToggleCreed(creed: string) {
    const creeds = props.adventurer.talentsData[Step.PANACHE].creeds;
    const index = creeds.indexOf(creed);
    if (index !== -1) {
        creeds.splice(index, 1);
        return;
    }
    creeds.push(creed);
    if (creeds.length > MAX_CREEDS) creeds.shift();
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
</style>
