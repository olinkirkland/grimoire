<template>
    <Modal :open="pending !== null" :title="t('Worlds.Switch.title')" data-switch-world @close="emit('cancel')">
        <p>{{ t('Worlds.Switch.body', { world: pending?.worldName ?? '' }) }}</p>
        <template #actions>
            <Button data-action="cancel-switch" @click="emit('cancel')">{{ t('Worlds.Switch.cancel') }}</Button>
            <Button primary data-action="switch-world" @click="emit('confirm')">{{
                t('Worlds.Switch.confirm')
            }}</Button>
        </template>
    </Modal>
</template>

<script setup lang="ts">
// Asks before opening a character of another world: switching makes that world the active one.
import Button from '@/components/ui/Button.vue';
import Modal from '@/components/ui/Modal.vue';
import type { PendingSwitch } from '@/controllers/open-character';
import { useI18n } from 'vue-i18n';

defineProps<{ pending: PendingSwitch | null }>();
const emit = defineEmits<{ confirm: []; cancel: [] }>();
const { t } = useI18n();
</script>
