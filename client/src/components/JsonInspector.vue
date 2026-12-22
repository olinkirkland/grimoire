<template>
    <div
        v-if="open"
        ref="dialogEl"
        class="json-inspector fixed inset-0 z-50 flex flex-col gap-3 p-5 max-md:p-2"
        role="dialog"
        aria-modal="true"
        :aria-label="t('Inspector.title')"
        tabindex="-1"
    >
        <header class="flex flex-wrap items-center gap-3">
            <h2 class="json-inspector__title">{{ t('Inspector.title') }}</h2>
            <div role="tablist">
                <ButtonBar>
                    <Button
                        v-for="tab in tabs"
                        :key="tab.id"
                        type="button"
                        role="tab"
                        :pressed="tab.id === activeTab"
                        :aria-selected="tab.id === activeTab"
                        @click="activeTab = tab.id"
                    >
                        {{ tab.label }}
                    </Button>
                </ButtonBar>
            </div>
            <span class="json-inspector__hint grow max-md:hidden">{{ t('Inspector.hint') }}</span>
            <Button v-if="debugStore.enabled" type="button" danger data-action="reset-db" @click="resetOpen = true">
                {{ t('Inspector.Reset.button') }}
            </Button>
            <Button type="button" @click="open = false">{{ t('Inspector.close') }}</Button>
        </header>

        <section v-if="activeTab === 'world' && worldErrors.length" class="json-inspector__errors p-3" role="alert">
            <strong>{{ t('Inspector.world-errors', { count: worldErrors.length }, worldErrors.length) }}</strong>
            <ul class="mt-1">
                <li v-for="(error, index) in worldErrors" :key="index">
                    <code>{{ error.path || '(root)' }}</code> {{ error.message }}
                </li>
            </ul>
        </section>

        <p v-if="status" class="json-inspector__status" role="status">{{ status }}</p>

        <Modal :open="resetOpen" :title="t('Inspector.Reset.title')" data-modal="reset-db" @close="resetOpen = false">
            <p>{{ t('Inspector.Reset.confirm') }}</p>
            <template #actions>
                <Button data-action="cancel-reset-db" @click="resetOpen = false">
                    <span>{{ t('Inspector.Reset.cancel') }}</span>
                </Button>
                <Button danger data-action="confirm-reset-db" @click="onReset">
                    <i class="fas fa-trash-alt"></i>
                    <span>{{ t('Inspector.Reset.reset') }}</span>
                </Button>
            </template>
        </Modal>

        <JsonTree
            :key="activeTab"
            class="json-inspector__tree grow p-2"
            :data="current.data"
            :label="current.label"
            @copy-path="copyPath"
        />
    </div>
</template>

<script setup lang="ts">
import Button from '@/components/ui/Button.vue';
import ButtonBar from '@/components/ui/ButtonBar.vue';
import JsonTree from '@/components/ui/JsonTree.vue';
import Modal from '@/components/ui/Modal.vue';
import { useCharacterStore } from '@/store/character-store';
import { useDebugStore } from '@/store/debug-store';
import { useWorldStore } from '@/store/world-store';
import { inspectorKeyAction } from '@/utils/inspector-keys';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';

type TabId = 'world' | 'character' | 'step';

const { t } = useI18n();
const route = useRoute();
const worldStore = useWorldStore();
const characterStore = useCharacterStore();
const debugStore = useDebugStore();

const open = ref(false);
/** The Reset IndexedDB confirm (debug mode only). */
const resetOpen = ref(false);
const activeTab = ref<TabId>('world');
const status = ref('');
const dialogEl = ref<HTMLElement>();
let returnFocus: HTMLElement | null = null;

/** The world of the character in hand, and its problems. */
const worldErrors = computed(() => worldStore.errorsOf(characterStore.character.worldId));

/** The open step, if the current route names one (`:stepId`). */
const step = computed(() => {
    const stepId = route.params.stepId;
    if (typeof stepId !== 'string') return null;
    return characterStore.world?.steps.find((candidate) => candidate.id === stepId) ?? null;
});

const tabs = computed(() => {
    const list: { id: TabId; label: string }[] = [
        { id: 'world', label: t('Inspector.Tabs.world') },
        { id: 'character', label: t('Inspector.Tabs.character') }
    ];
    if (step.value) list.push({ id: 'step', label: t('Inspector.Tabs.step', { step: step.value.label }) });
    return list;
});

const current = computed(() => {
    if (activeTab.value === 'character') return { data: characterStore.character, label: 'character' };
    if (activeTab.value === 'step' && step.value) return { data: step.value, label: 'step' };
    // The document as stored, so error paths point at what is there even when parts of it are left out.
    return { data: worldStore.rawOf(characterStore.character.worldId), label: 'world' };
});

watch(step, (value) => {
    if (!value && activeTab.value === 'step') activeTab.value = 'world';
});

watch(open, async (isOpen) => {
    status.value = '';
    if (isOpen) {
        returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        await nextTick();
        dialogEl.value?.querySelector<HTMLElement>('[role="tree"] [tabindex="0"]')?.focus();
    } else {
        returnFocus?.focus();
        returnFocus = null;
    }
});

async function copyPath(path: string) {
    try {
        await navigator.clipboard.writeText(path);
        status.value = t('Inspector.copied', { path });
    } catch {
        status.value = t('Inspector.copy-failed', { path });
    }
}

/** Deletes the database and reloads the page; the page reloading is the success state. */
async function onReset() {
    resetOpen.value = false;
    try {
        await debugStore.resetDatabase();
    } catch (error) {
        console.error('Could not delete the database', error);
        status.value = t('Inspector.Reset.failed');
    }
}

function onKeydown(event: KeyboardEvent) {
    // The confirm handles its own keys (Esc closes it, not the inspector).
    if (resetOpen.value) return;
    const action = inspectorKeyAction(event, open.value);
    if (!action) return;
    event.preventDefault();
    open.value = action === 'toggle' ? !open.value : false;
}

onMounted(() => window.addEventListener('keydown', onKeydown));
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));

defineExpose({ open });
</script>

<style scoped lang="scss">
.json-inspector {
    background-color: var(--background);
    color: var(--text);
    font-family: var(--body);
}

.json-inspector__hint,
.json-inspector__status {
    opacity: 0.7;
}

.json-inspector__errors {
    max-height: 30vh;
    overflow: auto;
    border: 1px solid var(--danger);
    border-radius: 0.4rem;
    color: var(--danger-dark);

    code {
        font-weight: bold;
    }
}

.json-inspector__tree {
    border: 1px solid var(--surface-border);
    border-radius: 0.4rem;
    background-color: var(--surface);
}
</style>
