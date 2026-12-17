<template>
    <Button
        data-action="settings"
        :title="t('Settings.open')"
        :aria-label="t('Settings.open')"
        aria-haspopup="dialog"
        @click="settingsOpen = true"
    >
        <i class="fas fa-cog"></i>
    </Button>
    <Modal :open="settingsOpen" :title="t('Settings.title')" data-modal="settings" @close="settingsOpen = false">
        <Button danger data-action="delete-character" @click="confirmOpen = true">
            <i class="fas fa-trash-alt"></i>
            <span>{{ t('Settings.delete') }}</span>
        </Button>
        <template #actions>
            <Button data-action="close-settings" @click="settingsOpen = false">
                <span>{{ t('Settings.close') }}</span>
            </Button>
        </template>
    </Modal>
    <!-- Opens over Settings, so Cancel lands back on the Delete button there. -->
    <Modal :open="confirmOpen" :title="t('Settings.confirm-title')" data-modal="confirm" @close="confirmOpen = false">
        <p>{{ t('Settings.confirm', { name }) }}</p>
        <template #actions>
            <Button data-action="cancel-delete" @click="confirmOpen = false">
                <span>{{ t('Settings.cancel') }}</span>
            </Button>
            <Button danger data-action="confirm-delete" @click="onDelete">
                <i class="fas fa-trash-alt"></i>
                <span>{{ t('Settings.confirm-delete') }}</span>
            </Button>
        </template>
    </Modal>
</template>

<script setup lang="ts">
// The editor's Settings: for now only deleting the character, which asks first because it can't be undone.
import Button from '@/components/ui/Button.vue';
import Modal from '@/components/ui/Modal.vue';
import { PageName } from '@/router';
import { useCharacterStore } from '@/store/character-store';
import { useWorldStore } from '@/store/world-store';
import { characterSummary } from '@/utils/character-summary';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';

const { t } = useI18n();
const router = useRouter();
const characterStore = useCharacterStore();
const worldStore = useWorldStore();

const settingsOpen = ref(false);
const confirmOpen = ref(false);

// The name as the home card shows it.
const name = computed(() => {
    const world = worldStore.world;
    const unnamed = t('HomeDeck.unnamed');
    return world ? characterSummary(characterStore.character, world, unnamed).name : unnamed;
});

/** Leaves the editor first, so it doesn't react to its character going away, then deletes it. */
async function onDelete() {
    const id = characterStore.character.id;
    confirmOpen.value = false;
    settingsOpen.value = false;
    await router.push({ name: PageName.HOME });
    characterStore.remove(id);
}
</script>
