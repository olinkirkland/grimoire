<template>
    <LoadingState class="page page--import justify-center" :text="t('Import.loading')" />
</template>

<script setup lang="ts">
import ModalController from '@/controllers/modal-controller';
import { t } from '@/i18n/locale';
import { PageName, router } from '@/router';
import { importEncodedAdventurer } from '@/utils/import-util';
import { ref } from 'vue';
import LoadingState from '../ui/LoadingState.vue';
import InfoModal from '../modals/templates/InfoModal.vue';

const encodedData = ref<string | null>(null);
const { params } = router.currentRoute.value;
encodedData.value = params.data as string | null;
const result = importEncodedAdventurer(encodedData.value ?? '');

if (result.ok) {
    router.push({
        name: PageName.ADVENTURER,
        params: { id: result.id }
    });
    ModalController.open(InfoModal, {
        title: t('Modals.Import.title'),
        message: t('Modals.Import.message', { name: result.name })
    });
} else {
    console.error('No valid adventurer data found:', result.error);
    // Redirect to the home page and open an error modal
    router.push({ name: PageName.HOME });
    ModalController.open(InfoModal, {
        title: t('Modals.Import-error.title'),
        message: t('Modals.Import-error.message')
    });
}
</script>
