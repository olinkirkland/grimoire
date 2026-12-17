<template>
    <nav class="creation-rail" :aria-label="t('Create.pages')">
        <ol class="flex flex-col gap-1 max-md:flex-row max-md:overflow-x-auto">
            <li v-for="(entry, index) in entries" :key="`${entry.kind}-${entry.id}`" class="flex">
                <router-link
                    :to="entryLocation(entry)"
                    class="creation-rail__link flex items-center gap-3 w-full py-2 px-3"
                    :class="{
                        'creation-rail__link--current': index === current,
                        'creation-rail__link--talent pl-8 max-md:pl-3': entry.kind === 'talent'
                    }"
                    :aria-current="index === current ? 'step' : undefined"
                >
                    <span class="creation-rail__label grow">{{ entry.label }}</span>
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
import type { Missing } from '@/utils/missing-picks';
import { useI18n } from 'vue-i18n';
import { entryLocation, type CreationEntry } from './creation-entries';

// The step list: every page of the flow, with what each still needs. Never blocks navigation.
defineProps<{ entries: CreationEntry[]; current: number; missing: Missing[][] }>();
const { t } = useI18n();
</script>

<style scoped lang="scss">
.creation-rail__link {
    border-radius: 5px;
    text-decoration: none;
    white-space: nowrap;

    &:hover {
        background-color: var(--overlay);
    }

    &--current {
        background-color: var(--primary-light);

        .creation-rail__label {
            color: var(--primary-alt);
            font-weight: bold;
        }
    }

    &--talent .creation-rail__label {
        font-style: italic;
    }
}

.creation-rail__missing {
    font-size: 1.1rem;
    color: var(--background);
    background-color: var(--color-gold);
    border-radius: 1rem;
    padding: 0 0.6rem;
}
</style>
