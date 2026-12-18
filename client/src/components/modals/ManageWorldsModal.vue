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
            @dismiss="importError = null"
        />
        <ul class="manage-worlds__list flex flex-col">
            <li
                v-for="entry in worldStore.entries"
                :key="entry.id"
                class="manage-worlds__row flex flex-wrap items-center gap-4 px-5 py-4"
                :class="{ 'manage-worlds__row--active': entry.id === worldStore.world.id }"
                :data-world-row="entry.id"
            >
                <div class="flex flex-col grow">
                    <span class="manage-worlds__name" data-row-name>{{ entry.name }}</span>
                    <span v-if="meta(entry)" class="manage-worlds__meta">{{ meta(entry) }}</span>
                </div>
                <div class="flex flex-wrap gap-1.5">
                    <Button
                        :primary="entry.id !== worldStore.world.id"
                        :disabled="entry.id === worldStore.world.id"
                        data-action="use-world"
                        @click="onUse(entry.id)"
                    >
                        {{ entry.id === worldStore.world.id ? t('Worlds.Manage.current') : t('Worlds.Manage.use') }}
                    </Button>
                    <Button data-action="duplicate-world" @click="worldStore.duplicate(entry.id)">
                        {{ t('Worlds.Manage.duplicate') }}
                    </Button>
                    <Button v-if="!entry.readOnly" data-action="edit-world" @click="onEdit(entry.id)">{{
                        t('Worlds.Manage.edit')
                    }}</Button>
                </div>
            </li>
        </ul>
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
// The world library: every world, the current one marked, and what can be done with each (a world is deleted in its designer).
import Button from '@/components/ui/Button.vue';
import Modal from '@/components/ui/Modal.vue';
import Notice from '@/components/ui/Notice.vue';
import { PageName } from '@/router';
import { useWorldStore, type LibraryEntry } from '@/store/world-store';
import { readFileText } from '@/utils/file-util';
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';

defineProps<{ open: boolean }>();
const emit = defineEmits<{ close: [] }>();

const { t } = useI18n();
const router = useRouter();
const worldStore = useWorldStore();

const fileInput = ref<HTMLInputElement | null>(null);
const importError = ref<string | null>(null);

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

function onUse(id: string) {
    worldStore.setActive(id);
}

function onEdit(id: string) {
    emit('close');
    void router.push({ name: PageName.DESIGNER, params: { worldId: id } });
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
// The dialog is teleported, so its width is set from outside the scope.
:global(.modal.manage-worlds[role='dialog']) {
    max-width: 64rem;
}

.manage-worlds__intro {
    font-size: 1.4rem;
    color: var(--surface-dark);
}

.manage-worlds__row--active .manage-worlds__name {
    color: var(--primary-dark);
}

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
