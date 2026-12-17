<template>
    <StepFrame>
        <ReferenceCard :page="talent?.page" floating-reference-tip>
            <div>
                <h2>{{ t('Step.Talents.talent-by-path', { path: t('Step.Path.Witch.name') }) }}</h2>
                <h3>⬦ {{ t('Step.Herbalism.title') }}</h3>
                <p v-html="t('Step.Talents.Herbalism.description')"></p>
            </div>
        </ReferenceCard>
        <Card>
            <p v-html="t('Step.Herbalism.instructions')"></p>
            <div class="w-full grid grid-cols-2 gap-4 max-md:grid-cols-1">
                <InputGroup
                    v-for="i in [0, 1]"
                    :key="i"
                    v-model="data.herbs[i]"
                    :placeholder="t(`Step.Herbalism.placeholder-${i + 1}`)"
                >
                    {{ t('Step.Herbalism.label') }} #{{ i + 1 }}
                    <template #append>
                        <Button @click="data.herbs[i] = randomHerb()">
                            <i class="fas fa-magic"></i>
                        </Button>
                    </template>
                </InputGroup>
            </div>
            <TableGroup>
                <TableCard :title="t('Step.Herbalism.Crucibles.Prefixes.title')" :items="herbalismData.prefixes">
                    <template #item="{ item }">
                        <span class="ellipsis text-center">{{ t(`Step.Herbalism.Crucibles.Prefixes.${item}`) }}</span>
                    </template>
                </TableCard>
                <TableCard :title="t('Step.Herbalism.Crucibles.Suffixes.title')" :items="herbalismData.suffixes">
                    <template #item="{ item }">
                        <span class="ellipsis text-center">{{ t(`Step.Herbalism.Crucibles.Suffixes.${item}`) }}</span>
                    </template>
                </TableCard>
            </TableGroup>
        </Card>
    </StepFrame>
</template>

<script setup lang="ts">
import type { AdventurerWithTalent } from '@/adventurer';
import herbalismData from '@/assets/data/herbalism.json';
import talentDefinitionsData from '@/assets/data/talents.json';
import { t } from '@/i18n/locale';
import { Step } from '@/step';
import { capitalizeFirstLetter } from '@/utils/string-util';
import { computed } from 'vue';

const props = defineProps({
    adventurer: {
        type: Object as () => AdventurerWithTalent<'herbalism'>,
        required: true
    }
});

const talent = talentDefinitionsData.find((talent) => talent.id === Step.HERBALISM);
const data = computed(() => props.adventurer.talentsData[Step.HERBALISM]);

const pick = (items: string[]): string => items[Math.floor(Math.random() * items.length)];

/** One word from each side of the herbalism crucible, smashed together (e.g. snakeberry). */
function randomHerb(): string {
    return capitalizeFirstLetter(
        t(`Step.Herbalism.Crucibles.Prefixes.${pick(herbalismData.prefixes)}`) +
            t(`Step.Herbalism.Crucibles.Suffixes.${pick(herbalismData.suffixes)}`)
    );
}
</script>

<style scoped lang="scss">
:deep(.card--reference h2) {
    font-style: italic;
    color: var(--surface-alt);
}
</style>
