<template>
    <MiniButton :label="t('Modal.close')">
        <i class="fas fa-times"></i>
    </MiniButton>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import MiniButton from './MiniButton.vue';

// The X that closes a dialog or a drawer; the parent listens for the click.
const { t } = useI18n();
</script>
