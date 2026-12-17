<template>
    <StepFrame>
        <ReferenceCard :page="14">
            <p v-html="t('Step.Bonds.instructions')"></p>
        </ReferenceCard>
        <Card glass class="bonds">
            <Card class="bond-card" v-for="(bond, index) in adventurer.bonds" :key="index">
                <header class="items-center justify-between w-full h-13 pl-4 pr-1.5 overflow-hidden">
                    <p
                        class="w-full overflow-hidden"
                        v-html="t('Step.Bonds.bond-with', { name: bond.name || '...' })"
                    ></p>
                    <!-- Remove Bond Button -->
                    <Button @click="removeBond(index)" class="remove-bond" icon>
                        <i class="fas fa-trash"></i>
                    </Button>
                </header>
                <div class="bond-card__content flex-col gap-4 w-full p-4">
                    <div class="inputs w-full grid grid-cols-3 gap-4 max-md:grid-cols-1">
                        <!-- Name -->
                        <InputGroup v-model="bond.name" :placeholder="t('Step.Bonds.Name.placeholder')">
                            <span>{{ t('Step.Bonds.Name.label') }}</span>
                        </InputGroup>

                        <!-- Intensity -->
                        <InputGroup v-model="bond.intensity" :placeholder="t('Step.Bonds.Intensity.placeholder')">
                            <span>{{ t('Step.Bonds.Intensity.label') }}</span>
                            <template #append>
                                <Button @click="bond.intensity = getRandomIntensity()">
                                    <i class="fas fa-random"></i>
                                </Button>
                            </template>
                        </InputGroup>

                        <!-- Nature -->
                        <InputGroup v-model="bond.nature" :placeholder="t('Step.Bonds.Nature.placeholder')">
                            <span>{{ t('Step.Bonds.Nature.label') }}</span>
                            <template #append>
                                <Button @click="bond.nature = getRandomNature()">
                                    <i class="fas fa-random"></i>
                                </Button>
                            </template>
                        </InputGroup>
                    </div>
                    <TextAreaGroup v-model="bond.description" :placeholder="t('Step.Bonds.Description.placeholder')">
                        <span>{{ t('Step.Bonds.Description.label') }}</span>
                    </TextAreaGroup>
                </div>
            </Card>
            <Button
                @click="onClickAddBond"
                primary
                full-width-mobile
                :class="adventurer.bonds.length === 0 ? 'mx-auto' : 'ml-auto'"
            >
                <i class="fas fa-plus"></i>
                <span>{{ t('Step.Bonds.add') }}</span>
            </Button>
        </Card>
        <Card>
            <p v-html="t('Step.Bonds.advice')"></p>
            <TableGroup>
                <TableCard :title="t('Step.Bonds.Intensity.label')" :items="bondsData.intensity">
                    <template #item="{ item }">
                        <span class="ellipsis text-center">{{ t(`Step.Bonds.Intensity.${item}`) }}</span>
                    </template>
                </TableCard>
                <TableCard :title="t('Step.Bonds.Nature.label')" :items="bondsData.nature">
                    <template #item="{ item }">
                        <span class="ellipsis text-center">{{ t(`Step.Bonds.Nature.${item}`) }}</span>
                    </template>
                </TableCard>
            </TableGroup>
            <p v-html="t('Step.Bonds.examples')"></p>
        </Card>
    </StepFrame>
</template>

<script setup lang="ts">
import Adventurer from '@/adventurer';
import bondsData from '@/assets/data/bonds.json';
import TextAreaGroup from '@/components/ui/TextAreaGroup.vue';
import { t } from '@/i18n/locale';

const props = defineProps({
    adventurer: {
        type: Object as () => Adventurer,
        required: true
    }
});

function onClickAddBond() {
    props.adventurer.bonds.push({ name: '', intensity: '', nature: '', description: '' });
}

function removeBond(index: number) {
    props.adventurer.bonds.splice(index, 1);
}

function getRandomIntensity() {
    const intensities = bondsData.intensity;
    return t(`Step.Bonds.Intensity.${intensities[Math.floor(Math.random() * intensities.length)]}`);
}

function getRandomNature() {
    const natures = bondsData.nature;
    return t(`Step.Bonds.Nature.${natures[Math.floor(Math.random() * natures.length)]}`);
}
</script>

<style scoped lang="scss">
.card.bond-card {
    padding: 0;
    gap: 0;
    header {
        display: flex;
        background-color: var(--overlay);
        border-bottom: 1px dashed var(--surface-border);

        > p {
            white-space: nowrap;
            text-overflow: ellipsis;
        }
    }

    > .bond-card__content {
        display: flex;
    }
}
</style>
