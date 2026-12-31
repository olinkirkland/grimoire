<template>
    <ul class="flex flex-col gap-2">
        <li v-for="talent in talents" :key="talent.id" class="flex gap-3" :data-talent="talent.id" data-sheet-item>
            <p class="grow min-w-0">
                <strong class="sheet-talents__name">{{ talent.name }}:</strong>{{ SPACE
                }}<RichText :text="talent.text" tag="span" :variable="variable" empty="" /><template
                    v-if="talent.growth"
                    >{{ SPACE }}<strong>{{ t('Create.Talents.growth') }}</strong
                    >{{ SPACE }}<RichText :text="talent.growth" tag="span" :variable="variable" empty=""
                /></template>
            </p>
            <div v-if="talent.trackers?.length" class="sheet-talents__trackers shrink-0 flex flex-col gap-1">
                <SheetTracker v-for="(tracker, index) in talent.trackers" :key="index" :tracker="tracker" />
            </div>
        </li>
    </ul>
</template>

<script setup lang="ts">
import RichText from '@/components/ui/RichText.vue';
import type { SheetContentOf } from '@/schema/sheet';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { answerText, sheetTalents, type SheetContext } from './sheet-context';
import SheetTracker from './SheetTracker.vue';

// The talents the character holds (core talents first), each with its text and its trackers, empty. Nothing without
// a character.
const props = defineProps<{ content: SheetContentOf<'talents'>; context: SheetContext }>();
// Written as text nodes with no template whitespace around them: Vue drops or merges the whitespace between elements.
const SPACE = ' ';
const { t } = useI18n();
const talents = computed(() => sheetTalents(props.context));
const variable = (path: string) => answerText(props.context, path);
</script>

<style scoped lang="scss">
.sheet-talents__name {
    text-transform: uppercase;
}

.sheet-talents__trackers {
    width: 0.9in;
    padding-left: 5pt;
    border-left: 0.75pt solid var(--sheet-ink);
}
</style>
