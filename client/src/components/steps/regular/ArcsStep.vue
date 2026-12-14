<template>
    <StepFrame>
        <ReferenceCard :page="15">
            <p v-html="t('Step.Arcs.instructions')"></p>
        </ReferenceCard>
        <Card glass>
            <Card v-for="(arc, index) in adventurer.arcs" class="arc-card" :key="index">
                <header class="items-center justify-between w-full h-13 pl-4 pr-1.5 overflow-hidden">
                    <p v-html="t('Step.Arcs.arc-name', { index: (index + 1).toString() })"></p>
                    <!-- Remove Bond Button -->
                    <Button @click="removeArc(index)" icon>
                        <i class="fas fa-trash"></i>
                    </Button>
                </header>
                <div class="arc-card__content flex-col gap-4 w-full p-4">
                    <TextAreaGroup v-model="arc.description" :placeholder="t('Step.Arcs.Description.placeholder')">
                    </TextAreaGroup>
                </div>
            </Card>
            <Button
                @click="onClickAddArc"
                primary
                full-width-mobile
                :class="adventurer.arcs.length === 0 ? 'mx-auto' : 'ml-auto'"
            >
                <i class="fas fa-plus"></i>
                <span>{{ t('Step.Arcs.add') }}</span>
            </Button>
        </Card>
        <Card>
            <p v-html="t('Step.Arcs.advice')"></p>
            <TableGroup>
                <TableCard :title="t('Step.Arcs.Table.ambitions')" :items="arcsData.ambitions">
                    <template #item="{ item }">
                        <span class="ellipsis text-center">{{ t(`Step.Arcs.Table.${item}`) }}</span>
                    </template>
                </TableCard>
                <TableCard :title="t('Step.Arcs.Table.struggles')" :items="arcsData.struggles">
                    <template #item="{ item }">
                        <span class="ellipsis text-center">{{ t(`Step.Arcs.Table.${item}`) }}</span>
                    </template>
                </TableCard>
                <TableCard :title="t('Step.Arcs.Table.growth')" :items="arcsData.growth">
                    <template #item="{ item }">
                        <span class="ellipsis text-center">{{ t(`Step.Arcs.Table.${item}`) }}</span>
                    </template>
                </TableCard>
            </TableGroup>
        </Card>
    </StepFrame>
</template>

<script setup lang="ts">
import Adventurer from '@/adventurer';
import arcsData from '@/assets/data/arcs.json';
import TextAreaGroup from '@/components/ui/TextAreaGroup.vue';
import { t } from '@/i18n/locale';

const props = defineProps({
    adventurer: {
        type: Object as () => Adventurer,
        required: true
    }
});

function onClickAddArc() {
    props.adventurer.arcs.push({ description: '' });
}

function removeArc(index: number) {
    props.adventurer.arcs.splice(index, 1);
}
</script>

<style scoped lang="scss">
.card.arc-card {
    padding: 0;
    gap: 0;
    header {
        display: flex;
        background-color: var(--overlay);
        border-bottom: 1px dashed var(--surface-border);
    }

    > .arc-card__content {
        display: flex;
    }
}
</style>
