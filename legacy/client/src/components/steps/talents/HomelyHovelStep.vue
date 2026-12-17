<template>
    <StepFrame>
        <ReferenceCard :page="talent?.page" floating-reference-tip>
            <div>
                <h2>{{ t('Step.Talents.talent-by-path', { path: t('Step.Path.Witch.name') }) }}</h2>
                <h3>⬦ {{ t('Step.Homely-hovel.title') }}</h3>
                <p v-html="t('Step.Talents.Homely-hovel.description')"></p>
            </div>
        </ReferenceCard>
        <Card class="hovel">
            <p v-html="t('Step.Homely-hovel.Hovel.instructions')"></p>
            <InputGroup v-model="data.hovel" :placeholder="t('Step.Homely-hovel.Hovel.placeholder')">
                {{ t('Step.Homely-hovel.Hovel.label') }}
                <template #append>
                    <Button @click="data.hovel = randomHovel()">
                        <i class="fas fa-magic"></i>
                    </Button>
                </template>
            </InputGroup>
            <TableGroup>
                <TableCard :title="t('Step.Homely-hovel.Hovel.adjectives-title')" :items="homelyHovelData.adjectives">
                    <template #item="{ item }">
                        <span class="ellipsis text-center">{{ t(`Step.Homely-hovel.Adjectives.${item}`) }}</span>
                    </template>
                </TableCard>
                <TableCard :title="t('Step.Homely-hovel.Hovel.places-title')" :items="homelyHovelData.places">
                    <template #item="{ item }">
                        <span class="ellipsis text-center">{{ t(`Step.Homely-hovel.Places.${item}`) }}</span>
                    </template>
                </TableCard>
            </TableGroup>
        </Card>
        <Card class="traits">
            <p v-html="t('Step.Homely-hovel.Traits.instructions')"></p>
            <ul class="w-full grid grid-cols-4 gap-4 max-md:grid-cols-2">
                <ToggleCard
                    v-for="trait in homelyHovelData.traits"
                    :key="trait"
                    @click="onClickToggleTrait(trait)"
                    :selected="data.traits.includes(trait)"
                >
                    <em>{{ t(`Step.Homely-hovel.Traits.${trait}`) }}</em>
                </ToggleCard>
            </ul>
            <InputGroup v-model="data.customTrait" :placeholder="t('Step.Homely-hovel.Traits.custom-placeholder')">
                {{ t('Step.Homely-hovel.Traits.custom-label') }}
            </InputGroup>
        </Card>
    </StepFrame>
</template>

<script setup lang="ts">
import type { AdventurerWithTalent } from '@/adventurer';
import homelyHovelData from '@/assets/data/homely-hovel.json';
import talentDefinitionsData from '@/assets/data/talents.json';
import { t } from '@/i18n/locale';
import { Step } from '@/step';
import { computed } from 'vue';

/** The rules give the homestead two wondrous traits. */
const MAX_TRAITS = 2;

const props = defineProps({
    adventurer: {
        type: Object as () => AdventurerWithTalent<'homely-hovel'>,
        required: true
    }
});

const talent = talentDefinitionsData.find((talent) => talent.id === Step.HOMELY_HOVEL);
const data = computed(() => props.adventurer.talentsData[Step.HOMELY_HOVEL]);

const pick = (items: string[]): string => items[Math.floor(Math.random() * items.length)];

function randomHovel(): string {
    return t('Step.Homely-hovel.Hovel.template', {
        adjective: t(`Step.Homely-hovel.Adjectives.${pick(homelyHovelData.adjectives)}`),
        place: t(`Step.Homely-hovel.Places.${pick(homelyHovelData.places)}`)
    });
}

/** Toggles a trait; picking a third drops the oldest. */
function onClickToggleTrait(trait: string) {
    const traits = data.value.traits;
    const index = traits.indexOf(trait);
    if (index !== -1) {
        traits.splice(index, 1);
        return;
    }
    traits.push(trait);
    if (traits.length > MAX_TRAITS) traits.shift();
}
</script>

<style scoped lang="scss">
:deep(.card--reference h2) {
    font-style: italic;
    color: var(--surface-alt);
}
</style>
