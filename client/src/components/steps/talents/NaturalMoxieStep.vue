<template>
    <StepFrame>
        <ReferenceCard :page="talent?.page" floating-reference-tip>
            <div>
                <h2>{{ t('Step.Talents.talent-by-path', { path: t('Step.Path.Swashbuckler.name') }) }}</h2>
                <h3>⬦ {{ t('Step.Natural-moxie.title') }}</h3>
                <p v-html="t('Step.Talents.Natural-moxie.description')"></p>
            </div>
        </ReferenceCard>
        <Card class="skills">
            <p v-html="t('Step.Natural-moxie.instructions')"></p>
            <div class="w-full grid grid-cols-2 gap-4 max-md:grid-cols-1">
                <section v-for="(skills, group) in expertiseSkillsData" :key="group" class="flex flex-col gap-2.5">
                    <h4>{{ t(`Step.Natural-moxie.${group}`) }}</h4>
                    <ul class="grid grid-cols-2 gap-2.5">
                        <ToggleCard
                            v-for="skill in skills"
                            :key="skill"
                            @click="onClickToggleSkill(skill)"
                            :selected="adventurer.talentsData[Step.NATURAL_MOXIE].skills.includes(skill)"
                        >
                            <p>{{ t(`Step.Natural-moxie.Skills.${skill}.name`) }}</p>
                            <em>{{ t(`Step.Natural-moxie.Skills.${skill}.description`) }}</em>
                        </ToggleCard>
                    </ul>
                </section>
            </div>
        </Card>
    </StepFrame>
</template>

<script setup lang="ts">
import type { AdventurerWithTalent } from '@/adventurer';
import expertiseSkillsData from '@/assets/data/expertise-skills.json';
import talentDefinitionsData from '@/assets/data/talents.json';
import { t } from '@/i18n/locale';
import { Step } from '@/step';

/** Natural Moxie grants exactly two skills. */
const MAX_SKILLS = 2;

const props = defineProps({
    adventurer: {
        type: Object as () => AdventurerWithTalent<'natural-moxie'>,
        required: true
    }
});

const talent = talentDefinitionsData.find((talent) => talent.id === Step.NATURAL_MOXIE);

/** Toggles a skill; picking a third drops the oldest. */
function onClickToggleSkill(skill: string) {
    const skills = props.adventurer.talentsData[Step.NATURAL_MOXIE].skills;
    const index = skills.indexOf(skill);
    if (index !== -1) {
        skills.splice(index, 1);
        return;
    }
    skills.push(skill);
    if (skills.length > MAX_SKILLS) skills.shift();
}
</script>

<style scoped lang="scss">
:deep(.card--reference h2) {
    font-style: italic;
    color: var(--surface-alt);
}
</style>
