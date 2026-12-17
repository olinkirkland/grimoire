<template>
    <Modal
        :open="open && !deleting"
        :title="t('Worlds.Manage.title')"
        class="manage-worlds"
        data-manage-worlds
        @close="emit('close')"
    >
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
            @dismiss="importError = null"
        />
        <ul class="manage-worlds__list flex flex-col">
            <li
                v-for="entry in worldStore.entries"
                :key="entry.id"
                class="manage-worlds__row flex flex-wrap items-center gap-3 p-3"
                :class="{ 'manage-worlds__row--active': entry.id === worldStore.world.id }"
                :data-world-row="entry.id"
            >
                <div class="flex flex-col grow">
                    <strong>{{ entry.name }}</strong>
                    <span v-if="meta(entry)" class="manage-worlds__meta">{{ meta(entry) }}</span>
                </div>
                <div class="flex flex-wrap gap-1.5">
                    <Button
                        v-if="entry.id !== worldStore.world.id"
                        mini
                        primary
                        data-action="use-world"
                        @click="onUse(entry.id)"
                    >
                        {{ t('Worlds.Manage.use') }}
                    </Button>
                    <Button mini data-action="duplicate-world" @click="worldStore.duplicate(entry.id)">
                        {{ t('Worlds.Manage.duplicate') }}
                    </Button>
                    <template v-if="!entry.readOnly">
                        <Button mini data-action="edit-world" @click="onEdit(entry.id)">{{
                            t('Worlds.Manage.edit')
                        }}</Button>
                        <Button mini danger data-action="delete-world" @click="deleting = entry">{{
                            t('Worlds.Manage.delete')
                        }}</Button>
                    </template>
                </div>
            </li>
        </ul>
        <template #actions>
            <Button data-action="close-worlds" @click="emit('close')">{{ t('Worlds.Manage.close') }}</Button>
        </template>
    </Modal>
    <Modal
        :open="open && deleting !== null"
        :title="t('Worlds.Delete.title')"
        data-delete-world
        @close="deleting = null"
    >
        <p>{{ t('Worlds.Delete.body', { world: deleting?.name ?? '' }) }}</p>
        <p v-if="deletingCount">{{ t('Worlds.Delete.characters', { count: deletingCount }, deletingCount) }}</p>
        <template #actions>
            <Button data-action="cancel-delete-world" @click="deleting = null">{{ t('Worlds.Delete.cancel') }}</Button>
            <Button danger data-action="confirm-delete-world" @click="onDelete">{{
                t('Worlds.Delete.confirm')
            }}</Button>
        </template>
    </Modal>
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
// The world library: every world, the active one marked, and what can be done with each.
import Button from '@/components/ui/Button.vue';
import Modal from '@/components/ui/Modal.vue';
import Notice from '@/components/ui/Notice.vue';
import { PageName } from '@/router';
import { useCharacterStore } from '@/store/character-store';
import { useWorldStore, type LibraryEntry } from '@/store/world-store';
import { readFileText } from '@/utils/file-util';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';

defineProps<{ open: boolean }>();
const emit = defineEmits<{ close: [] }>();

const { t } = useI18n();
const router = useRouter();
const worldStore = useWorldStore();
const characterStore = useCharacterStore();

const deleting = ref<LibraryEntry | null>(null);
const deletingCount = computed(
    () => characterStore.characters.filter((character) => character.worldId === deleting.value?.id).length
);
const fileInput = ref<HTMLInputElement | null>(null);
const importError = ref<string | null>(null);

/** "Active · Read-only · 3 problems", whichever apply. */
function meta(entry: LibraryEntry): string {
    const parts: string[] = [];
    if (entry.id === worldStore.world.id) parts.push(t('Worlds.Manage.active'));
    if (entry.readOnly) parts.push(t('Worlds.Manage.read-only'));
    if (entry.problems) parts.push(t('Worlds.Manage.problems', { count: entry.problems }, entry.problems));
    return parts.join(' · ');
}

function onCreate() {
    worldStore.create();
}

function onUse(id: string) {
    worldStore.setActive(id);
}

function onEdit(id: string) {
    emit('close');
    void router.push({ name: PageName.DESIGNER, params: { worldId: id } });
}

function onDelete() {
    if (deleting.value) worldStore.remove(deleting.value.id);
    deleting.value = null;
}

async function onImportFile(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const text = await readFileText(file);
    const result = text === null ? null : worldStore.importText(text);
    if (result?.ok) {
        importError.value = null;
        return;
    }
    if (!result) importError.value = t('Worlds.Import.unreadable');
    else if (result.error === 'bad-json') importError.value = t('Worlds.Import.bad-json');
    else {
        const first = result.errors[0];
        const where = first ? `${first.path || '(root)'}: ${first.message}` : '';
        importError.value = t(
            'Worlds.Import.invalid',
            { count: result.errors.length, first: where },
            result.errors.length
        );
    }
}
</script>

<style scoped lang="scss">
.manage-worlds__list {
    border: 1px solid var(--surface-border);
    border-radius: var(--radius);
}

.manage-worlds__row + .manage-worlds__row {
    border-top: 1px solid var(--surface-border);
}

.manage-worlds__row--active {
    background-color: var(--primary-light);
}

.manage-worlds__meta {
    font-size: 1.3rem;
    font-style: italic;
    color: var(--surface-dark);
}
</style>
