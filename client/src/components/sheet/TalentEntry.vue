<template>
    <div class="talent-entry" :class="{ 'talent-entry--chosen': marks > 0 }">
        <div class="talent-entry__marks">
            <RoughMark
                v-for="i in Math.max(1, marks)"
                :key="i"
                :size="12"
                :seed="seed + i"
                :color="color"
                :filled="i <= marks"
            />
        </div>
        <p class="talent-entry__text">
            <strong class="talent-entry__name">{{ name }}</strong
            >: <span v-html="description"></span>
            <span v-if="growth" class="talent-entry__growth"> [{{ growthLabel }}: <span v-html="growth"></span>] </span>
        </p>
        <TalentTrackers
            v-if="columnTrackers.length > 0"
            class="talent-entry__trackers"
            :trackers="columnTrackers"
            :seed="seed"
        />
        <div v-if="writeIns.length > 0 || fieldTrackers.length > 0" class="talent-entry__extras">
            <div v-for="(field, i) in fieldTrackers" :key="`pool-${i}`" class="talent-entry__pool">
                <RoughMark shape="square" :size="34" :seed="seed + 70 + i" />
                <SheetField :label="t(`Sheet.Trackers.${field.label}`)">{{ fieldValues[i] ?? '' }}</SheetField>
            </div>
            <SheetField
                v-for="field in writeIns"
                :key="field.label"
                class="talent-entry__write-in"
                :label="field.label"
            >
                {{ field.value }}
            </SheetField>
        </div>
    </div>
</template>

<script setup lang="ts">
import { t } from '@/i18n/locale';
import type { TrackerSpec } from '@/talents';
import { computed } from 'vue';
import RoughMark from './RoughMark.vue';
import SheetField from './SheetField.vue';
import TalentTrackers from './TalentTrackers.vue';

const props = withDefaults(
    defineProps<{
        name: string;
        /** Sheet wording (or full rules text) from the translations; may hold <strong>/<em>/<br>/<ul>. Never pass player text here. */
        description: string;
        growth?: string;
        growthLabel?: string;
        /** Bubbles filled: 0 if not taken, 2 when taken again. */
        marks: number;
        /** The talent's registry trackers. */
        trackers?: TrackerSpec[];
        /** Player text for each `field` tracker, in order. */
        fieldValues?: string[];
        /** Write-in boxes printed under the text (label already translated). */
        writeIns?: { label: string; value: string }[];
        color: string;
        seed: number;
    }>(),
    { growth: '', growthLabel: '', trackers: () => [], fieldValues: () => [], writeIns: () => [] }
);

const columnTrackers = computed(() => props.trackers.filter((tracker) => !tracker.field));
const fieldTrackers = computed(() => props.trackers.filter((tracker) => tracker.field));
</script>

<style scoped lang="scss">
.talent-entry {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 0.03in 0.06in;
    align-items: start;
    break-inside: avoid;
}

.talent-entry__marks {
    display: flex;
    flex-direction: column;
    gap: 0.02in;
    padding-top: 0.02in;
}

.talent-entry__text {
    // Larger than the 7.5pt sheet base (talents use the official sheet's condensed wording).
    // Fixed at 8.25pt / 1.1: the sheet widens the path panel (not shrinks this) to keep every path on one page.
    font-size: 8.25pt;
    text-align: justify;
    hyphens: auto;
    line-height: 1.1;
}

.talent-entry__name {
    font-variant: small-caps;
    font-size: 1.1em;
}

.talent-entry__trackers {
    border-left: 1px solid #c4c4c4;
    padding-left: 0.06in;
    min-width: 0.6in;
    max-width: 0.8in;
}

.talent-entry__extras {
    grid-column: 2 / -1;
    display: flex;
    gap: 0.1in;
}

.talent-entry__pool {
    flex: 1;
    display: flex;
    align-items: stretch;
    min-width: 0;

    .sheet-field {
        flex: 1;
        min-height: 0.32in;
        border-radius: 0 0.04in 0.04in 0;
    }
}

.talent-entry__write-in {
    flex: 1;
    min-height: 0.36in;
}
</style>
