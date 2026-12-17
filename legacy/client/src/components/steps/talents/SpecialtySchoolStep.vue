<template>
    <StepFrame>
        <ReferenceCard :page="talent.page" floating-reference-tip>
            <div>
                <h2>
                    {{
                        t(`Step.Talents.talent-by-path`, {
                            path: t(`Step.Path.${capitalizeFirstLetter(talent.source)}.name`)
                        })
                    }}
                </h2>
                <h3>⬦ {{ t(`Step.Specialty-school.title`) }}</h3>
                <p v-html="t(`Step.Specialty-school.description`)"></p>
            </div>
        </ReferenceCard>
        <Card>
            <InputGroup
                v-model="adventurer.talentsData[Step.SPECIALTY_SCHOOL].magicSchool"
                :placeholder="t('Step.Specialty-school.Magic-school.placeholder')"
            >
                {{ t('Step.Specialty-school.Magic-school.label') }}
            </InputGroup>
            <TableCard :title="t('Step.Spellcraft.Magic-schools.label')" :items="spellcraftData.magicSchools">
                <template #item="{ item }">
                    <div
                        class="school-item justify-between w-full max-md:flex-col max-md:overflow-hidden"
                        @click="
                            adventurer.talentsData[Step.SPECIALTY_SCHOOL].magicSchool = t(
                                `Step.Spellcraft.Magic-schools.${capitalizeFirstLetter(item)}.label`
                            )
                        "
                    >
                        <p>
                            <strong>{{
                                t(`Step.Spellcraft.Magic-schools.${capitalizeFirstLetter(item)}.label`)
                            }}</strong>
                        </p>
                        <p>{{ t(`Step.Spellcraft.Magic-schools.${capitalizeFirstLetter(item)}.description`) }}</p>
                    </div>
                </template>
            </TableCard>
        </Card>
    </StepFrame>
</template>

<script setup lang="ts">
import type { AdventurerWithTalent } from '@/adventurer';
import spellcraftData from '@/assets/data/spellcraft.json';
import talentDefinitionsData from '@/assets/data/talents.json';
import { t } from '@/i18n/locale';
import { Step } from '@/step';
import { capitalizeFirstLetter } from '@/utils/string-util';

const props = defineProps({
    adventurer: {
        type: Object as () => AdventurerWithTalent<'specialty-school'>,
        required: true
    }
});

const talent = talentDefinitionsData.find((talent) => talent.id === Step.SPECIALTY_SCHOOL)!;
</script>

<style scoped lang="scss">
:deep(.card--reference h2) {
    font-style: italic;
    color: var(--surface-alt);
}

.school-item {
    display: flex;
    cursor: pointer;
}

@media (max-width: 768px) {
    .school-item {
        text-overflow: ellipsis;
        * {
            white-space: wrap;
        }
    }
}
</style>
