<template>
    <StepFrame>
        <ReferenceCard :page="77" floating-reference-tip>
            <div>
                <h2>{{ t('Step.Core-talent.heading') }}</h2>
                <h3>◈ {{ t(`Step.Sorcery.title`) }}</h3>
                <p v-html="t(`Step.Sorcery.description`)"></p>
                <ul class="magic-paths mt-4 grid w-full gap-4">
                    <ToggleCard
                        v-for="(magicPath, index) in magicPathsData"
                        :key="index"
                        @click="onToggleMagicPath(magicPath)"
                        :selected="adventurer.talentsData[Step.SORCERY].magicPaths.includes(magicPath)"
                    >
                        <span>{{ t(`Step.Sorcery.Magic-paths.${magicPath}`) }}</span>
                        <em class="text-center">{{ t(`Step.Sorcery.Magic-paths.label`) }}</em>
                    </ToggleCard>
                </ul>
                <ul class="magic-techniques mt-4 grid w-full gap-4">
                    <ToggleCard
                        v-for="(magicTechnique, index) in magicTechniquesData"
                        :key="index"
                        @click="onToggleTechnique(magicTechnique)"
                        :selected="adventurer.talentsData[Step.SORCERY].techniques.includes(magicTechnique)"
                    >
                        <span>{{ t(`Step.Sorcery.Magic-techniques.${magicTechnique}`) }}</span>
                        <em class="text-center">{{ t(`Step.Sorcery.Magic-techniques.label`) }}</em>
                    </ToggleCard>
                </ul>
                <Card class="twists mt-4">
                    <p v-html="t('Step.Sorcery.Twists.instructions')"></p>
                    <ul class="grid w-full grid-cols-3 gap-4 max-md:grid-cols-1">
                        <ToggleCard
                            v-for="twist in twistsData"
                            :key="twist"
                            @click="onToggleTwist(twist)"
                            :selected="sorcery.twists?.includes(twist) ?? false"
                        >
                            <span>{{ t(`Step.Sorcery.Twists.${twist}`) }}</span>
                        </ToggleCard>
                    </ul>
                    <p v-html="t('Step.Sorcery.Twists.other')"></p>
                </Card>
                <Card class="growth mt-4">
                    <p>
                        <strong>{{ t('Step.Core-talent.growth') }}</strong
                        >: {{ t('Step.Sorcery.growth') }}
                    </p>
                </Card>
            </div>
        </ReferenceCard>
        <Card class="random-wild-surges">
            <p v-html="t('Step.Sorcery.Wild-surges.instructions')"></p>
            <div class="crucibles grid w-full grid-cols-2 gap-4 max-md:grid-cols-1">
                <CrucibleCard
                    :title="t('Step.Sorcery.Wild-surges.A.title')"
                    :items="wildSurgesData.a"
                    :label-function="(item: string) => t(`Step.Sorcery.Wild-surges.A.${item}`)"
                    v-model="adventurer.talentsData[Step.SORCERY].wildSurgeCrucibles.a"
                />
                <CrucibleCard
                    :title="t('Step.Sorcery.Wild-surges.B.title')"
                    :items="wildSurgesData.b"
                    :label-function="(item: string) => t(`Step.Sorcery.Wild-surges.B.${item}`)"
                    v-model="adventurer.talentsData[Step.SORCERY].wildSurgeCrucibles.b"
                />
            </div>
        </Card>
    </StepFrame>
</template>

<script setup lang="ts">
import type { AdventurerWithTalent } from '@/adventurer';
import magicPathsData from '@/assets/data/magic-paths.json';
import magicTechniquesData from '@/assets/data/magic-techniques.json';
import wildSurgesData from '@/assets/data/wild-surges.json';
import { t } from '@/i18n/locale';
import { Step } from '@/step';
import { computed } from 'vue';

const props = defineProps({
    adventurer: {
        type: Object as () => AdventurerWithTalent<'sorcery'>,
        required: true
    }
});

/** The twists a sorcerer can pick from (`Step.Sorcery.Twists`). */
const twistsData = ['wild-surge', 'vex', 'curse'];

const sorcery = computed(() => props.adventurer.talentsData[Step.SORCERY]);
// Saves made before the Community Edition text have no chosen twists yet
sorcery.value.twists ??= [];

function onToggleTwist(twist: string) {
    const twists = (sorcery.value.twists ??= []);
    const index = twists.indexOf(twist);
    if (index === -1) twists.push(twist);
    else twists.splice(index, 1);
}

function onToggleMagicPath(magicPath: string) {
    const index = props.adventurer.talentsData[Step.SORCERY].magicPaths.indexOf(magicPath);
    if (index === -1) props.adventurer.talentsData[Step.SORCERY].magicPaths.push(magicPath);
    else props.adventurer.talentsData[Step.SORCERY].magicPaths.splice(index, 1);
}

function onToggleTechnique(technique: string) {
    const index = props.adventurer.talentsData[Step.SORCERY].techniques.indexOf(technique);
    if (index === -1) props.adventurer.talentsData[Step.SORCERY].techniques.push(technique);
    else props.adventurer.talentsData[Step.SORCERY].techniques.splice(index, 1);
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

ul.magic-paths,
ul.magic-techniques {
    grid-template-columns: repeat(8, 1fr);
}

.crucibles > .card {
    width: 100%;
    grid-column: span 1;
}

@media (max-width: 1024px) {
    ul.magic-paths,
    ul.magic-techniques {
        grid-template-columns: repeat(4, 1fr);
    }
}

@media (max-width: 768px) {
    ul.magic-paths,
    ul.magic-techniques {
        grid-template-columns: repeat(2, 1fr);
    }
}
</style>
