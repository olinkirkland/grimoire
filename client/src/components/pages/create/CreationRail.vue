<template>
    <nav ref="row" class="creation-rail w-full overflow-x-auto" :aria-label="t('Create.pages')">
        <ol class="flex w-fit mx-auto">
            <li v-for="(entry, index) in entries" :key="`${entry.kind}-${entry.id}`" class="flex">
                <router-link
                    :to="entryLocation(entry)"
                    class="creation-rail__tab relative flex items-center gap-2 h-16 px-6.5"
                    :class="{ 'creation-rail__tab--current': index === current }"
                    :aria-current="index === current ? 'step' : undefined"
                    :data-kind="entry.kind"
                >
                    <TalentIcon v-if="entry.kind === 'talent'" :core="entry.talent.core" />
                    <span class="creation-rail__label">{{ labels[index] ?? entry.label }}</span>
                    <span
                        v-for="item in missing[index] ?? []"
                        :key="item.kind"
                        class="creation-rail__missing"
                        v-tooltip="t(`Create.Missing.${item.kind}`, { count: item.count }, item.count)"
                    >
                        {{ t(`Create.Missing.short-${item.kind}`, { count: item.count }) }}
                    </span>
                </router-link>
            </li>
        </ol>
    </nav>
</template>

<script setup lang="ts">
import { vTooltip } from '@/directives/tooltip';
import TalentIcon from '@/components/ui/TalentIcon.vue';
import type { Missing } from '@/utils/missing-picks';
import { onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { entryLocation, type CreationEntry } from './creation-entries';

// The step row: every page of the flow left to right like chapter tabs, with what each still needs.
// Scrolls sideways when it doesn't fit. Never blocks navigation. `labels` overrides an entry's label
// (the path step reads "Path of the Wizard" once a path is picked).
const props = defineProps<{
    entries: CreationEntry[];
    current: number;
    missing: Missing[][];
    labels: (string | undefined)[];
}>();
const { t } = useI18n();

const row = ref<HTMLElement | null>(null);

// Keep the current tab in view: center it in the row on load and whenever the step changes.
// Only the row scrolls sideways (never the page), and without animation for reduced motion.
function revealCurrent(smooth: boolean) {
    const nav = row.value;
    const tab = nav?.querySelector<HTMLElement>('[aria-current="step"]');
    if (!nav || !tab || typeof nav.scrollTo !== 'function') return;
    const navBox = nav.getBoundingClientRect();
    const tabBox = tab.getBoundingClientRect();
    const left = nav.scrollLeft + tabBox.left - navBox.left + tabBox.width / 2 - navBox.width / 2;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    nav.scrollTo({ left: Math.max(0, left), behavior: smooth && !reduced ? 'smooth' : 'auto' });
}

onMounted(() => revealCurrent(false));
watch(
    () => [props.current, props.entries.length],
    () => revealCurrent(true),
    { flush: 'post' }
);
</script>

<style scoped lang="scss">
.creation-rail {
    background-color: var(--bar-fill);
    box-shadow: var(--bar-shadow);
    scrollbar-width: none;
    -webkit-overflow-scrolling: touch;
}

.creation-rail__tab {
    border-bottom: none;
    font-style: normal;
    white-space: nowrap;
    line-height: 1.2;

    // The underline grows in when the tab becomes the current one
    &::before {
        content: '';
        position: absolute;
        left: 0;
        bottom: 0;
        width: 100%;
        height: 0;
        background-color: var(--primary);
        transition: height 0.2s ease-in-out;
    }

    &:hover {
        color: var(--primary-dark);
    }

    &--current {
        color: var(--primary);

        &::before {
            height: 0.4rem;
        }
    }
}

.creation-rail__label {
    color: inherit;
}

.creation-rail__missing {
    font-size: 1rem;
    color: var(--background);
    background-color: var(--primary);
    border-radius: 99px;
    height: 1.75rem;
    width: 1.75rem;
    display: flex;
    justify-content: center;
    align-items: center;
}

// Haunted City: loose tabs instead of a ruled row, the current one an outlined pill instead of underlined
[data-theme='haunted-city'] {
    .creation-rail {
        padding: 0.6rem 1rem;

        > ol {
            gap: 0.4rem;
        }
    }

    .creation-rail__tab {
        height: 3.4rem;
        border: 1px solid transparent;
        border-radius: 99px;

        &::before {
            content: none;
        }

        &:hover {
            background-color: var(--background);
        }

        &:focus-visible {
            outline: 2px solid var(--primary-dark);
            outline-offset: -3px;
        }

        &--current,
        &--current:hover {
            border-color: var(--primary);
            background-color: var(--primary-light);
        }
    }

    .creation-rail__tab :deep(.talent-icon) {
        color: inherit;
    }

    .creation-rail__missing {
        color: var(--surface);
        background-color: var(--surface-dark);
    }
}
</style>
