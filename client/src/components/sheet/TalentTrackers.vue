<template>
    <div class="talent-trackers">
        <div
            v-for="(row, r) in rows"
            :key="r"
            class="talent-trackers__row"
            :class="{ 'talent-trackers__row--cells': row.length > 1 || row[0].tracker.cell }"
        >
            <div
                v-for="{ tracker, index } in row"
                :key="index"
                class="talent-trackers__tracker"
                :class="{
                    'talent-trackers__tracker--inline': tracker.inline,
                    'talent-trackers__tracker--half': tracker.cell && tracker.inline
                }"
            >
                <span class="talent-trackers__label">{{ t(`Sheet.Trackers.${tracker.label}`) }}</span>
                <div class="talent-trackers__boxes">
                    <div v-for="(line, l) in boxLines(tracker)" :key="l" class="talent-trackers__line">
                        <RoughMark
                            v-for="box in line"
                            :key="box"
                            :shape="tracker.shape"
                            :size="markSize(tracker)"
                            :seed="seed + 10 * (index + 1) + box"
                            :faded="box > tracker.boxes"
                        />
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { t } from '@/i18n/locale';
import type { TrackerSpec } from '@/talents';
import { computed } from 'vue';
import RoughMark from './RoughMark.vue';

const props = defineProps<{ trackers: TrackerSpec[]; seed: number }>();

/** Trackers in print order, consecutive `cell` trackers sharing a row. */
const rows = computed(() => {
    const result: { tracker: TrackerSpec; index: number }[][] = [];
    props.trackers.forEach((tracker, index) => {
        const last = result[result.length - 1];
        if (tracker.cell && last?.[0].tracker.cell) last.push({ tracker, index });
        else result.push([{ tracker, index }]);
    });
    return result;
});

/** Box numbers (1-based) split into rows of `perRow`. */
function boxLines(tracker: TrackerSpec): number[][] {
    const total = tracker.boxes + (tracker.extra ?? 0);
    const perRow = tracker.perRow ?? total;
    const lines: number[][] = [];
    for (let box = 1; box <= total; box++) {
        if ((box - 1) % perRow === 0) lines.push([]);
        lines[lines.length - 1].push(box);
    }
    return lines;
}

function markSize(tracker: TrackerSpec) {
    if (tracker.pool) return 30;
    return tracker.shape === 'diamond' ? 16 : 13;
}
</script>

<style scoped lang="scss">
.talent-trackers {
    display: flex;
    flex-direction: column;
    gap: 0.05in;
}

.talent-trackers__row--cells {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 0.03in 0.06in;
}

.talent-trackers__tracker {
    display: flex;
    flex-direction: column;
    gap: 0.02in;
}

.talent-trackers__tracker--inline {
    flex-direction: row-reverse;
    justify-content: flex-end;
    align-items: center;
    gap: 0.04in;
}

// Two per row, like the blunderbuss ammo grid
.talent-trackers__tracker--half {
    width: calc(50% - 0.03in);
}

.talent-trackers__label {
    font-size: 0.8em;
    font-weight: bold;
    text-transform: uppercase;
    white-space: nowrap;
}

.talent-trackers__boxes {
    display: flex;
    flex-direction: column;
    gap: 0.02in;
}

.talent-trackers__line {
    display: flex;
    gap: 0.01in;
}
</style>
