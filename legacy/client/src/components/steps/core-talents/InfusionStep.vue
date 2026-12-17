<template>
    <StepFrame>
        <ReferenceCard :page="55" floating-reference-tip>
            <div>
                <h2>{{ t('Step.Core-talent.heading') }}</h2>
                <h3>◈ {{ t(`Step.Infusion.title`) }}</h3>
                <p v-html="t(`Step.Infusion.description`)"></p>
                <Card class="growth mt-4">
                    <p>
                        <strong>{{ t('Step.Core-talent.growth') }}</strong>
                        : {{ t('Step.Infusion.growth') }}
                    </p>
                </Card>
            </div>
        </ReferenceCard>
        <Card class="arcana">
            <p v-html="t('Step.Infusion.Arcana.instructions')"></p>
            <InputGroup
                v-model="adventurer.talentsData.infusion.touchstones"
                :placeholder="t('Step.Infusion.Arcana.touchstones-placeholder')"
            >
                <span>{{ t('Step.Infusion.Arcana.touchstones-label') }}</span>
            </InputGroup>
            <InputGroup
                v-model="adventurer.talentsData.infusion.arcana"
                :placeholder="t('Step.Infusion.Arcana.arcana-placeholder')"
            >
                <span>{{ t('Step.Infusion.Arcana.arcana-label') }}</span>
            </InputGroup>
        </Card>
        <Card class="making-up-gadgets">
            <p v-html="t('Step.Infusion.Making-up-gadgets.instructions')"></p>
            <InputGroup
                v-model="adventurer.talentsData.infusion.babble"
                :placeholder="t('Step.Infusion.Making-up-gadgets.placeholder')"
            >
                <span>{{ t('Step.Infusion.Making-up-gadgets.label') }}</span>
                <template #append>
                    <Button @click="generateGadgetDescription">
                        <i class="fas fa-magic"></i>
                    </Button>
                </template>
            </InputGroup>
            <p
                class="text-center"
                v-html="t('Step.Infusion.Making-up-gadgets.Gadget-description.template-instructions')"
            ></p>
            <div class="crucibles w-full grid grid-cols-2 gap-4 max-md:grid-cols-1">
                <CrucibleCard
                    ref="prefixesCrucible"
                    :title="t('Step.Infusion.Making-up-gadgets.Babble-crucibles.prefixes')"
                    :items="prefixesData"
                    :label-function="
                        (item: string) => t(`Step.Infusion.Making-up-gadgets.Babble-crucibles.Prefixes.${item}`) + '-'
                    "
                    v-model="adventurer.talentsData.infusion.babbleCrucibles.prefix"
                ></CrucibleCard>
                <CrucibleCard
                    ref="suffixesCrucible"
                    :title="t('Step.Infusion.Making-up-gadgets.Babble-crucibles.suffixes')"
                    :items="suffixesData"
                    :label-function="
                        (item: string) => '-' + t(`Step.Infusion.Making-up-gadgets.Babble-crucibles.Suffixes.${item}`)
                    "
                    v-model="adventurer.talentsData.infusion.babbleCrucibles.suffix"
                ></CrucibleCard>
            </div>
            <TableGroup>
                <!-- Material -->
                <TableCard
                    :title="t('Step.Infusion.Making-up-gadgets.Gadget-description.material')"
                    :items="gadgetData.material"
                >
                    <template #item="{ item }">
                        <span class="ellipsis text-center">{{
                            t(`Step.Infusion.Making-up-gadgets.Gadget-description.Material.${item}`)
                        }}</span>
                    </template>
                </TableCard>
                <!-- Power -->
                <TableCard
                    :title="t('Step.Infusion.Making-up-gadgets.Gadget-description.power')"
                    :items="gadgetData.power"
                >
                    <template #item="{ item }">
                        <span class="ellipsis text-center">{{
                            t(`Step.Infusion.Making-up-gadgets.Gadget-description.Power.${item}`)
                        }}</span>
                    </template>
                </TableCard>
                <!-- Action -->
                <TableCard
                    :title="t('Step.Infusion.Making-up-gadgets.Gadget-description.action')"
                    :items="gadgetData.action"
                >
                    <template #item="{ item }">
                        <span class="ellipsis text-center">{{
                            t(`Step.Infusion.Making-up-gadgets.Gadget-description.Action.${item}`)
                        }}</span>
                    </template>
                </TableCard>
                <!-- Flaw -->
                <TableCard
                    :title="t('Step.Infusion.Making-up-gadgets.Gadget-description.flaw')"
                    :items="gadgetData.flaw"
                >
                    <template #item="{ item }">
                        <span class="ellipsis text-center">{{
                            t(`Step.Infusion.Making-up-gadgets.Gadget-description.Flaw.${item}`)
                        }}</span>
                    </template>
                </TableCard>
            </TableGroup>
            <p class="gadget-examples" v-html="t('Step.Infusion.Making-up-gadgets.Gadget-description.examples')"></p>
        </Card>
    </StepFrame>
</template>

<script setup lang="ts">
import type { AdventurerWithTalent } from '@/adventurer';
import { prefixes as prefixesData, suffixes as suffixesData } from '@/assets/data/technobabble.json';
import CrucibleCard from '@/components/ui/CrucibleCard.vue';
import { t } from '@/i18n/locale';
import { defineProps, ref } from 'vue';
import gadgetData from '@/assets/data/gadget.json';
import { capitalizeFirstLetter } from '@/utils/string-util';
const props = defineProps({
    adventurer: {
        type: Object as () => AdventurerWithTalent<'infusion'>,
        required: true
    }
});

function generateGadgetDescription() {
    // Randomize the prefix and suffix from the adventurer's talents data
    const prefix = (props.adventurer.talentsData.infusion.babbleCrucibles.prefix =
        prefixesData[Math.floor(Math.random() * prefixesData.length)]);
    const suffix = (props.adventurer.talentsData.infusion.babbleCrucibles.suffix =
        suffixesData[Math.floor(Math.random() * suffixesData.length)]);

    const gadgetName = capitalizeFirstLetter(
        t(`Step.Infusion.Making-up-gadgets.Babble-crucibles.Prefixes.${prefix}`) +
            t(`Step.Infusion.Making-up-gadgets.Babble-crucibles.Suffixes.${suffix}`)
    );

    const material = gadgetData.material[Math.floor(Math.random() * gadgetData.material.length)];
    const power = gadgetData.power[Math.floor(Math.random() * gadgetData.power.length)];
    const action = gadgetData.action[Math.floor(Math.random() * gadgetData.action.length)];
    const flaw = gadgetData.flaw[Math.floor(Math.random() * gadgetData.flaw.length)];

    props.adventurer.talentsData.infusion.babble = t(`Step.Infusion.Making-up-gadgets.Gadget-description.template`, {
        name: gadgetName,
        material: t(`Step.Infusion.Making-up-gadgets.Gadget-description.Material.${material}`),
        power: t(`Step.Infusion.Making-up-gadgets.Gadget-description.Power.${power}`),
        action: t(`Step.Infusion.Making-up-gadgets.Gadget-description.Action.${action}`),
        flaw: t(`Step.Infusion.Making-up-gadgets.Gadget-description.Flaw.${flaw}`)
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

.crucibles > * {
    width: 100%;
}
</style>
