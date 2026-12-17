<template>
    <div class="personality-choices">
        <p class="personality-choices__heading">
            <strong>{{ heading }}</strong> {{ chosenHint }}
            <Bubble :size="11" state="filled" />
            &nbsp;|&nbsp; {{ rejectedHint }}
            <Bubble :size="11" state="marked" />
        </p>
        <ul class="personality-choices__grid">
            <li v-for="option in options" :key="option.id">
                <Bubble :size="11" :color="color" :state="stateOf(option.id)" />
                <span>{{ option.label }}</span>
            </li>
        </ul>
        <div class="personality-choices__write-in">
            <div v-for="(custom, i) in writeIns" :key="i" class="personality-choices__custom">
                <Bubble :size="11" :color="color" :state="custom.chosen ? 'filled' : 'marked'" />
                <span>{{ custom.value }}</span>
            </div>
            <Bubble v-if="writeIns.length === 0" :size="11" />
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import Bubble, { type BubbleState } from './Bubble.vue';

const props = defineProps<{
    heading: string;
    chosenHint: string;
    rejectedHint: string;
    /** The printed choices, in the order the sheet lists them (column by column). */
    options: { id: string; label: string }[];
    chosen: string[];
    rejected: string[];
    color: string;
}>();

/** Chosen fills the bubble, rejected ("really not") crosses it out. */
function stateOf(id: string): BubbleState {
    if (props.chosen.includes(id)) return 'filled';
    return props.rejected.includes(id) ? 'marked' : 'empty';
}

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
