<template>
    <Modal :open="settingsOpen" :title="t('Designer.Settings.title')" data-settings-modal @close="settingsOpen = false">
        <WorldSettingsForm @export="onExport" />
        <Button danger data-action="delete-world" @click="askDelete">
            <i class="fas fa-trash-alt"></i>
            <span>{{ t('Designer.Settings.delete') }}</span>
        </Button>
    </Modal>
    <ConfirmModal
        :open="confirmDelete"
        :title="t('Worlds.Delete.title')"
        :message="t('Worlds.Delete.body', { world: designer.loaded?.world.name ?? '' })"
        :cancel-label="t('Worlds.Delete.cancel')"
        :confirm-label="t('Worlds.Delete.confirm')"
        cancel-action="cancel-delete-world"
        confirm-action="confirm-delete-world"
        data-delete-world
        @cancel="confirmDelete = false"
        @confirm="onDeleteWorld"
    >
        <p v-if="characterCount">{{ t('Worlds.Delete.characters', { count: characterCount }, characterCount) }}</p>
    </ConfirmModal>
    <ProblemsModal :open="problemsOpen" :problems="designer.loaded?.errors ?? []" @close="problemsOpen = false" />
    <Modal :open="pendingLeave !== null" :title="t('Designer.Leave.title')" data-leave @close="cancelLeave">
        <p>{{ t('Designer.Leave.body') }}</p>
        <template #actions>
            <Button data-action="cancel-leave" @click="cancelLeave">{{ t('Designer.cancel') }}</Button>
            <Button danger data-action="discard-leave" @click="leave">{{ t('Designer.Leave.discard') }}</Button>
            <Button primary data-action="save-leave" @click="saveAndLeave">{{ t('Designer.save') }}</Button>
        </template>
    </Modal>
    <Modal :open="saveFailed" :title="t('Designer.SaveFailed.title')" data-save-failed @close="saveFailed = false">
        <p>{{ t('Designer.SaveFailed.body') }}</p>
    </Modal>
    <Modal
        :open="deletedElsewhere"
        :title="t('Designer.DeletedElsewhere.title')"
        data-deleted-elsewhere
        @close="deletedElsewhere = false"
    >
        <p>{{ t('Designer.DeletedElsewhere.body') }}</p>
        <template #actions>
            <Button primary data-action="export-deleted" @click="onExport">{{
                t('Designer.DeletedElsewhere.export')
            }}</Button>
        </template>
    </Modal>
</template>

<script setup lang="ts">
import Button from '@/components/ui/Button.vue';
import ConfirmModal from '@/components/ui/ConfirmModal.vue';
import Modal from '@/components/ui/Modal.vue';
import { useLeaveGuard } from '@/composables/use-leave-guard';
import { PageName } from '@/router/page-name';
import { useCharacterStore } from '@/store/character-store';
import { useDesignerStore } from '@/store/designer-store';
import { useWorldStore } from '@/store/world-store';
import { downloadJson } from '@/utils/storage/file-util';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import ProblemsModal from './ProblemsModal.vue';
import WorldSettingsForm from './WorldSettingsForm.vue';

// The designer page's dialogs. The system's properties write into the draft as they are typed, and lead to deleting it.
// Leaving with unsaved changes asks first (Save / Exit without saving / Cancel), and so does closing the tab. Two more
// say that a save failed, or that the system was deleted in another tab. The page opens them from its top bar.
const { t } = useI18n();
const route = useRoute();
const designer = useDesignerStore();
const characterStore = useCharacterStore();
const worldStore = useWorldStore();

const problemsOpen = ref(false);
const settingsOpen = ref(false);
const saveFailed = ref(false);
const confirmDelete = ref(false);
const characterCount = computed(
    () => characterStore.characters.filter((character) => character.worldId === designer.worldId).length
);

const { pendingLeave, isLeaving, leaveTo, cancelLeave, leave, saveAndLeave } = useLeaveGuard({
    dirty: () => designer.dirty,
    save: () => designer.save(),
    onSaveFailed: showSaveFailed
});

// Another system opened in the page.
watch(
    () => route.params.worldId,
    () => {
        problemsOpen.value = false;
        settingsOpen.value = false;
        confirmDelete.value = false;
    }
);

// The world was deleted in another tab. The draft stays open, so it can still be exported.
const deletedElsewhere = ref(false);
const isGone = () => designer.worldId !== null && !worldStore.has(designer.worldId);
watch(
    isGone,
    (gone) => {
        deletedElsewhere.value = gone && !isLeaving();
    },
    // At once, while `isLeaving` still tells a world deleted here (`onDeleteWorld`) apart.
    { flush: 'sync' }
);

async function save() {
    if (!(await designer.save())) showSaveFailed();
}

function showSaveFailed() {
    if (isGone()) deletedElsewhere.value = true;
    else saveFailed.value = true;
}

function onExport() {
    if (!designer.draft) return;
    downloadJson(`${designer.worldId ?? 'world'}.json`, designer.draft);
}

/** Properties hand over to the confirmation, so Cancel doesn't land back on the form. */
function askDelete() {
    settingsOpen.value = false;
    confirmDelete.value = true;
}

/** Deletes the world being edited (unsaved changes go with it) and goes Home. */
function onDeleteWorld() {
    const id = designer.worldId;
    confirmDelete.value = false;
    if (!id) return;
    // Its characters stay, read from the copy of the world they carry.
    leaveTo({ name: PageName.HOME }, () => characterStore.deleteWorld(id));
}

defineExpose({
    save,
    showProblems: () => {
        problemsOpen.value = true;
    },
    showSettings: () => {
        settingsOpen.value = true;
    }
});
</script>
