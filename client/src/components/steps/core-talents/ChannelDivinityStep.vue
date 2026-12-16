<template>
    <StepFrame>
        <ReferenceCard :page="61" floating-reference-tip>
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
                    v-model="channelDivinity.god.name"
                    :placeholder="t('Step.Channel-divinity.God-name.placeholder')"
                >
                    <span> {{ t('Step.Channel-divinity.God-name.label') }} </span>
                </InputGroup>
                <InputGroup
                    v-model="channelDivinity.god.epithet"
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
                v-model:name="channelDivinity.god.name"
            >
                <p v-html="t('Step.Channel-divinity.God-name.Generator.instructions')"></p>
            </NamePicker>
        </Card>
        <Card>
            <p v-html="t('Step.Channel-divinity.God-domain.instructions')"></p>
            <TableCard :title="t('Step.Channel-divinity.God-domain.title')" :items="godDomainsData" :many="true">
                <template #item="{ item }">
                    <span
                        class="ellipsis text-center pickable"
                        @click="channelDivinity.godDomain = godDomainName(item)"
                    >
                        {{ godDomainName(item) }}
                    </span>
                </template>
            </TableCard>
            <InputGroup
                v-model="channelDivinity.godDomain"
                :placeholder="t('Step.Channel-divinity.God-domain.placeholder')"
            >
                <span>{{ t('Step.Channel-divinity.God-domain.label') }}</span>
            </InputGroup>
        </Card>
        <Card>
            <p v-html="t('Step.Channel-divinity.Tenets.instructions')"></p>
            <div class="tenet-inputs w-full grid grid-cols-3 gap-4 max-md:grid-cols-1">
                <InputGroup
                    v-for="index in [0, 1, 2]"
                    :key="index"
                    v-model="tenets[index]"
                    :placeholder="t(`Step.Channel-divinity.Tenets.placeholder-${index + 1}`)"
                />
            </div>
        </Card>
        <Card>
            <p v-html="t('Step.Channel-divinity.Rites.instructions')"></p>
            <div class="domains-list w-full grid grid-cols-3 gap-4 max-md:grid-cols-1">
                <DomainCard
                    v-for="(rite, index) in channelDivinity.domains"
                    :primary="index === 0"
                    :key="index"
                    :domain="rite"
                    rite
                ></DomainCard>
            </div>
        </Card>
    </StepFrame>
</template>

<script setup lang="ts">
import type { AdventurerWithTalent } from '@/adventurer';
import nameTablesData from '@/assets/data/god-name-tables.json';
import godDomainsData from '@/assets/data/god-domains.json';
import DomainCard from '@/components/ui/DomainCard.vue';
import { t } from '@/i18n/locale';
import { Step } from '@/step';
import { computed } from 'vue';

const props = defineProps({
    adventurer: {
        type: Object as () => AdventurerWithTalent<'channel-divinity'>,
        required: true
    }
});

const channelDivinity = computed(() => props.adventurer.talentsData[Step.CHANNEL_DIVINITY]);
// Saves made before the Community Edition text have no god domain or tenets yet
channelDivinity.value.godDomain ??= '';
channelDivinity.value.tenets ??= ['', '', ''];
const tenets = computed(() => channelDivinity.value.tenets ?? []);

const godDomainName = (domain: string): string => t(`Step.Channel-divinity.God-domain.Options.${domain}`);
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

.pickable {
    cursor: pointer;
}

.name-inputs > .input-group {
    width: 100%;
    max-width: 100%;
}
</style>
