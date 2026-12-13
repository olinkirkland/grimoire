<template>
    <div class="page page--short-link">
        <i class="fas fa-spinner fa-spin"></i>
        <p>{{ $t('Short-link.loading') }}</p>
    </div>
</template>

<script setup lang="ts">
import ModalController from '@/controllers/modal-controller';
import { t } from '@/i18n/locale';
import { PageName, router } from '@/router';
import { importEncodedAdventurer } from '@/utils/import-util';
import { getEntry } from '@/utils/shortened-url-util';
import { onMounted } from 'vue';
import InfoModal from '../modals/templates/InfoModal.vue';

const id = String(router.currentRoute.value.params.id ?? '');

function showError(reason: unknown) {
    console.error('Short link import failed:', reason);
    router.push({ name: PageName.HOME });
    ModalController.open(InfoModal, {
        title: t('Modals.Import-error.title'),
        message: t('Modals.Import-error.message')
    });
}

onMounted(async () => {
    let encoded: string;
    try {
        encoded = await getEntry(id);
    } catch (e) {
        return showError(e);
    }

    const result = importEncodedAdventurer(encoded);
    if (!result.ok) return showError(result.error);

    router.push({ name: PageName.ADVENTURER, params: { id: result.id } });
    ModalController.open(InfoModal, {
        title: t('Modals.Import.title'),
        message: t('Modals.Import.message', { name: result.name })
    });
});
</script>

<style scoped lang="scss">
.page--short-link {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1rem;
    padding: 4rem 1rem;
}
</style>
