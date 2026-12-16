<template>
    <StepFrame>
        <ReferenceCard v-if="talent" :page="talent.page" floating-reference-tip>
            <div>
                <h2>
                    {{
                        t(`Step.Talents.talent-by-path`, {
                            path: t(`Step.Path.${capitalizeFirstLetter(talent.source)}.name`)
                        })
                    }}
                </h2>
                <h3>⬦ {{ t(`Step.Familiar.title`) }}</h3>
                <p v-html="t(`Step.Talents.Familiar.description`)"></p>
            </div>
        </ReferenceCard>
        <Card>
            <p v-html="t(`Step.Familiar.Name.instructions`)"></p>
            <div class="inputs w-full grid grid-cols-2 gap-4 max-md:grid-cols-1">
                <InputGroup
                    v-model="adventurer.talentsData.familiar.name"
                    :placeholder="t(`Step.Familiar.Name.placeholder`)"
                >
                    <span>{{ t(`Step.Familiar.Name.label`) }}</span>
                </InputGroup>
                <InputGroup
                    v-model="adventurer.talentsData.familiar.description"
                    :placeholder="t(`Step.Familiar.Description.placeholder`)"
                >
                    <span>{{ t(`Step.Familiar.Description.label`) }}</span>
                </InputGroup>
            </div>
            <NamePicker
                id="adventurer-name"
                :name-tables="nameTablesData"
                :name-category-label-function="(item: string) => t(`Step.Familiar.Name.Generator.Tables.${item}`)"
                v-model:name="adventurer.talentsData.familiar.name"
            >
                <p v-html="t('Step.Familiar.Name.Generator.instructions')"></p>
            </NamePicker>
        </Card>
    </StepFrame>
</template>

<script setup lang="ts">
import type Adventurer from '@/adventurer';
import nameTablesData from '@/assets/data/familiar-name-tables.json';
import talentDefinitionsData from '@/assets/data/talents.json';
import NamePicker from '@/components/ui/NamePicker.vue';
import { t } from '@/i18n/locale';
import type { FamiliarData } from '@/talents/data-types';
import { capitalizeFirstLetter } from '@/utils/string-util';

const props = defineProps({
    adventurer: {
        type: Object as () => Adventurer & { talentsData: { familiar: FamiliarData } },
        required: true
    }
});

// Familiar left the Wizard list in the Community Edition: this step is kept (unregistered) for the Witch path.
const FAMILIAR = 'familiar';
const talent = talentDefinitionsData.find((talent) => talent.id === FAMILIAR);
</script>

<style scoped lang="scss">
:deep(.card--reference h2) {
    font-style: italic;
    color: var(--surface-alt);
}
</style>
