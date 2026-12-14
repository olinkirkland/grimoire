<template>
    <StepFrame>
        <ReferenceCard :page="74" floating-reference-tip>
            <div>
                <h2>{{ t('Step.Core-talent.heading') }}</h2>
                <h3>◈ {{ t(`Step.Pact.title`) }}</h3>
                <p v-html="t(`Step.Pact.description`)"></p>
                <div class="gifts-obligations grid grid-cols-2 gap-4 mt-4 max-md:grid-cols-1">
                    <Card class="gifts">
                        <p v-html="t('Step.Pact.gifts')"></p>
                    </Card>
                    <Card class="obligations">
                        <p v-html="t('Step.Pact.obligations')"></p>
                    </Card>
                </div>
                <Card class="growth mt-4">
                    <p>
                        <strong>{{ t('Step.Core-talent.growth') }}</strong
                        >: {{ t('Step.Pact.growth') }}
                    </p>
                </Card>
            </div>
        </ReferenceCard>
        <Card class="patron-creation">
            <p v-html="t('Step.Pact.Patron-creation.instructions')"></p>
            <InputGroup
                v-model="adventurer.talentsData[Step.PACT].patron.name"
                :placeholder="t('Step.Pact.Name.placeholder')"
            >
                {{ t('Step.Pact.Name.label') }}
            </InputGroup>
            <NamePicker
                id="patron-name"
                :name-tables="nameTablesData"
                :name-category-label-function="(item: string) => t(`Step.Pact.Name.Tables.${item}`)"
                v-model:name="adventurer.talentsData[Step.PACT].patron.name"
            >
                <p v-html="t('Step.Pact.Name.instructions')"></p>
            </NamePicker>
            <div class="trappings w-full grid grid-cols-3 gap-4 py-4 max-md:grid-cols-1">
                <div class="w-full flex-col gap-4">
                    <p v-html="t('Step.Pact.Communication.instructions')"></p>
                    <InputGroup
                        v-model="adventurer.talentsData[Step.PACT].patron.communication"
                        :placeholder="t('Step.Pact.Communication.placeholder')"
                    >
                    </InputGroup>
                </div>
                <div class="w-full flex-col gap-4">
                    <p v-html="t('Step.Pact.Color.instructions')"></p>
                    <InputGroup
                        v-model="adventurer.talentsData[Step.PACT].patron.color"
                        :placeholder="t('Step.Pact.Color.placeholder')"
                    >
                    </InputGroup>
                </div>
                <div class="w-full flex-col gap-4">
                    <p v-html="t('Step.Pact.Followers.instructions')"></p>
                    <ButtonBar class="followers" full-width>
                        <!-- Many, Some, Just me -->
                        <Button
                            @click="adventurer.talentsData[Step.PACT].patron.followers = 'many'"
                            :pressed="adventurer.talentsData[Step.PACT].patron.followers === 'many'"
                        >
                            {{ t('Step.Pact.Followers.many') }}
                        </Button>
                        <Button
                            @click="adventurer.talentsData[Step.PACT].patron.followers = 'some'"
                            :pressed="adventurer.talentsData[Step.PACT].patron.followers === 'some'"
                        >
                            {{ t('Step.Pact.Followers.some') }}
                        </Button>
                        <Button
                            @click="adventurer.talentsData[Step.PACT].patron.followers = 'just-me'"
                            :pressed="adventurer.talentsData[Step.PACT].patron.followers === 'just-me'"
                        >
                            <span class="span ellipsis">
                                {{ t('Step.Pact.Followers.just-me') }}
                            </span>
                        </Button>
                    </ButtonBar>
                </div>
            </div>
            <TextAreaGroup
                v-model="adventurer.talentsData[Step.PACT].patron.details"
                :placeholder="t('Step.Pact.Details.placeholder')"
            >
                {{ t('Step.Pact.Details.label') }}
            </TextAreaGroup>
            <div class="crucibles w-full grid grid-cols-2 gap-4 max-md:grid-cols-1">
                <CrucibleCard
                    :title="t('Step.Pact.Patron-creation.Crucibles.Nature.label')"
                    :items="patronTrappingsData.nature"
                    :label-function="(item: string) => t(`Step.Pact.Patron-creation.Crucibles.Nature.${item}`)"
                    v-model="adventurer.talentsData[Step.PACT].patron.patronCrucibles.nature"
                />
                <CrucibleCard
                    :title="t('Step.Pact.Patron-creation.Crucibles.Desires.label')"
                    :items="patronTrappingsData.desires"
                    :label-function="(item: string) => t(`Step.Pact.Patron-creation.Crucibles.Desires.${item}`)"
                    v-model="adventurer.talentsData[Step.PACT].patron.patronCrucibles.desires"
                />
            </div>
        </Card>
    </StepFrame>
</template>

<script setup lang="ts">
import type { AdventurerWithTalent } from '@/adventurer';
import nameTablesData from '@/assets/data/patron-name-tables.json';
import patronTrappingsData from '@/assets/data/patron-trappings.json';
import TextAreaGroup from '@/components/ui/TextAreaGroup.vue';
import { t } from '@/i18n/locale';
import { Step } from '@/step';

const props = defineProps({
    adventurer: {
        type: Object as () => AdventurerWithTalent<'pact'>,
        required: true
    }
});
</script>

<style scoped lang="scss">
:deep(.card--reference h2) {
    font-style: italic;
    color: var(--surface-alt);
}

.card.growth {
    background-color: var(--surface);
}

.trappings > div {
    display: flex;
}

.crucibles > * {
    width: 100%;
}
</style>
