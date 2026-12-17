<template>
    <nav class="creation-rail w-full overflow-x-auto" :aria-label="t('Create.pages')">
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
                        :title="t(`Create.Missing.${item.kind}`, { count: item.count }, item.count)"
                    >
                        {{ t(`Create.Missing.short-${item.kind}`, { count: item.count }) }}
                    </span>
                </router-link>
            </li>
        </ol>
    </nav>
</template>

<script setup lang="ts">
import TalentIcon from '@/components/ui/TalentIcon.vue';
import type { Missing } from '@/utils/missing-picks';
import { useI18n } from 'vue-i18n';
import { entryLocation, type CreationEntry } from './creation-entries';

// The step row: every page of the flow left to right like chapter tabs, with what each still needs.
// Scrolls sideways when it doesn't fit. Never blocks navigation. `labels` overrides an entry's label
// (the path step reads "Path of the Wizard" once a path is picked).
defineProps<{ entries: CreationEntry[]; current: number; missing: Missing[][]; labels: (string | undefined)[] }>();
const { t } = useI18n();
</script>

<style scoped lang="scss">
.creation-rail {
    background-color: var(--background);
    box-shadow: var(--shadow-sm);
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
        color: var(--primary-alt);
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
    font-size: 1.1rem;
    color: var(--background);
    background-color: var(--color-gold);
    border-radius: 1rem;
    padding: 0 0.6rem;
}
</style>
