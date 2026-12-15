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
                <h3>⬦ {{ t(`Step.Warcry.title`) }}</h3>
                <p v-html="t('Step.Talents.Warcry.description')"></p>
            </div>
        </ReferenceCard>

        <Card class="song-composition">
            <p v-html="t('Step.Inspiration.instructions')"></p>
            <div class="inputs w-full grid grid-cols-3 gap-4 max-md:grid-cols-1">
                <InputGroup
                    v-model="adventurer.talentsData[Step.WARCRY].songs[0]"
                    :placeholder="t('Step.Warcry.placeholder-1')"
                />
                <InputGroup
                    v-model="adventurer.talentsData[Step.WARCRY].songs[1]"
                    :placeholder="t('Step.Warcry.placeholder-2')"
                />
                <InputGroup
                    v-model="adventurer.talentsData[Step.WARCRY].songs[2]"
                    :placeholder="t('Step.Warcry.placeholder-3')"
                />
            </div>

            <TableGroup>
                <TableCard :title="t('Step.Inspiration.Style.name')" :items="bardsongData.style">
                    <template #item="{ item }">
                        <span class="ellipsis text-center">{{ t(`Step.Inspiration.Style.${item}`) }}</span>
                    </template>
                </TableCard>
                <TableCard :title="t('Step.Inspiration.Tune.name')" :items="bardsongData.tune">
                    <template #item="{ item }">
                        <span class="ellipsis text-center">{{ t(`Step.Inspiration.Tune.${item}`) }}</span>
                    </template>
                </TableCard>
                <TableCard :title="t('Step.Inspiration.Impact.name')" :items="bardsongData.impact">
                    <template #item="{ item }">
                        <span class="ellipsis text-center">{{ t(`Step.Inspiration.Impact.${item}`) }}</span>
                    </template>
                </TableCard>
            </TableGroup>
            <p class="song-examples" v-html="t('Step.Inspiration.examples')"></p>
        </Card>
    </StepFrame>
</template>

<script setup lang="ts">
import type { AdventurerWithTalent } from '@/adventurer';
import bardsongData from '@/assets/data/bardsong.json';
import talentDefinitionsData from '@/assets/data/talents.json';
import InputGroup from '@/components/ui/InputGroup.vue';
import { t } from '@/i18n/locale';
import { Step } from '@/step';
import { capitalizeFirstLetter } from '@/utils/string-util';

const props = defineProps({
    adventurer: {
        type: Object as () => AdventurerWithTalent<'warcry'>,
        required: true
    }
});

const talent = talentDefinitionsData.find((talent) => talent.id === Step.WARCRY)!;
</script>

<style scoped lang="scss">
:deep(.card--reference h2) {
    font-style: italic;
    color: var(--surface-alt);
}
</style>
