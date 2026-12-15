<template>
    <StepFrame>
        <ReferenceCard :page="68" floating-reference-tip>
            <div>
                <h2>{{ t('Step.Core-talent.heading') }}</h2>
                <h3>◈ {{ t(`Step.Quarry.title`) }}</h3>
                <p v-html="t(`Step.Quarry.description`)"></p>
                <Card class="growth mt-4">
                    <p>
                        <strong>{{ t('Step.Core-talent.growth') }}</strong
                        >: {{ t('Step.Quarry.growth') }}
                    </p>
                </Card>
            </div>
        </ReferenceCard>
        <Card class="favorite-traps">
            <p v-html="t('Step.Quarry.Traps.instructions')"></p>
            <div class="favorite-traps-inputs grid grid-cols-2 gap-4 w-full max-md:grid-cols-1">
                <InputGroup
                    v-model="adventurer.talentsData[Step.QUARRY].traps[0]"
                    :placeholder="t('Step.Quarry.Traps.placeholder-1')"
                >
                    {{ t('Step.Quarry.Traps.label') }} #1
                    <template #append>
                        <Button @click="adventurer.talentsData[Step.QUARRY].traps[0] = generateRandomTrap()">
                            <i class="fas fa-magic"></i>
                        </Button>
                    </template>
                </InputGroup>
                <InputGroup
                    v-model="adventurer.talentsData[Step.QUARRY].traps[1]"
                    :placeholder="t('Step.Quarry.Traps.placeholder-2')"
                >
                    {{ t('Step.Quarry.Traps.label') }} #2
                    <template #append>
                        <Button @click="adventurer.talentsData[Step.QUARRY].traps[1] = generateRandomTrap()">
                            <i class="fas fa-magic"></i>
                        </Button>
                    </template>
                </InputGroup>
            </div>
        </Card>
        <Card class="signs-of-weakness">
            <p v-html="t('Step.Quarry.Signs-of-weakness.instructions')"></p>
        </Card>
    </StepFrame>
</template>

<script setup lang="ts">
import type { AdventurerWithTalent } from '@/adventurer';
import trapsData from '@/assets/data/traps.json';
import { t } from '@/i18n/locale';
import { Step } from '@/step';

const props = defineProps({
    adventurer: {
        type: Object as () => AdventurerWithTalent<'quarry'>,
        required: true
    }
});

function generateRandomTrap() {
    let effect = '';
    let trigger = '';

    Object.keys(trapsData).forEach((key) => {
        const arr: string[] = trapsData[key as keyof typeof trapsData];
        const randomIndex = Math.floor(Math.random() * arr.length);
        const randomItem = arr[randomIndex];
        switch (key) {
            case 'effects':
                effect = randomItem;
                break;
            case 'triggers':
                trigger = randomItem;
                break;
        }
    });

    return t('Step.Quarry.Traps.template', {
        effect: t(`Step.Quarry.Traps.Effects.${effect}`),
        trigger: t(`Step.Quarry.Traps.Triggers.${trigger}`)
    });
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
