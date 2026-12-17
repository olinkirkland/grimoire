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
            <div class="flex gap-1" role="tablist">
                <button
                    v-for="tab in tabs"
                    :key="tab.id"
                    class="json-inspector__tab px-3 py-1"
                    type="button"
                    role="tab"
                    :aria-selected="tab.id === activeTab"
                    @click="activeTab = tab.id"
                >
                    {{ tab.label }}
                </button>
            </div>
            <span class="json-inspector__hint grow max-md:hidden">{{ t('Inspector.hint') }}</span>
            <button class="json-inspector__close px-3 py-1" type="button" @click="open = false">
                {{ t('Inspector.close') }}
            </button>
        </header>

        <section
            v-if="activeTab === 'world' && worldStore.errors.length"
            class="json-inspector__errors p-3"
            role="alert"
        >
            <strong>{{
                t('Inspector.world-errors', { count: worldStore.errors.length }, worldStore.errors.length)
            }}</strong>
            <ul class="mt-1">
                <li v-for="(error, index) in worldStore.errors" :key="index">
                    <code>{{ error.path || '(root)' }}</code> {{ error.message }}
                </li>
            </ul>
        </section>

        <p v-if="status" class="json-inspector__status" role="status">{{ status }}</p>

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
import JsonTree from '@/components/ui/JsonTree.vue';
import { useCharacterStore } from '@/store/character-store';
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

const open = ref(false);
const activeTab = ref<TabId>('world');
const status = ref('');
const dialogEl = ref<HTMLElement>();
let returnFocus: HTMLElement | null = null;

/** The open step, if the current route names one (`:stepId`). */
const step = computed(() => {
    const stepId = route.params.stepId;
    if (typeof stepId !== 'string') return null;
    return worldStore.world?.steps.find((candidate) => candidate.id === stepId) ?? null;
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
    return { data: worldStore.raw, label: 'world' };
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

function onKeydown(event: KeyboardEvent) {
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

.json-inspector__tab,
.json-inspector__close {
    font: inherit;
    border: 1px solid var(--surface-border);
    border-radius: 0.4rem;
    background-color: var(--surface);
    cursor: pointer;

    &[aria-selected='true'] {
        background-color: var(--primary);
        color: var(--background);
    }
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
