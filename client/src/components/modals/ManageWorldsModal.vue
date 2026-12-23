<template>
    <Modal
        :open="open"
        :title="t('Worlds.Manage.title')"
        class="manage-worlds"
        data-manage-worlds
        @close="emit('close')"
    >
        <p class="manage-worlds__intro">{{ t('Worlds.Manage.intro') }}</p>
        <div class="flex flex-wrap gap-3">
            <Button data-action="new-world" @click="onCreate">
                <i class="fas fa-plus-circle"></i>
                <span>{{ t('Worlds.Manage.new') }}</span>
            </Button>
            <Button data-action="import-world" @click="fileInput?.click()">
                <i class="fas fa-folder-open"></i>
                <span>{{ t('Worlds.Manage.import') }}</span>
            </Button>
        </div>
        <Notice
            v-if="importError"
            data-world-import-error
            :message="importError"
            :dismiss-label="t('Notice.dismiss')"
            @dismiss="dismissImportError"
        />
        <ul class="manage-worlds__list flex flex-col">
            <li
                v-for="entry in worldStore.entries"
                :key="entry.id"
                class="manage-worlds__row flex flex-wrap items-center gap-4 px-5 py-4"
                :data-world-row="entry.id"
            >
                <div class="flex flex-col grow">
                    <span class="manage-worlds__name" data-row-name>{{ entry.name }}</span>
                    <span v-if="meta(entry)" class="manage-worlds__meta">{{ meta(entry) }}</span>
                </div>
                <div class="flex flex-wrap gap-1.5">
                    <Button
                        v-if="hasSheet(entry.id)"
                        square
                        data-action="blank-sheet"
                        :aria-label="t('Worlds.Manage.blank-sheet')"
                        v-tooltip="t('Worlds.Manage.blank-sheet-tip')"
                        @click="onBlankSheet(entry.id)"
                    >
                        <i class="fas fa-file-alt" aria-hidden="true"></i>
                    </Button>
                    <Button
                        square
                        data-action="duplicate-world"
                        :aria-label="t('Worlds.Manage.duplicate')"
                        v-tooltip="t('Worlds.Manage.duplicate-tip')"
                        @click="worldStore.duplicate(entry.id)"
                    >
                        <i class="fas fa-copy" aria-hidden="true"></i>
                    </Button>
                    <Button
                        v-if="!entry.readOnly"
                        square
                        data-action="edit-world"
                        :aria-label="t('Worlds.Manage.edit')"
                        v-tooltip="t('Worlds.Manage.edit-tip')"
                        @click="onEdit(entry.id)"
                    >
                        <i class="fas fa-pen" aria-hidden="true"></i>
                    </Button>
                    <Button
                        v-if="!entry.readOnly"
                        square
                        danger
                        data-action="delete-world"
                        :aria-label="t('Worlds.Manage.delete')"
                        v-tooltip="t('Worlds.Manage.delete-tip')"
                        @click="pendingDelete = entry"
                    >
                        <i class="fas fa-trash-alt" aria-hidden="true"></i>
                    </Button>
                </div>
            </li>
        </ul>
    </Modal>
    <ConfirmModal
        :open="pendingDelete !== null"
        :title="t('Worlds.Delete.title')"
        :message="t('Worlds.Delete.body', { world: pendingDelete?.name ?? '' })"
        :cancel-label="t('Worlds.Delete.cancel')"
        :confirm-label="t('Worlds.Delete.confirm')"
        cancel-action="cancel-delete-world"
        confirm-action="confirm-delete-world"
        data-delete-world
        @cancel="pendingDelete = null"
        @confirm="onDelete"
    >
        <p v-if="pendingCount" data-delete-world-characters>
            {{ t('Worlds.Delete.characters', { count: pendingCount }, pendingCount) }}
        </p>
    </ConfirmModal>
    <input
        ref="fileInput"
        class="hidden"
        type="file"
        accept=".json,application/json"
        data-world-import-input
        @change="onImportFile"
    />
</template>

<script setup lang="ts">
// The world library: every world and what can be done with each (a world can be duplicated, edited or deleted here). There is no
// current world: a character's world is picked when it is started.
import Button from '@/components/ui/Button.vue';
import ConfirmModal from '@/components/ui/ConfirmModal.vue';
import Modal from '@/components/ui/Modal.vue';
import Notice from '@/components/ui/Notice.vue';
import { vTooltip } from '@/directives/tooltip';
import { useImportWorld } from '@/controllers/import-world';
import { PageName } from '@/router/page-name';
import { useCharacterStore } from '@/store/character-store';
import { useWorldStore, type LibraryEntry } from '@/store/world-store';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';

defineProps<{ open: boolean }>();
const emit = defineEmits<{ close: [] }>();

const { t } = useI18n();
const router = useRouter();
const worldStore = useWorldStore();
const characterStore = useCharacterStore();

const pendingDelete = ref<LibraryEntry | null>(null);
/** How many saved characters were made in the world being deleted. */
const pendingCount = computed(
    () => characterStore.characters.filter((character) => character.worldId === pendingDelete.value?.id).length
);

function onDelete() {
    if (pendingDelete.value) characterStore.deleteWorld(pendingDelete.value.id);
    pendingDelete.value = null;
}

const fileInput = ref<HTMLInputElement | null>(null);
const { error: importError, onInputChange: onImportFile, dismiss: dismissImportError } = useImportWorld();

/** "Read-only · 3 problems", whichever apply. */
function meta(entry: LibraryEntry): string {
    const parts: string[] = [];
    if (entry.readOnly) parts.push(t('Worlds.Manage.read-only'));
    if (entry.problems) parts.push(t('Worlds.Manage.problems', { count: entry.problems }, entry.problems));
    return parts.join(' · ');
}

function onCreate() {
    worldStore.create();
}

function hasSheet(id: string): boolean {
    return Boolean(worldStore.worldById(id)?.sheet);
}

function onBlankSheet(id: string) {
    emit('close');
    void router.push({ name: PageName.BLANK_SHEET, params: { worldId: id } });
}

function onEdit(id: string) {
    emit('close');
    void router.push({ name: PageName.DESIGNER, params: { worldId: id } });
}
</script>

<style scoped lang="scss">
// The dialog is teleported, so its width is set from outside the scope.
:global(.modal.manage-worlds[role='dialog']) {
    max-width: 64rem;
}

.manage-worlds__intro {
    font-size: 1.4rem;
    color: var(--surface-dark);
}

.manage-worlds__list {
    border: 1px solid var(--surface-border);
    border-radius: var(--radius);
}

.manage-worlds__row + .manage-worlds__row {
    border-top: 1px solid var(--surface-border);
}

.manage-worlds__meta {
    font-size: 1.3rem;
    font-style: italic;
    color: var(--surface-dark);
}
</style>
