<template>
    <StepFrame>
        <ReferenceCard :page="talent?.page" floating-reference-tip>
            <div>
                <h2>{{ t('Step.Talents.talent-by-path', { path: t('Step.Path.Summoner.name') }) }}</h2>
                <h3>⬦ {{ t('Step.Portal-network.title') }}</h3>
                <p v-html="t('Step.Talents.Portal-network.description')"></p>
            </div>
        </ReferenceCard>
        <Card class="travel">
            <p v-html="t('Step.Portal-network.Travel.instructions')"></p>
            <ul class="w-full grid grid-cols-4 gap-4 max-md:grid-cols-2">
                <ToggleCard
                    v-for="travel in portalNetworkData"
                    :key="travel"
                    @click="data.travel = data.travel === travel ? '' : travel"
                    :selected="data.travel === travel"
                >
                    <em>{{ t(`Step.Portal-network.Travel.Table.${travel}`) }}</em>
                </ToggleCard>
            </ul>
            <InputGroup v-model="data.customTravel" :placeholder="t('Step.Portal-network.Travel.custom-placeholder')">
                {{ t('Step.Portal-network.Travel.custom-label') }}
            </InputGroup>
        </Card>
    </StepFrame>
</template>

<script setup lang="ts">
import type { AdventurerWithTalent } from '@/adventurer';
import portalNetworkData from '@/assets/data/portal-network.json';
import talentDefinitionsData from '@/assets/data/talents.json';
import { t } from '@/i18n/locale';
import { Step } from '@/step';
import { computed } from 'vue';

const props = defineProps({
    adventurer: {
        type: Object as () => AdventurerWithTalent<'portal-network'>,
        required: true
    }
});

const talent = talentDefinitionsData.find((talent) => talent.id === Step.PORTAL_NETWORK);
const data = computed(() => props.adventurer.talentsData[Step.PORTAL_NETWORK]);
</script>

<style scoped lang="scss">
:deep(.card--reference h2) {
    font-style: italic;
    color: var(--surface-alt);
}
</style>
