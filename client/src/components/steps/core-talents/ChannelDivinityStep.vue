<template>
    <StepFrame>
        <ReferenceCard :page="58" floating-reference-tip>
            <div>
                <h2>{{ t('Step.Core-talent.heading') }}</h2>
                <h3>◈ {{ t(`Step.Channel-divinity.title`) }}</h3>
                <p v-html="t(`Step.Channel-divinity.description`)"></p>
                <Card class="growth mt-4">
                    <p>
                        <strong>{{ t('Step.Core-talent.growth') }}</strong
                        >: {{ t('Step.Channel-divinity.growth') }}
                    </p>
                </Card>
            </div>
        </ReferenceCard>
        <Card class="create-god">
            <p v-html="t('Step.Channel-divinity.God-name.instructions')"></p>
            <div class="name-inputs w-full grid grid-cols-2 gap-4 max-md:grid-cols-1">
                <InputGroup
                    v-model="adventurer.talentsData[Step.CHANNEL_DIVINITY].god.name"
                    :placeholder="t('Step.Channel-divinity.God-name.placeholder')"
                >
                    <span> {{ t('Step.Channel-divinity.God-name.label') }} </span>
                </InputGroup>
                <InputGroup
                    v-model="adventurer.talentsData[Step.CHANNEL_DIVINITY].god.epithet"
                    :placeholder="t('Step.Channel-divinity.God-epithet.placeholder')"
                >
                    <span> {{ t('Step.Channel-divinity.God-epithet.label') }} </span>
                </InputGroup>
            </div>
            <NamePicker
                id="god-name"
                :name-tables="nameTablesData"
                :name-category-label-function="
                    (key: string) => t(`Step.Channel-divinity.God-name.Generator.Tables.${key}`)
                "
                v-model:name="adventurer.talentsData[Step.CHANNEL_DIVINITY].god.name"
            >
                <p v-html="t('Step.Channel-divinity.God-name.Generator.instructions')"></p>
            </NamePicker>
        </Card>
        <Card>
            <p v-html="t('Step.Channel-divinity.Domains.instructions')"></p>
            <div class="domains-list w-full grid grid-cols-3 gap-4 max-md:grid-cols-1">
                <DomainCard
                    v-for="(domain, index) in adventurer.talentsData[Step.CHANNEL_DIVINITY].domains"
                    :primary="index === 0"
                    :key="index"
                    :domain="domain"
                ></DomainCard>
            </div>
        </Card>
        <Card class="holy-symbol">
            <p v-html="t('Step.Channel-divinity.Holy-symbol.instructions')"></p>
            <ul class="holy-symbols-list flex-wrap justify-center gap-4 max-md:gap-1.5">
                <li v-for="symbol in holySymbolsData" :key="symbol" class="w-32 h-32 max-md:w-24 max-md:h-24">
                    <img class="w-full h-full" :src="`${BASE_URL}assets/holy-symbols/${symbol}`" />
                </li>
            </ul>
        </Card>
    </StepFrame>
</template>

<script setup lang="ts">
import type { AdventurerWithTalent } from '@/adventurer';
import nameTablesData from '@/assets/data/god-name-tables.json';
import holySymbolsData from '@/assets/data/holy-symbols.json';
import DomainCard from '@/components/ui/DomainCard.vue';
import { t } from '@/i18n/locale';
import { BASE_URL } from '@/router';
import { Step } from '@/step';

const props = defineProps({
    adventurer: {
        type: Object as () => AdventurerWithTalent<'channel-divinity'>,
        required: true
    }
});
</script>

<style scoped lang="scss">
:deep(.card--reference h2) {
    font-style: italic;
    color: var(--surface-alt);
}

.god-name-input {
    width: 100%;
    max-width: 100%;
}

.card.growth {
    background-color: var(--surface);
}

.holy-symbols-list {
    display: flex;
}

.holy-symbols-list > li > img {
    object-fit: contain;
    border-radius: 0.4rem;
}

.name-inputs > .input-group {
    width: 100%;
    max-width: 100%;
}
</style>
