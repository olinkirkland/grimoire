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
        <div v-if="trackers.length > 0" class="talent-entry__trackers">
            <div
                v-for="(tracker, i) in trackers"
                :key="tracker.label"
                class="talent-entry__tracker"
                :class="{ 'talent-entry__tracker--inline': tracker.inline }"
            >
                <span class="talent-entry__tracker-label">{{ t(`Sheet.Trackers.${tracker.label}`) }}</span>
                <div class="talent-entry__boxes">
                    <RoughMark
                        v-for="box in tracker.boxes + (tracker.extra ?? 0)"
                        :key="box"
                        :shape="tracker.shape"
                        :size="tracker.large ? 30 : 13"
                        :seed="seed + 10 * (i + 1) + box"
                        :faded="box > tracker.boxes"
                    />
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { t } from '@/i18n/locale';
import RoughMark from './RoughMark.vue';
import type { SheetTracker } from './trackers';

withDefaults(
    defineProps<{
        name: string;
        /** Sheet wording (or full rules text) from the translations; may hold <strong>/<em>/<br>/<ul>. Never pass player text here. */
        description: string;
        growth?: string;
        growthLabel?: string;
        /** Bubbles filled: 0 if not taken, 2 when taken again. */
        marks: number;
        trackers?: SheetTracker[];
        color: string;
        seed: number;
    }>(),
    { growth: '', growthLabel: '', trackers: () => [] }
);
</script>

<style scoped lang="scss">
.talent-entry {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 0.06in;
    align-items: start;
}

.talent-entry__marks {
    display: flex;
    flex-direction: column;
    gap: 0.02in;
    padding-top: 0.02in;
}

.talent-entry__text {
    // Larger than the 7.5pt sheet base (talents use the official sheet's condensed wording).
    // Size and line-height are the most that keep the Wizard on one 11x8.5in page.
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
    display: flex;
    flex-direction: column;
    gap: 0.05in;
    border-left: 1px solid #c4c4c4;
    padding-left: 0.06in;
    min-width: 0.6in;
    max-width: 0.8in;
}

.talent-entry__tracker {
    display: flex;
    flex-direction: column;
    gap: 0.02in;
}

.talent-entry__tracker--inline {
    flex-direction: row-reverse;
    justify-content: flex-end;
    align-items: center;
    gap: 0.04in;
}

.talent-entry__tracker-label {
    font-size: 0.8em;
    font-weight: bold;
    text-transform: uppercase;
}

.talent-entry__boxes {
    display: flex;
    flex-wrap: wrap;
    gap: 0.01in;
}
</style>
