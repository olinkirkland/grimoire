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
                <h3>⬦ {{ t(`Step.Herbalism.title`) }}</h3>
                <p v-html="t('Step.Talents.Herbalism.description')"></p>
            </div>
        </ReferenceCard>
        <Card glass v-if="prefixOrSuffix">
            <h3 class="full-width text-center">{{ combinedCrucibleName }}</h3>
        </Card>
        <Card>
            <div class="crucibles w-full grid grid-cols-2 gap-4 max-md:grid-cols-1">
                <CrucibleCard
                    :items="herbalismData.prefixes"
                    :label-function="(item) => t(`Step.Herbalism.Crucibles.Prefixes.${item}`)"
                    :title="t('Step.Herbalism.Crucibles.Prefixes.title')"
                    v-model="adventurer.talentsData.herbalism.crucibles.prefix"
                />
                <CrucibleCard
                    :items="herbalismData.suffixes"
                    :label-function="(item) => t(`Step.Herbalism.Crucibles.Suffixes.${item}`)"
                    :title="t('Step.Herbalism.Crucibles.Suffixes.title')"
                    v-model="adventurer.talentsData.herbalism.crucibles.suffix"
                ></CrucibleCard>
            </div>
        </Card>
    </StepFrame>
</template>

<script setup lang="ts">
import type Adventurer from '@/adventurer';
import herbalismData from '@/assets/data/herbalism.json';
import talentDefinitionsData from '@/assets/data/talents.json';
import CrucibleCard from '@/components/ui/CrucibleCard.vue';
import { t } from '@/i18n/locale';
import type { HerbalismData } from '@/talents/data-types';
import { capitalizeFirstLetter } from '@/utils/string-util';
import { computed } from 'vue';

const props = defineProps({
    adventurer: {
        type: Object as () => Adventurer & { talentsData: { herbalism: HerbalismData } },
        required: true
    }
});

// Herbalism left the Druid list in the Community Edition: this step is kept (unregistered) for the Witch path.
const HERBALISM = 'herbalism';
const talent = talentDefinitionsData.find((talent) => talent.id === HERBALISM);

const combinedCrucibleName = computed(() => {
    const prefix = props.adventurer.talentsData.herbalism.crucibles.prefix;
    const suffix = props.adventurer.talentsData.herbalism.crucibles.suffix;
    return capitalizeFirstLetter(
        `${prefix && t(`Step.Herbalism.Crucibles.Prefixes.${prefix}`)}${suffix && t(`Step.Herbalism.Crucibles.Suffixes.${suffix}`)}`
    );
});

const prefixOrSuffix = computed(() => {
    const prefix = props.adventurer.talentsData.herbalism.crucibles.prefix;
    const suffix = props.adventurer.talentsData.herbalism.crucibles.suffix;
    return prefix || suffix;
});
</script>

<style scoped lang="scss">
:deep(.card--reference h2) {
    font-style: italic;
    color: var(--surface-alt);
}

.crucibles > .crucible {
    width: 100%;
}
</style>
