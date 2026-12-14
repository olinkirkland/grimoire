<template>
    <div class="personality-choices">
        <p class="personality-choices__heading">
            <strong>{{ heading }}</strong> {{ chosenHint }}
            <RoughMark :size="11" :seed="seed" filled color="#111111" />
            &nbsp;|&nbsp; {{ rejectedHint }}
            <RoughMark :size="11" :seed="seed + 1" slashed color="#111111" />
        </p>
        <ul class="personality-choices__grid">
            <li v-for="(option, i) in options" :key="option.id">
                <RoughMark
                    :size="11"
                    :seed="seed + 2 + i"
                    :color="color"
                    :filled="chosen.includes(option.id)"
                    :slashed="rejected.includes(option.id)"
                />
                <span>{{ option.label }}</span>
            </li>
        </ul>
        <div class="personality-choices__write-in">
            <div v-for="(custom, i) in writeIns" :key="i" class="personality-choices__custom">
                <RoughMark
                    :size="11"
                    :seed="seed + 40 + i"
                    :color="color"
                    :filled="custom.chosen"
                    :slashed="!custom.chosen"
                />
                <span>{{ custom.value }}</span>
            </div>
            <RoughMark v-if="writeIns.length === 0" :size="11" :seed="seed + 40" />
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import RoughMark from './RoughMark.vue';

const props = defineProps<{
    heading: string;
    chosenHint: string;
    rejectedHint: string;
    /** The printed choices, in the order the sheet lists them (column by column). */
    options: { id: string; label: string }[];
    chosen: string[];
    rejected: string[];
    color: string;
    seed: number;
}>();

/** Choices that are not on the printed list go in the write-in box below it. */
const writeIns = computed(() => {
    const known = new Set(props.options.map((option) => option.id));
    return [
        ...props.chosen.filter((value) => !known.has(value)).map((value) => ({ value, chosen: true })),
        ...props.rejected.filter((value) => !known.has(value)).map((value) => ({ value, chosen: false }))
    ];
});
</script>

<style scoped lang="scss">
.personality-choices {
    display: flex;
    flex-direction: column;
    gap: 0.04in;
}

.personality-choices__heading {
    display: flex;
    align-items: center;
    gap: 0.03in;
    flex-wrap: wrap;
    font-size: 1.05em;

    strong {
        text-transform: uppercase;
    }
}

.personality-choices__grid {
    display: grid;
    grid-template-rows: repeat(4, auto);
    grid-auto-flow: column;
    gap: 0.02in 0.04in;
    list-style: none;
    margin: 0;
    padding: 0 0.02in;

    li {
        display: flex;
        align-items: center;
        gap: 0.02in;
        white-space: nowrap;
        // Small enough that traits and desires sit side by side in the narrower left column
        font-size: 0.92em;
    }
}

.personality-choices__write-in {
    display: flex;
    flex-direction: column;
    gap: 0.02in;
    background: white;
    border-radius: 0.04in;
    padding: 0.05in 0.06in;
    min-height: 0.28in;
    justify-content: center;
}

.personality-choices__custom {
    display: flex;
    align-items: center;
    gap: 0.04in;
    color: var(--sheet-ink);
    overflow-wrap: anywhere;
}
</style>
