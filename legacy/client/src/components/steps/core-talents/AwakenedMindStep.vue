<template>
    <StepFrame>
        <ReferenceCard :page="71" floating-reference-tip>
            <div>
                <h2>{{ t('Step.Core-talent.heading') }}</h2>
                <h3>◈ {{ t(`Step.Awakened-mind.title`) }}</h3>
                <p v-html="t(`Step.Awakened-mind.description`)"></p>
                <Card class="growth mt-4">
                    <p>
                        <strong>{{ t('Step.Core-talent.growth') }}</strong
                        >: {{ t('Step.Awakened-mind.growth') }}
                    </p>
                </Card>
            </div>
        </ReferenceCard>
        <Card class="bastions">
            <p v-html="t('Step.Awakened-mind.Bastions.instructions')"></p>
            <ul class="grid w-full gap-4">
                <ToggleCard
                    v-for="bastion in bastionsData"
                    :key="bastion"
                    :selected="adventurer.talentsData[Step.AWAKENED_MIND].bastions.includes(bastion)"
                    @click="onToggleBastion(bastion)"
                >
                    <span>{{ t(`Step.Awakened-mind.Bastions.${bastion}`) }}</span>
                    <em class="text-center">{{ t(`Step.Awakened-mind.Bastions.power.${bastion}`) }}</em>
                </ToggleCard>
            </ul>
        </Card>
    </StepFrame>
</template>

<script setup lang="ts">
import type { AdventurerWithTalent } from '@/adventurer';
import bastionsData from '@/assets/data/bastions.json';
import { t } from '@/i18n/locale';
import { Step } from '@/step';

const props = defineProps({
    adventurer: {
        type: Object as () => AdventurerWithTalent<'awakened-mind'>,
        required: true
    }
});

function onToggleBastion(bastion: string) {
    const bastions = props.adventurer.talentsData[Step.AWAKENED_MIND].bastions;
    const index = bastions.indexOf(bastion);
    if (index === -1) bastions.push(bastion);
    else bastions.splice(index, 1);
}
</script>
