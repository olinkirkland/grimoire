<template>
    <StepFrame>
        <ReferenceCard :page="75" floating-reference-tip>
            <div>
                <h2>{{ t('Step.Core-talent.heading') }}</h2>
                <h3>◈ {{ t(`Step.Expertise.title`) }}</h3>
                <p v-html="t(`Step.Expertise.description`)"></p>
                <div class="skills mt-4 grid grid-cols-2 gap-4 max-md:grid-cols-1">
                    <section v-for="(skills, group) in expertiseSkillsData" :key="group" class="flex flex-col gap-2.5">
                        <h4>{{ t(`Step.Natural-moxie.${group}`) }}</h4>
                        <ul class="grid grid-cols-2 gap-2.5">
                            <ToggleCard
                                v-for="skill in skills"
                                :key="skill"
                                @click="onClickToggleSkill(skill)"
                                :selected="expertise.skills?.includes(skill) ?? false"
                            >
                                <p>{{ t(`Step.Natural-moxie.Skills.${skill}.name`) }}</p>
                                <em>{{ t(`Step.Natural-moxie.Skills.${skill}.description`) }}</em>
                            </ToggleCard>
                        </ul>
                    </section>
                </div>

                <Card class="growth mt-4">
                    <p>
                        <strong>{{ t('Step.Core-talent.growth') }}</strong
                        >: {{ t('Step.Expertise.growth') }}
                    </p>
                </Card>
            </div>
        </ReferenceCard>
        <Card class="thieves-guild">
            <p v-html="t('Step.Expertise.Thieves-guild.instructions')"></p>
            <p v-html="t('Step.Expertise.Thieves-guild.picker-instructions')"></p>
            <PickList
                v-model:selected-items="adventurer.talentsData[Step.EXPERTISE].guildTraits"
                v-model:not-selected-items="adventurer.talentsData[Step.EXPERTISE].notGuildTraits"
                :items="guildTraitsData"
                :label-function="(item: string) => t(`Step.Expertise.Thieves-guild.Table.${item}`)"
            />
        </Card>
        <Card class="criminal-history">
            <p v-html="t('Step.Expertise.Crime.instructions')"></p>
            <InputGroup
                v-model="adventurer.talentsData[Step.EXPERTISE].crime"
                :placeholder="t('Step.Expertise.Crime.placeholder')"
            >
                {{ t('Step.Expertise.Crime.label') }}
                <template #append>
                    <Button @click="onClickGenerateCrime">
                        <i class="fas fa-magic"></i>
                    </Button>
                </template>
            </InputGroup>
            <TableGroup>
                <TableCard :title="t('Step.Expertise.Crime.Severity.label')" :items="crimeData.severity">
                    <template #item="{ item }">
                        <span class="ellipsis text-center">{{ t(`Step.Expertise.Crime.Severity.${item}`) }}</span>
                    </template>
                </TableCard>
                <TableCard :title="t('Step.Expertise.Crime.Reputation.label')" :items="crimeData.reputation">
                    <template #item="{ item }">
                        <span class="ellipsis text-center">{{ t(`Step.Expertise.Crime.Reputation.${item}`) }}</span>
                    </template>
                </TableCard>
                <TableCard :title="t('Step.Expertise.Crime.Reaction.label')" :items="crimeData.reaction">
                    <template #item="{ item }">
                        <span class="ellipsis text-center">{{ t(`Step.Expertise.Crime.Reaction.${item}`) }}</span>
                    </template>
                </TableCard>
            </TableGroup>
            <TableCard :title="t('Step.Expertise.Crime.Nature.label')" :items="crimeData.nature" many>
                <template #item="{ item }">
                    <span class="ellipsis text-center">{{ t(`Step.Expertise.Crime.Nature.${item}`) }}</span>
                </template>
            </TableCard>
        </Card>
    </StepFrame>
</template>

<script setup lang="ts">
import type { AdventurerWithTalent } from '@/adventurer';
import crimeData from '@/assets/data/crime.json';
import expertiseSkillsData from '@/assets/data/expertise-skills.json';
import guildTraitsData from '@/assets/data/guild-traits.json';
import { t } from '@/i18n/locale';
import { Step } from '@/step';
import { computed } from 'vue';

const props = defineProps({
    adventurer: {
        type: Object as () => AdventurerWithTalent<'expertise'>,
        required: true
    }
});

const expertise = computed(() => props.adventurer.talentsData[Step.EXPERTISE]);
// Saves made before the Community Edition text have no chosen skills yet
expertise.value.skills ??= [];

/** Expertise grants exactly three skills. */
const MAX_SKILLS = 3;

/** Toggles a skill; picking a fourth drops the oldest. */
function onClickToggleSkill(skill: string) {
    const skills = (expertise.value.skills ??= []);
    const index = skills.indexOf(skill);
    if (index !== -1) {
        skills.splice(index, 1);
        return;
    }
    skills.push(skill);
    if (skills.length > MAX_SKILLS) skills.shift();
}

function onClickGenerateCrime() {
    const severity = crimeData.severity[Math.floor(Math.random() * crimeData.severity.length)];
    const reputation = crimeData.reputation[Math.floor(Math.random() * crimeData.reputation.length)];
    const reaction = crimeData.reaction[Math.floor(Math.random() * crimeData.reaction.length)];
    const nature = crimeData.nature[Math.floor(Math.random() * crimeData.nature.length)];
    const templates = ['variant-1', 'variant-2'];

    props.adventurer.talentsData[Step.EXPERTISE].crime = t(
        `Step.Expertise.Crime.Templates.${templates[Math.floor(Math.random() * templates.length)]}`,
        {
            severity: t(`Step.Expertise.Crime.Severity.${severity}`),
            reputation: t(`Step.Expertise.Crime.Reputation.${reputation}`),
            reaction: t(`Step.Expertise.Crime.Reaction.${reaction}`),
            nature: t(`Step.Expertise.Crime.Nature.${nature}`)
        }
    );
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
