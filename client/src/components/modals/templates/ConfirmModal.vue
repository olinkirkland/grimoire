<template>
    <ModalFrame>
        <template v-slot:header>
            <ModalHeader closeButton :closeButtonAction="onClickCancel">
                <h2>{{ props.title }}</h2>
            </ModalHeader>
        </template>
        <template v-slot:content>
            <div class="confirm flex max-w-256 flex-col gap-6.5! justify-between! h-full items-stretch!">
                <p v-html="props.message"></p>

                <div class="choices flex gap-4 justify-end! items-stretch! max-md:flex-col">
                    <Button @click="onClickCancel" :fullWidthMobile="true">
                        <span>{{ props.cancelText || useI18n().t('Modals.Confirm.Controls.cancel') }}</span>
                    </Button>
                    <Button
                        :primary="props.isConfirmButtonPrimary"
                        :danger="props.isConfirmButtonDanger"
                        :fullWidthMobile="true"
                        @click="props.onConfirm"
                    >
                        <span>{{ props.confirmText || useI18n().t('Modals.Confirm.Controls.confirm') }}</span>
                    </Button>
                </div>
            </div>
        </template>
    </ModalFrame>
</template>

<script setup lang="ts">
import ModalFrame from '@/components/modals/ModalFrame.vue';
import ModalHeader from '@/components/modals/ModalHeader.vue';
import ModalController from '@/controllers/modal-controller';
import { useI18n } from 'vue-i18n';

const props = defineProps<{
    title: string;
    message: string;
    onConfirm: () => void;
    onCancel?: () => void;
    confirmText?: string;
    cancelText?: string;
    isConfirmButtonPrimary?: boolean;
    isConfirmButtonDanger?: boolean;
}>();

function onClickCancel() {
    props.onCancel ? props.onCancel() : ModalController.close();
}
</script>
