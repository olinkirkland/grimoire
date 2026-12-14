<template>
    <StepFrame>
        <ReferenceCard :page="50">
            <p v-html="t('Step.Background.instructions')"></p>
        </ReferenceCard>
        <Card class="background">
            <section class="mb-3">
                <InputGroup v-model="adventurer[currentStep].name" :placeholder="t('Step.Background.placeholder')">
                    <span>{{ t('Step.Background.label') }}</span>
                    <template #append>
                        <Button @click="onClickRandomBackground">
                            <i class="fas fa-random"></i>
                        </Button>
                    </template>
                </InputGroup>
            </section>
            <section class="mb-3">
                <p v-html="t('Step.Background.Wises.instructions')"></p>
                <ul class="wises w-full grid grid-cols-3 gap-4 max-md:grid-cols-1">
                    <li>
                        <InputGroup
                            v-model="adventurer[currentStep].wises[0]"
                            :placeholder="t('Step.Background.Wises.placeholder-1')"
                            ><span>#1</span>
                        </InputGroup>
                    </li>
                    <li>
                        <InputGroup
                            v-model="adventurer[currentStep].wises[1]"
                            :placeholder="t('Step.Background.Wises.placeholder-2')"
                            ><span>#2</span>
                        </InputGroup>
                    </li>
                    <li>
                        <InputGroup
                            v-model="adventurer[currentStep].wises[2]"
                            :placeholder="t('Step.Background.Wises.placeholder-3')"
                            ><span>#3</span>
                        </InputGroup>
                    </li>
                </ul>
            </section>

            <TableCard :items="backgroundsData">
                <template #item="{ item }">
                    <div
                        class="background-item justify-between w-full max-md:flex-col max-md:overflow-hidden"
                        @click="onClickBackground(item)"
                    >
                        <p v-html="makeBackgroundNamesString(item.names)"></p>
                        <p v-html="makeBackgroundWisesString(item.wises)"></p>
                    </div>
                </template>
            </TableCard>
        </Card>
    </StepFrame>
</template>

<script setup lang="ts">
import Adventurer from '@/adventurer';
import backgroundsData from '@/assets/data/backgrounds.json';
import { t } from '@/i18n/locale';

const props = defineProps({
    adventurer: {
        type: Object as () => Adventurer,
        required: true
    },
    step: {
        type: String as () => 'background' | 'background-2',
        default: false
    }
});

const currentStep: 'background' | 'heritage' = props.step === 'background' ? 'background' : 'heritage';

function makeBackgroundNamesString(names: string[]) {
    const tNames = names.map((name) => t(`Step.Background.Names.${name}`));
    return t(`Step.Background.list-template-1`, {
        name1: tNames[0],
        name2: tNames[1],
        name3: tNames[2]
    });
}

function makeBackgroundWisesString(wises: string[]) {
    const tWises = wises.map((wise) => t(`Step.Background.Wises.${wise}`));
    return t(`Step.Background.list-template-2`, {
        wise1: tWises[0],
        wise2: tWises[1],
        wise3: tWises[2]
    });
}

function onClickBackground(background: any, name?: string) {
    props.adventurer[currentStep].name = t(`Step.Background.Names.${background.names[0]}`);
    props.adventurer[currentStep].wises = background.wises.map((wise: string) => t(`Step.Background.Wises.${wise}`));
}

function onClickRandomBackground() {
    const randomBackground = backgroundsData[Math.floor(Math.random() * backgroundsData.length)];
    onClickBackground(randomBackground);
}
</script>

<style scoped lang="scss">
.background {
    .input-group {
        width: 100%;
        max-width: 100%;
    }
}

.background-item {
    display: flex;
    cursor: pointer;
}

@media (max-width: 768px) {
    .background-item {
        text-overflow: ellipsis;
        * {
            white-space: wrap;
        }
    }
}
</style>
