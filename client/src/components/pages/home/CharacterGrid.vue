<template>
    <section class="character-grid w-full flex flex-col gap-6" :aria-label="t('HomeDeck.label')" data-character-grid>
        <div class="flex flex-wrap items-end justify-between gap-4">
            <h3 class="character-grid__heading" data-characters-heading>
                {{ t('Home.characters', { count: summaries.length }) }}
            </h3>
            <div class="character-grid__sort">
                <SelectInput
                    :label="t('Home.sort-by')"
                    hide-label
                    name="home-sort"
                    :value="sort"
                    :options="sortOptions"
                    @update="onSort"
                />
            </div>
        </div>
        <ul class="grid grid-cols-3 gap-6 max-md:grid-cols-1">
            <li v-for="summary in summaries" :key="summary.id">
                <CharacterCard
                    :summary="summary"
                    :edited="editedLabel(summary)"
                    @open="emit('open', $event)"
                    @delete="emit('delete', $event)"
                />
            </li>
        </ul>
    </section>
</template>

<script setup lang="ts">
// "Your Characters (N)": the sort select and a grid of cards, each opening its character. `summaries` come sorted.
import CharacterCard from '@/components/ui/CharacterCard.vue';
import SelectInput from '@/components/ui/SelectInput.vue';
import { isCharacterSort, type CharacterSort } from '@/utils/character-sort';
import type { CharacterSummary } from '@/utils/character-summary';
import { relativeTime } from '@/utils/relative-time';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

const props = defineProps<{ summaries: CharacterSummary[]; sort: CharacterSort; now: Date }>();
const emit = defineEmits<{ open: [id: string]; delete: [id: string]; sort: [sort: CharacterSort] }>();
const { t, locale } = useI18n();

const sortOptions = computed(() => [
    { value: 'edited', label: t('Home.sort-edited') },
    { value: 'name', label: t('Home.sort-name') }
]);

function onSort(value: string | undefined) {
    if (isCharacterSort(value)) emit('sort', value);
}

function editedLabel(summary: CharacterSummary): string | null {
    const time = relativeTime(summary.editedAt, props.now, locale.value);
    return time ? t('Home.last-edited', { time }) : null;
}
</script>

<style scoped lang="scss">
.character-grid__heading {
    font-size: 1.8rem;
    letter-spacing: 0.1rem;
}

.character-grid__sort {
    min-width: 16rem;
}

ul {
    list-style: none;
}
</style>
