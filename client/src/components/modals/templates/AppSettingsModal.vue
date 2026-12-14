<template>
    <ModalFrame>
        <template v-slot:header>
            <ModalHeader closeButton>
                <h2>{{ t('Modals.App-settings.title') }}</h2>
            </ModalHeader>
        </template>
        <template v-slot:content>
            <div class="settings flex flex-col items-center! max-w-256 w-256 gap-6.5! max-md:max-w-full">
                <!-- Language -->
                <ul
                    class="language-list flex gap-4 items-stretch! max-w-full overflow-x-auto overflow-y-hidden"
                    v-if="languages.length > 1"
                >
                    <li
                        v-for="l in languages"
                        :key="l"
                        class="flex flex-col items-center! justify-center! gap-0!"
                        :class="{ selected: l === useI18n().locale.value }"
                        @click="changeLanguage(l)"
                    >
                        <img class="w-32" :src="`assets/flags/${l}.png`" :alt="l" />
                        <span class="relative -top-3 w-full">{{ t(`Language.${l}`) }}</span>
                    </li>
                </ul>
                <!-- Tracking -->
                <Card>
                    <div>
                        <h3>{{ t('Modals.App-settings.Tracking.title') }}</h3>
                        <p v-html="t('Modals.App-settings.Tracking.description')"></p>
                    </div>
                    <ButtonBar>
                        <Button @click="onClickTrackingOn" :pressed="isTrackingEnabled">
                            {{ t('on') }}
                        </Button>
                        <Button @click="onClickTrackingOff" :pressed="!isTrackingEnabled">
                            {{ t('off') }}
                        </Button>
                    </ButtonBar>
                </Card>
                <!-- Storage -->
                <Card>
                    <div>
                        <h3>{{ t('Modals.App-settings.Storage.title') }}</h3>
                        <p
                            v-html="
                                t('Modals.App-settings.Storage.description', {
                                    count: useAdventurersStore().adventurers.length.toString(),
                                    bytes: bytesToReadable(useAdventurersStore().bytesUsedEstimate())
                                })
                            "
                        ></p>
                    </div>
                    <Button @click="onClickClearStorage">
                        <i class="fas fa-trash-alt"></i>
                        <span>{{ t('Modals.App-settings.Storage.delete-all') }}</span>
                    </Button>
                </Card>
            </div>
        </template>
    </ModalFrame>
</template>

<script setup lang="ts">
import ModalFrame from '@/components/modals/ModalFrame.vue';
import ModalHeader from '@/components/modals/ModalHeader.vue';
import AppSettingsModal from '@/components/modals/templates/AppSettingsModal.vue';
import ModalController from '@/controllers/modal-controller';
import { changeLanguage, t } from '@/i18n/locale';
import { useAdventurersStore } from '@/store/adventurers-store';
import { getConsent, setConsent } from '@/tracker';
import { bytesToReadable } from '@/utils/storage-util';
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import ConfirmModal from './ConfirmModal.vue';
import LoadingModal from './LoadingModal.vue';

const props = defineProps<{}>();

const languages = ['en'];
const isTrackingEnabled = ref(getConsent() === true);

function onClickTrackingOn() {
    isTrackingEnabled.value = true;
    setConsent(true);
}

function onClickTrackingOff() {
    isTrackingEnabled.value = false;
    setConsent(false);
}

function onClickClearStorage() {
    ModalController.close();
    ModalController.open(ConfirmModal, {
        title: t('Modals.App-settings.Storage.Confirm.title'),
        message: t('Modals.App-settings.Storage.Confirm.message'),
        confirmText: t('Modals.App-settings.Storage.Confirm.confirm-button'),
        isConfirmButtonDanger: true,
        onConfirm: () => {
            ModalController.close();
            ModalController.open(LoadingModal);
            setTimeout(() => {
                localStorage.clear();
                location.reload();
            }, 200);
        },
        cancelText: t('Modals.App-settings.Storage.Confirm.cancel-button'),
        onCancel: () => {
            ModalController.close();
            ModalController.open(AppSettingsModal);
        }
    });
}
</script>

<style scoped lang="scss">
.card {
    flex-direction: row;
    gap: 2rem;
    justify-content: space-between;

    h3 {
        font-weight: bold;
    }
}

ul.language-list {
    > li {
        cursor: pointer;
        opacity: 0.5;
        &.selected {
            opacity: 1;
        }

        span {
            text-align: center;
        }
    }
}

@media (max-width: 768px) {
    .card {
        flex-direction: column;
        gap: 1rem;
    }
}
</style>
