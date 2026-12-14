<template>
    <ModalFrame :class="props.mode && `modal-style--${props.mode}`">
        <template v-slot:header>
            <ModalHeader>
                <h2>{{ props.title }}</h2>
            </ModalHeader>
        </template>
        <template v-slot:content>
            <div class="info flex max-w-128 flex-col gap-6.5! justify-between! h-full items-stretch!">
                <div class="info__content flex flex-col gap-5! items-stretch!" v-html="props.message"></div>
                <div class="choices flex gap-4 justify-end! items-stretch! max-md:flex-col">
                    <Button class="btn" @click="ModalController.close()">
                        <span>{{ props.confirmText || t('Modals.Confirm.Controls.confirm') }}</span>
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
import { t } from '@/i18n/locale';

const props = defineProps<{
    title: string;
    message: string;
    confirmText?: string;
    mode?: string;
}>();
</script>

<style scoped lang="scss">
.modal-style--danger :deep(.modal__header) {
    background-color: var(--danger-light);
}

.modal-style--success :deep(.modal__header) {
    background-color: var(--primary-light);
}
</style>
