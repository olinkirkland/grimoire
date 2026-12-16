<template>
    <StepFrame>
        <ReferenceCard :page="talent?.page" floating-reference-tip>
            <div>
                <h2>{{ t('Step.Talents.talent-by-path', { path: t('Step.Path.Summoner.name') }) }}</h2>
                <h3>⬦ {{ t('Step.Monster-menagerie.title') }}</h3>
                <p v-html="t('Step.Talents.Monster-menagerie.description')"></p>
            </div>
        </ReferenceCard>
        <Card class="creatures">
            <p v-html="t('Step.Monster-menagerie.instructions')"></p>
            <div class="grid grid-cols-2 gap-4 w-full max-md:grid-cols-1">
                <div v-for="(creature, i) in data.creatures" :key="i" class="flex flex-col gap-2.5">
                    <InputGroup v-model="creature.form" :placeholder="t('Step.Monster-menagerie.Creature.placeholder')">
                        {{ t('Step.Monster-menagerie.Creature.label') }} #{{ i + 2 }}
                        <template #append>
                            <Button @click="creature.form = randomVassalForm()">
                                <i class="fas fa-magic"></i>
                            </Button>
                        </template>
                    </InputGroup>
                    <InputGroup
                        v-model="creature.aspects"
                        :placeholder="t('Step.Monster-menagerie.Creature.aspects-placeholder')"
                    >
                        {{ t('Step.Monster-menagerie.Creature.aspects-label') }}
                    </InputGroup>
                </div>
            </div>
        </Card>
    </StepFrame>
</template>

<script setup lang="ts">
import type { AdventurerWithTalent } from '@/adventurer';
import talentDefinitionsData from '@/assets/data/talents.json';
import { t } from '@/i18n/locale';
import { Step } from '@/step';
import { randomVassalForm } from '@/talents/vassal-form';
import { computed } from 'vue';

const props = defineProps({
    adventurer: {
        type: Object as () => AdventurerWithTalent<'monster-menagerie'>,
        required: true
    }
});

const talent = talentDefinitionsData.find((talent) => talent.id === Step.MONSTER_MENAGERIE);
const data = computed(() => props.adventurer.talentsData[Step.MONSTER_MENAGERIE]);
</script>

<style scoped lang="scss">
:deep(.card--reference h2) {
    font-style: italic;
    color: var(--surface-alt);
}
</style>
