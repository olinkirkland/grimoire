<template>
    <Modal :open="open" :title="t('Designer.Settings.pick-theme')" data-theme-picker @close="emit('close')">
        <div class="flex flex-wrap gap-4">
            <ThemeCard
                v-for="id in THEME_IDS"
                :key="id"
                :theme="id"
                :name="t(`Themes.${id}`)"
                :selected="current === id"
                @select="emit('pick', $event)"
            />
        </div>
    </Modal>
</template>

<script setup lang="ts">
import Modal from '@/components/ui/Modal.vue';
import ThemeCard from '@/components/ui/ThemeCard.vue';
import { THEME_IDS, type ThemeId } from '@/utils/theme';
import { useI18n } from 'vue-i18n';

// Picks the theme of the world being edited. The dialog itself stays in the app's default look; only the
// cards show the themes.
defineProps<{ open: boolean; current: ThemeId }>();
const emit = defineEmits<{ close: []; pick: [theme: ThemeId] }>();
const { t } = useI18n();
</script>
