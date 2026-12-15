<template>
    <ModalFrame class="edit-domain-modal max-w-384">
        <template v-slot:header>
            <ModalHeader close-button>
                <h2>{{ t(`${modal}.title`) }}</h2>
            </ModalHeader>
        </template>
        <template v-slot:content>
            <div class="edit-domain-modal__content flex flex-col w-full items-stretch gap-4">
                <p v-html="t(`${modal}.instructions`)"></p>
                <InputGroup v-model="localValue.name" :placeholder="t(`${labels}.Name.placeholder`)">
                    <span> {{ t(`${labels}.Name.label`) }} </span>
                </InputGroup>
                <InputGroup
                    v-if="!rite"
                    v-model="localValue.description"
                    :placeholder="t('Step.Channel-divinity.Domains.Utility.placeholder')"
                >
                    <span> {{ t('Step.Channel-divinity.Domains.Utility.label') }} </span>
                </InputGroup>
                <InputGroup
                    v-if="!rite"
                    v-model="localValue.tenets"
                    :placeholder="t('Step.Channel-divinity.Domains.Tenets.placeholder')"
                >
                    <span> {{ t('Step.Channel-divinity.Domains.Tenets.label') }} </span>
                </InputGroup>
                <InputGroup v-model="localValue.magic" :placeholder="t(`${labels}.Magic.placeholder`)">
                    <span> {{ t(`${labels}.Magic.label`) }} </span>
                </InputGroup>
            </div>
            <Card v-if="rite" class="preset-domains table-card mt-4">
                <ul class="domain-list">
                    <li
                        v-for="(riteId, index) in ritesData"
                        :key="index"
                        class="flex flex-col p-4 gap-0 items-stretch"
                        @click="onClickApplyRite(riteId)"
                    >
                        <h3 v-html="t(`Step.Channel-divinity.Rites.${capitalizeFirstLetter(riteId)}.name`)"></h3>
                        <p v-html="t(`Step.Channel-divinity.Rites.${capitalizeFirstLetter(riteId)}.magic`)"></p>
                    </li>
                </ul>
            </Card>
            <Card v-else class="preset-domains table-card mt-4">
                <ul class="domain-list">
                    <li
                        v-for="(domain, index) in domainsData"
                        :key="index"
                        class="flex flex-col p-4 gap-0 items-stretch"
                        @click="onClickApplyDomain(domain)"
                    >
                        <!-- Domain card to pick from -->
                        <h3 v-html="t(`Step.Channel-divinity.${capitalizeFirstLetter(domain)}.name`)"></h3>
                        <p v-html="t(`Step.Channel-divinity.${capitalizeFirstLetter(domain)}.description`)"></p>
                        <p
                            v-html="
                                t(`Step.Channel-divinity.Domains.tenets-phrase`, {
                                    tenets: t(`Step.Channel-divinity.${capitalizeFirstLetter(domain)}.tenets`)
                                })
                            "
                        ></p>
                        <p
                            v-html="
                                t(`Step.Channel-divinity.Domains.magic-phrase`, {
                                    magic: t(`Step.Channel-divinity.${capitalizeFirstLetter(domain)}.magic`)
                                })
                            "
                        ></p>
                    </li></ul
            ></Card>
        </template>
        <template v-slot:footer>
            <Button @click="onClickCancel">
                <span>{{ t(`${modal}.cancel`) }}</span>
            </Button>
            <Button @click="onClickSave" primary>
                <i class="fas fa-save"></i>
                <span>{{ t(`${modal}.save`) }}</span>
            </Button>
        </template>
    </ModalFrame>
</template>

<script setup lang="ts">
import domainsData from '@/assets/data/domains.json';
import ritesData from '@/assets/data/rites.json';
import ModalFrame from '@/components/modals/ModalFrame.vue';
import ModalHeader from '@/components/modals/ModalHeader.vue';
import InputGroup from '@/components/ui/InputGroup.vue';
import ModalController from '@/controllers/modal-controller';
import { t } from '@/i18n/locale';
import { capitalizeFirstLetter } from '@/utils/string-util';
import { computed, ref } from 'vue';

type Domain = {
    name: string;
    description: string;
    tenets: string;
    magic: string;
};

const props = defineProps<{
    modelValue: Domain;
    /** Edit a cleric's rite (name and magic only) instead of a domain. */
    rite?: boolean;
}>();

const modal = computed(() => (props.rite ? 'Modals.Edit-rite' : 'Modals.Edit-domain'));
const labels = computed(() => `Step.Channel-divinity.${props.rite ? 'Rites' : 'Domains'}`);

const localValue = ref<Domain>({
    name: props.modelValue.name,
    description: props.modelValue.description,
    tenets: props.modelValue.tenets,
    magic: props.modelValue.magic
});

function onClickApplyDomain(domain: string) {
    // Set this domain to the selected one
    const domainKey = capitalizeFirstLetter(domain);
    localValue.value.name = t(`Step.Channel-divinity.${domainKey}.name`);
    localValue.value.description = t(`Step.Channel-divinity.${domainKey}.description`);
    localValue.value.tenets = t(`Step.Channel-divinity.${domainKey}.tenets`);
    localValue.value.magic = t(`Step.Channel-divinity.${domainKey}.magic`);
}

function onClickApplyRite(rite: string) {
    const riteKey = capitalizeFirstLetter(rite);
    localValue.value.name = t(`Step.Channel-divinity.Rites.${riteKey}.name`);
    localValue.value.magic = t(`Step.Channel-divinity.Rites.${riteKey}.magic`);
}

function onClickSave() {
    // Emit the new value to the parent component
    props.modelValue.description = localValue.value.description;
    props.modelValue.name = localValue.value.name;
    props.modelValue.tenets = localValue.value.tenets;
    props.modelValue.magic = localValue.value.magic;
    ModalController.close();
}

function onClickCancel() {
    // Close the modal without saving
    ModalController.close();
}
</script>

<style scoped lang="scss">
.preset-domains {
    li {
        font-style: normal;
        cursor: pointer;

        h3 {
            margin-bottom: 0;
        }

        h3 + p {
            font-style: italic;
        }
    }
}
</style>
