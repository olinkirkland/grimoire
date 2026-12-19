<template>
    <Modal :open="open" :title="t('AppSettings.title')" class="app-settings" data-app-settings @close="emit('close')">
        <Notice
            v-if="settings.notice"
            data-settings-notice
            :message="t(`AppSettings.Notice.${settings.notice}`)"
            :dismiss-label="t('Notice.dismiss')"
            @dismiss="settings.dismissNotice()"
        />
        <section class="flex flex-col gap-4">
            <h4 class="app-settings__label">{{ t('AppSettings.theme') }}</h4>
            <div class="flex flex-wrap gap-4">
                <ThemeCard
                    v-for="id in THEME_IDS"
                    :key="id"
                    :theme="id"
                    :name="t(`Themes.${id}`)"
                    :selected="settings.theme === id"
                    @select="settings.setTheme"
                />
            </div>
            <CheckboxInput
                name="always-use-theme"
                :label="t('AppSettings.always-use')"
                :hint="t('AppSettings.always-use-hint')"
                :value="settings.alwaysUseTheme"
                @update="settings.setAlwaysUseTheme($event === true)"
            />
        </section>
        <section class="flex flex-col gap-2" data-storage-usage>
            <h4 class="app-settings__label">{{ t('AppSettings.data') }}</h4>
            <p class="app-settings__hint">{{ t('AppSettings.data-intro') }}</p>
            <ul class="app-settings__rows flex flex-col">
                <li class="flex justify-between gap-4 px-4 py-2" data-usage="characters">
                    <span>{{ t('AppSettings.characters', characterCount) }}</span>
                    <span>{{ formatBytes(usage.characters) }}</span>
                </li>
                <li class="flex justify-between gap-4 px-4 py-2" data-usage="worlds">
                    <span>{{ t('AppSettings.worlds', worldCount) }}</span>
                    <span>{{ formatBytes(usage.worlds) }}</span>
                </li>
                <li class="app-settings__total flex justify-between gap-4 px-4 py-2" data-usage="total">
                    <span>{{ t('AppSettings.total') }}</span>
                    <span>{{ formatBytes(usage.characters + usage.worlds) }}</span>
                </li>
            </ul>
        </section>
        <template #actions>
            <Button primary data-action="close-settings" @click="emit('close')">{{ t('AppSettings.close') }}</Button>
        </template>
    </Modal>
</template>

<script setup lang="ts">
// App-wide settings: the theme (and whether it beats the world's), and what this browser keeps.
import Button from '@/components/ui/Button.vue';
import CheckboxInput from '@/components/ui/CheckboxInput.vue';
import Modal from '@/components/ui/Modal.vue';
import Notice from '@/components/ui/Notice.vue';
import ThemeCard from '@/components/ui/ThemeCard.vue';
import { useCharacterStore } from '@/store/character-store';
import { useSettingsStore, type StorageUsage } from '@/store/settings-store';
import { useWorldStore } from '@/store/world-store';
import { THEME_IDS } from '@/utils/theme';
import { formatBytes } from '@/utils/theme-settings';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{ close: [] }>();
const { t } = useI18n();
const settings = useSettingsStore();
const characterStore = useCharacterStore();
const worldStore = useWorldStore();

const characterCount = computed(() => characterStore.characters.length);
const worldCount = computed(() => worldStore.entries.filter((entry) => !entry.readOnly).length);

// Storage isn't reactive: the sizes are read each time the modal opens.
const usage = ref<StorageUsage>({ characters: 0, worlds: 0 });
watch(
    () => props.open,
    (open) => {
        if (open) usage.value = settings.storageUsage();
    },
    { immediate: true }
);
</script>

<style scoped lang="scss">
// The dialog is teleported, so its width is set from outside the scope: wide enough for the four Theme Cards in a row.
:global(.modal.app-settings[role='dialog']) {
    max-width: 90rem;
}

.app-settings__label {
    font-size: 1.2rem;
    font-weight: bold;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: var(--surface-dark);
}

.app-settings__hint {
    font-size: 1.2rem;
    font-style: italic;
    color: var(--surface-dark);
}

.app-settings__rows {
    border: 1px solid var(--surface-border);
    border-radius: var(--radius);

    li + li {
        border-top: 1px solid var(--surface-border);
    }
}

.app-settings__total {
    font-weight: bold;
    background-color: var(--overlay);
}
</style>
