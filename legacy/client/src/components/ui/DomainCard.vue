<template>
    <Card :class="{ empty: !domain.name }">
        <h3>{{ domain.name }}</h3>
        <p class="domain-type w-full -mt-1.5 mb-3">
            {{ t(`${labels}.${primary ? 'major' : 'minor'}`) }}
        </p>
        <p v-if="!domain.name" class="no-domain w-full">
            {{ t(`${labels}.empty`) }}
        </p>
        <div class="domain__content flex flex-col gap-1.5 items-stretch" v-if="domain.name">
            <p v-if="domain.description">
                <em>{{ domain.description }}</em>
            </p>
            <p
                v-if="domain.tenets"
                v-html="t(`Step.Channel-divinity.Domains.tenets-phrase`, { tenets: domain.tenets })"
            ></p>
            <p
                v-if="domain.magic"
                v-html="t(`Step.Channel-divinity.Domains.magic-phrase`, { magic: domain.magic })"
            ></p>
        </div>
        <div class="controls flex justify-center w-full pt-3 mt-auto items-start gap-4">
            <Button @click="onClickRoll">
                <i class="fas fa-random"></i>
                <span>{{ t('roll') }}</span>
            </Button>
            <Button @click="onClickEdit">
                <i class="fas fa-edit"></i>
                <span>{{ t('edit') }}</span>
            </Button>
        </div>
    </Card>
</template>

<script setup lang="ts">
import domainsData from '@/assets/data/domains.json';
import ritesData from '@/assets/data/rites.json';
import EditDomainModal from '@/components/modals/templates/EditDomainModal.vue';
import ModalController from '@/controllers/modal-controller';
import { t } from '@/i18n/locale';
import { Domain } from '@/types/types';
import { capitalizeFirstLetter } from '@/utils/string-util';
import { computed } from 'vue';

const props = defineProps({
    primary: Boolean,
    /** A cleric's rite (name and magic only) instead of a paladin's domain. */
    rite: Boolean,
    domain: {
        type: Object as () => Domain,
        required: true
    }
});

const labels = computed(() => `Step.Channel-divinity.${props.rite ? 'Rites' : 'Domains'}`);

function onClickRoll() {
    if (props.rite) {
        const riteKey = capitalizeFirstLetter(ritesData[Math.floor(Math.random() * ritesData.length)]);
        props.domain.name = t(`Step.Channel-divinity.Rites.${riteKey}.name`);
        props.domain.description = '';
        props.domain.tenets = '';
        props.domain.magic = t(`Step.Channel-divinity.Rites.${riteKey}.magic`);
        return;
    }
    // Set this domain to a random one
    const randomIndex = Math.floor(Math.random() * domainsData.length);
    const randomDomainKey = capitalizeFirstLetter(domainsData[randomIndex]);
    props.domain.name = t(`Step.Channel-divinity.${randomDomainKey}.name`);
    props.domain.description = t(`Step.Channel-divinity.${randomDomainKey}.description`);
    props.domain.tenets = t(`Step.Channel-divinity.${randomDomainKey}.tenets`);
    props.domain.magic = t(`Step.Channel-divinity.${randomDomainKey}.magic`);
}

function onClickEdit() {
    ModalController.open(EditDomainModal, {
        modelValue: props.domain,
        rite: props.rite
    });
}
</script>

<style scoped lang="scss">
.domain-type {
    color: var(--surface-alt);
    font-size: 1.4rem;
    font-style: italic;
}

.card {
    gap: 0;
}

.empty {
    align-items: center;
    justify-content: center;
    > p.domain-type {
        display: none;
    }

    .controls {
        margin-top: unset;
    }
}

.no-domain {
    text-align: center;
    font-style: italic;
    color: var(--surface-alt);
}
</style>
